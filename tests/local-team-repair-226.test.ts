import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { localTeamDigest, parseTeamAssignments, parseRepairTeamSource, sameRepairTeamSource, type LocalTeamState, type LocalTeamAssignment } from "../src/local-team.js";
import { freezeTeamRepair, assertTeamRepairFreeze, assertTeamRepairJournal, localTeamRepairCandidate } from "../src/local-team-repair.js";
import { localRepairProtocol, newRepairKeys, parseRepairPublic, assertRepairJournal, repairContractSnapshot, LocalRepairTurnCoordinator, type LocalRepairJournal, type LocalRepairPublic } from "../src/local-repair-continuation.js";
import { newNativeOutcomeLedger, applyNativeOutcomeChange, nativeHash, type NativeOutcomeBinding } from "../src/native-tool-outcomes.js";
import type { LocalPermissionGrant, LocalTurnResult } from "../src/local-codex.js";

function fixture(coordinator = false) {
  const root = randomUUID(), sessionId = coordinator ? root : randomUUID(), taskId = randomUUID(), coordinatorTask = coordinator ? taskId : randomUUID();
  const member = { key: "member", agent_id: randomUUID(), agent_version: 1, role_key: "fullstack", member_name: "Member", role_hash: "a".repeat(64), title: "Original member", prompt: "original member prompt", depends_on: [] as string[], budget_micros: 100000 };
  const coord = { ...member, key: "coordinator", agent_id: randomUUID(), role_key: "assistant", title: "Original coordinator", prompt: "original coordinator prompt", depends_on: ["member"] };
  const definition = { execution_location: "desktop" as const, max_parallelism: 2, approved_budget_micros: 200000, brief: "Original team brief", coordinator: coord, nodes: [member] };
  const binding = { device_id: randomUUID(), local_session_id: root, workspace_hash: "b".repeat(64), runtime_version: "fixture", runtime_sha256: "c".repeat(64) };
  const memberTask = coordinator ? randomUUID() : taskId;
  const team: LocalTeamState = { group: randomUUID(), review: { id: randomUUID(), version: 1, definition_hash: localTeamDigest(definition), approved_budget_micros: 200000, execution_location: "desktop", confirmation_required: true, funds_reserved_micros: 0, definition }, binding, createKey: randomUUID(), phase: "running", run: { id: randomUUID(), group_id: "", revision: 2, version: 1, state: "running", execution_location: "desktop", definition_hash: localTeamDigest(definition), approved_budget_micros: 200000, charged_micros: 0, reserved_micros: 200000, coordinator_task_id: coordinatorTask, nodes: [{ task_id: memberTask, step_key: "member", state: coordinator ? "succeeded" : "active" }], tasks: [{ id: memberTask, step_key: "member", status: coordinator ? "succeeded" : "running" }, ...(coordinator ? [{ id: taskId, step_key: "coordinator", status: "running" }] : [])], definition, max_parallelism: 2 } as any };
  team.run!.group_id = team.group;
  const target = coordinator ? coord : member;
  const assignment: LocalTeamAssignment = { task_id: taskId, step_key: target.key, role_key: target.role_key, agent_id: target.agent_id, agent_version: 1, title: target.title, prompt: target.prompt, budget_micros: 100000, state: "prepared", status: "queued", fields: { ...binding, local_session_id: sessionId } };
  const deadlineAt = Date.now() + 120000;
  const owner = { actorId: randomUUID(), epoch: randomUUID(), tenantId: randomUUID(), projectId: randomUUID(), rootSessionId: sessionId, workspaceHash: binding.workspace_hash };
  const grant: LocalPermissionGrant = { id: randomUUID(), actorId: owner.actorId, revision: 1, mode: "full-access", expiresAt: deadlineAt };
  const frozen = freezeTeamRepair(team, assignment, root, grant);
  const own = { sessionId, taskId, role: target.role_key, agentId: target.agent_id, agentVersion: 1, prompt: target.prompt, budget: 100000 };
  const outcome: NativeOutcomeBinding = { sessionId, taskId, threadId: "original-thread", turnId: "original-turn", callId: "original-call", grantId: grant.id, grantRevision: 1, permissionMode: grant.mode };
  let ledger = applyNativeOutcomeChange(newNativeOutcomeLedger(owner), { type: "begin", binding: outcome, kind: "file", tool: "file_delivery", inputHash: nativeHash("original input") });
  ledger = applyNativeOutcomeChange(ledger, { type: "finish", ref: ledger.entries[0].ref, evidence: { state: "failed", effect: "not_performed", code: "LOCAL_INPUT_INVALID", repairable: true, partial: false } });
  const result: LocalTurnResult = { threadId: outcome.threadId, turnId: outcome.turnId, status: "failed", nativeStatus: "completed", text: "failure", nativeTokenUsage: null, outcomeCoverage: "durable", nativeSeal: { protocol: 1, taskId, sessionId, threadId: outcome.threadId, turnId: outcome.turnId, ledgerSha256: nativeHash(JSON.stringify(ledger)), contractSha256: "d".repeat(64) } };
  const input = { protocol: localRepairProtocol, taskId, sessionId, contractSha256: "d".repeat(64), owner, grant, ledger, result, stopped: false, trustedFreeze: frozen, ordinary: true, startupAttempt: 1 };
  const candidate = localTeamRepairCandidate(input); assert.ok(candidate);
  const startup = { attempt: 1, fencingToken: randomUUID(), contractSha256: input.contractSha256, deadlineAt };
  const saved: LocalRepairJournal = { ...candidate, ...newRepairKeys(), protocol: localRepairProtocol, sourceStartupAttempt: 1, sourceFencingToken: startup.fencingToken, contractSha256: input.contractSha256, contractSnapshot: "snapshot", deadlineAt, originalBudget: 100000, teamExpected: structuredClone(frozen.expected) };
  const source = { ...frozen.expected, source_sha256: "e".repeat(64) };
  const receipt: LocalRepairPublic = { protocol: localRepairProtocol, id: randomUUID(), state: "waiting", revision: 1, task_id: taskId, thread_id: outcome.threadId, turn_id: outcome.turnId, ledger_sha256: candidate.seal.ledgerSha256, failures: candidate.failures, grant: candidate.grant, deadline_at: new Date(deadlineAt).toISOString(), remaining_budget_micros: "90000", source_startup_attempt: 1, source_startup_recovery_sha256: null, team_source: source };
  return { root, team, assignment, frozen, own, owner, grant, ledger, input, saved, source, receipt, startup };
}
function checkpoint(f: ReturnType<typeof fixture>) {
  f.saved.checkpoint = parseRepairPublic(f.receipt, f.saved, f.own.taskId);
  f.saved.teamSource = parseRepairTeamSource(f.saved.checkpoint.team_source, f.frozen.expected)!;
}
test("226 member and normally released coordinator use their own complete ledger", () => {
  for (const coordinator of [false, true]) {
    const f = fixture(coordinator); assert.equal(f.input.owner.rootSessionId, f.own.sessionId);
    assert.equal(f.input.ledger.entries.length, 1); assertTeamRepairFreeze(f.team, f.frozen, f.own, f.grant);
    checkpoint(f); assertTeamRepairJournal(f.saved, f.frozen, f.own, f.startup);
    assertRepairJournal(f.saved, f.own.taskId, f.owner, f.ledger, undefined, f.frozen.expected);
  }
});
test("226 all eight public source keys reject mutation, omission and extension", () => {
  const f = fixture(); checkpoint(f);
  for (const key of Object.keys(f.source)) {
    const changed: Record<string, unknown> = { ...f.source }; changed[key] = key === "version" ? 2 : key === "step_key" ? "other" : key.endsWith("sha256") ? "f".repeat(64) : randomUUID();
    assert.throws(() => parseRepairPublic({ ...f.receipt, team_source: changed }, f.saved, f.own.taskId));
    const missing: Record<string, unknown> = { ...f.source }; delete missing[key];
    assert.throws(() => parseRepairPublic({ ...f.receipt, team_source: missing }, f.saved, f.own.taskId));
  }
  for (const extra of ["run_revision", "credential", "lease_until", "task_attempt"]) assert.throws(() => parseRepairTeamSource({ ...f.source, [extra]: 1 }, f.frozen.expected));
  assert.throws(() => parseRepairPublic({ ...f.receipt, team_source: undefined }, f.saved, f.own.taskId));
  assert.throws(() => parseRepairPublic({ ...f.receipt, source_startup_attempt: undefined }, f.saved, f.own.taskId));
  assert.equal(sameRepairTeamSource(f.source, parseRepairTeamSource({ ...f.source }, f.saved.teamSource)), true);
});
test("226 ordinary and workflow contract snapshot bytes remain unchanged", () => {
  const receipt = { runtime: {}, inference_path: "/fixture", model: "fixture", effort: "max", role_instructions: "role", prompt: "original", skills: [] };
  const expected = JSON.stringify([{}, "/fixture", "fixture", "max", "role", "original", [], [], null, null]);
  assert.equal(repairContractSnapshot(receipt), expected);
  assert.equal(repairContractSnapshot({ ...receipt, workflow_source: null, team_source: null }), expected);
});
test("226 wrong node, cancelled run, root grant revision and unreleased coordinator reject", () => {
  const f = fixture();
  for (const own of [{ ...f.own, sessionId: randomUUID() }, { ...f.own, taskId: randomUUID() }, { ...f.own, agentVersion: 2 }, { ...f.own, budget: 200000 }]) assert.throws(() => assertTeamRepairFreeze(f.team, f.frozen, own, f.grant));
  assert.throws(() => assertTeamRepairFreeze({ ...f.team, cancelled: true }, f.frozen, f.own, f.grant));
  assert.throws(() => assertTeamRepairFreeze(f.team, f.frozen, f.own, { ...f.grant, revision: 2 }));
  const c = fixture(true); c.team.run!.nodes[0].state = "active";
  assert.throws(() => freezeTeamRepair(c.team, c.assignment, c.root, c.grant));
});
test("226 legal parallel revision and progress leave the original proof unchanged", () => {
  const f = fixture(); checkpoint(f); const before = JSON.stringify(f.source);
  for (const delta of [1, 2, 7, 100]) {
    f.team.run!.revision += delta; f.team.run!.charged_micros += delta;
    assertTeamRepairFreeze(f.team, f.frozen, f.own, f.grant);
    assert.deepEqual(parseRepairPublic(f.receipt, f.saved, f.own.taskId).team_source, f.source);
  }
  assert.equal(JSON.stringify(f.source), before);
});
test("226 pending assignment requires paired exact saved journal authority", () => {
  const f = fixture(), pending = { ...f.assignment, state: "repair_pending", status: "needs_input" };
  assert.throws(() => parseTeamAssignments([pending], f.team));
  assert.throws(() => parseTeamAssignments([{ ...pending, status: "running" }], f.team, () => true));
  checkpoint(f);
  assert.deepEqual(parseTeamAssignments([pending], f.team, a => {
    assertTeamRepairJournal(f.saved, f.frozen, f.own, f.startup); return a.task_id === f.saved.seal.taskId;
  }), [pending]);
  const noSource = { ...f.saved, teamSource: undefined }; assert.throws(() => assertTeamRepairJournal(noSource, f.frozen, f.own, f.startup));
  assert.throws(() => assertTeamRepairJournal({ ...f.saved, sourceStartupAttempt: undefined }, f.frozen, f.own, f.startup));
});
test("226 unknown, partial, mixed ledger and startup2 never become repair candidates", () => {
  const f = fixture();
  for (const change of [{ startupAttempt: 2 }, { ordinary: false }, { stopped: true }, { sessionId: f.root }]) assert.equal(localTeamRepairCandidate({ ...f.input, ...change }), null);
  for (const evidence of [{ state: "unknown", effect: "unknown", repairable: false, partial: false }, { state: "failed", effect: "not_performed", repairable: false, partial: true }] as const) {
    const ledger = structuredClone(f.ledger); Object.assign(ledger.entries[0], evidence);
    const result = { ...f.input.result, nativeSeal: { ...f.input.result.nativeSeal!, ledgerSha256: nativeHash(JSON.stringify(ledger)) } };
    assert.equal(localTeamRepairCandidate({ ...f.input, ledger, result }), null);
  }
  let mixed = applyNativeOutcomeChange(f.ledger, { type: "begin", binding: { ...f.ledger.entries[0].binding, callId: "another" }, kind: "file", tool: "file_read", inputHash: nativeHash("other") });
  const result = { ...f.input.result, nativeSeal: { ...f.input.result.nativeSeal!, ledgerSha256: nativeHash(JSON.stringify(mixed)) } };
  assert.equal(localTeamRepairCandidate({ ...f.input, ledger: mixed, result }), null);
});
test("226 one coordinator consumes launch and turn durably before effects and never replays lost ACK", async () => {
  const f = fixture(true); checkpoint(f);
  const receipt = { task_id: f.own.taskId, state: "running", status: "running", repair_protocol: localRepairProtocol,
    startup: { attempt: 1, contract_sha256: f.saved.contractSha256, fencing_token: randomUUID(), deadline_at: f.receipt.deadline_at },
    credential: { token: "synthetic", expires_at: f.receipt.deadline_at }, runtime: {}, inference_path: "/fixture", model: "fixture", effort: "max", role_instructions: "role", prompt: f.own.prompt, skills: [], repair: { ...f.receipt, state: "preparing", revision: 2, continuation_key: randomUUID() } };
  f.saved.contractSnapshot = repairContractSnapshot(receipt);
  let launches = 0, requests = 0;
  const coordinator = new LocalRepairTurnCoordinator({ saved: f.saved, taskId: f.own.taskId, fields: {}, active: async () => {}, persist: async () => {}, request: async () => { requests++; assert.equal(f.saved.turnConsumed, true); throw new Error("lost ACK"); } });
  coordinator.accept(receipt);
  await coordinator.start(receipt, () => ({ runtime: { start: async () => { assert.equal(f.saved.launchConsumed, true); launches++; }, turn: async () => { throw new Error("must not turn after lost ACK"); }, close: async () => {}, interrupt: async () => {}, revoke: async () => {} }, closeResources: async () => {} }));
  await assert.rejects(coordinator.admitTurn(), /lost ACK/); await assert.rejects(coordinator.admitTurn());
  await assert.rejects(coordinator.start(receipt, () => { throw new Error("must not relaunch"); }));
  assert.equal(launches, 1); assert.equal(requests, 1);
});
