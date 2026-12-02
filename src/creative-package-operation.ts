import { addAbortListener } from "node:events";
import { canonical, hash, Problem } from "./lib.js";
import { creativePackageLimit } from "./creative-package-model.js";

export type PackageOperation = { signal: AbortSignal; check(): void; rethrow(error: unknown): never; dispose(): void };

/** One export's unchanged 180s budget, including synchronous work between timer turns. */
export function createPackageOperation(disconnected: AbortSignal): PackageOperation {
  const expires = Date.now() + 180000, timeout = AbortSignal.timeout(180000);
  // Some Node versions resolve an unobserved AbortSignal.any lazily in source order.
  // Record the actual first event, regardless of subsequent signal reads or cancels.
  const controller = new AbortController(), signal = controller.signal;
  let cause: "deadline" | "disconnect" | undefined;
  const listeners: Disposable[] = [];
  const dispose = () => { for (const listener of listeners.splice(0)) listener[Symbol.dispose](); };
  const forward = (source: AbortSignal, from: "deadline" | "disconnect") => {
    if (signal.aborted) return;
    cause = from; controller.abort(source.reason); dispose();
  };
  listeners.push(addAbortListener(disconnected, () => forward(disconnected, "disconnect")));
  listeners.push(addAbortListener(timeout, () => forward(timeout, "deadline")));
  if (disconnected.aborted) forward(disconnected, "disconnect");
  else if (timeout.aborted) forward(timeout, "deadline");
  const check = () => {
    if (signal.aborted) {
      if (cause === "deadline")
        throw new Problem(504, "CREATIVE_PACKAGE_TIMEOUT", "The project package exceeded its time limit; try again with fewer pages or smaller sources");
      throw new Problem(499, "CREATIVE_PACKAGE_INTERRUPTED", "The project package request was interrupted");
    }
    if (Date.now() >= expires)
      throw new Problem(504, "CREATIVE_PACKAGE_TIMEOUT", "The project package exceeded its time limit; try again with fewer pages or smaller sources");
  };
  return { signal, check, dispose, rethrow(error) { check(); throw error; } };
}

export type PackagePreviewScope = { actor: string; tenant: string; project: string; creative: string; version: number };
export type PackagePreview = { name: string; bytes: Buffer };

/** Private to a single request. Fresh authorization and dependencies must be checked before each take. */
export function createPackagePreviewReuse(scope: PackagePreviewScope) {
  const expectedScope = canonical(scope);
  let prepared: { identity: string; pages: { name: string; bytes: Buffer; sha256: string }[] } | undefined;
  let state: "empty" | "building" | "ready" | "consumed" | "cleared" = "empty";
  const conflict = () => new Problem(409, "VERSION_CONFLICT", "The creative project changed during export");
  return {
    async take(current: PackagePreviewScope, identity: string, generate: () => Promise<PackagePreview[]>, operation?: PackageOperation): Promise<PackagePreview[]> {
      operation?.check();
      if (canonical(current) !== expectedScope || state === "building" || state === "consumed" || state === "cleared") throw conflict();
      if (prepared) {
        if (prepared.identity !== identity || prepared.pages.some(p => hash(p.bytes) !== p.sha256)) throw conflict();
        state = "consumed";
        return prepared.pages.map(p => ({ name: p.name, bytes: Buffer.from(p.bytes) }));
      }
      state = "building";
      try {
        const pages = await generate(); operation?.check();
        if (state !== "building") throw conflict();
        if (!pages.length || pages.length > 20 || new Set(pages.map(p => p.name)).size !== pages.length)
          throw new Problem(422, "CREATIVE_PACKAGE_INVALID", "The editable preview set is invalid");
        if (pages.reduce((n, p) => n + p.bytes.length, 0) > creativePackageLimit)
          throw new Problem(413, "CREATIVE_PACKAGE_TOO_LARGE", "The editable previews exceed the project package limit");
        prepared = { identity, pages: pages.map(p => ({ name: p.name, bytes: Buffer.from(p.bytes), sha256: hash(p.bytes) })) };
        state = "ready";
        return prepared.pages.map(p => ({ name: p.name, bytes: Buffer.from(p.bytes) }));
      } catch (error) { state = "cleared"; prepared = undefined; throw error; }
    },
    clear() { prepared = undefined; state = "cleared"; },
  };
}
export type PackagePreviewReuse = ReturnType<typeof createPackagePreviewReuse>;
