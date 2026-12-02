import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, unlink, writeFile, type FileHandle } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { Readable } from "node:stream";
import { zipSync } from "fflate";
import { PackageFileReader, withPackageFile } from "../src/creative-package-file.js";
import { PackageZipCleanupFailure } from "../src/creative-package-zip.js";
import { Problem } from "../src/lib.js";

// Reader/ownership units and tiny local-FS integration only; NOT auth, routes, DB,
// fonts, network, import-policy, parser-fuzzing, or whole-runtime security proof.
const unit = { timeout: 2000 }, localFs = { timeout: 10000 };
const root = fileURLToPath(new URL("../../../", import.meta.url));
const fixtureRoot = join(root, ".data", "package-file-tests");
function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void, reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function observe<T>(promise: Promise<T>) {
  let settled = false;
  const result = promise.then(
    value => { settled = true; return { ok: true as const, value }; },
    (error: unknown) => { settled = true; return { ok: false as const, error }; },
  );
  return { result, get settled() { return settled; } };
}
// An event-loop checkpoint flushes queued work; no sleeps or timer races.
const checkpoint = () => new Promise<void>(resolve => setImmediate(resolve));
type ReadResult = { bytesRead: number; buffer: Buffer };
type PhysicalRead = {
  buffer: Buffer; offset: number; length: number; position: number; completed: boolean;
  done: ReturnType<typeof deferred<ReadResult>>;
};
class FakeFileHandle {
  readonly calls: PhysicalRead[] = [];
  readonly events: string[] = [];
  closeCalls = 0;
  onClose: () => Promise<void> = async () => {};
  private requested = new Map<number, ReturnType<typeof deferred<PhysicalRead>>>();
  read(buffer: Buffer, offset: number, length: number, position: number): Promise<ReadResult> {
    const call = { buffer, offset, length, position, completed: false, done: deferred<ReadResult>() };
    this.events.push("read:" + this.calls.length); this.calls.push(call);
    this.requested.get(this.calls.length - 1)?.resolve(call);
    return call.done.promise;
  }
  waitForRead(index: number): Promise<PhysicalRead> {
    const call = this.calls[index];
    if (call) return Promise.resolve(call);
    let gate = this.requested.get(index);
    if (!gate) { gate = deferred<PhysicalRead>(); this.requested.set(index, gate); }
    return gate.promise;
  }
  complete(index: number, bytes: Uint8Array) {
    const call = this.calls[index]; assert.ok(call); assert.equal(call.completed, false);
    assert.ok(bytes.length <= call.length); call.completed = true;
    call.buffer.set(bytes, call.offset); this.events.push("read-done:" + index);
    call.done.resolve({ bytesRead: bytes.length, buffer: call.buffer });
  }
  fail(index: number, error: Error) {
    const call = this.calls[index]; assert.ok(call); assert.equal(call.completed, false);
    call.completed = true; call.done.reject(error);
  }
  close(): Promise<void> {
    this.closeCalls++; this.events.push("handle-close"); return this.onClose();
  }
  finishPending() {
    for (let i = 0; i < this.calls.length; i++) if (!this.calls[i]!.completed) this.complete(i, Buffer.alloc(0));
  }
}
function fakeHandle(fake: FakeFileHandle): FileHandle {
  // The sole interface cast: only read(Buffer, byteOffset, byteLength,
  // absoluteBytePosition) and close() are implemented. All sizes are BYTES.
  // This fixture is not a native fd and cannot establish real OS handle release.
  return fake as unknown as FileHandle;
}
function readResult(reader: PackageFileReader, buffer: Buffer, offset: number, length: number, position: number) {
  return new Promise<Error | null>(resolve => reader.read(buffer, offset, length, position, resolve));
}
async function disposeFixture(reader: PackageFileReader, fake: FakeFileHandle) {
  const closing = reader.dispose(); fake.finishPending(); await closing;
}
async function collect(stream: Readable) {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    assert.ok(Buffer.isBuffer(chunk), "the real Readable yields byte buffers"); chunks.push(chunk);
  }
  return chunks;
}
const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
async function fixture(bytes: Uint8Array, visit: (archive: string) => Promise<void>) {
  const directory = join(fixtureRoot, randomUUID());
  await mkdir(directory, { recursive: true });
  const archive = join(directory, "tiny.zip"), moved = join(directory, "released.zip");
  const expectedSha = sha(bytes);
  await writeFile(archive, bytes, { flag: "wx" });
  try { await visit(archive); }
  finally {
    try {
      assert.equal(sha(await readFile(archive)), expectedSha, "source SHA-256 stays unchanged after success/failure");
      await rename(archive, moved); // On Windows, catches retained handles that disallow rename/delete.
      assert.equal(sha(await readFile(moved)), expectedSha);
      await unlink(moved); // Assert release rather than silently swallowing deletion failures.
    } finally { await rm(directory, { recursive: true, force: true }); }
  }
}

test("reader unit: fragmented positive short reads fill exactly the declared byte range", unit, async () => {
  const fake = new FakeFileHandle(), reader = new PackageFileReader(fakeHandle(fake));
  const buffer = Buffer.alloc(11, 0x7e), outcome = readResult(reader, buffer, 2, 7, 19);
  try {
    let call = await fake.waitForRead(0);
    assert.deepEqual([call.offset, call.length, call.position], [2, 7, 19]);
    fake.complete(0, Buffer.from("abc"));
    call = await fake.waitForRead(1);
    assert.deepEqual([call.offset, call.length, call.position], [5, 4, 22]);
    fake.complete(1, Buffer.from("de"));
    call = await fake.waitForRead(2);
    assert.deepEqual([call.offset, call.length, call.position], [7, 2, 24]);
    fake.complete(2, Buffer.from("fg"));
    assert.equal(await outcome, null);
    assert.deepEqual(buffer, Buffer.from("~~abcdefg~~")); assert.equal(fake.calls.length, 3);
  } finally { await disposeFixture(reader, fake); }
});

test("reader unit: zero-byte EOF after a short read reports one exact range failure", unit, async () => {
  const fake = new FakeFileHandle(), reader = new PackageFileReader(fakeHandle(fake));
  const buffer = Buffer.alloc(4, 0x7e); let callbacks = 0;
  const result = new Promise<Error | null>(resolve => reader.read(buffer, 0, 4, 0, error => { callbacks++; resolve(error); }));
  try {
    await fake.waitForRead(0); fake.complete(0, Buffer.from("ab"));
    const call = await fake.waitForRead(1);
    assert.deepEqual([call.offset, call.length, call.position], [2, 2, 2]);
    fake.complete(1, Buffer.alloc(0));
    const error = await result; assert.ok(error instanceof Error);
    assert.equal(error.message, "Package file ended before the declared range");
    assert.equal(buffer.toString(), "ab~~"); assert.equal(callbacks, 1); assert.equal(fake.calls.length, 2);
  } finally { await disposeFixture(reader, fake); }
});

test("reader unit: dispose joins pending read, chained callback and callback settlement before one close", unit, async () => {
  const fake = new FakeFileHandle(), reader = new PackageFileReader(fakeHandle(fake));
  const releaseCallback = deferred<void>(), secondDone = deferred<Error | null>();
  const firstDone = deferred<Error | null>();
  reader.read(Buffer.alloc(1), 0, 1, 0, error => {
    firstDone.resolve(error); fake.events.push("callback-1-start"); assert.equal(fake.closeCalls, 0);
    reader.read(Buffer.alloc(1), 0, 1, 1, secondError => {
      fake.events.push("callback-2"); assert.equal(fake.closeCalls, 0); secondDone.resolve(secondError);
    });
    // JS callbacks can return a thenable even though yauzl declares a void callback.
    // The implementation explicitly tracks this completion in addition to the read.
    return releaseCallback.promise.then(() => { fake.events.push("callback-1-settled"); });
  });
  await fake.waitForRead(0); fake.complete(0, Buffer.from("x"));
  assert.equal(await firstDone.promise, null);
  await fake.waitForRead(1); // The first callback synchronously submitted a second physical read.
  const closing = reader.dispose(), observed = observe(closing);
  assert.strictEqual(reader.dispose(), closing);
  try {
    await checkpoint(); assert.equal(fake.closeCalls, 0); assert.equal(observed.settled, false);
    const afterStop = await readResult(reader, Buffer.alloc(1), 0, 1, 2);
    assert.equal(afterStop?.message, "Package file reader is closed");
    assert.equal(fake.calls.length, 2, "dispose prevents any new physical I/O");
    fake.complete(1, Buffer.from("y")); assert.equal(await secondDone.promise, null);
    await checkpoint(); assert.equal(fake.closeCalls, 0); assert.equal(observed.settled, false);
    releaseCallback.resolve(); await closing;
    assert.ok(fake.events.indexOf("handle-close") > fake.events.indexOf("callback-1-settled"));
    assert.ok(fake.events.indexOf("handle-close") > fake.events.indexOf("callback-2"));
    await reader.dispose(); assert.equal(fake.closeCalls, 1);
    const after = await readResult(reader, Buffer.alloc(1), 0, 1, 0);
    assert.equal(after?.message, "Package file reader is closed"); assert.equal(fake.calls.length, 2);
  } finally { releaseCallback.resolve(); await disposeFixture(reader, fake); }
});

test("reader unit: native-close rejection is propagated unchanged and repeated disposal closes once", unit, async () => {
  const fake = new FakeFileHandle(), reader = new PackageFileReader(fakeHandle(fake));
  const primary = Object.freeze(new Error("synthetic physical read failure"));
  const reading = readResult(reader, Buffer.alloc(1), 0, 1, 0);
  await fake.waitForRead(0); fake.fail(0, primary);
  assert.strictEqual(await reading, primary, "physical source failure retains immutable primary identity");
  const nativeFailure = Object.freeze(new Error("synthetic native close failure"));
  fake.onClose = async () => { throw nativeFailure; };
  const closing = reader.dispose();
  const closeCallback = new Promise<Error | null>(resolve => reader.close(resolve));
  await assert.rejects(closing, error => error === nativeFailure);
  assert.strictEqual(await closeCallback, nativeFailure);
  assert.strictEqual(reader.dispose(), closing);
  await assert.rejects(reader.dispose(), error => error === nativeFailure);
  assert.equal(fake.closeCalls, 1); assert.equal(Object.isFrozen(nativeFailure), true);
});

test("reader stream unit: real Readable uses 64 KiB chunks and exact nonzero-start byte range", unit, async () => {
  const fake = new FakeFileHandle(), reader = new PackageFileReader(fakeHandle(fake));
  const source = Buffer.alloc(2 * 65536 + 73); for (let i = 0; i < source.length; i++) source[i] = i % 251;
  const start = 7, end = source.length - 5, stream = reader._readStreamForRange(start, end);
  assert.ok(stream instanceof Readable); const consumed = observe(collect(stream));
  try {
    for (const [index, size] of [65536, 65536, 61].entries()) {
      const call = await fake.waitForRead(index);
      assert.equal(call.offset, 0); assert.equal(call.length, size);
      assert.equal(call.position, start + index * 65536);
      fake.complete(index, source.subarray(call.position, call.position + size));
    }
    const result = await consumed.result;
    if (!result.ok) { assert.fail("range stream rejected: " + String(result.error)); }
    assert.deepEqual(result.value.map(bytes => bytes.length), [65536, 65536, 61]);
    assert.deepEqual(Buffer.concat(result.value), source.subarray(start, end));
    assert.equal(Buffer.concat(result.value).length, end - start); assert.equal(fake.calls.length, 3);
  } finally { stream.destroy(); await disposeFixture(reader, fake); }
});

test("reader stream unit: destroy while physical read is pending cannot close the handle early", unit, async () => {
  const fake = new FakeFileHandle(), reader = new PackageFileReader(fakeHandle(fake));
  const stream = reader._readStreamForRange(0, 2 * 65536), closed = deferred<void>();
  stream.on("error", () => {}); stream.once("close", () => { fake.events.push("stream-close"); closed.resolve(); });
  stream.resume(); await fake.waitForRead(0); stream.destroy();
  const closing = reader.dispose(), observed = observe(closing);
  try {
    assert.equal(stream.destroyed, true);
    await checkpoint(); assert.equal(fake.closeCalls, 0); assert.equal(observed.settled, false);
    fake.complete(0, Buffer.alloc(65536, 0x61));
    await Promise.all([closing, closed.promise]);
    assert.equal(fake.calls.length, 1, "cancellation never starts the next physical chunk");
    assert.ok(fake.events.indexOf("handle-close") > fake.events.indexOf("read-done:0"));
    assert.equal(fake.closeCalls, 1);
  } finally { stream.destroy(); await disposeFixture(reader, fake); }
});

test("withPackageFile real FS: tiny level-0 ZIP metadata and streams survive four ownership rounds unchanged", localFs, async () => {
  const metadata = Buffer.from('{"version":1,"name":"tiny-package"}'), payload = Buffer.from("small local payload\n");
  const archiveBytes = zipSync({ "metadata.json": metadata, "payload.txt": payload }, { level: 0 });
  await fixture(archiveBytes, async archive => {
    for (let round = 0; round < 4; round++) {
      const value = await withPackageFile(archive, new AbortController().signal, async zip => {
        assert.equal(zip.entryCount, 2); const names: string[] = [];
        for (const [name, expected] of [["metadata.json", metadata], ["payload.txt", payload]] as const) {
          const entry = await zip.next(); assert.ok(entry); names.push(entry.fileName);
          assert.equal(entry.fileName, name); assert.equal(entry.uncompressedSize, expected.length);
          assert.equal(entry.compressionMethod, 0);
          assert.deepEqual(Buffer.concat(await collect(await zip.openReadStream(entry))), expected);
        }
        assert.equal(await zip.next(), undefined); return names;
      });
      assert.deepEqual(value, ["metadata.json", "payload.txt"]);
      assert.equal(sha(await readFile(archive)), sha(archiveBytes));
      const moved = archive + ".round"; await rename(archive, moved); await rename(moved, archive);
    }
  });
});

test("withPackageFile real FS: malformed ZIP fails at open and finally permits rename/unlink", localFs, async () => {
  await fixture(Buffer.from("not a zip"), async archive => {
    let visits = 0;
    await assert.rejects(withPackageFile(archive, new AbortController().signal, async () => { visits++; }), error => {
      assert.ok(error instanceof Problem); assert.equal(error.status, 422);
      assert.equal(error.code, "CREATIVE_PACKAGE_INVALID"); assert.deepEqual(error.details, { stage: "open" }); return true;
    });
    assert.equal(visits, 0);
  });
});

test("withPackageFile unit: already-aborted signal beats a nonexistent path with exact immutable reason", unit, async () => {
  const controller = new AbortController(), reason = Object.freeze(new Error("stop before open"));
  const nonexistent = join(fixtureRoot, randomUUID(), "never-created.zip");
  controller.abort(reason); let visits = 0;
  await assert.rejects(withPackageFile(nonexistent, controller.signal, async () => { visits++; }), error => error === reason);
  assert.equal(visits, 0); assert.equal(Object.isFrozen(reason), true);
  // No direct open counter: this establishes reason precedence over ENOENT, not
  // direct syscall-count evidence for the source's pre-open abort guard.
});

test("withPackageFile real FS: immutable visit primary is preserved exactly and source is released", localFs, async () => {
  const primary = Object.freeze(new Error("immutable primary"));
  await fixture(zipSync({ "tiny.txt": Buffer.from("x") }, { level: 0 }), async archive => {
    await assert.rejects(withPackageFile(archive, new AbortController().signal, async zip => {
      const entry = await zip.next(); assert.ok(entry);
      assert.deepEqual(Buffer.concat(await collect(await zip.openReadStream(entry))), Buffer.from("x"));
      throw primary;
    }), error => error === primary);
    assert.equal(Object.isFrozen(primary), true);
    // Cleanup-failure wrapper must retain a frozen primary by identity without
    // annotating/mutating it. Native close rejection itself is covered above.
    const failure = new PackageZipCleanupFailure(primary);
    assert.strictEqual(failure.primary, primary); assert.equal(failure.code, "CREATIVE_PACKAGE_CLEANUP_INCOMPLETE");
  });
});
