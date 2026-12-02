import { open, type FileHandle } from "node:fs/promises";
import { Readable } from "node:stream";
import { RandomAccessReader, fromRandomAccessReader, type ZipFile } from "yauzl";
import { Problem } from "./lib.js";
import { withOwnedPackageZip, PackageZipCleanupFailure, type OwnedPackageZip } from "./creative-package-zip.js";

/** Every positional read, including yauzl's directory reads, belongs to this handle. */
export class PackageFileReader extends RandomAccessReader {
  private active = new Set<Promise<unknown>>();
  private stopping = false;
  private closing?: Promise<void>;
  constructor(private handle: FileHandle) { super(); }
  private track<T>(work: Promise<T>): Promise<T> {
    this.active.add(work);
    void work.then(() => this.active.delete(work), () => this.active.delete(work));
    return work;
  }
  private readChunk(buffer: Buffer, offset: number, length: number, position: number) {
    if (this.stopping) return Promise.reject(new Error("Package file reader is closed"));
    return this.track(this.handle.read(buffer, offset, length, position));
  }
  override read(buffer: Buffer, offset: number, length: number, position: number, callback: (error: Error | null) => void) {
    const operation = (async () => {
      let done = 0;
      while (done < length) {
        const result = await this.readChunk(buffer, offset + done, length - done, position + done);
        if (!result.bytesRead) throw new Error("Package file ended before the declared range");
        done += result.bytesRead;
      }
    })();
    // Track the callback too: it may synchronously submit the next directory read.
    this.track(operation.then(() => callback(null), error => callback(error)));
  }
  override _readStreamForRange(start: number, end: number): Readable {
    const reader = this;
    return Readable.from((async function* () {
      let position = start;
      while (position < end) {
        const bytes = Buffer.allocUnsafe(Math.min(65536, end - position));
        const result = await reader.readChunk(bytes, 0, bytes.length, position);
        if (!result.bytesRead) throw new Error("Package file ended before the declared range");
        position += result.bytesRead;
        yield bytes.subarray(0, result.bytesRead);
      }
    })());
  }
  dispose(): Promise<void> {
    return this.closing ??= (async () => {
      this.stopping = true;
      while (this.active.size) await Promise.allSettled([...this.active]);
      await this.handle.close();
    })();
  }
  override close(callback: (error: Error | null) => void) {
    void this.dispose().then(() => callback(null), error => callback(error));
  }
}

export async function withPackageFile<T>(archive: string, signal: AbortSignal, visit: (zip: OwnedPackageZip) => Promise<T>): Promise<T> {
  signal.throwIfAborted();
  let handle: FileHandle;
  try { handle = await open(archive, "r"); } catch (error) { signal.throwIfAborted(); throw error; }
  const reader = new PackageFileReader(handle);
  let primary: unknown;
  // fromRandomAccessReader can fail before a ZipFile owns its reference. This owner still closes the handle.
  try {
    signal.throwIfAborted();
    const stat = await handle.stat();
    return await withOwnedPackageZip(signal, () => new Promise<ZipFile>((resolve, reject) => {
      fromRandomAccessReader(reader, stat.size, { lazyEntries: true, autoClose: false, decodeStrings: true,
        validateEntrySizes: true, strictFileNames: true }, (error, zip) => {
        if (error || !zip) reject(new Problem(422, "CREATIVE_PACKAGE_INVALID", "This is not a complete supported CopyPaste creative project archive", { stage: "open" }));
        else resolve(zip);
      });
    }), visit, () => reader.dispose());
  } catch (error) { primary = error; throw error; }
  finally { try { await reader.dispose(); } catch { if (primary instanceof PackageZipCleanupFailure) throw primary; throw new PackageZipCleanupFailure(primary); } }
}
