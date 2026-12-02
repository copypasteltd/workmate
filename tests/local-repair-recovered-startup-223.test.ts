import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { localRepairCandidate, localRepairProtocol, parseRepairPublic, assertRepairJournal, repairContractSnapshot, newRepairKeys, LocalRepairError, LocalRepairTurnCoordinator, type LocalRepairJournal } from "../src/local-repair-continuation.js";
import { applyNativeOutcomeChange, newNativeOutcomeLedger, nativeHash, nativeOutcomeRef, type NativeOutcomeOwner } from "../src/native-tool-outcomes.js";
import type { LocalPermissionGrant, LocalTurnResult } from "../src/local-codex.js";

/** Unit fixtures exercise production helpers/coordinator with synthetic receipts; no Codex, process, HTTP or native proof. */
function fixture(...args: [] | [1 | 2 | undefined]) {
  const sourceStartupAttempt = args.length ? args[0] : 2;
  const taskId = randomUUID(), sessionId = randomUUID(), contractSha256 = "a".repeat(64);
  const deadlineAt = Date.now() + 300000;
  const owner: NativeOutcomeOwner = { actorId: randomUUID(), epoch: randomUUID(), tenantId: randomUUID(), projectId: randomUUID(), rootSessionId: sessionId, workspaceHash: "b".repeat(64) };
  const grant: LocalPermissionGrant = { id: randomUUID(), actorId: owner.actorId, revision: 1, mode: "full-access", expiresAt: deadlineAt };
  const binding = { taskId, sessionId, threadId: "source-thread", turnId: "source-turn", callId: "source-call", grantId: grant.id, grantRevision: grant.revision, permissionMode: grant.mode };
  let ledger = applyNativeOutcomeChange(newNativeOutcomeLedger(owner), { type: "begin", binding, kind: "company", tool: "fixture_tool", inputHash: nativeHash("fixture-input") });
  ledger = applyNativeOutcomeChange(ledger, { type: "finish", ref: ledger.entries[0].ref, evidence: { state: "failed", effect: "not_performed", repairable: true, partial: false, code: "FIXTURE_INPUT_INVALID" } });
  const result: LocalTurnResult = { threadId: binding.threadId, turnId: binding.turnId, status: "failed", text: "", nativeTokenUsage: null, nativeStatus: "completed", outcomeCoverage: "durable",
    nativeSeal: { protocol: 1, taskId, sessionId, threadId: binding.threadId, turnId: binding.turnId, contractSha256, ledgerSha256: nativeHash(JSON.stringify(ledger)) } };
  const candidateInput = { protocol: localRepairProtocol, taskId, sessionId, contractSha256, owner, grant, ledger, result, standalone: true, stopped: false };
  const candidate = localRepairCandidate(candidateInput); assert.ok(candidate);
  const originalReceipt = { runtime: { pinned_version: "fixture", windows_x64_sha256: "c".repeat(64) }, inference_path: "/fixture", model: "fixture", effort: "max", role_instructions: "frozen", prompt: "original", skills: [], company_tools: [] };
  const saved: LocalRepairJournal = { ...candidate, ...newRepairKeys(), protocol: localRepairProtocol, contractSha256, contractSnapshot: repairContractSnapshot(originalReceipt), deadlineAt, originalBudget: 100000, sourceFencingToken: randomUUID(),
    ...(sourceStartupAttempt === undefined ? {} : { sourceStartupAttempt }) };
  const recoveryHash = "d".repeat(64);
  const waiting: any = { protocol: localRepairProtocol, id: randomUUID(), state: "waiting", revision: 1, task_id: taskId, thread_id: result.threadId, turn_id: result.turnId, ledger_sha256: candidate.seal.ledgerSha256, failures: structuredClone(candidate.failures), grant: { ...candidate.grant }, deadline_at: new Date(deadlineAt).toISOString(), remaining_budget_micros: "90000",
    ...(sourceStartupAttempt === undefined ? {} : { source_startup_attempt: sourceStartupAttempt, source_startup_recovery_sha256: sourceStartupAttempt === 2 ? recoveryHash : null }) };
  const receipt = () => ({ ...structuredClone(originalReceipt), task_id: taskId, state: "running", status: "running", repair_protocol: localRepairProtocol, cancel_requested: false,
    startup: { attempt: sourceStartupAttempt ?? 1, contract_sha256: contractSha256, fencing_token: randomUUID(), deadline_at: new Date(deadlineAt).toISOString() },
    credential: { token: "synthetic-unit-token", expires_at: new Date(deadlineAt).toISOString() },
    repair: { ...structuredClone(waiting), state: "preparing", revision: 2, continuation_key: randomUUID() } });
  return { taskId, owner, ledger, result, candidateInput, saved, waiting, receipt, recoveryHash };
}
function coordinator(f: ReturnType<typeof fixture>, options: { lostTurn?: boolean } = {}) {
  const persisted: LocalRepairJournal[] = [], requests: { suffix: string; body: any; key: string }[] = [];
  const turn = new LocalRepairTurnCoordinator({ saved: f.saved, taskId: f.taskId, fields: {}, active: async () => {},
    persist: async () => { persisted.push(structuredClone(f.saved)); },
    request: async (suffix, body, key) => {
      requests.push({ suffix, body, key }); assert.equal(f.saved.turnConsumed, true);
      assert.equal(persisted.at(-1)?.turnConsumed, true, "turn consumption is durable before the request");
      if (options.lostTurn) throw new Error("synthetic lost ACK");
      return { status: 200, body: { admitted: true, task_id: f.taskId, startup_fencing_token: f.saved.rotatedFencingToken, repair: { ...f.saved.checkpoint, state: "turn_admitted", revision: 3 } } };
    } });
  let starts = 0;
  const factory = () => ({ runtime: { start: async () => { starts++; assert.equal(persisted.at(-1)?.launchConsumed, true); }, close: async () => {}, interrupt: async () => {}, revoke: async () => {}, turn: async (): Promise<LocalTurnResult> => { throw new Error("Unit fixture must not run Codex"); } }, closeResources: async () => {} });
  return { turn, persisted, requests, factory, starts: () => starts };
}
const invalidReceipt = (run: () => unknown) => assert.throws(run, (e: unknown) => e instanceof LocalRepairError && e.code === "LOCAL_REPAIR_RECEIPT_INVALID");

test("223 source2 completed first turn freezes the trusted recovery hash in a safe checkpoint without Codex", () => {
  const f = fixture(); assertRepairJournal(f.saved, f.taskId, f.owner, f.ledger);
  f.saved.checkpoint = parseRepairPublic({ ...f.waiting, credential: { token: "must-not-persist" }, proof: { secret: "must-not-persist" } }, f.saved, f.taskId);
  assert.equal(f.saved.checkpoint.source_startup_attempt, 2); assert.equal(f.saved.checkpoint.source_startup_recovery_sha256, f.recoveryHash);
  assert.equal("credential" in f.saved.checkpoint, false); assert.equal("proof" in f.saved.checkpoint, false);
  const next = parseRepairPublic({ ...f.waiting, state: "preparing", revision: 2 }, f.saved, f.taskId);
  assert.equal(next.source_startup_recovery_sha256, f.recoveryHash); assertRepairJournal(f.saved, f.taskId, f.owner, f.ledger);
});

test("223 source2 continuation rotates only its fence and consumes one launch and one admission without Codex", async () => {
  const f = fixture(); f.saved.checkpoint = parseRepairPublic(f.waiting, f.saved, f.taskId);
  const before = structuredClone(f.saved), c = coordinator(f), receipt = f.receipt(); c.turn.accept(receipt);
  assert.deepEqual(c.turn.binding(), { protocol: localRepairProtocol, id: f.waiting.id, taskId: f.taskId, sourceThreadId: f.result.threadId, sourceTurnId: f.result.turnId, ledgerSha256: before.seal.ledgerSha256, contractSha256: before.contractSha256 });
  await c.turn.start(receipt, c.factory); await c.turn.admitTurn();
  await assert.rejects(c.turn.start(receipt, c.factory)); await assert.rejects(c.turn.admitTurn());
  assert.equal(c.starts(), 1); assert.equal(c.requests.length, 1); assert.equal(c.requests[0].suffix, "/repair-turn-admission"); assert.equal(c.requests[0].key, before.turnAdmitKey);
  assert.equal(f.saved.checkpoint?.state, "turn_admitted"); assert.equal(f.saved.launchConsumed, true); assert.equal(f.saved.turnConsumed, true);
  for (const key of ["sourceStartupAttempt", "sourceFencingToken", "deadlineAt", "originalBudget", "contractSnapshot", "contractSha256", "checkpointKey", "admitKey", "turnAdmitKey"] as const) assert.equal(f.saved[key], before[key]);
  assert.equal(f.saved.rotatedFencingToken, receipt.startup.fencing_token); assert.notEqual(f.saved.rotatedFencingToken, before.sourceFencingToken);
  assert.equal(receipt.startup.attempt, 2); assert.equal(receipt.credential.expires_at, before.checkpoint?.deadline_at); assert.equal("credential" in f.saved, false);
});

test("223 source attempt metadata rejects missing, coerced, foreign and unsupported attempts without source2 fallback", () => {
  for (const source of [1, 2] as const) for (const attempt of [undefined, null, "1", "2", 0, 3, {}, [], source === 1 ? 2 : 1]) {
    const f = fixture(source); invalidReceipt(() => parseRepairPublic({ ...f.waiting, source_startup_attempt: attempt }, f.saved, f.taskId)); assert.equal(f.saved.checkpoint, undefined);
  }
  for (const attempt of [null, "2", 0, 3]) { const f = fixture(); (f.saved as any).sourceStartupAttempt = attempt; assert.throws(() => assertRepairJournal(f.saved, f.taskId, f.owner, f.ledger)); }
});

test("223 source2 requires exactly 64 lowercase hex characters and freezes every recovery hash position", () => {
  for (const value of [undefined, null, "", "d".repeat(63), "d".repeat(65), "D".repeat(64), "g".repeat(64), {}, []]) { const f = fixture(); invalidReceipt(() => parseRepairPublic({ ...f.waiting, source_startup_recovery_sha256: value }, f.saved, f.taskId)); }
  for (let index = 0; index < 64; index++) {
    const f = fixture(); f.saved.checkpoint = parseRepairPublic(f.waiting, f.saved, f.taskId);
    const changed = f.recoveryHash.slice(0, index) + "e" + f.recoveryHash.slice(index + 1);
    invalidReceipt(() => parseRepairPublic({ ...f.waiting, state: "preparing", revision: 2, source_startup_recovery_sha256: changed }, f.saved, f.taskId));
    assert.equal(f.saved.checkpoint.source_startup_recovery_sha256, f.recoveryHash);
  }
  const f = fixture(); f.saved.checkpoint = parseRepairPublic(f.waiting, f.saved, f.taskId);
  for (const value of [undefined, null]) invalidReceipt(() => parseRepairPublic({ ...f.waiting, source_startup_recovery_sha256: value }, f.saved, f.taskId));
  delete f.saved.checkpoint.source_startup_recovery_sha256; invalidReceipt(() => parseRepairPublic(f.waiting, f.saved, f.taskId));
});

test("223 startup1 rejects recovery hashes and permits omission only for a legacy startup1 journal", () => {
  for (const attempt of [1, undefined] as const) {
    const f = fixture(attempt); const parsed = parseRepairPublic(f.waiting, f.saved, f.taskId);
    assert.equal(parsed.source_startup_attempt, 1); assert.equal(parsed.source_startup_recovery_sha256, null);
    f.saved.checkpoint = parsed; assertRepairJournal(f.saved, f.taskId, f.owner, f.ledger);
    invalidReceipt(() => parseRepairPublic({ ...f.waiting, source_startup_recovery_sha256: f.recoveryHash }, f.saved, f.taskId));
  }
  const f = fixture(undefined); invalidReceipt(() => parseRepairPublic({ ...f.waiting, source_startup_attempt: 2, source_startup_recovery_sha256: f.recoveryHash }, f.saved, f.taskId));
});

test("223 repair receipt startup attempt must equal the saved source including legacy default1", () => {
  for (const source of [1, 2, undefined] as const) {
    for (const attempt of [undefined, null, "1", "2", 0, 3, (source ?? 1) === 1 ? 2 : 1]) {
      const f = fixture(source); f.saved.checkpoint = parseRepairPublic(f.waiting, f.saved, f.taskId);
      const c = coordinator(f), receipt = f.receipt(); (receipt.startup as any).attempt = attempt; const before = structuredClone(f.saved);
      assert.throws(() => c.turn.accept(receipt), (e: unknown) => e instanceof LocalRepairError && e.code === "LOCAL_REPAIR_ADMISSION_INVALID"); assert.deepEqual(f.saved, before); assert.equal(c.starts(), 0);
    }
    const f = fixture(source); f.saved.checkpoint = parseRepairPublic(f.waiting, f.saved, f.taskId); coordinator(f).turn.accept(f.receipt()); assert.equal(f.saved.admittedRevision, 2);
  }
});

test("223 candidate rejects exact pending outcomes from a different source turn or thread", () => {
  for (const field of ["turnId", "threadId"] as const) {
    const f = fixture(), ledger = structuredClone(f.ledger); ledger.entries[0].binding[field] = "other-source";
    ledger.entries[0].ref = nativeOutcomeRef(f.owner, ledger.entries[0].binding, ledger.entries[0].kind);
    const result = structuredClone(f.result); result.nativeSeal!.ledgerSha256 = nativeHash(JSON.stringify(ledger));
    assert.equal(localRepairCandidate({ ...f.candidateInput, ledger, result }), null);
  }
  const f = fixture(); invalidReceipt(() => parseRepairPublic({ ...f.waiting, turn_id: "other-source" }, f.saved, f.taskId));
});

test("223 unknown, pending, partial and uncovered outcomes never become source2 repair candidates", () => {
  for (const kind of ["unknown", "pending", "partial", "coverage", "storage"] as const) {
    const f = fixture(), ledger = structuredClone(f.ledger), result = structuredClone(f.result);
    if (kind === "coverage") ledger.coverage.push({ taskId: f.taskId, turnId: result.turnId, code: "FIXTURE_COVERAGE_UNKNOWN" });
    else if (kind === "storage") ledger.storageFault = true;
    else if (kind === "partial") { ledger.entries[0].partial = true; ledger.entries[0].repairable = false; }
    else { ledger.entries[0].state = kind; ledger.entries[0].effect = "unknown"; ledger.entries[0].repairable = false; }
    result.nativeSeal!.ledgerSha256 = nativeHash(JSON.stringify(ledger)); assert.equal(localRepairCandidate({ ...f.candidateInput, ledger, result }), null);
  }
});

test("223 source2 consumed launch, recovered journal and lost admission ACK never reset the once flags", async () => {
  for (const flag of ["launchConsumed", "recovered"] as const) {
    const f = fixture(); f.saved.checkpoint = parseRepairPublic(f.waiting, f.saved, f.taskId); const c = coordinator(f), receipt = f.receipt(); c.turn.accept(receipt); f.saved[flag] = true;
    await assert.rejects(c.turn.start(receipt, c.factory)); assert.equal(c.starts(), 0); assert.equal(f.saved[flag], true);
  }
  const f = fixture(); f.saved.checkpoint = parseRepairPublic(f.waiting, f.saved, f.taskId); const c = coordinator(f, { lostTurn: true }), receipt = f.receipt(); c.turn.accept(receipt);
  await c.turn.start(receipt, c.factory); await assert.rejects(c.turn.admitTurn()); await assert.rejects(c.turn.admitTurn());
  assert.equal(c.requests.length, 1); assert.equal(c.starts(), 1); assert.equal(f.saved.launchConsumed, true); assert.equal(f.saved.turnConsumed, true);
});
