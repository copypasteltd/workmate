import { describe, test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import {
  createPackageOperation,
  createPackagePreviewReuse,
  type PackagePreview,
  type PackagePreviewScope,
} from "../src/creative-package-operation.js";
import { Problem } from "../src/lib.js";

// Security hard bounds, deliberately not imported from implementation constants:
// no export may outlive 180000ms or retain over 20 pages / 100MiB of previews.
const OPERATION_MS = 180000;
const MAX_PAGES = 20;
const MAX_PREVIEW_BYTES = 100 * 1024 ** 2;
const IDENTITY = "live-dependency-snapshot-1";
const scope = (): PackagePreviewScope => ({
  actor: "actor-a", tenant: "tenant-a", project: "project-a", creative: "creative-a", version: 7,
});
const page = (name = "preview.png", value = "private-preview"): PackagePreview => ({ name, bytes: Buffer.from(value) });

function problem(status: number, code: string) {
  return (error: unknown) => {
    assert.ok(error instanceof Problem, "must reject with the public structured problem");
    assert.equal(error.status, status);
    assert.equal(error.code, code);
    return true;
  };
}
const conflict = () => problem(409, "VERSION_CONFLICT");
const interrupted = () => problem(499, "CREATIVE_PACKAGE_INTERRUPTED");
const timedOut = () => problem(504, "CREATIVE_PACKAGE_TIMEOUT");

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

function manualOperation(t: TestContext, disconnected = new AbortController()) {
  const deadline = new AbortController();
  const timeout = t.mock.method(AbortSignal, "timeout", (milliseconds: number) => {
    assert.equal(milliseconds, OPERATION_MS, "keep the native timeout at the hard 180s budget");
    return deadline.signal;
  });
  const operation = createPackageOperation(disconnected.signal);
  assert.equal(timeout.mock.callCount(), 1);
  return { operation, deadline, disconnected };
}

// Only pure helper units: scopes below model values obtained by fresh live validation.
// These tests do NOT stub routes/auth, nor prove membership/revocation authorization.
describe("213 request-local creative package obligations", { concurrency: false }, () => {
  test("every legal page count generates exactly once across first and post-validation takes, with private immutable snapshots", async () => {
    // Exhaust the finite valid count domain; vary binary bytes and page sizes too.
    for (let count = 1; count <= MAX_PAGES; count++) {
      const live = scope(), reuse = createPackagePreviewReuse(live);
      const input: PackagePreview[] = Array.from({ length: count }, (_, index) => ({
        name: `page-${index}.png`,
        bytes: Buffer.from(Array.from({ length: index + count }, (_, n) => (n * 31 + count + index) % 256)),
      }));
      const expected: PackagePreview[] = input.map(p => ({ name: p.name, bytes: Buffer.from(p.bytes) }));
      let generates = 0;
      const generate = async () => { generates++; return input; };
      const first = await reuse.take({ ...live }, IDENTITY, generate);
      assert.deepEqual(first, expected);
      assert.equal(generates, 1);
      for (let index = 0; index < count; index++) {
        assert.notStrictEqual(first[index]!.bytes, input[index]!.bytes);
        input[index]!.bytes.fill(0xff);
        input[index]!.name = `mutated-input-${index}`;
        first[index]!.bytes.fill(0);
        first[index]!.name = `mutated-first-${index}`;
      }
      input.reverse(); input.push(page("injected-input.png"));
      first.reverse(); first.push(page("injected-first.png"));
      const post = await reuse.take({ ...live }, IDENTITY, generate);
      assert.deepEqual(post, expected, `input and first-return mutation must not taint ${count} retained pages`);
      assert.equal(generates, 1, "post-validation take must not rerender");
      await assert.rejects(reuse.take({ ...live }, IDENTITY, generate), conflict());
      assert.equal(generates, 1, "a third take must not regenerate a consumed preview");
      reuse.clear();
    }
  });

  for (const field of ["actor", "tenant", "project", "creative", "version"] as const) {
    test(`fresh live scope must reject a changed ${field} before generation and before retained delivery`, async () => {
      const live = scope();
      const changed: PackagePreviewScope = { ...live, [field]: field === "version" ? live.version + 1 : `${live[field]}-other` };
      let generates = 0;
      const generate = async () => { generates++; return [page()]; };
      const empty = createPackagePreviewReuse(live);
      await assert.rejects(empty.take(changed, IDENTITY, generate), conflict());
      assert.equal(generates, 0, "mismatched live scope must not call the generator");
      const ready = createPackagePreviewReuse(live);
      await ready.take({ ...live }, IDENTITY, generate);
      await assert.rejects(ready.take(changed, IDENTITY, generate), conflict());
      assert.equal(generates, 1, "mismatched live scope must not return or regenerate retained content");
      empty.clear(); ready.clear();
    });
  }

  test("the request scope is captured by value rather than a mutable caller-owned object", async () => {
    const original = scope(), live = { ...original }, reuse = createPackagePreviewReuse(original);
    original.actor = "changed-after-construction"; original.version++;
    const first = await reuse.take(live, IDENTITY, async () => [page()]);
    assert.equal(first.length, 1);
    await assert.rejects(reuse.take(original, IDENTITY, async () => { assert.fail("must not rerender"); }), conflict());
    reuse.clear();
  });

  test("changed live dependency identity cannot reuse a preview even when scope is unchanged", async () => {
    const live = scope(), reuse = createPackagePreviewReuse(live);
    let generates = 0;
    const generate = async () => { generates++; return [page()]; };
    await reuse.take({ ...live }, IDENTITY, generate);
    await assert.rejects(reuse.take({ ...live }, "live-dependency-snapshot-2", generate), conflict());
    assert.equal(generates, 1);
    reuse.clear();
  });

  test("clear is terminal and idempotent for empty, ready and consumed request state", async () => {
    for (const priorTakes of [0, 1, 2]) {
      const live = scope(), reuse = createPackagePreviewReuse(live);
      let generates = 0;
      const generate = async () => { generates++; return [page()]; };
      for (let i = 0; i < priorTakes; i++) await reuse.take({ ...live }, IDENTITY, generate);
      const before = generates;
      reuse.clear(); reuse.clear();
      await assert.rejects(reuse.take({ ...live }, IDENTITY, generate), conflict());
      assert.equal(generates, before, "clear must not permit a new generator call");
    }
  });

  test("a concurrent take is rejected while building without a second generation or corruption of the first", async () => {
    const live = scope(), reuse = createPackagePreviewReuse(live), pending = deferred<PackagePreview[]>();
    let generates = 0;
    const generate = () => { generates++; return pending.promise; };
    const first = reuse.take({ ...live }, IDENTITY, generate);
    assert.equal(generates, 1);
    await assert.rejects(reuse.take({ ...live }, IDENTITY, generate), conflict());
    assert.equal(generates, 1);
    pending.resolve([page()]);
    assert.deepEqual(await first, [page()]);
    assert.deepEqual(await reuse.take({ ...live }, IDENTITY, generate), [page()]);
    assert.equal(generates, 1);
    reuse.clear();
  });

  test("clear while awaiting generation prevents late delivery and forbids resurrection", async () => {
    const live = scope(), reuse = createPackagePreviewReuse(live), pending = deferred<PackagePreview[]>();
    let generates = 0;
    const generate = () => { generates++; return pending.promise; };
    const first = reuse.take({ ...live }, IDENTITY, generate);
    reuse.clear();
    await assert.rejects(reuse.take({ ...live }, IDENTITY, generate), conflict());
    const lateRejection = assert.rejects(first, conflict());
    pending.resolve([page()]);
    await lateRejection;
    await assert.rejects(reuse.take({ ...live }, IDENTITY, generate), conflict());
    assert.equal(generates, 1);
  });

  test("generator rejection preserves the original error and permanently invalidates that request", async () => {
    const live = scope(), reuse = createPackagePreviewReuse(live), original = new Error("renderer failed");
    let generates = 0;
    const generate = async (): Promise<PackagePreview[]> => { generates++; throw original; };
    await assert.rejects(reuse.take({ ...live }, IDENTITY, generate), error => error === original);
    await assert.rejects(reuse.take({ ...live }, IDENTITY, generate), conflict());
    assert.equal(generates, 1);
  });

  test("separate requests with identical scope and identity never share generation, content, consumption or clear state", async () => {
    const live = scope(), a = createPackagePreviewReuse(live), b = createPackagePreviewReuse(live);
    let callsA = 0, callsB = 0;
    const generateA = async () => { callsA++; return [page("same.png", "request-a")]; };
    const generateB = async () => { callsB++; return [page("same.png", "request-b")]; };
    const [firstA, firstB] = await Promise.all([a.take({ ...live }, IDENTITY, generateA), b.take({ ...live }, IDENTITY, generateB)]);
    assert.equal(firstA[0]!.bytes.toString(), "request-a");
    assert.equal(firstB[0]!.bytes.toString(), "request-b");
    a.clear(); firstA[0]!.bytes.fill(0); firstB[0]!.bytes.fill(0);
    assert.deepEqual(await b.take({ ...live }, IDENTITY, generateB), [page("same.png", "request-b")]);
    await assert.rejects(a.take({ ...live }, IDENTITY, generateA), conflict());
    assert.deepEqual([callsA, callsB], [1, 1]);
    b.clear();
  });

  for (const invalid of [
    { label: "zero pages", pages: () => [] },
    { label: "21 pages", pages: () => Array.from({ length: MAX_PAGES + 1 }, (_, i) => page(`page-${i}.png`)) },
    { label: "duplicate names", pages: () => [page("same.png", "a"), page("same.png", "b")] },
  ]) {
    test(`invalid preview set (${invalid.label}) is rejected and cannot be retried into reuse`, async () => {
      const live = scope(), reuse = createPackagePreviewReuse(live);
      let generates = 0;
      const generate = async () => { generates++; return invalid.pages(); };
      await assert.rejects(reuse.take(live, IDENTITY, generate), problem(422, "CREATIVE_PACKAGE_INVALID"));
      await assert.rejects(reuse.take(live, IDENTITY, async () => { generates++; return [page()]; }), conflict());
      assert.equal(generates, 1);
    });
  }

  test("aggregate preview bytes accept the exact 100MiB hard boundary without widening the page bound", async () => {
    const live = scope(), reuse = createPackagePreviewReuse(live);
    // Shared input backing keeps the fixture small; retained/returned pages must still be real copies.
    const chunk = Buffer.alloc(MAX_PREVIEW_BYTES / MAX_PAGES, 0x5a);
    const input = Array.from({ length: MAX_PAGES }, (_, i) => ({ name: `page-${i}.png`, bytes: chunk }));
    try {
      const result = await reuse.take(live, IDENTITY, async () => input);
      assert.equal(result.length, MAX_PAGES);
      assert.equal(result.reduce((sum, p) => sum + p.bytes.length, 0), MAX_PREVIEW_BYTES);
      assert.notStrictEqual(result[0]!.bytes, chunk);
      assert.notStrictEqual(result[0]!.bytes, result[1]!.bytes);
      assert.equal(result.at(-1)!.bytes.at(-1), 0x5a);
    } finally { reuse.clear(); }
  });

  test("100MiB plus one aggregate byte is rejected even though each of 20 pages is individually smaller", async () => {
    const live = scope(), reuse = createPackagePreviewReuse(live);
    const size = MAX_PREVIEW_BYTES / MAX_PAGES, chunk = Buffer.alloc(size + 1, 0x5a);
    const input = Array.from({ length: MAX_PAGES }, (_, i) => ({
      name: `page-${i}.png`, bytes: i === MAX_PAGES - 1 ? chunk : chunk.subarray(0, size),
    }));
    assert.equal(input.reduce((sum, p) => sum + p.bytes.length, 0), MAX_PREVIEW_BYTES + 1);
    let generates = 0;
    await assert.rejects(reuse.take(live, IDENTITY, async () => { generates++; return input; }), problem(413, "CREATIVE_PACKAGE_TOO_LARGE"));
    await assert.rejects(reuse.take(live, IDENTITY, async () => { generates++; return [page()]; }), conflict());
    assert.equal(generates, 1);
  });

  test("an already disconnected request invokes no preview generator and is not a timeout by reason name", async t => {
    const disconnected = new AbortController();
    disconnected.abort(new DOMException("client disconnected", "TimeoutError"));
    const { operation } = manualOperation(t, disconnected);
    const live = scope(), reuse = createPackagePreviewReuse(live);
    let generates = 0;
    await assert.rejects(reuse.take(live, IDENTITY, async () => { generates++; return [page()]; }, operation), interrupted());
    assert.equal(generates, 0);
    assert.equal(operation.signal.reason, disconnected.signal.reason);
    reuse.clear();
  });

  test("disconnect while generation awaits suppresses late content and clears all future reuse", async t => {
    const { operation, disconnected } = manualOperation(t);
    const live = scope(), reuse = createPackagePreviewReuse(live), pending = deferred<PackagePreview[]>();
    let generates = 0;
    const generate = () => { generates++; return pending.promise; };
    const first = reuse.take(live, IDENTITY, generate, operation);
    const rejection = assert.rejects(first, interrupted());
    disconnected.abort(new Error("client left")); pending.resolve([page()]);
    await rejection;
    await assert.rejects(reuse.take(live, IDENTITY, generate), conflict());
    assert.equal(generates, 1);
  });

  test("a cached post-validation take still checks the current operation and cannot deliver after disconnect", async t => {
    const { operation, disconnected } = manualOperation(t);
    const live = scope(), reuse = createPackagePreviewReuse(live);
    let generates = 0;
    const generate = async () => { generates++; return [page()]; };
    await reuse.take(live, IDENTITY, generate, operation);
    disconnected.abort();
    await assert.rejects(reuse.take({ ...live }, IDENTITY, generate, operation), interrupted());
    assert.equal(generates, 1);
    reuse.clear();
  });

  test("synchronous CPU budget is allowed at 179999ms and rejected exactly at 180000ms before native timers fire", t => {
    const start = 1000000; let now = start;
    t.mock.method(Date, "now", () => now);
    const { operation, deadline } = manualOperation(t);
    now = start + OPERATION_MS - 1;
    assert.doesNotThrow(() => operation.check());
    assert.equal(deadline.signal.aborted, false);
    now++;
    assert.equal(operation.signal.aborted, false, "this boundary must be enforced without a timer turn");
    assert.throws(() => operation.check(), timedOut());
    assert.throws(() => operation.rethrow(new Error("late renderer error")), timedOut());
  });

  test("synchronous generator work crossing the CPU deadline cannot publish or retain its completed preview", async t => {
    const start = 1000000; let now = start;
    t.mock.method(Date, "now", () => now);
    const { operation } = manualOperation(t);
    const live = scope(), reuse = createPackagePreviewReuse(live);
    let generates = 0;
    await assert.rejects(reuse.take(live, IDENTITY, async () => {
      generates++; now = start + OPERATION_MS; return [page()];
    }, operation), timedOut());
    await assert.rejects(reuse.take(live, IDENTITY, async () => { generates++; return [page()]; }), conflict());
    assert.equal(generates, 1);
  });

  for (const winner of ["deadline", "disconnect"] as const) {
    test(`first ${winner} remains authoritative after both signals abort (504 deadline versus 499 disconnect)`, t => {
      const { operation, deadline, disconnected } = manualOperation(t);
      const timeoutReason = new DOMException("budget expired", "TimeoutError"), disconnectReason = new Error("connection closed");
      if (winner === "deadline") { deadline.abort(timeoutReason); disconnected.abort(disconnectReason); }
      else { disconnected.abort(disconnectReason); deadline.abort(timeoutReason); }
      assert.strictEqual(operation.signal.reason, winner === "deadline" ? timeoutReason : disconnectReason);
      const expected = winner === "deadline" ? timedOut() : interrupted();
      assert.throws(() => operation.check(), expected);
      assert.throws(() => operation.rethrow(new Error("renderer wrapper")), expected);
    });
  }

  test("native deadline signal expiry while awaiting generation suppresses delivery without sleeping 180 seconds", async t => {
    const { operation, deadline } = manualOperation(t);
    const live = scope(), reuse = createPackagePreviewReuse(live), pending = deferred<PackagePreview[]>();
    let generates = 0;
    const generate = () => { generates++; return pending.promise; };
    const first = reuse.take(live, IDENTITY, generate, operation);
    const rejection = assert.rejects(first, timedOut());
    deadline.abort(new DOMException("budget expired", "TimeoutError")); pending.resolve([page()]);
    await rejection;
    await assert.rejects(reuse.take(live, IDENTITY, generate), conflict());
    assert.equal(generates, 1);
  });

  test("rethrow preserves original errors including DOMException/name-only TimeoutError when the operation is live", t => {
    const { operation } = manualOperation(t);
    const originals: unknown[] = [
      new Error("original failure"),
      new DOMException("foreign timeout is not this operation deadline", "TimeoutError"),
      new DOMException("foreign abort is not client disconnect", "AbortError"),
      Object.assign(new Error("name-only impostor"), { name: "TimeoutError" }),
      { name: "TimeoutError", message: "plain object" },
    ];
    for (const original of originals) {
      assert.throws(() => operation.rethrow(original), error => error === original, "must preserve exact thrown identity, not infer status from an error name");
    }
  });
});
