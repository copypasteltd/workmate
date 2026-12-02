import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter, getEventListeners } from "node:events";
import { PassThrough, Readable } from "node:stream";
import type { Entry, ZipFile } from "yauzl";
import { withOwnedPackageZip, PackageZipCleanupFailure, type OwnedPackageZip } from "../src/creative-package-zip.js";
import { Problem } from "../src/lib.js";

// Helper units only: no real ZIP, filesystem deletion, routes, auth, DB or runtime.
// Every wait has a node:test deadline; gates are explicit events, never sleeps.
const bounded = { timeout: 2000 };
function deferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  const promise = new Promise<T>(yes => { resolve = yes; });
  return { promise, resolve };
}
function observe<T>(promise: Promise<T>) {
  let settled = false;
  const result = promise.then(
    value => { settled = true; return { ok: true as const, value }; },
    error => { settled = true; return { ok: false as const, error: error as unknown }; },
  );
  return { result, get settled() { return settled; } };
}
async function rejected<T>(observed: ReturnType<typeof observe<T>>) {
  const result = await observed.result;
  assert.equal(result.ok, false, "must reject, not silently return a value");
  if (result.ok) throw new Error("unexpected success");
  return result.error;
}
// An event-loop checkpoint lets already queued reactions run; it is not a timing delay.
const checkpoint = () => new Promise<void>(resolve => setImmediate(resolve));
function invalid(error: unknown, stage: string) {
  assert.ok(error instanceof Problem);
  assert.equal(error.status, 422);
  assert.equal(error.code, "CREATIVE_PACKAGE_INVALID");
  assert.deepEqual(error.details, { stage });
}

type OpenCallback = (error: Error | null, stream?: Readable) => void;
class FakeZip extends EventEmitter {
  readonly autoClose = false;
  isOpen = true;
  readCalls = 0;
  closeCalls = 0;
  readonly readRequested = deferred<void>();
  readonly openRequested = deferred<void>();
  readonly closeRequested = deferred<void>();
  readonly closed = deferred<void>();
  onRead: () => void = () => {};
  onCloseRequest: () => void = () => {};
  private opening?: OpenCallback;
  constructor(readonly entryCount = 0, readonly holdClose = false, readonly log: string[] = []) { super(); }
  readEntry() {
    this.readCalls++; this.log.push("read"); this.readRequested.resolve(); this.onRead();
  }
  openReadStream(_entry: Entry, callback: OpenCallback) {
    assert.equal(this.opening, undefined, "fixture allows one pending open at a time");
    this.opening = callback; this.log.push("open"); this.openRequested.resolve();
  }
  completeOpen(stream?: Readable, error: Error | null = null) {
    const callback = this.opening; assert.ok(callback, "open callback must have been requested");
    this.opening = undefined; this.log.push("open-callback"); callback(error, stream);
  }
  close() {
    this.closeCalls++; this.log.push("zip-close-request"); this.closeRequested.resolve();
    assert.equal(this.closeCalls, 1, "owner closes an acquired ZIP exactly once");
    this.onCloseRequest();
    if (!this.holdClose) queueMicrotask(() => this.completeClose());
  }
  completeClose() {
    assert.equal(this.autoClose, false);
    assert.equal(this.isOpen, true);
    this.isOpen = false; this.log.push("zip-close-complete");
    // Simulates fd completion, NOT merely the call to close().
    this.emit("close"); this.closed.resolve();
  }
}
function acquire(zip: FakeZip): Promise<ZipFile> {
  assert.equal(zip.autoClose, false);
  // Structural cast only at the fixture boundary: fake implements the precise
  // EventEmitter/readEntry/openReadStream/close/entryCount surface this helper uses.
  // It cannot establish yauzl parser correctness, ZIP validity or real fd release.
  return Promise.resolve(zip as unknown as ZipFile);
}
function entry(fileName: string): Entry {
  // Helper passes entries through without inspecting metadata; not a real ZIP entry.
  return { fileName } as Entry;
}
function slowInput(log: string[]) {
  const destroyStarted = deferred<void>(), releaseDestroy = deferred<void>(), closed = deferred<void>();
  const stream = new Readable({
    read() {},
    destroy(error, callback) {
      log.push("input-destroy-start"); destroyStarted.resolve();
      void releaseDestroy.promise.then(() => { log.push("input-destroy-callback"); callback(error); });
    },
  });
  stream.once("close", () => { log.push("input-close-complete"); closed.resolve(); });
  return { stream, destroyStarted, releaseDestroy, closed };
}
function disposed(zip: FakeZip, signal: AbortSignal, abortBaseline = 0) {
  for (const name of ["entry", "end", "close", "error"]) assert.equal(zip.listenerCount(name), 0, name);
  assert.equal(getEventListeners(signal, "abort").length, abortBaseline);
}

describe("213 owned ZIP helper lifecycle (no integration/auth claims)", { concurrency: false }, () => {
  test("already-aborted signal never calls acquire or visit, preserving exact reason", bounded, async () => {
    const controller = new AbortController(), reason = new Problem(499, "CREATIVE_PACKAGE_INTERRUPTED", "cancelled");
    controller.abort(reason);
    let acquires = 0, visits = 0;
    const result = observe(withOwnedPackageZip(controller.signal, async () => {
      acquires++; return acquire(new FakeZip());
    }, async () => { visits++; }));
    assert.strictEqual(await rejected(result), reason);
    assert.equal(acquires, 0); assert.equal(visits, 0);
    assert.equal(getEventListeners(controller.signal, "abort").length, 0);
  });

  test("abort during acquire still owns the eventual ZIP and waits for close completion", bounded, async () => {
    const controller = new AbortController(), reason = new Error("cancel acquisition"), zip = new FakeZip(0, true);
    const acquired = deferred<ZipFile>(), acquiring = deferred<void>();
    let visits = 0, acquires = 0;
    const owner = observe(withOwnedPackageZip(controller.signal, () => {
      acquires++; acquiring.resolve(); return acquired.promise;
    }, async () => { visits++; }));
    await acquiring.promise; controller.abort(reason);
    await checkpoint(); assert.equal(owner.settled, false, "acquisition must first join");
    acquired.resolve(await acquire(zip));
    await zip.closeRequested.promise; await checkpoint();
    assert.equal(owner.settled, false, "close() request is not fd completion");
    zip.completeClose();
    assert.strictEqual(await rejected(owner), reason);
    assert.equal(acquires, 1); assert.equal(visits, 0); assert.equal(zip.closeCalls, 1);
    disposed(zip, controller.signal);
  });

  test("pending next rejects with the original abort reason, not an archive wrapper", bounded, async () => {
    const controller = new AbortController(), zip = new FakeZip(1, true);
    const reason = { code: "REQUEST_CANCELLED", marker: Symbol("reason identity") };
    let owned!: OwnedPackageZip;
    const owner = observe(withOwnedPackageZip(controller.signal, () => acquire(zip), async value => {
      owned = value; return value.next();
    }));
    await zip.readRequested.promise; controller.abort(reason);
    await checkpoint();
    assert.equal(owner.settled, false, "pending physical metadata read must join before owner exits");
    assert.equal(zip.closeCalls, 0, "do not close fd while a metadata read is outstanding");
    zip.emit("end");
    await zip.closeRequested.promise; zip.completeClose();
    assert.strictEqual(await rejected(owner), reason);
    assert.equal(owned.signal.aborted, true); assert.strictEqual(owned.signal.reason, reason);
    assert.equal(zip.readCalls, 1); assert.equal(zip.closeCalls, 1); assert.equal(zip.isOpen, false);
    disposed(zip, controller.signal);
  });

  test("unexpected live close terminates a pending next instead of hanging", bounded, async () => {
    const controller = new AbortController(), zip = new FakeZip(1);
    const owner = observe(withOwnedPackageZip(controller.signal, () => acquire(zip), value => value.next()));
    await zip.readRequested.promise; zip.completeClose();
    invalid(await rejected(owner), "unexpected_close");
    assert.equal(zip.closeCalls, 0, "already closed ZIP must not be closed twice");
    disposed(zip, controller.signal);
  });

  test("normal end returns visit result only after explicit ZIP close event", bounded, async () => {
    const controller = new AbortController(), zip = new FakeZip(0, true), expected = { complete: true };
    zip.onRead = () => queueMicrotask(() => zip.emit("end"));
    const owner = observe(withOwnedPackageZip(controller.signal, () => acquire(zip), async value => {
      assert.equal(value.entryCount, 0);
      assert.equal(await value.next(), undefined);
      assert.equal(await value.next(), undefined);
      assert.equal(value.signal.aborted, false);
      return expected;
    }));
    await zip.closeRequested.promise; await checkpoint();
    assert.equal(owner.settled, false); assert.equal(zip.isOpen, true); assert.equal(zip.readCalls, 1);
    zip.completeClose();
    const outcome = await owner.result; assert.equal(outcome.ok, true);
    if (outcome.ok) assert.strictEqual(outcome.value, expected);
    disposed(zip, controller.signal);
  });

  test("normal entry iteration preserves order, real stream bytes, and exact readEntry count", bounded, async () => {
    const controller = new AbortController(), zip = new FakeZip(2), entries = [entry("first.json"), entry("second.bin")];
    const visitOrder: string[] = [];
    zip.onRead = () => {
      const current = entries[zip.readCalls - 1];
      queueMicrotask(() => current ? zip.emit("entry", current) : zip.emit("end"));
    };
    const originalOpen = zip.openReadStream.bind(zip);
    zip.openReadStream = (current, callback) => {
      originalOpen(current, callback);
      const stream = new PassThrough();
      queueMicrotask(() => { zip.completeOpen(stream); stream.end(Buffer.from(current.fileName)); });
    };
    const names = await withOwnedPackageZip(controller.signal, () => acquire(zip), async value => {
      assert.equal(value.entryCount, 2);
      for (;;) {
        const current = await value.next(); if (!current) break;
        visitOrder.push(current.fileName);
        const stream = await value.openReadStream(current), chunks: Buffer[] = [];
        for await (const chunk of stream) chunks.push(Buffer.from(chunk));
        assert.equal(Buffer.concat(chunks).toString(), current.fileName);
        assert.equal(stream.closed, true);
      }
      assert.equal(await value.next(), undefined);
      return visitOrder;
    });
    assert.deepEqual(names, ["first.json", "second.bin"]);
    assert.equal(zip.readCalls, 3, "one read per entry plus end; no speculative extra read");
    assert.equal(zip.closeCalls, 1); assert.equal(zip.isOpen, false); disposed(zip, controller.signal);
  });

  test("late open callback after abort joins opening, slow stream close and ZIP fd completion", bounded, async () => {
    const controller = new AbortController(), log: string[] = [], zip = new FakeZip(1, true, log);
    const input = slowInput(log), leaveVisit = deferred<void>(), reason = new Error("abort before open callback");
    let opening!: ReturnType<typeof observe<Readable>>;
    const owner = observe(withOwnedPackageZip(controller.signal, () => acquire(zip), async value => {
      opening = observe(value.openReadStream(entry("late.bin")));
      await leaveVisit.promise; return "must not escape";
    }));
    await zip.openRequested.promise; controller.abort(reason); leaveVisit.resolve();
    await checkpoint();
    assert.equal(owner.settled, false); assert.equal(opening.settled, false); assert.equal(zip.closeCalls, 0);
    zip.completeOpen(input.stream);
    await input.destroyStarted.promise;
    assert.strictEqual(await rejected(opening), reason);
    await checkpoint(); assert.equal(owner.settled, false); assert.equal(input.stream.closed, false);
    assert.equal(zip.closeCalls, 0, "late stream must drain before ZIP close");
    input.releaseDestroy.resolve(); await input.closed.promise; await zip.closeRequested.promise;
    await checkpoint(); assert.equal(owner.settled, false, "owner still joins fd close");
    zip.completeClose(); assert.strictEqual(await rejected(owner), reason);
    assert.equal(input.stream.closed, true);
    assert.ok(log.indexOf("input-close-complete") < log.indexOf("zip-close-request"));
    assert.equal(input.stream.listenerCount("error"), 0); disposed(zip, controller.signal);
  });

  test("slow input destroy callback and close precede owner rejection / directory-cleanup eligibility", bounded, async () => {
    const controller = new AbortController(), log: string[] = [], zip = new FakeZip(1, true, log);
    const input = slowInput(log), reading = deferred<void>(), reason = new Error("cancel input");
    let cleanupEligible = false;
    const operation = withOwnedPackageZip(controller.signal, () => acquire(zip), async value => {
      await value.openReadStream(entry("slow.bin")); reading.resolve(); return value.next();
    });
    // Model the caller's cleanup boundary without deleting or creating any directory.
    const owner = observe(operation.then(
      value => { cleanupEligible = true; return value; },
      error => { log.push("owner-rejected"); cleanupEligible = true; throw error; },
    ));
    await zip.openRequested.promise; zip.completeOpen(input.stream); await reading.promise;
    controller.abort(reason); await input.destroyStarted.promise; await checkpoint();
    assert.equal(owner.settled, false); assert.equal(cleanupEligible, false); assert.equal(input.stream.closed, false);
    assert.equal(zip.closeCalls, 0);
    zip.emit("end"); // Complete the outstanding physical metadata read after cancellation.
    input.releaseDestroy.resolve(); await input.closed.promise; await zip.closeRequested.promise;
    await checkpoint(); assert.equal(owner.settled, false); assert.equal(cleanupEligible, false);
    zip.completeClose(); assert.strictEqual(await rejected(owner), reason);
    assert.equal(cleanupEligible, true);
    assert.deepEqual(log.filter(item => item.startsWith("input-") || item.startsWith("zip-close-") || item === "owner-rejected"),
      ["input-destroy-start", "input-destroy-callback", "input-close-complete", "zip-close-request", "zip-close-complete", "owner-rejected"]);
    disposed(zip, controller.signal);
  });

  test("metadata Problem identity survives later ZIP cleanup errors", bounded, async () => {
    const controller = new AbortController(), zip = new FakeZip();
    const reason = new Problem(413, "CREATIVE_PACKAGE_METADATA_LIMIT", "metadata rejected", { limit: 12 });
    zip.onCloseRequest = () => zip.emit("error", new Error("secondary close failure"));
    const owner = observe(withOwnedPackageZip(controller.signal, () => acquire(zip), async () => { throw reason; }));
    assert.strictEqual(await rejected(owner), reason);
    await zip.closed.promise; assert.equal(zip.closeCalls, 1); disposed(zip, controller.signal);
  });

  for (const first of ["cancel", "zip-error"] as const) {
    test(`${first} wins cancel-vs-ZIP-error race without overwriting primary reason`, bounded, async () => {
      const controller = new AbortController(), zip = new FakeZip(1), cancel = new Error("caller cancelled");
      let owned!: OwnedPackageZip;
      const owner = observe(withOwnedPackageZip(controller.signal, () => acquire(zip), async value => {
        owned = value; return value.next();
      }));
      await zip.readRequested.promise;
      let expected: unknown;
      if (first === "cancel") {
        controller.abort(cancel); expected = cancel; zip.emit("error", new Error("secondary ZIP error"));
      } else {
        zip.emit("error", new Error("first ZIP error")); expected = owned.signal.reason;
        invalid(expected, "zip_error"); controller.abort(cancel);
      }
      assert.strictEqual(await rejected(owner), expected); assert.strictEqual(owned.signal.reason, expected);
      assert.equal(zip.closeCalls, 1); disposed(zip, controller.signal);
    });
  }

  test("late stream / ZIP errors while draining are handled, then ownership listeners dispose", bounded, async () => {
    const controller = new AbortController(), zip = new FakeZip(1), input = slowInput([]), reading = deferred<void>();
    const reason = new Error("primary cancellation");
    const owner = observe(withOwnedPackageZip(controller.signal, () => acquire(zip), async value => {
      await value.openReadStream(entry("late-error.bin")); reading.resolve(); return value.next();
    }));
    await zip.openRequested.promise; zip.completeOpen(input.stream); await reading.promise;
    controller.abort(reason); await input.destroyStarted.promise;
    // No fixture error handler masks a missing owner handler: unhandled EventEmitter errors throw.
    assert.doesNotThrow(() => input.stream.emit("error", new Error("late stream error")));
    assert.doesNotThrow(() => zip.emit("error", new Error("late ZIP error")));
    input.releaseDestroy.resolve(); assert.strictEqual(await rejected(owner), reason);
    assert.equal(input.stream.closed, true); assert.equal(input.stream.listenerCount("error"), 0);
    disposed(zip, controller.signal);
  });

  test("dispose preserves caller listeners and removes the owner's AbortSignal listener", bounded, async () => {
    const controller = new AbortController(), zip = new FakeZip();
    let callerAbort = 0;
    const onAbort = () => { callerAbort++; }, onEntry = () => {}, onEnd = () => {}, onClose = () => {}, onError = () => {};
    controller.signal.addEventListener("abort", onAbort);
    zip.on("entry", onEntry); zip.on("end", onEnd); zip.on("close", onClose); zip.on("error", onError);
    zip.onRead = () => queueMicrotask(() => zip.emit("end"));
    assert.equal(await withOwnedPackageZip(controller.signal, () => acquire(zip), async value => { await value.next(); return 7; }), 7);
    assert.deepEqual(zip.listeners("entry"), [onEntry]); assert.deepEqual(zip.listeners("end"), [onEnd]);
    assert.deepEqual(zip.listeners("close"), [onClose]); assert.deepEqual(zip.listeners("error"), [onError]);
    assert.deepEqual(getEventListeners(controller.signal, "abort"), [onAbort]);
    controller.abort(new Error("after owner completion"));
    assert.equal(callerAbort, 1); assert.equal(zip.closeCalls, 1);
    controller.signal.removeEventListener("abort", onAbort); zip.removeAllListeners();
  });

  test("an unconfirmed native-close failure retains its first primary and is never ordinary completion", bounded, async () => {
    const zip = new FakeZip(0, true), primary = Object.freeze(new Error("primary"));
    zip.onCloseRequest = () => zip.emit("error", new Error("close failed without confirmation"));
    const owner = observe(withOwnedPackageZip(new AbortController().signal, () => acquire(zip), async () => { throw primary; }));
    const error = await rejected(owner);
    assert.ok(error instanceof PackageZipCleanupFailure);
    assert.strictEqual(error.primary, primary); assert.equal(zip.isOpen, true);
    assert.equal(error.code, "CREATIVE_PACKAGE_CLEANUP_INCOMPLETE");
    zip.completeClose();
  });

  test("the explicit native close barrier remains authoritative when ZIP suppresses its close event", bounded, async () => {
    const zip = new FakeZip(0, true), native = deferred<void>(), invoked = deferred<void>(), expected = { done: true };
    const owner = observe(withOwnedPackageZip(new AbortController().signal, () => acquire(zip), async () => expected,
      () => { invoked.resolve(); return native.promise; }));
    await invoked.promise; await checkpoint(); assert.equal(owner.settled, false);
    native.resolve(); const result = await owner.result; assert.ok(result.ok);
    if (result.ok) assert.strictEqual(result.value, expected);
    assert.equal(zip.closeCalls, 1);
  });

  test("late captured owner methods cannot start IO after the owner returns", bounded, async () => {
    const zip = new FakeZip(); let captured!: OwnedPackageZip;
    await withOwnedPackageZip(new AbortController().signal, () => acquire(zip), async owned => { captured = owned; });
    assert.throws(() => captured.next(), error => { invalid(error, "entry_order"); return true; });
    assert.throws(() => captured.openReadStream(entry("late")), error => { invalid(error, "entry_order"); return true; });
    assert.equal(zip.readCalls, 0); assert.equal(zip.closeCalls, 1);
  });
});
