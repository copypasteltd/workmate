import { addAbortListener } from "node:events";
import type { Readable } from "node:stream";
import type { Entry, ZipFile } from "yauzl";
import { Problem } from "./lib.js";

const invalid = (stage: "zip_error" | "unexpected_close" | "entry_open" | "entry_order") =>
  new Problem(422, "CREATIVE_PACKAGE_INVALID", "This is not a complete supported CopyPaste creative project archive", { stage });
export class PackageZipCleanupFailure extends Problem {
  constructor(readonly primary: unknown) {
    super(503, "CREATIVE_PACKAGE_CLEANUP_INCOMPLETE", "The package could not release its input; its temporary files were retained for recovery");
  }
}
export type OwnedPackageZip = {
  signal: AbortSignal;
  next(): Promise<Entry | undefined>;
  openReadStream(entry: Entry): Promise<Readable>;
  readonly entryCount: number;
};

/** Own the ZIP immediately after acquisition; join opened streams before returning to directory cleanup. */
export async function withOwnedPackageZip<T>(signal: AbortSignal, acquire: () => Promise<ZipFile>,
  visit: (zip: OwnedPackageZip) => Promise<T>, closeFile?: () => Promise<void>): Promise<T> {
  signal.throwIfAborted();
  let zip: ZipFile;
  try { zip = await acquire(); } catch (error) { signal.throwIfAborted(); throw error; }
  const work = new AbortController(), streams = new Map<Readable, Promise<void>>(), openings = new Set<Promise<Readable>>();
  let failure: { error: unknown } | undefined, ended = false, closing = false, closeRequested = false, closed = false;
  let pending: { resolve(entry: Entry | undefined): void; reject(error: unknown): void } | undefined;
  let resolveClosed!: () => void, closeFailed = false;
  const closedPromise = new Promise<void>(resolve => { resolveClosed = resolve; });
  let finishDirectoryRead: (() => void) | undefined;
  let directoryRead: Promise<void> | undefined;
  const directoryDone = () => { finishDirectoryRead?.(); finishDirectoryRead = undefined; directoryRead = undefined; };
  const fail = (error: unknown) => {
    if (!failure) failure = { error };
    if (!work.signal.aborted) work.abort(failure.error);
    pending?.reject(failure.error); pending = undefined;
    for (const stream of streams.keys()) stream.destroy();
  };
  const check = () => { if (failure) throw failure.error; if (closing || closed) throw invalid("entry_order"); if (signal.aborted) { fail(signal.reason); throw signal.reason; } };
  const onError = () => { directoryDone(); fail(signal.aborted ? signal.reason : invalid("zip_error")); if (closeRequested && !closeFile) { closeFailed = true; resolveClosed(); } };
  const onClose = () => { closed = true; resolveClosed(); if (!closing) fail(signal.aborted ? signal.reason : invalid("unexpected_close")); };
  const onEnd = () => { directoryDone(); ended = true; pending?.resolve(undefined); pending = undefined; };
  const onEntry = (entry: Entry) => {
    directoryDone();
    if (failure) return;
    if (!pending) { fail(invalid("entry_order")); return; }
    pending.resolve(entry); pending = undefined;
  };
  zip.on("error", onError); zip.on("close", onClose); zip.on("end", onEnd); zip.on("entry", onEntry);
  const abortListener = addAbortListener(signal, () => fail(signal.reason));
  const track = (stream: Readable) => {
    // A cancellation may arrive before the caller attaches pipeline's error listeners.
    stream.on("error", ignoreError);
    streams.set(stream, stream.closed ? Promise.resolve() : new Promise<void>(resolve => stream.once("close", resolve)));
  };
  function ignoreError() { /* The owning action/pipeline retains the primary failure. */ }
  const owned: OwnedPackageZip = {
    signal: work.signal, entryCount: zip.entryCount,
    next() {
      check();
      if (ended) return Promise.resolve(undefined);
      if (pending) return Promise.reject(invalid("entry_order"));
      return new Promise((resolve, reject) => {
        pending = { resolve, reject };
        directoryRead = new Promise<void>(done => { finishDirectoryRead = done; });
        try { zip.readEntry(); } catch (error) { directoryDone(); fail(error); }
      });
    },
    openReadStream(entry) {
      check();
      const operation = new Promise<Readable>((resolve, reject) => {
        zip.openReadStream(entry, (error, stream) => {
          if (stream) track(stream);
          if (signal.aborted) fail(signal.reason);
          if (failure) { stream?.destroy(); reject(failure.error); }
          else if (error || !stream) reject(invalid("entry_open"));
          else resolve(stream);
        });
      });
      openings.add(operation);
      void operation.then(() => openings.delete(operation), () => openings.delete(operation));
      return operation;
    },
  };
  let value!: T;
  try { check(); value = await visit(owned); check(); }
  catch (error) { fail(error); }
  finally {
    closing = true;
    // openReadStream callbacks may finish after an abort; they must not outlive the owner.
    if (directoryRead && !closed) await directoryRead;
    await Promise.allSettled([...openings]);
    for (const stream of streams.keys()) if (!stream.closed) stream.destroy();
    await Promise.all(streams.values());
    if (!closed) { closeRequested = true; try { zip.close(); } catch (error) { closeFailed = true; fail(error); resolveClosed(); } }
    if (closeFile) {
      // The native handle owner is authoritative even when yauzl suppresses a later close error.
      try { await closeFile(); } catch { closeFailed = true; }
    } else await closedPromise;
    abortListener[Symbol.dispose]();
    zip.off("entry", onEntry); zip.off("end", onEnd); zip.off("close", onClose); zip.off("error", onError);
    for (const stream of streams.keys()) stream.off("error", ignoreError);
  }
  if (closeFailed && (closeFile || !closed)) throw new PackageZipCleanupFailure(failure?.error);
  if (failure) throw failure.error;
  return value;
}
