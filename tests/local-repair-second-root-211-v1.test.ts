import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { applyNativeOutcomeChange, nativeHash, nativeOutcomePending } from "../src/native-tool-outcomes.js";
import { localRepairCandidate, localRepairProtocol } from "../src/local-repair-continuation.js";
import { secondRootFixture, correction } from "./local-repair-second-root-211-fixture.js";

// Controller/journal/reducer integration only. Company routes and native peer are synthetic.
// B is a same-session sequential child (parent A); these tests do NOT prove backend child repair admission or native E2E.
type Fixture = Awaited<ReturnType<typeof secondRootFixture>>;
async function completedA(f: Fixture, repair = false) {
  const s = await f.create(); f.next(repair ? "failed" : "succeeded");
  let view = await f.controller.send(s.id, "REQUEST_A_NOT_REQUEST_B", 100000);
  const a = [...f.tasks.values()][0];
  if (repair) { assert.equal(view.phase, "repair_pending"); view = await f.controller.correct(s.id, correction(view)); }
  assert.equal(view.task.status, "succeeded"); assert.equal(f.journal().sessions[0].operation, undefined);
  const ledger = f.journal().sessions[0].nativeOutcomes!;
  assert.ok(ledger.entries.some(e => e.binding.taskId === a.task_id && e.state === "succeeded" && e.effect === "performed"));
  assert.equal(nativeOutcomePending(ledger).length, 0);
  return { s, a, snapshot: structuredClone(a), entries: ledger.entries.filter(e => e.binding.taskId === a.task_id), calls: f.taskCalls(a.task_id) };
}
async function pendingB(f: Fixture, s: { id: string }) {
  f.next("failed"); const waiting = await f.controller.send(s.id, "REQUEST_B_NOT_REQUEST_A", 230000);
  assert.equal(waiting.phase, "repair_pending"); const b = [...f.tasks.values()][1];
  assert.equal(b.startup.attempt, 1); assert.equal(b.turns, 1); assert.equal(b.launches, 1);
  return { b, waiting, saved: f.operation() };
}
function unchangedA(f: Fixture, a: Awaited<ReturnType<typeof completedA>>) {
  assert.deepEqual(f.tasks.get(a.a.task_id), a.snapshot);
  assert.deepEqual(f.taskCalls(a.a.task_id), a.calls);
  assert.deepEqual(f.journal().sessions[0].nativeOutcomes!.entries.filter(e => e.binding.taskId === a.a.task_id), a.entries);
}

test("211 A settled success -> B own first launch, exact correction and settlement without third task", async () => {
  const f = await secondRootFixture(); try {
    const a = await completedA(f), { b, waiting, saved } = await pendingB(f, a.s);
    assert.equal(b.parent_id, a.a.task_id); assert.equal(b.previous_task_id, a.a.task_id); assert.equal(a.a.parent_id, null);
    assert.equal(f.tasks.size, 2); assert.equal(saved.budget, 230000); assert.equal(saved.repair!.originalBudget, 230000);
    assert.equal(saved.repair!.checkpoint!.remaining_budget_micros, "220000"); assert.notEqual(b.hold_id, a.a.hold_id);
    assert.notEqual(b.startup.contract_sha256, a.a.startup.contract_sha256); assert.notEqual(b.thread, a.a.thread);
    const originalStartup = structuredClone(saved.startup), hold = b.hold_id, deadline = b.startup.deadline_at;
    const failed = f.journal().sessions[0].nativeOutcomes!.entries.find(e => e.binding.taskId === b.task_id)!;
    assert.equal(failed.state, "failed"); assert.equal(failed.effect, "not_performed"); assert.equal(failed.repairable, true);
    assert.deepEqual(saved.repair!.failures.map(e => e.ref), [failed.ref]); assert.equal(failed.binding.turnId, saved.repair!.seal.turnId);
    assert.equal(saved.repair!.seal.ledgerSha256, nativeHash(JSON.stringify(f.journal().sessions[0].nativeOutcomes!)));
    assert.equal(f.taskCalls(b.task_id, "finish").length, 0);
    const done = await f.controller.correct(a.s.id, correction(waiting));
    assert.equal(done.task.status, "succeeded"); assert.equal(f.tasks.size, 2); assert.equal(b.hold_id, hold);
    assert.equal(b.startup.deadline_at, deadline); assert.equal(b.startup.attempt, 1); assert.equal(b.turns, 2);
    for (const route of ["start", "turn-admission", "repair-checkpoint", "repair-continuation", "repair-turn-admission", "finish"])
      assert.equal(f.taskCalls(b.task_id, route).length, 1, route);
    assert.equal(f.taskCalls(b.task_id, "finish")[0].key, saved.finishKey);
    assert.equal(f.taskCalls(b.task_id, "repair-continuation")[0].key, saved.repair!.admitKey);
    assert.equal(f.taskCalls(b.task_id, "repair-turn-admission")[0].key, saved.repair!.turnAdmitKey);
    const last = f.journal().sessions[0].nativeOutcomes!, repaired = last.entries.find(e => e.repairOf === failed.ref)!;
    assert.equal(repaired.binding.taskId, b.task_id); assert.notEqual(repaired.binding.turnId, failed.binding.turnId);
    assert.equal(repaired.binding.grantId, failed.binding.grantId); assert.equal(nativeOutcomePending(last).length, 0);
    const during = f.snapshots.filter(j => j.sessions[0].operation?.taskId === b.task_id && j.sessions[0].operation?.repair?.turnConsumed);
    assert.ok(during.length > 0);
    for (const j of during) { assert.equal(j.sessions[0].operation!.startup!.turnKey, originalStartup!.turnKey); assert.equal(j.sessions[0].operation!.startup!.attempt, 1); }
    assert.notEqual(saved.startup!.turnKey, f.taskCalls(a.a.task_id, "turn-admission")[0].key);
    assert.equal(f.prompts.at(-1)!.includes("REQUEST_A_NOT_REQUEST_B"), false); assert.equal(f.prompts.at(-1)!.includes(failed.ref), true);
    unchangedA(f, a);
  } finally { await f.clean(); }
});

test("211 A consumed its own repair -> B receives a distinct task-local repair allowance", async () => {
  const f = await secondRootFixture(); try {
    const a = await completedA(f, true);
    await f.controller.permission(a.s.id, "workspace-write");
    const { b, waiting, saved } = await pendingB(f, a.s);
    assert.equal(a.a.checkpoint.state, "closed"); assert.notEqual(b.checkpoint.id, a.a.checkpoint.id);
    assert.equal(saved.repair!.grant.id, a.a.checkpoint.grant.id);
    assert.ok(saved.repair!.grant.revision > a.a.checkpoint.grant.revision);
    const done = await f.controller.correct(a.s.id, correction(waiting)); assert.equal(done.task.status, "succeeded");
    assert.equal(a.a.turns, 2); assert.equal(b.turns, 2); assert.equal(b.startup.attempt, 1);
    assert.equal(f.taskCalls(a.a.task_id, "repair-continuation").length, 1); assert.equal(f.taskCalls(b.task_id, "repair-continuation").length, 1);
    assert.notEqual(f.taskCalls(a.a.task_id, "repair-continuation")[0].key, f.taskCalls(b.task_id, "repair-continuation")[0].key);
    unchangedA(f, a);
  } finally { await f.clean(); }
});

test("211 closed A checkpoint and same B ID with wrong revision cannot correct B", async () => {
  const f = await secondRootFixture(); try {
    const a = await completedA(f, true), { b, waiting } = await pendingB(f, a.s);
    await assert.rejects(f.controller.correct(a.s.id, { checkpointId: a.a.checkpoint.id, expectedRevision: a.a.checkpoint.revision, correction: "Old A" }));
    await assert.rejects(f.controller.correct(a.s.id, { ...correction(waiting), expectedRevision: waiting.repairPending!.revision + 1 }));
    assert.equal(b.turns, 1); assert.equal(f.taskCalls(b.task_id, "repair-continuation").length, 0);
    const done = await f.controller.correct(a.s.id, correction(waiting)); assert.equal(done.task.status, "succeeded"); unchangedA(f, a);
  } finally { await f.clean(); }
});

test("211 real B ledger hash rejects old A task/grant bindings and A as repairOf source", async () => {
  const f = await secondRootFixture(); try {
    const a = await completedA(f), { b, saved } = await pendingB(f, a.s), ledger = f.journal().sessions[0].nativeOutcomes!;
    const input = { protocol: localRepairProtocol, taskId: b.task_id, sessionId: a.s.id, contractSha256: b.startup.contract_sha256,
      owner: ledger.owner, grant: f.liveRecord().grant, ledger, standalone: true, stopped: false, result: {
        status: "failed" as const, text: "Not delivered", threadId: b.thread, turnId: saved.repair!.seal.turnId,
        nativeStatus: "completed" as const, nativeTokenUsage: null, outcomeCoverage: "durable" as const, nativeSeal: saved.repair!.seal } };
    assert.ok(localRepairCandidate(input)); assert.equal(localRepairCandidate({ ...input, taskId: a.a.task_id }), null);
    assert.equal(localRepairCandidate({ ...input, grant: { ...input.grant, revision: input.grant.revision + 1 } }), null);
    const failed = ledger.entries.find(e => e.binding.taskId === b.task_id)!;
    assert.throws(() => applyNativeOutcomeChange(ledger, { type: "begin", binding: { ...failed.binding, turnId: "new-turn", callId: "new-call" },
      kind: "company", tool: "fixture_tool", inputHash: nativeHash("corrected"), repairOf: a.entries[0].ref }));
    assert.deepEqual(nativeOutcomePending(ledger).map(e => e.ref), [failed.ref]); unchangedA(f, a);
  } finally { await f.clean(); }
});

test("211 B current cancellation, revocation, grant expiry/revision or owner epoch fail closed without new native", async () => {
  for (const change of ["stop", "revoke", "expiry", "revision", "epoch", "cancel"] as const) {
    const f = await secondRootFixture(); try {
      const a = await completedA(f), { b, waiting } = await pendingB(f, a.s);
      if (change === "stop") await f.controller.stop(a.s.id);
      else if (change === "revoke") await f.controller.revoke(a.s.id);
      else if (change === "expiry") f.liveRecord().grant.expiresAt = Date.now() - 1;
      else if (change === "revision") f.liveRecord().grant.revision++;
      else if (change === "epoch") f.actor.epoch = randomUUID();
      else b.cancel_requested = true;
      await assert.rejects(f.controller.correct(a.s.id, correction(waiting)));
      assert.equal(b.turns, 1, change); assert.equal(b.launches, 1, change); assert.equal(f.tasks.size, 2); unchangedA(f, a);
    } finally { await f.clean(); }
  }
});

test("211 B own absolute deadline and untrusted/zero remaining cost cannot borrow A budget", async () => {
  for (const change of ["deadline", "unknown-cost", "over-budget", "zero"] as const) {
    const f = await secondRootFixture(); try {
      const a = await completedA(f), { b, waiting } = await pendingB(f, a.s);
      if (change === "deadline") f.liveRecord().operation.repair.deadlineAt = Date.now() - 1;
      else if (change === "zero") f.liveRecord().operation.repair.checkpoint.remaining_budget_micros = "0";
      else b.checkpoint.remaining_budget_micros = change === "unknown-cost" ? "unknown" : "230001";
      await assert.rejects(f.controller.correct(a.s.id, correction(waiting)));
      assert.equal(b.turns, 1); assert.equal(b.launches, 1); assert.equal(f.taskCalls(b.task_id, "repair-continuation").length, 0); unchangedA(f, a);
    } finally { await f.clean(); }
  }
});

test("211 B unknown effects remain visible and unrepaired despite real A success", async () => {
  const f = await secondRootFixture(); try {
    const a = await completedA(f); f.next("unknown"); const v = await f.controller.send(a.s.id, "B effect is unknown", 230000);
    const b = [...f.tasks.values()][1], pending = nativeOutcomePending(f.journal().sessions[0].nativeOutcomes!);
    assert.equal(v.repairPending, undefined); assert.equal(v.task.status, "reconciling");
    assert.equal(pending.length, 1); assert.equal(pending[0].binding.taskId, b.task_id); assert.equal(pending[0].state, "unknown");
    assert.equal(f.taskCalls(b.task_id, "repair-checkpoint").length, 0);
    await assert.rejects(f.controller.send(a.s.id, "Do not hide unknown with another task", 100000));
    assert.equal(f.tasks.size, 2); unchangedA(f, a);
  } finally { await f.clean(); }
});

test("211 native-failed B without completed proof cannot inherit A completion seal", async () => {
  const f = await secondRootFixture(); try {
    const a = await completedA(f); f.next("failed", "failed"); const v = await f.controller.send(a.s.id, "B native did not complete", 230000);
    const b = [...f.tasks.values()][1]; assert.equal(v.repairPending, undefined); assert.equal(v.task.status, "failed");
    assert.equal(f.taskCalls(b.task_id, "repair-checkpoint").length, 0); assert.equal(b.turns, 1); unchangedA(f, a);
  } finally { await f.clean(); }
});

test("211 concurrent B corrections/send admit at most one continuation and never task C", async () => {
  const f = await secondRootFixture(); let enter!: () => void, release!: () => void;
  const entered = new Promise<void>(r => { enter = r; }), gate = new Promise<void>(r => { release = r; });
  try {
    const a = await completedA(f), { b, waiting } = await pendingB(f, a.s);
    f.gate(async () => { enter(); await gate; }); const correcting = f.controller.correct(a.s.id, correction(waiting));
    const observed = correcting.then(v => ({ value: v }), error => ({ error })); await entered;
    await assert.rejects(f.controller.correct(a.s.id, correction(waiting)));
    await assert.rejects(f.controller.send(a.s.id, "Must not create C", 900000));
    release(); const result = await observed; assert.ok("value" in result);
    assert.equal(f.tasks.size, 2); assert.equal(b.turns, 2); assert.equal(f.taskCalls(b.task_id, "repair-continuation").length, 1);
    assert.equal(f.taskCalls(b.task_id, "repair-turn-admission").length, 1); unchangedA(f, a);
  } finally { release?.(); await f.clean(); }
});

test("211 synthetic dispatcher can deny follow-up child checkpoint: no native continuation after backend refusal", async () => {
  const f = await secondRootFixture(); try {
    const a = await completedA(f); f.checkpointGuard(task => task.parent_id === null); f.next("failed");
    await assert.rejects(f.controller.send(a.s.id, "B child eligibility is backend-owned", 230000));
    const b = [...f.tasks.values()][1]; assert.equal(b.parent_id, a.a.task_id); assert.equal(b.checkpoint, undefined);
    assert.equal(b.turns, 1); assert.equal(f.taskCalls(b.task_id, "repair-continuation").length, 0);
    assert.equal(f.tasks.size, 2); unchangedA(f, a);
  } finally { await f.clean(); }
});
