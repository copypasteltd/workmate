import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { localWorkflowRepairCandidate, workflowRepairFreeze, assertWorkflowRepairRun, assertWorkflowRepairJournal, workflowCorrection, workflowCorrectionRequest } from "../src/local-workflow-repair.js";
import { localRepairProtocol, localRepairCandidate, newRepairKeys, parseRepairPublic, repairContractSnapshot, LocalRepairTurnCoordinator, type LocalRepairJournal, type LocalRepairPublic } from "../src/local-repair-continuation.js";
import { newNativeOutcomeLedger, applyNativeOutcomeChange, nativeHash, nativeOutcomeGate, nativeWorkflowOutcomeGate, restoreNativeOutcomeLedger, type NativeOutcomeBinding } from "../src/native-tool-outcomes.js";
import type { LocalPermissionGrant, LocalTurnResult } from "../src/local-codex.js";

function fixture() {
  const owner = { actorId: randomUUID(), epoch: randomUUID(), tenantId: randomUUID(), projectId: randomUUID(), rootSessionId: randomUUID(), workspaceHash: "a".repeat(64) };
  const taskId = randomUUID(), rootTaskId = randomUUID(), sessionId = randomUUID(), deadlineAt = Date.now() + 120000;
  const grant: LocalPermissionGrant = { id: randomUUID(), actorId: owner.actorId, revision: 1, mode: "full-access", expiresAt: deadlineAt };
  const parentBinding: NativeOutcomeBinding = { sessionId: owner.rootSessionId, taskId: rootTaskId, threadId: "root-thread", turnId: "root-turn", callId: "parent-call", grantId: grant.id, grantRevision: 1, permissionMode: grant.mode };
  let ledger = applyNativeOutcomeChange(newNativeOutcomeLedger(owner), { type: "begin", binding: parentBinding, kind: "company", tool: "workflow_run", inputHash: nativeHash("workflow") });
  const parentOutcome = { ref: ledger.entries[0].ref, binding: parentBinding };
  const binding: NativeOutcomeBinding = { ...parentBinding, sessionId, taskId, threadId: "child-thread", turnId: "child-turn", callId: "child-call" };
  ledger = applyNativeOutcomeChange(ledger, { type: "begin", binding, kind: "company", tool: "file_delivery", inputHash: nativeHash("delivery") });
  const failure = ledger.entries[1];
  ledger = applyNativeOutcomeChange(ledger, { type: "finish", ref: failure.ref, evidence: { state: "failed", effect: "not_performed", code: "LOCAL_INPUT_INVALID", repairable: true, partial: false } });
  const result: LocalTurnResult = { threadId: binding.threadId, turnId: binding.turnId, status: "failed", nativeStatus: "completed", text: "Original failure", nativeTokenUsage: null, outcomeCoverage: "durable",
    nativeSeal: { protocol: 1, taskId, sessionId, threadId: binding.threadId, turnId: binding.turnId, ledgerSha256: nativeHash(JSON.stringify(ledger)), contractSha256: "b".repeat(64) } };
  const input = { protocol: localRepairProtocol, taskId, sessionId, contractSha256: "b".repeat(64), owner, grant, ledger, result, stopped: false, parentOutcome, rootTaskId, startupAttempt: 1, ordinary: true, budget: 100000, deadlineAt };
  const candidate = localWorkflowRepairCandidate(input); assert.ok(candidate);
  const run = { id: randomUUID(), version: 2, revision: 4, cursor: 0, state: "running", authorized: true, execution_location: "desktop", active_task: taskId, input_hash: null, definition: { steps: [{ kind: "codex", role_key: "fullstack", budget_micros: 100000 }] } };
  const frozen = workflowRepairFreeze(run, rootTaskId, taskId, "fullstack", 100000);
  const saved: LocalRepairJournal = { ...candidate, ...newRepairKeys(), protocol: localRepairProtocol, sourceStartupAttempt: 1, sourceFencingToken: randomUUID(), contractSha256: input.contractSha256, contractSnapshot: "snapshot", deadlineAt, originalBudget: 100000 };
  const source = { run_id: frozen.run_id, root_task_id: rootTaskId, cursor: 0, run_revision: 4, definition_sha256: frozen.definition_sha256, input_hash: null, source_sha256: "c".repeat(64) };
  const receipt: LocalRepairPublic = { protocol: localRepairProtocol, id: randomUUID(), state: "waiting", revision: 1, task_id: taskId, thread_id: result.threadId, turn_id: result.turnId, ledger_sha256: candidate.seal.ledgerSha256, failures: candidate.failures, grant: candidate.grant, deadline_at: new Date(deadlineAt).toISOString(), remaining_budget_micros: "90000", source_startup_attempt: 1, source_startup_recovery_sha256: null, workflow_source: source };
  return { input, saved, receipt, frozen, run, source, binding, parentOutcome, ledger };
}
test("224 exact parent remains pending while only this child becomes repairable", () => {
  const f = fixture();
  assert.equal(nativeOutcomeGate(f.ledger), "unknown");
  assert.equal(nativeWorkflowOutcomeGate(f.ledger, f.parentOutcome), "failed");
  assert.equal(localRepairCandidate({ ...f.input, standalone: false }), null);
  assert.equal(f.ledger.owner.rootSessionId, f.input.owner.rootSessionId);
  assert.equal(f.ledger.entries[0].state, "pending");
  for (const change of [{ startupAttempt: 2 }, { ordinary: false }, { stopped: true }, { budget: 0 }, { deadlineAt: 0 }, { sessionId: f.input.owner.rootSessionId }, { parentOutcome: { ...f.parentOutcome, ref: "d".repeat(64) } }])
    assert.equal(localWorkflowRepairCandidate({ ...f.input, ...change }), null);
});
test("224 every source coordinate is immutable and server-only after checkpoint", () => {
  const f = fixture();
  f.saved.checkpoint = parseRepairPublic(f.receipt, f.saved, f.input.taskId, f.frozen); f.saved.workflowSource = f.source;
  for (const key of Object.keys(f.source)) {
    const altered: Record<string, unknown> = { ...f.source };
    altered[key] = typeof altered[key] === "number" ? Number(altered[key]) + 1 : key === "input_hash" ? "d".repeat(64) : "e".repeat(64);
    assert.throws(() => parseRepairPublic({ ...f.receipt, workflow_source: altered }, f.saved, f.input.taskId));
    const omitted: Record<string, unknown> = { ...f.source }; delete omitted[key];
    assert.throws(() => parseRepairPublic({ ...f.receipt, workflow_source: omitted }, f.saved, f.input.taskId));
  }
  assert.throws(() => parseRepairPublic({ ...f.receipt, workflow_source: { ...f.source, credential: "forbidden" } }, f.saved, f.input.taskId));
  assertWorkflowRepairRun(f.run, f.frozen, f.source);
  for (const change of [{ revision: 5 }, { cursor: 1 }, { active_task: randomUUID() }, { version: 3 }, { authorized: false }, { input_hash: "d".repeat(64) }])
    assert.throws(() => assertWorkflowRepairRun({ ...f.run, ...change }, f.frozen, f.source));
  assertWorkflowRepairJournal(f.saved, f.input.taskId, f.input.sessionId, f.input.owner, f.ledger, f.parentOutcome, f.frozen);
  assert.equal(workflowCorrectionRequest(f.saved, f.frozen).questions[0].id, "workflow_correction");
  assert.equal(workflowCorrection({ workflow_correction: { answers: [" explicit correction "] } }), "explicit correction");
  for (const text of ["", " ", "x".repeat(8001), "a\0b"]) assert.throws(() => workflowCorrection({ workflow_correction: { answers: [text] } }));
});
test("224 coordinator freezes source and persists launch/turn consumption before effects", async () => {
  const f = fixture();
  f.saved.checkpoint = parseRepairPublic(f.receipt, f.saved, f.input.taskId, f.frozen); f.saved.workflowSource = f.source;
  const start = { task_id: f.input.taskId, state: "running", status: "running", repair_protocol: localRepairProtocol,
    startup: { attempt: 1, contract_sha256: f.saved.contractSha256, fencing_token: randomUUID(), deadline_at: f.receipt.deadline_at },
    credential: { token: "synthetic", expires_at: f.receipt.deadline_at }, runtime: {}, inference_path: "/fixture", model: "fixture", effort: "max", role_instructions: "fixed", prompt: "original", skills: [],
    repair: { ...f.receipt, state: "preparing", revision: 2, continuation_key: randomUUID() } };
  f.saved.contractSnapshot = repairContractSnapshot(start);
  const events: string[] = []; let requests = 0;
  const coordinator = new LocalRepairTurnCoordinator({ saved: f.saved, taskId: f.input.taskId, fields: { local_session_id: f.input.sessionId }, active: async () => {},
    persist: async () => { events.push(f.saved.turnConsumed ? "persist-turn" : "persist-launch"); },
    request: async () => { requests++; assert.equal(f.saved.turnConsumed, true); events.push("request-turn"); throw new Error("ACK lost"); } });
  assert.throws(() => coordinator.accept({ ...start, repair: { ...start.repair, workflow_source: { ...f.source, source_sha256: "f".repeat(64) } } }));
  coordinator.accept(start);
  await coordinator.start(start, () => ({ runtime: { start: async () => { assert.equal(f.saved.launchConsumed, true); events.push("start"); }, turn: async () => { throw new Error("must never infer"); }, close: async () => {}, interrupt: async () => {}, revoke: async () => {} }, closeResources: async () => {} }));
  await assert.rejects(coordinator.admitTurn(), /ACK lost/);
  await assert.rejects(coordinator.admitTurn()); assert.equal(requests, 1);
  assert.deepEqual(events, ["persist-launch", "start", "persist-turn", "request-turn"]);
  await assert.rejects(coordinator.start(start, () => { throw new Error("must not relaunch"); }));
});

test("224 repeated restart preserves an unknown parent for reconciliation without restoring repair authority", () => {
  const f = fixture(); f.saved.checkpoint = parseRepairPublic(f.receipt, f.saved, f.input.taskId, f.frozen); f.saved.workflowSource = f.source;
  f.saved.recovered = true; const restored = restoreNativeOutcomeLedger(f.ledger);
  assertWorkflowRepairJournal(f.saved, f.input.taskId, f.input.sessionId, f.input.owner, restored, f.parentOutcome, f.frozen);
  assertWorkflowRepairJournal(f.saved, f.input.taskId, f.input.sessionId, f.input.owner, restoreNativeOutcomeLedger(restored), f.parentOutcome, f.frozen);
  assert.equal(nativeWorkflowOutcomeGate(restored, f.parentOutcome), "unknown");
  assert.equal(restored.entries[0].state, "unknown");
  const next = { ...f.input, ledger: restored, result: { ...f.input.result, nativeSeal: { ...f.input.result.nativeSeal!, ledgerSha256: nativeHash(JSON.stringify(restored)) } } };
  assert.equal(localWorkflowRepairCandidate(next), null);
});
