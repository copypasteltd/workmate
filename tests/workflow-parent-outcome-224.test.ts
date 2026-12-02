import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { applyNativeOutcomeChange, newNativeOutcomeLedger, nativeHash, nativeOutcomeGate, nativeWorkflowRepairPending, nativeWorkflowOutcomeGate, type NativeOutcomeBinding } from "../src/native-tool-outcomes.js";

function fixture() {
  const owner = { actorId: randomUUID(), epoch: randomUUID(), tenantId: randomUUID(), projectId: randomUUID(), rootSessionId: randomUUID(), workspaceHash: "a".repeat(64) };
  const binding: NativeOutcomeBinding = { sessionId: owner.rootSessionId, taskId: randomUUID(), threadId: "root-thread", turnId: "root-turn", callId: "workflow-call", grantId: randomUUID(), grantRevision: 1, permissionMode: "full-access" };
  const ledger = applyNativeOutcomeChange(newNativeOutcomeLedger(owner), { type: "begin", binding, kind: "company", tool: "workflow_run", inputHash: nativeHash("fixed-workflow") });
  return { ledger, parent: { ref: ledger.entries[0].ref, binding }, child: { ...binding, taskId: randomUUID(), sessionId: randomUUID(), threadId: "child-thread", turnId: "child-turn", callId: "child-call" } };
}
test("224 exact workflow parent exception never clears, resolves or marks the pending parent successful", () => {
  const f = fixture(), before = JSON.stringify(f.ledger);
  assert.equal(nativeOutcomeGate(f.ledger), "unknown");
  assert.deepEqual(nativeWorkflowRepairPending(f.ledger, f.parent), []);
  assert.equal(nativeWorkflowOutcomeGate(f.ledger, f.parent), "completed");
  assert.equal(JSON.stringify(f.ledger), before); assert.equal(f.ledger.entries[0].state, "pending");
  assert.equal(f.ledger.entries[0].resolvedBy, undefined);
});
test("224 child failed and corrected outcomes preserve the exact parent's independent obligation", () => {
  const f = fixture();
  let ledger = applyNativeOutcomeChange(f.ledger, { type: "begin", binding: f.child, kind: "file", tool: "file_write", inputHash: nativeHash("invalid-file") });
  const original = ledger.entries[1].ref;
  ledger = applyNativeOutcomeChange(ledger, { type: "finish", ref: original, evidence: { state: "failed", effect: "not_performed", repairable: true, partial: false, code: "FILE_ARGUMENT_INVALID" } });
  assert.equal(nativeWorkflowOutcomeGate(ledger, f.parent), "failed");
  ledger = applyNativeOutcomeChange(ledger, { type: "begin", binding: { ...f.child, turnId: "corrective-turn", callId: "corrective-call" }, kind: "file", tool: "file_write", inputHash: nativeHash("corrected-file"), repairOf: original });
  assert.equal(nativeWorkflowOutcomeGate(ledger, f.parent), "unknown");
  ledger = applyNativeOutcomeChange(ledger, { type: "finish", ref: ledger.entries[2].ref, evidence: { state: "succeeded", effect: "performed", repairable: false, partial: false, code: "LOCAL_TOOL_SUCCEEDED" } });
  assert.equal(nativeWorkflowOutcomeGate(ledger, f.parent), "completed");
  assert.equal(nativeOutcomeGate(ledger), "unknown"); assert.equal(ledger.entries[0].state, "pending");
  assert.equal(ledger.entries[1].resolvedBy, ledger.entries[2].ref);
});
test("224 stale, foreign or terminal parent identities cannot exempt unresolved work", () => {
  const f = fixture();
  for (const key of ["taskId", "sessionId", "threadId", "turnId", "callId", "grantId", "grantRevision", "permissionMode"] as const) {
    const binding = { ...f.parent.binding } as any; binding[key] = key === "grantRevision" ? 2 : "foreign";
    assert.equal(nativeWorkflowRepairPending(f.ledger, { ...f.parent, binding }), null);
  }
  assert.equal(nativeWorkflowRepairPending(f.ledger, { ...f.parent, ref: "b".repeat(64) }), null);
  for (const state of ["failed", "unknown", "succeeded"] as const) {
    const ledger = applyNativeOutcomeChange(f.ledger, { type: "finish", ref: f.parent.ref, evidence: { state, effect: state === "succeeded" ? "performed" : "unknown", repairable: false, partial: state !== "succeeded", code: "WORKFLOW_OUTCOME_UNCONFIRMED" } });
    assert.equal(nativeWorkflowRepairPending(ledger, f.parent), null);
    assert.equal(nativeWorkflowOutcomeGate(ledger, f.parent), "unknown");
  }
});
test("224 other pending calls, unknown receipts, coverage and storage faults are never excluded", () => {
  const f = fixture();
  const other = applyNativeOutcomeChange(f.ledger, { type: "begin", binding: f.child, kind: "company", tool: "different_workflow", inputHash: nativeHash("other") });
  assert.equal(nativeWorkflowRepairPending(other, f.parent)?.length, 1);
  assert.equal(nativeWorkflowOutcomeGate(other, f.parent), "unknown");
  const unknown = applyNativeOutcomeChange(other, { type: "finish", ref: other.entries[1].ref, evidence: { state: "unknown", effect: "unknown", partial: true, repairable: false, code: "LOCAL_TOOL_OUTCOME_UNKNOWN" } });
  assert.equal(nativeWorkflowOutcomeGate(unknown, f.parent), "unknown");
  assert.equal(nativeWorkflowOutcomeGate({ ...f.ledger, storageFault: true }, f.parent), "unknown");
  const coverage = applyNativeOutcomeChange(f.ledger, { type: "coverage", taskId: null, turnId: null, code: "LOCAL_FIXTURE_UNOBSERVED" });
  assert.equal(nativeWorkflowOutcomeGate(coverage, f.parent), "unknown");
});
