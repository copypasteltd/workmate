import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { nativeHash, nativeOutcomeGate, nativeOutcomePending } from "../src/native-tool-outcomes.js";
import { boundary208 } from "./native-repair-seal-208-fixture.js";
import { secondRootFixture211 } from "./native-second-root-211-fixture.js";

// Scope: real LocalCodexSession pre-spawn validation, real checkpoint file I/O,
// real native-tool-outcomes reducer; explicit synthetic protocol frames/receipts.
// NOT native E2E, controller/backend integration, a kernel verification, or a
// startup_attempt counter test (attempt 1 is per task, not session sequence).
// Historical filename does not assert independent backend root-task eligibility.
// Same-session B may be the ordinary sequential child of A (scope169); this
// suite has no parent_id authority and proves only task-bound checkpoint/seal isolation.
// No tests/services/API/native binary/probes are executed to author this suite.

// A succeeded via a repaired chain: history is retained, not falsely discarded.
test("211 successful A keeps schema3 ready seal and consumed id without unresolved failed A", async () => {
  const f = await secondRootFixture211();
  try {
    const a = await f.successfulA(), saved = await f.checkpoint(), ledger = await f.ledger();
    assert.equal(saved.schema, 3); assert.equal(saved.phase, "ready"); assert.equal(saved.hasTurns, true);
    assert.equal(saved.taskId, f.bindingA.taskId); assert.equal(saved.threadId, f.threadId);
    assert.equal(saved.contractSha256, f.bindingA.contractSha256); assert.deepEqual(saved.completedSeal, a.sealA);
    assert.equal(saved.consumedContinuationId, a.consumedA.id);
    assert.equal(nativeOutcomeGate(ledger), "completed"); assert.deepEqual(nativeOutcomePending(ledger), []);
    const old = ledger.entries.find(e => e.binding.callId === a.callA)!;
    assert.equal(old.state, "failed"); assert.ok(old.resolvedBy, "resolved history must remain, not be erased");
    assert.equal(ledger.entries.find(e => e.ref === old.resolvedBy)?.state, "succeeded");
    assert.equal(a.sealA.ledgerSha256, nativeHash(JSON.stringify(ledger))); f.assertNoNative();
  } finally { await f.clean(); }
});

test("211 sequential task B passes clean A preflight, saves B snapshot and seals only B with stable close hash", async () => {
  const f = await secondRootFixture211();
  try {
    const s = await f.completedB(), saved = await f.checkpoint(), ledger = await f.ledger();
    assert.notEqual(f.bindingA.taskId, f.bindingB.taskId); assert.notEqual(f.bindingA.contractSha256, f.bindingB.contractSha256);
    assert.notEqual(s.callA, s.callB); assert.equal(s.sealA.threadId, s.sealB.threadId, "one thread may serve distinct sequential task bindings");
    assert.equal(f.bindingB.repairContinuation, undefined, "ordinary sequential B is not A repair continuation");
    assert.equal(saved.schema, 3); assert.equal(saved.phase, "ready"); assert.equal(saved.taskId, f.bindingB.taskId);
    assert.equal(saved.contractSha256, f.bindingB.contractSha256); assert.equal(saved.consumedContinuationId, undefined);
    assert.deepEqual(saved.completedSeal, s.sealB); assert.notDeepEqual(saved.completedSeal, s.sealA);
    assert.equal(s.sealB.taskId, f.bindingB.taskId); assert.equal(s.sealB.contractSha256, f.bindingB.contractSha256);
    assert.equal(s.sealB.ledgerSha256, nativeHash(JSON.stringify(ledger)));
    assert.deepEqual(ledger.entries.filter(e => e.binding.taskId === f.bindingA.taskId), s.ledgerA.entries,
      "starting B cannot clear A history or its resolved repairs");
    assert.equal(nativeOutcomePending(ledger).length, 1); assert.equal(nativeOutcomePending(ledger)[0].binding.taskId, f.bindingB.taskId);
    assert.equal(nativeOutcomePending(ledger)[0].code, "BROWSER_INPUT_INVALID");
    assert.equal(nativeOutcomePending(ledger)[0].effect, "not_performed"); f.assertNoNative();
  } finally { await f.clean(); }
});

test("211 B continuation durably consumes its own id before the final startup authorization", async () => {
  const f = await secondRootFixture211();
  try {
    const s = await f.completedB(), continuation = f.continuation(s.sealB); let observed = false;
    const p = f.preflight({ ...f.bindingB, repairContinuation: continuation }, async state => {
      const saved = await f.checkpoint(); observed = true;
      assert.equal(saved.taskId, f.bindingB.taskId); assert.equal(saved.consumedContinuationId, continuation.id);
      assert.deepEqual(saved.completedSeal, s.sealB); assert.equal(saved.phase, "ready"); assert.equal(state.child, undefined);
    });
    await assert.rejects(p.start(), error => error === boundary208);
    assert.equal(observed, true); assert.equal(p.authorizations(), 2); assert.equal(p.verifications(), 1);
    assert.equal((await f.checkpoint()).consumedContinuationId, continuation.id);
    assert.equal(nativeHash(JSON.stringify(await f.ledger())), s.sealB.ledgerSha256); f.assertNoNative();
  } finally { await f.clean(); }
});

test("211 A checkpoint, seal, grant and ledger cannot be presented as B continuation proof", async () => {
  const f = await secondRootFixture211();
  try {
    const s = await f.completedB();
    for (const variant of ["checkpointA", "sealA", "grantA", "ledgerA"] as const) {
      await f.putCheckpoint(s.checkpointB); await f.putLedger(s.ledgerB);
      const binding = { ...structuredClone(f.bindingB), repairContinuation: f.continuation(s.sealB) };
      if (variant === "checkpointA") await f.putCheckpoint(s.checkpointA);
      if (variant === "sealA") await f.putCheckpoint({ ...s.checkpointB, completedSeal: s.sealA });
      if (variant === "grantA") binding.grant = structuredClone(f.bindingA.grant);
      if (variant === "ledgerA") await f.putLedger(s.ledgerA);
      const before = await f.checkpoint(), beforeLedger = await f.ledger(), p = f.preflight(binding);
      await assert.rejects(p.start(), { code: variant === "grantA" ? "LOCAL_PERMISSION_VERSION_CONFLICT" : "LOCAL_REPAIR_CHECKPOINT_MISMATCH" }, variant);
      assert.equal(p.authorizations(), 1, variant); assert.equal(p.verifications(), 1, variant);
      assert.deepEqual(await f.checkpoint(), before, "rejected proof must not consume or rewrite checkpoint");
      assert.deepEqual(await f.ledger(), beforeLedger, "rejected proof must not clear or rewrite ledger"); f.assertNoNative();
    }
  } finally { await f.clean(); }
});

test("211 B unknown, coverage and storageFault fail closed even with a matching saved ledger digest", async () => {
  const f = await secondRootFixture211();
  try {
    const s = await f.completedB();
    for (const variant of ["unknown", "coverage", "storageFault"] as const) {
      await f.putCheckpoint(s.checkpointB); await f.putLedger(s.ledgerB);
      if (variant === "coverage") await f.port.change({ type: "coverage", taskId: f.bindingB.taskId!, turnId: s.b.turnId, code: "LOCAL_211_UNOBSERVED" });
      else if (variant === "unknown") {
        const begun = await f.port.change({ type: "begin", kind: "command", tool: "commandExecution", inputHash: nativeHash("211 unobserved receipt"),
          binding: f.outcomeBinding(f.bindingB, s.b.turnId) });
        await f.port.change({ type: "finish", ref: begun.entries.at(-1)!.ref, evidence: { state: "unknown", effect: "unknown",
          code: "LOCAL_TOOL_OUTCOME_UNKNOWN", repairable: false, partial: true } });
      } else { const ledger = await f.ledger(); ledger.storageFault = true; await f.putLedger(ledger); }
      const ledger = await f.ledger(); assert.equal(nativeOutcomeGate(ledger), "unknown");
      // Deliberately tamper the on-disk seal to match the faulted ledger. This is
      // NOT a genuinely minted seal: it isolates semantic checks from hash checks.
      const tamperedSeal = { ...s.sealB, ledgerSha256: nativeHash(JSON.stringify(ledger)) };
      const tampered = { ...s.checkpointB, completedSeal: tamperedSeal }; await f.putCheckpoint(tampered);
      const p = f.preflight({ ...f.bindingB, repairContinuation: f.continuation(tamperedSeal) });
      await assert.rejects(p.start(), { code: "LOCAL_REPAIR_CHECKPOINT_MISMATCH" }, variant);
      assert.equal(p.authorizations(), 1); assert.equal((await f.checkpoint()).consumedContinuationId, undefined);
      assert.deepEqual(await f.ledger(), ledger); f.assertNoNative();
    }
  } finally { await f.clean(); }
});

test("211 same B consumed id forbids duplicate or new-id continuation attempts", async () => {
  const f = await secondRootFixture211();
  try {
    const s = await f.completedB(), continuation = f.continuation(s.sealB);
    const first = f.preflight({ ...f.bindingB, repairContinuation: continuation });
    await assert.rejects(first.start(), error => error === boundary208); assert.equal(first.authorizations(), 2);
    const consumed = await f.checkpoint(); assert.equal(consumed.consumedContinuationId, continuation.id);
    for (const id of [continuation.id, randomUUID()]) {
      const p = f.preflight({ ...f.bindingB, repairContinuation: { ...continuation, id } });
      await assert.rejects(p.start(), { code: "LOCAL_REPAIR_CHECKPOINT_MISMATCH" });
      assert.equal(p.authorizations(), 1); assert.deepEqual(await f.checkpoint(), consumed); f.assertNoNative();
    }
  } finally { await f.clean(); }
});

test("211 B grant revision, changed contract or cross-task pending cannot reuse B seal or A repair reference", async () => {
  const f = await secondRootFixture211();
  try {
    const s = await f.completedB();
    for (const variant of ["grant-revision", "contract", "cross-task-pending"] as const) {
      await f.putCheckpoint(s.checkpointB); await f.putLedger(s.ledgerB);
      const binding = { ...structuredClone(f.bindingB), repairContinuation: f.continuation(s.sealB) };
      if (variant === "grant-revision") binding.grant.revision++;
      if (variant === "contract") binding.contractSha256 = nativeHash("211 changed B contract");
      if (variant === "cross-task-pending") {
        const begun = await f.port.change({ type: "begin", kind: "browser", tool: "tabs", inputHash: nativeHash("211 unresolved other task"),
          binding: { ...f.outcomeBinding(f.bindingB, randomUUID()), taskId: f.bindingA.taskId! } });
        await f.port.change({ type: "finish", ref: begun.entries.at(-1)!.ref, evidence: { state: "failed", effect: "not_performed",
          code: "BROWSER_INPUT_INVALID", repairable: true, partial: false } });
        const ledger = await f.ledger(), tamperedSeal = { ...s.sealB, ledgerSha256: nativeHash(JSON.stringify(ledger)) };
        // Matching hash is not sufficient when unresolved work belongs to A.
        await f.putCheckpoint({ ...s.checkpointB, completedSeal: tamperedSeal });
        binding.repairContinuation = f.continuation(tamperedSeal);
      }
      const beforeLedger = await f.ledger(), beforeCheckpoint = await f.checkpoint(), p = f.preflight(binding);
      await assert.rejects(p.start(), { code: "LOCAL_REPAIR_CHECKPOINT_MISMATCH" }, variant);
      assert.equal(p.authorizations(), 1); assert.deepEqual(await f.ledger(), beforeLedger); assert.deepEqual(await f.checkpoint(), beforeCheckpoint);
    }
    await f.putCheckpoint(s.checkpointB); await f.putLedger(s.ledgerB);
    const b = await f.eventSession(f.bindingB);
    // A fresh unresolved A record under the SAME grant, unlike the historical
    // resolved A record. Different taskId alone must prohibit cross-task repair.
    const pendingA = await f.port.change({ type: "begin", kind: "browser", tool: "tabs", inputHash: nativeHash("211 A unresolved same-grant evidence"),
      binding: { ...f.outcomeBinding(f.bindingB, randomUUID()), taskId: f.bindingA.taskId! } });
    const aRef = pendingA.entries.at(-1)!.ref;
    await f.port.change({ type: "finish", ref: aRef, evidence: { state: "failed", effect: "not_performed", code: "BROWSER_INPUT_INVALID", repairable: true, partial: false } });
    const before = await f.ledger(); await b.invalidCall(randomUUID(), aRef);
    assert.ok(f.events.some(e => e.kind === "local.native-outcome.repair_rejected" && e.value.code === "LOCAL_OUTCOME_REPAIR_NOT_ALLOWED"));
    assert.deepEqual(await f.ledger(), before, "different callID on shared thread cannot cross task-bound repair ownership");
    const result = await b.complete(); assert.equal(result.status, "failed");
    assert.deepEqual(new Set(nativeOutcomePending(await f.ledger()).map(e => e.binding.taskId)), new Set([f.bindingA.taskId, f.bindingB.taskId]),
      "unresolved cross-task entries survive the rejection and completion seal"); f.assertNoNative();
  } finally { await f.clean(); }
});
