import { test } from "node:test";
import assert from "node:assert/strict";
import { localWorkflowRepairCandidate, workflowRepairFreeze, assertWorkflowRepairJournal } from "../src/local-workflow-repair.js";
import { localRepairProtocol, parseRepairPublic, assertRepairJournal, repairContractSnapshot, LocalRepairError, LocalRepairTurnCoordinator, type LocalRepairJournal, type LocalRepairPublic } from "../src/local-repair-continuation.js";
import { LocalStartupCoordinator, type LocalStartupJournal } from "../src/local-startup.js";
import { LocalCodexStartupFailure, type LocalPermissionGrant, type LocalTurnResult } from "../src/local-codex.js";
import { applyNativeOutcomeChange, newNativeOutcomeLedger, restoreNativeOutcomeLedger, nativeHash, nativeOutcomeRef, nativeWorkflowOutcomeGate, validateNativeOutcomeLedger, type NativeOutcomeBinding } from "../src/native-tool-outcomes.js";

// Production helpers/coordinators with explicit synthetic I/O only. No executable or provider is launched.
const id = (n: number) => "00000000-0000-4000-8000-" + n.toString(16).padStart(12, "0");
const runtimeIdentity = { pinned_version: "synthetic-runtime-225", windows_x64_sha256: "9".repeat(64) };
function fixture(sourceAttempt: 1 | 2 = 2) {
  const owner = { actorId: id(1), epoch: id(2), tenantId: id(3), projectId: id(4), rootSessionId: id(5), workspaceHash: "a".repeat(64) };
  const taskId = id(6), rootTaskId = id(7), sessionId = id(8), deadlineAt = Date.now() + 300000;
  const grant: LocalPermissionGrant = { id: id(9), actorId: owner.actorId, revision: 1, mode: "full-access", expiresAt: deadlineAt };
  const parentBinding: NativeOutcomeBinding = { sessionId: owner.rootSessionId, taskId: rootTaskId, threadId: "root-thread", turnId: "root-turn", callId: "parent-call", grantId: grant.id, grantRevision: grant.revision, permissionMode: grant.mode };
  let ledger = applyNativeOutcomeChange(newNativeOutcomeLedger(owner), { type: "begin", binding: parentBinding, kind: "company", tool: "workflow_run", inputHash: nativeHash("workflow-225") });
  const parentOutcome = { ref: ledger.entries[0].ref, binding: parentBinding };
  const binding: NativeOutcomeBinding = { ...parentBinding, taskId, sessionId, threadId: "child-thread", turnId: "child-first-turn", callId: "child-call" };
  ledger = applyNativeOutcomeChange(ledger, { type: "begin", binding, kind: "company", tool: "file_delivery", inputHash: nativeHash("delivery-225") });
  ledger = applyNativeOutcomeChange(ledger, { type: "finish", ref: ledger.entries[1].ref, evidence: { state: "failed", effect: "not_performed", code: "LOCAL_INPUT_INVALID", repairable: true, partial: false } });
  const result: LocalTurnResult = { threadId: binding.threadId, turnId: binding.turnId, status: "failed", nativeStatus: "completed", text: "confirmed not performed", nativeTokenUsage: null, outcomeCoverage: "durable",
    nativeSeal: { protocol: 1, taskId, sessionId, threadId: binding.threadId, turnId: binding.turnId, ledgerSha256: nativeHash(JSON.stringify(ledger)), contractSha256: "b".repeat(64) } };
  const input = { protocol: localRepairProtocol, taskId, sessionId, contractSha256: "b".repeat(64), owner, grant, ledger, result, stopped: false, parentOutcome, rootTaskId, startupAttempt: sourceAttempt as number, startupRecoveryReady: sourceAttempt === 2, ordinary: true, budget: 100000, deadlineAt };
  const candidate = localWorkflowRepairCandidate(input); assert.ok(candidate);
  const run = { id: id(10), version: 2, revision: 4, cursor: 0, state: "running", authorized: true, execution_location: "desktop", active_task: taskId, input_hash: null, definition: { steps: [{ kind: "codex", role_key: "fullstack", budget_micros: input.budget }] } };
  const frozen = workflowRepairFreeze(run, rootTaskId, taskId, "fullstack", input.budget);
  const original = { runtime: runtimeIdentity, inference_path: "/synthetic-225", model: "synthetic-model", effort: "max", role_instructions: "frozen", prompt: "original request", skills: [], company_tools: [] };
  const saved: LocalRepairJournal = { ...candidate, protocol: localRepairProtocol, checkpointKey: id(11), admitKey: id(12), turnAdmitKey: id(13), sourceStartupAttempt: sourceAttempt,
    sourceFencingToken: id(14), contractSha256: input.contractSha256, contractSnapshot: repairContractSnapshot(original), deadlineAt, originalBudget: input.budget };
  const source = { run_id: run.id, root_task_id: rootTaskId, cursor: 0, run_revision: run.revision, definition_sha256: frozen.definition_sha256, input_hash: null, source_sha256: "c".repeat(64) };
  const recoveryHash = "d".repeat(64);
  const receipt: LocalRepairPublic = { protocol: localRepairProtocol, id: id(15), state: "waiting", revision: 1, task_id: taskId, thread_id: result.threadId, turn_id: result.turnId, ledger_sha256: candidate.seal.ledgerSha256,
    failures: structuredClone(candidate.failures), grant: { ...candidate.grant }, deadline_at: new Date(deadlineAt).toISOString(), remaining_budget_micros: "90000",
    source_startup_attempt: sourceAttempt, source_startup_recovery_sha256: sourceAttempt === 2 ? recoveryHash : null, workflow_source: source };
  const startup: LocalStartupJournal = { attempt: sourceAttempt, fencingToken: saved.sourceFencingToken, contractSha256: saved.contractSha256, deadlineAt,
    ...(sourceAttempt === 2 ? { launchAttempt: 2 as const, turnKey: id(21), recovery: { key: id(16), state: "ready" as const,
      body: { local_session_id: sessionId, startup_fencing_token: id(19), contract_sha256: saved.contractSha256, expected_attempt: 1, stage: "initialize" } } } : {}) };
  const continuation = () => ({ ...structuredClone(original), task_id: taskId, state: "running", status: "running", repair_protocol: localRepairProtocol,
    startup: { attempt: sourceAttempt, fencing_token: id(17), contract_sha256: saved.contractSha256, deadline_at: receipt.deadline_at },
    credential: { token: "synthetic-unit-token", expires_at: receipt.deadline_at }, repair: { ...structuredClone(receipt), state: "preparing", revision: 2, continuation_key: id(18) } });
  return { input, owner, ledger, binding, parentOutcome, saved, source, receipt, frozen, run, original, startup, continuation, recoveryHash };
}
function checkpoint(f: ReturnType<typeof fixture>) {
  f.saved.checkpoint = parseRepairPublic(f.receipt, f.saved, f.input.taskId, f.frozen);
  f.saved.workflowSource = f.saved.checkpoint.workflow_source!;
}
function restore(f: ReturnType<typeof fixture>, startup: LocalStartupJournal | undefined = f.startup) {
  assertWorkflowRepairJournal(f.saved, f.input.taskId, f.input.sessionId, f.owner, f.ledger, f.parentOutcome, f.frozen, startup);
}
const invalidReceipt = (fn: () => unknown) => assert.throws(fn, (e: unknown) => e instanceof LocalRepairError && e.code === "LOCAL_REPAIR_RECEIPT_INVALID");
function correctionCoordinator(f: ReturnType<typeof fixture>, lostAck = false) {
  const events: string[] = [], persisted: LocalRepairJournal[] = [];
  let starts = 0, requests = 0;
  const coordinator = new LocalRepairTurnCoordinator({ saved: f.saved, taskId: f.input.taskId, fields: { local_session_id: f.input.sessionId }, active: async () => {},
    persist: async () => { persisted.push(structuredClone(f.saved)); events.push(f.saved.turnConsumed ? "persist-turn" : "persist-launch"); },
    request: async (suffix, body, key) => {
      requests++; events.push("request-turn"); assert.equal(suffix, "/repair-turn-admission"); assert.equal(key, f.saved.turnAdmitKey);
      assert.equal(persisted.at(-1)?.turnConsumed, true); assert.equal((body as any).startup_fencing_token, id(17));
      if (lostAck) throw new Error("synthetic lost ACK");
      return { status: 200, body: { admitted: true, task_id: f.input.taskId, startup_fencing_token: id(17), repair: { ...f.saved.checkpoint, state: "turn_admitted", revision: 3 } } };
    } });
  const factory = () => ({ runtime: { start: async () => { starts++; assert.equal(persisted.at(-1)?.launchConsumed, true); events.push("start"); },
    turn: async (): Promise<LocalTurnResult> => { throw new Error("synthetic fixture never invokes provider inference"); }, close: async () => {}, interrupt: async () => {}, revoke: async () => {} }, closeResources: async () => {} });
  return { coordinator, factory, events, persisted, starts: () => starts, requests: () => requests };
}

test("225 actual startup coordinator recovery ready2 supplies candidate and source journal authority", async () => {
  const f = fixture(), owned: { startup?: LocalStartupJournal } = {}, paths: string[] = [], events: string[] = [];
  let launches = 0;
  const startupReceipt = (attempt: 1 | 2) => ({ ...f.original, task_id: f.input.taskId, state: "running", status: "running",
    startup: { protocol: "desktop-startup-recovery-v1", state: "preparing", max_attempts: 2, attempt, fencing_token: attempt === 1 ? id(19) : f.saved.sourceFencingToken, contract_sha256: f.saved.contractSha256, deadline_at: f.receipt.deadline_at },
    credential: { token: "synthetic-startup-token", expires_at: f.receipt.deadline_at } });
  const coordinator = new LocalStartupCoordinator({ checkpoint: owned, taskId: f.input.taskId, fields: { local_session_id: f.input.sessionId }, signal: new AbortController().signal,
    persist: async () => {}, assertOwner: async () => {}, authorize: async () => {}, stopHeartbeat: async () => {}, startHeartbeat: () => {}, event: async value => { events.push(value.status); },
    request: async (path, body) => { paths.push(path);
      if (path === "/start") return { status: 200, body: startupReceipt(1) };
      if (path === "/startup-recovery") { assert.equal((body as any).expected_attempt, 1); assert.equal((body as any).startup_fencing_token, id(19)); assert.equal((body as any).stage, "initialize"); return { status: 200, body: startupReceipt(2) }; }
      assert.equal(path, "/turn-admission"); assert.equal((body as any).startup_fencing_token, f.saved.sourceFencingToken);
      return { status: 200, body: { admitted: true, task_id: f.input.taskId, startup_fencing_token: f.saved.sourceFencingToken } };
    } });
  const initial = await coordinator.admission(id(20));
  await coordinator.start(initial, receipt => ({ runtime: { start: async () => { launches++; if (receipt.startup.attempt === 1) throw new LocalCodexStartupFailure("LOCAL_INITIALIZE_FAILED", "initialize"); },
    turn: async (): Promise<LocalTurnResult> => { throw new Error("no provider"); }, close: async () => {}, interrupt: async () => {}, revoke: async () => {} }, closeResources: async () => {} }));
  await coordinator.admitTurn();
  assert.equal(owned.startup?.attempt, 2); assert.equal(owned.startup?.recovery?.state, "ready"); assert.equal(launches, 2);
  assert.deepEqual(paths, ["/start", "/startup-recovery", "/turn-admission"]); assert.deepEqual(events, ["recovering", "ready"]);
  const candidate = localWorkflowRepairCandidate({ ...f.input, startupAttempt: owned.startup!.attempt, startupRecoveryReady: owned.startup!.recovery?.state === "ready" });
  assert.ok(candidate); f.saved.sourceStartupAttempt = owned.startup!.attempt; checkpoint(f); restore(f, owned.startup);
  assert.equal(f.saved.sourceStartupAttempt, 2); assert.equal(f.saved.checkpoint?.source_startup_recovery_sha256, f.recoveryHash);
  assert.equal(f.ledger.entries[0].state, "pending"); assert.equal(nativeWorkflowOutcomeGate(f.ledger, f.parentOutcome), "failed");
});

test("225 candidate requires strict ready evidence for2 and preserves original1", () => {
  const f = fixture();
  assert.ok(localWorkflowRepairCandidate({ ...f.input, startupAttempt: 1, startupRecoveryReady: undefined }));
  for (const proof of [undefined, false, null, "ready", 1, {}, []]) assert.equal(localWorkflowRepairCandidate({ ...f.input, startupRecoveryReady: proof as any }), null);
  for (const attempt of [0, 3, -1, 1.5, "2", null, undefined]) assert.equal(localWorkflowRepairCandidate({ ...f.input, startupAttempt: attempt as any }), null);
  for (const change of [{ ordinary: false }, { stopped: true }, { budget: 0 }, { deadlineAt: 0 }, { sessionId: f.owner.rootSessionId }, { grant: { ...f.input.grant, id: id(30) } }, { grant: { ...f.input.grant, revision: 2 } }])
    assert.equal(localWorkflowRepairCandidate({ ...f.input, ...change }), null);
});

test("225 candidate rejects validly rebound wrong turns grants unknown and partial outcomes", () => {
  for (const change of [{ turnId: "another-turn" }, { threadId: "another-thread" }, { grantId: id(31) }, { grantRevision: 2 }, { permissionMode: "read-only" as const }]) {
    const f = fixture(), ledger = structuredClone(f.ledger), entry = ledger.entries[1]; entry.binding = { ...entry.binding, ...change }; entry.ref = nativeOutcomeRef(f.owner, entry.binding, entry.kind);
    validateNativeOutcomeLedger(ledger, f.owner);
    const result = { ...f.input.result, nativeSeal: { ...f.input.result.nativeSeal!, ledgerSha256: nativeHash(JSON.stringify(ledger)) } };
    assert.equal(localWorkflowRepairCandidate({ ...f.input, ledger, result }), null);
  }
  for (const change of [{ state: "unknown" as const, effect: "unknown" as const, repairable: false }, { partial: true, repairable: false }, { repairable: false }]) {
    const f = fixture(), ledger = structuredClone(f.ledger); Object.assign(ledger.entries[1], change); validateNativeOutcomeLedger(ledger, f.owner);
    assert.equal(localWorkflowRepairCandidate({ ...f.input, ledger, result: { ...f.input.result, nativeSeal: { ...f.input.result.nativeSeal!, ledgerSha256: nativeHash(JSON.stringify(ledger)) } } }), null);
  }
});

test("225 parser never drops or defaults recovered startup metadata", () => {
  for (const attempt of [undefined, null, 1, 3, "2", {}, []]) { const f = fixture(); invalidReceipt(() => parseRepairPublic({ ...f.receipt, source_startup_attempt: attempt }, f.saved, f.input.taskId, f.frozen)); }
  for (const recoveryHash of [undefined, null, "", "d".repeat(63), "d".repeat(65), "D".repeat(64), "g".repeat(64), {}, []]) {
    const f = fixture(); invalidReceipt(() => parseRepairPublic({ ...f.receipt, source_startup_recovery_sha256: recoveryHash }, f.saved, f.input.taskId, f.frozen));
  }
  const f = fixture(); checkpoint(f);
  for (let index = 0; index < 64; index++) {
    const changed = f.recoveryHash.slice(0, index) + "e" + f.recoveryHash.slice(index + 1);
    invalidReceipt(() => parseRepairPublic({ ...f.receipt, state: "preparing", revision: 2, source_startup_recovery_sha256: changed }, f.saved, f.input.taskId));
  }
  const stripped = structuredClone(f.saved); delete stripped.checkpoint!.source_startup_recovery_sha256;
  invalidReceipt(() => parseRepairPublic(f.receipt, stripped, f.input.taskId));
  assert.equal(f.saved.checkpoint?.source_startup_recovery_sha256, f.recoveryHash);
});

test("225 parser freezes all seven workflow coordinates and excludes unrelated receipt secrets", () => {
  const f = fixture(); checkpoint(f);
  for (const key of Object.keys(f.source)) {
    const changed: Record<string, unknown> = { ...f.source }, omitted: Record<string, unknown> = { ...f.source };
    changed[key] = typeof changed[key] === "number" ? Number(changed[key]) + 1 : key === "input_hash" ? "e".repeat(64) : "f".repeat(64); delete omitted[key];
    for (const source of [changed, omitted]) invalidReceipt(() => parseRepairPublic({ ...f.receipt, workflow_source: source }, f.saved, f.input.taskId));
  }
  invalidReceipt(() => parseRepairPublic({ ...f.receipt, workflow_source: { ...f.source, extra: "not-authority" } }, f.saved, f.input.taskId));
  for (const metadata of [{ thread_id: "other-turn" }, { turn_id: "other-turn" }, { grant: { ...f.receipt.grant, revision: 2 } }, { task_id: id(32) }, { deadline_at: new Date(f.saved.deadlineAt + 1).toISOString() }])
    invalidReceipt(() => parseRepairPublic({ ...f.receipt, ...metadata }, f.saved, f.input.taskId));
  const parsed = parseRepairPublic({ ...f.receipt, credential: { token: "must-not-persist" } }, f.saved, f.input.taskId);
  assert.equal("credential" in parsed, false); assert.equal(Object.keys(parsed.workflow_source!).length, 7);
});

test("225 journal source2 requires original ready2 fenceB contract and exact deadline while1 stays compatible", () => {
  const f = fixture(); checkpoint(f); restore(f);
  assertRepairJournal(f.saved, f.input.taskId, f.owner, f.ledger, { sessionId: f.input.sessionId, parentOutcome: f.parentOutcome });
  assert.throws(() => assertWorkflowRepairJournal(f.saved, f.input.taskId, f.input.sessionId, f.owner, f.ledger, f.parentOutcome, f.frozen));
  const invalid: (LocalStartupJournal | undefined)[] = [undefined, { ...f.startup, attempt: 1 }, { ...f.startup, recovery: undefined }, { ...f.startup, recovery: { ...f.startup.recovery!, state: "pending" } },
    { ...f.startup, fencingToken: id(33) }, { ...f.startup, contractSha256: "e".repeat(64) }, { ...f.startup, deadlineAt: f.startup.deadlineAt + 1 },
    { ...f.startup, launchAttempt: undefined }, { ...f.startup, turnKey: undefined },
    ...[{ expected_attempt: 2 }, { stage: "unknown" }, { local_session_id: id(34) }, { startup_fencing_token: f.saved.sourceFencingToken }, { contract_sha256: "e".repeat(64) }].map(change =>
      ({ ...f.startup, recovery: { ...f.startup.recovery!, body: { ...f.startup.recovery!.body, ...change } } }))];
  for (const startup of invalid) assert.throws(() => assertWorkflowRepairJournal(f.saved, f.input.taskId, f.input.sessionId, f.owner, f.ledger, f.parentOutcome, f.frozen, startup));
  const downgraded = structuredClone(f.saved); downgraded.sourceStartupAttempt = 1; downgraded.checkpoint!.source_startup_attempt = 1; downgraded.checkpoint!.source_startup_recovery_sha256 = null;
  assert.throws(() => assertWorkflowRepairJournal(downgraded, f.input.taskId, f.input.sessionId, f.owner, f.ledger, f.parentOutcome, f.frozen, f.startup));
  const one = fixture(1); checkpoint(one); assertWorkflowRepairJournal(one.saved, one.input.taskId, one.input.sessionId, one.owner, one.ledger, one.parentOutcome, one.frozen);
  invalidReceipt(() => parseRepairPublic({ ...one.receipt, source_startup_recovery_sha256: f.recoveryHash }, one.saved, one.input.taskId));
});

test("225 source2 correction coordinator consumes one launch and one turn after durable writes", async () => {
  const f = fixture(); checkpoint(f); const before = structuredClone(f.saved), c = correctionCoordinator(f), receipt = f.continuation();
  c.coordinator.accept(receipt); await c.coordinator.start(receipt, c.factory); await c.coordinator.admitTurn();
  await assert.rejects(c.coordinator.start(receipt, c.factory)); await assert.rejects(c.coordinator.admitTurn());
  assert.equal(c.starts(), 1); assert.equal(c.requests(), 1); assert.deepEqual(c.events, ["persist-launch", "start", "persist-turn", "request-turn", "persist-turn"]);
  assert.equal(f.saved.checkpoint?.state, "turn_admitted"); assert.equal(f.saved.recovered, undefined); assert.equal(f.startup.recovery?.state, "ready");
  for (const key of ["sourceStartupAttempt", "sourceFencingToken", "contractSnapshot", "contractSha256", "deadlineAt", "originalBudget", "checkpointKey", "admitKey", "turnAdmitKey"] as const) assert.equal(f.saved[key], before[key]);
  assert.deepEqual(f.saved.workflowSource, before.workflowSource); assert.equal(f.ledger.entries[0].state, "pending");
});

test("225 source2 coordinator rejects changed startup and repair receipt metadata before launch", () => {
  for (const mutate of [
    (r: any) => { r.startup.attempt = 1; }, (r: any) => { r.startup.attempt = 3; }, (r: any) => { r.startup.fencing_token = id(14); },
    (r: any) => { r.startup.contract_sha256 = "e".repeat(64); }, (r: any) => { r.repair.turn_id = "wrong-turn"; }, (r: any) => { r.repair.grant.revision++; },
    (r: any) => { delete r.repair.source_startup_recovery_sha256; }, (r: any) => { r.repair.source_startup_attempt = 1; }, (r: any) => { r.repair.workflow_source.source_sha256 = "e".repeat(64); },
    (r: any) => { r.startup.deadline_at = new Date(Date.parse(r.startup.deadline_at) + 1).toISOString(); },
  ]) { const f = fixture(); checkpoint(f); const c = correctionCoordinator(f), receipt = f.continuation(); mutate(receipt); assert.throws(() => c.coordinator.accept(receipt)); assert.equal(c.starts(), 0); assert.equal(c.requests(), 0); }
});

test("225 lost correction turn ACK remains consumed and never authorizes a retry", async () => {
  const f = fixture(); checkpoint(f); const c = correctionCoordinator(f, true), receipt = f.continuation(); c.coordinator.accept(receipt);
  await c.coordinator.start(receipt, c.factory); await assert.rejects(c.coordinator.admitTurn(), /synthetic lost ACK/);
  await assert.rejects(c.coordinator.admitTurn()); await assert.rejects(c.coordinator.start(receipt, c.factory));
  assert.equal(c.starts(), 1); assert.equal(c.requests(), 1); assert.equal(f.saved.turnConsumed, true);
});

test("225 repeated restart retains startup ready proof but removes repair replay authority", async () => {
  const f = fixture(); checkpoint(f); f.saved.recovered = true;
  f.ledger = restoreNativeOutcomeLedger(f.ledger); restore(f);
  f.ledger = restoreNativeOutcomeLedger(f.ledger); restore(f);
  assert.equal(f.ledger.entries[0].state, "unknown"); assert.equal(nativeWorkflowOutcomeGate(f.ledger, f.parentOutcome), "unknown");
  assert.equal(localWorkflowRepairCandidate({ ...f.input, ledger: f.ledger, result: { ...f.input.result, nativeSeal: { ...f.input.result.nativeSeal!, ledgerSha256: nativeHash(JSON.stringify(f.ledger)) } } }), null);
  assert.equal(f.startup.recovery?.state, "ready"); const c = correctionCoordinator(f), receipt = f.continuation(); c.coordinator.accept(receipt);
  await assert.rejects(c.coordinator.start(receipt, c.factory)); assert.equal(c.starts(), 0); assert.equal(c.requests(), 0);
  assert.throws(() => restore(f, { ...f.startup, recovery: undefined }));
});
