// Historical filename; B is an API-created sequential follow-up with parent A.
// Real DB/API qualification with a loopback synthetic provider, NOT Codex E2E.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { hash } from "../src/lib.js";
import { desktopRepairProtocol } from "../src/desktop-repair-continuation.js";
import { enqueueTask } from "../src/task-service.js";
import { principal as authenticatePrincipal } from "../src/auth.js";
import type { FastifyRequest } from "fastify";
import {
  s, installFixtureHooks, sequentialFixture, taskRow, executionRow, holdRow,
  repairRow, budgetRows, snapshot, call, ok, admit, inference, waiting, checkpoint,
  nextBody, turnBody, correction, complete, calls, setProviderMode,
  signedWeb, nativeClient, restoreAfterTest,
} from "./desktop-repair-second-root-211.fixture.js";

installFixtureHooks();
const date = (v: unknown) => new Date(v as string).getTime();

// Fresh task does not mean parentless history: same session's legitimate B keeps
// parent_id=A while all spend/hold/startup authority belongs only to B.
test("211 same native session A finished -> B is a fresh task-local attempt 1 with its own budget, reservation and absolute expiry", async () => {
  const f = await sequentialFixture(), { a, b } = f;
  const at = f.aSnapshot.task, bt = await taskRow(b.created.task_id), be = await executionRow(bt.id);
  assert.equal(bt.parent_id, at.id); assert.equal(bt.attempt, 1); assert.equal(be.startup_attempt, 1);
  assert.equal(bt.budget_micros, "2000000"); assert.equal(at.budget_micros, "1000000");
  assert.equal(bt.accrued_micros, "0"); assert.equal(bt.charged_micros, "0");
  assert.equal((await holdRow(bt.id)).amount_micros, "2000000"); assert.equal((await holdRow(bt.id)).status, "reserved");
  assert.ok(["released", "settled"].includes(f.aSnapshot.hold.status));
  assert.equal(be.startup_state, "preparing"); assert.equal(be.startup_turn_key, null); assert.equal(be.repair_state, "none");
  assert.equal(await repairRow(bt.id), undefined); assert.equal((await ok(b.c, "GET", b.url + "/repair")).repair, null);
  assert.ok(date(be.startup_deadline_at) >= f.startAt + 299000); assert.equal(date(be.startup_deadline_at), date(be.credential_expires_at));
  assert.ok(date(be.started_at) >= date(f.aSnapshot.execution.finished_at));
  assert.notEqual(be.credential_hash, f.aSnapshot.execution.credential_hash);
  assert.notEqual(b.begun.credential.token, a.begun.credential.token);
  await admit(b);
  const r = await inference(b.begun.credential.token); assert.equal(r.statusCode, 200, r.body);
  const budget = await budgetRows(bt.id); assert.equal(budget.length, 1); assert.equal(budget[0].task_id, bt.id); assert.equal(budget[0].amount_micros, "2000000");
  assert.deepEqual(await snapshot(at.id), f.aSnapshot);
});

test("211 B completed-failure checkpoint permits exactly one same-B correction, retains original hold/deadline, charges B cumulatively and never rebudgets settled A", async () => {
  const f = await sequentialFixture({ aRepair: true, aPaid: true }), { a, b } = f;
  assert.equal(f.aSnapshot.repair.state, "closed"); assert.equal(f.aSnapshot.task.charged_micros, "30");
  assert.equal(f.aSnapshot.hold.status, "settled");
  const original = await taskRow(b.created.task_id), hold = await holdRow(original.id), started = await executionRow(original.id);
  const w = await waiting(b), pending = await taskRow(original.id);
  assert.equal(pending.parent_id, a.created.task_id); assert.equal(pending.status, "needs_input"); assert.equal(pending.accrued_micros, "30");
  assert.equal(w.repair.task_id, original.id); assert.equal(w.repair.state, "waiting"); assert.equal(w.repair.remaining_budget_micros, "1999970");
  assert.equal(date(w.repair.deadline_at), date(started.startup_deadline_at)); assert.deepEqual(await holdRow(original.id), hold);
  assert.equal((await executionRow(original.id)).client_report, null);
  const before = calls(); assert.equal((await inference(b.begun.credential.token)).statusCode, 401); assert.equal(calls(), before);
  assert.equal((await call(b.c, "POST", b.url + "/finish", complete)).status, 409, "checkpoint is not settlement");
  const x = await correction(b, w, true), current = await taskRow(original.id), exec = await executionRow(original.id);
  assert.equal(current.id, original.id); assert.equal(current.parent_id, a.created.task_id); assert.equal(current.attempt, original.attempt);
  assert.equal(current.budget_micros, original.budget_micros); assert.equal(exec.startup_attempt, 1);
  assert.equal(exec.startup_turn_key, w.startupKey); assert.equal(exec.startup_contract_sha256, started.startup_contract_sha256);
  assert.equal(date(exec.startup_deadline_at), date(started.startup_deadline_at)); assert.equal(date(x.prepared.credential.expires_at), date(started.credential_expires_at));
  assert.deepEqual(await holdRow(original.id), hold); assert.notEqual(x.prepared.credential.token, b.begun.credential.token);
  const done = await ok(b.c, "POST", b.url + "/finish", { ...complete, turn_id: "B-corrected", output: "B correction result only" });
  assert.equal(done.status, "succeeded"); assert.equal(done.charged_micros, "60");
  assert.equal((await taskRow(original.id)).accrued_micros, "60"); assert.equal((await repairRow(original.id)).state, "closed");
  assert.equal((await holdRow(original.id)).status, "settled");
  for (const id of [a.created.task_id, original.id]) {
    assert.equal((await s.db.control.query("SELECT count(*)::int n FROM reservations WHERE task_id=$1", [id])).rows[0].n, 1);
    assert.equal((await s.db.control.query("SELECT count(*)::int n FROM ledger WHERE task_id=$1 AND kind='charge'", [id])).rows[0].n, 1);
  }
  assert.equal((await call(b.c, "POST", b.url + "/repair-continuation", x.body, x.key)).status, 409);
  assert.equal((await call(a.c, "POST", a.url + "/start", { ...a.fields, startup_protocol: a.begun.startup.protocol })).status, 409);
  assert.deepEqual(await snapshot(a.created.task_id), f.aSnapshot, "A's settled payment, budget, hold and closed proof never change");
  const requests = (await s.db.control.query("SELECT * FROM current_ai_provider_requests WHERE task_id=$1 AND channel='generation'", [original.id])).rows;
  assert.equal(requests.length, 2); assert.ok(requests.every(r => r.task_id === original.id && r.usage_known && r.cost_state !== "unknown"));
  const inputCounts = (await s.db.control.query("SELECT * FROM current_ai_provider_requests WHERE task_id=$1 AND channel='input_count'", [original.id])).rows;
  assert.ok(inputCounts.length > 0); assert.ok(inputCounts.every(r => r.task_id === original.id && r.actor_id === b.c.id && r.usage_known && r.cost_state === "known"));
});

test("211 A closed checkpoint, old secret, original startup key and repair turn key cannot authorize B", async () => {
  const f = await sequentialFixture({ aRepair: true }), { a, b } = f, before = calls();
  const x = f.aCorrection!;
  // The original credential was rotated away; a finished correction credential
  // still matches its owner record but cannot pass the closed repair authority.
  const originalDenied = await inference(a.begun.credential.token);
  assert.equal(originalDenied.statusCode, 401); assert.equal(originalDenied.json().error.code, "DESKTOP_CREDENTIAL_REQUIRED");
  const correctionDenied = await inference(x.prepared.credential.token);
  assert.equal(correctionDenied.statusCode, 409); assert.equal(correctionDenied.json().error.code, "DESKTOP_REPAIR_TURN_NOT_ADMITTED");
  assert.equal((await call(b.c, "POST", b.url + "/repair-checkpoint", f.aWaiting.body, f.aWaiting.key)).status, 409);
  assert.equal((await call(b.c, "POST", b.url + "/repair-continuation", x.body, x.key)).status, 409);
  assert.equal((await call(b.c, "POST", b.url + "/turn-admission", a.binding, f.aStartupKey)).status, 409);
  assert.equal((await call(b.c, "POST", b.url + "/repair-turn-admission", x.turn, x.turnKey)).status, 409);
  assert.equal(calls(), before); assert.equal(await repairRow(b.created.task_id), undefined);
  assert.equal((await executionRow(b.created.task_id)).startup_turn_key, null);
  assert.deepEqual(await snapshot(a.created.task_id), f.aSnapshot);
});

test("211 new B never inherits A continuation; its one fresh correction receipt is owner-only and cp_app cannot mutate control proof", async () => {
  const f = await sequentialFixture({ aRepair: true }), { a, b } = f;
  assert.equal((await executionRow(b.created.task_id)).repair_state, "none"); assert.equal(await repairRow(b.created.task_id), undefined);
  const w = await waiting(b, false), body = nextBody(b, w.repair), ka = randomUUID(), kb = randomUUID();
  assert.notEqual(w.repair.id, f.aWaiting.repair.id);
  const denied = await call(b.c, "POST", b.url + "/repair-continuation", { ...body, checkpoint_id: f.aWaiting.repair.id }, f.aCorrection!.key);
  assert.equal(denied.status, 409);
  const replies = await Promise.all([call(b.c, "POST", b.url + "/repair-continuation", body, ka), call(b.c, "POST", b.url + "/repair-continuation", body, kb)]);
  assert.deepEqual(replies.map(r => r.status).sort(), [200, 409]);
  const winner = replies.findIndex(r => r.status === 200), prepared = replies[winner].data;
  const replay = await ok(b.c, "POST", b.url + "/repair-continuation", body, winner === 0 ? ka : kb);
  assert.equal(replay.credential.token, prepared.credential.token); assert.equal(replay.repair.continuation_key, prepared.repair.continuation_key);
  const turn = turnBody(b, prepared), key = randomUUID();
  await ok(b.c, "POST", b.url + "/repair-turn-admission", turn, key); await ok(b.c, "POST", b.url + "/repair-turn-admission", turn, key);
  assert.equal((await call(b.c, "POST", b.url + "/repair-turn-admission", turn)).status, 409);
  assert.equal((await call(b.c, "POST", b.url + "/repair-checkpoint", checkpoint(b))).status, 409, "no second repair boundary on same B");
  const visible = await s.db.tx(tx => tx.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1", [b.created.task_id]), b.tenant, false, b.c.id);
  assert.equal(visible.rows.length, 1);
  const hidden = await s.db.tx(tx => tx.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1", [b.created.task_id]), randomUUID(), false, b.c.id);
  assert.equal(hidden.rows.length, 0);
  await assert.rejects(s.db.tx(tx => tx.query("UPDATE desktop_repair_continuations SET known_charge_micros=0 WHERE task_id=$1", [b.created.task_id]), b.tenant, false, b.c.id), { code: "42501" });
  assert.deepEqual(await snapshot(a.created.task_id), f.aSnapshot);
});

test("211 B repair_pending stays the only active same-session execution and C cannot begin through API or unique index", async () => {
  const { a, b } = await sequentialFixture(), w = await waiting(b, false), before = calls();
  const c = await call(b.c, "POST", b.base, { ...b.fields, title: "C must not begin", prompt: "Do not bypass B pending", role_key: "fullstack", budget_micros: 3000000 });
  assert.equal(c.status, 409); assert.equal(c.data.error.code, "DESKTOP_SESSION_BINDING_CHANGED");
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM desktop_executions WHERE local_session_id=$1", [b.fields.local_session_id])).rows[0].n, 2);
  assert.equal((await executionRow(a.created.task_id)).state, "finished"); assert.equal((await executionRow(b.created.task_id)).state, "repair_pending");
  // A real queued private desktop task must pass the owner trigger BEFORE this
  // insertion can test the active-session index. Roll back its hold with the error.
  let attemptedTask: string | undefined;
  const existingTaskCount = (await s.db.control.query("SELECT count(*)::int n FROM tasks WHERE tenant_id=$1", [b.tenant])).rows[0].n;
  // Invoke the actual native credential/session validator, never fabricate a Principal.
  const principal = await authenticatePrincipal(s.db, { headers: { authorization: "Bearer " + b.c.access_token },
    cookies: {}, method: "POST" } as FastifyRequest);
  assert.equal(principal.id, b.c.id); assert.equal(principal.audience, "native");
  await assert.rejects(s.db.tx(async tx => {
    const currentB = (await tx.query("SELECT * FROM tasks WHERE id=$1", [b.created.task_id])).rows[0];
    assert.equal(principal.authVersion, currentB.actor_auth_version);
    const queued = await enqueueTask(tx, s.db, s.catalog, principal, b.tenant, b.project,
      { title: "Rollback-only C ownership fixture", prompt: "No native launch or paid dispatch",
        role_key: currentB.role_key, budget_micros: 10000, parent_id: a.created.task_id }, randomUUID(), { execution_location: "desktop", role_hash: currentB.role_hash });
    attemptedTask = queued.id;
    assert.equal(queued.status, "queued"); assert.equal(queued.attempt, 0); assert.equal(queued.private_owner, b.c.id);
    assert.equal((await tx.query("SELECT status FROM reservations WHERE task_id=$1", [queued.id])).rows[0].status, "reserved");
    await tx.query("INSERT INTO desktop_executions(task_id,tenant_id,project_id,actor_id,device_id,local_session_id,native_family_id,workspace_hash,runtime_sha256,method_tools_version) SELECT $1,tenant_id,project_id,actor_id,device_id,local_session_id,native_family_id,workspace_hash,runtime_sha256,method_tools_version FROM desktop_executions WHERE task_id=$2", [queued.id, b.created.task_id]);
    // A regression removing the index must still never COMMIT this probe.
    throw new Error("Active-session unique probe unexpectedly inserted a second execution");
  }, b.tenant, true, b.c.id), (e: any) => e.code === "23505" && e.constraint === "desktop_one_active_session");
  assert.ok(attemptedTask); assert.equal(await taskRow(attemptedTask), undefined); assert.equal(await holdRow(attemptedTask), undefined);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM tasks WHERE tenant_id=$1", [b.tenant])).rows[0].n, existingTaskCount);
  assert.equal(calls(), before); assert.equal((await repairRow(b.created.task_id)).id, w.repair.id);
});

test("211 B correction requires its current actor/native family and current project permission", async () => {
  const { b } = await sequentialFixture(), w = await waiting(b, false), body = nextBody(b, w.repair), before = calls();
  assert.equal((await call(undefined, "POST", b.url + "/repair-continuation", body)).status, 401);
  const other = await nativeClient(await signedWeb());
  assert.ok([403, 404].includes((await call(other, "POST", b.url + "/repair-continuation", body)).status));
  const otherFamily = await nativeClient(b.web);
  assert.equal((await call(otherFamily, "POST", b.url + "/repair-continuation", body)).status, 404);
  restoreAfterTest(() => s.db.control.query("UPDATE projects SET archived=false WHERE id=$1", [b.project]));
  await s.db.control.query("UPDATE projects SET archived=true WHERE id=$1", [b.project]);
  assert.ok([403, 404].includes((await call(b.c, "POST", b.url + "/repair-continuation", body)).status));
  assert.equal((await repairRow(b.created.task_id)).state, "waiting"); assert.equal(calls(), before);
});

test("211 B original absolute expiry cannot be revived by heartbeat, preparation or a fresh correction key", async () => {
  const { b } = await sequentialFixture(), w = await waiting(b, false), original = await executionRow(b.created.task_id), before = calls();
  // Move this test-owned credential expiry backwards only. Do not change its
  // immutable startup deadline, repair deadline or lease to create extra time.
  await s.db.control.query("UPDATE desktop_executions SET credential_expires_at=clock_timestamp()-interval '1 second' WHERE task_id=$1", [b.created.task_id]);
  assert.equal((await call(b.c, "POST", b.url + "/heartbeat", {})).status, 409);
  assert.equal((await call(b.c, "POST", b.url + "/repair-continuation", nextBody(b, w.repair))).status, 409);
  const current = await executionRow(b.created.task_id);
  assert.equal(date(current.startup_deadline_at), date(original.startup_deadline_at)); assert.ok(date(current.credential_expires_at) < Date.now());
  assert.equal(date((await repairRow(b.created.task_id)).deadline_at), date(original.startup_deadline_at));
  assert.equal((await repairRow(b.created.task_id)).state, "waiting"); assert.equal(calls(), before);
});

test("211 B unknown provider usage from real loopback dispatch fences checkpoint and never becomes zero/known cost", async () => {
  const f = await sequentialFixture(), { b } = f; await admit(b);
  setProviderMode("unknown"); await inference(b.begun.credential.token); setProviderMode("known");
  const rows = (await s.db.control.query("SELECT * FROM current_ai_provider_requests WHERE task_id=$1 AND channel='generation'", [b.created.task_id])).rows;
  assert.equal(rows.length, 1); assert.equal(rows[0].state, "unknown"); assert.equal(rows[0].usage_known, false); assert.equal(rows[0].cost_state, "unknown");
  const inputCounts = (await s.db.control.query("SELECT * FROM current_ai_provider_requests WHERE task_id=$1 AND channel='input_count'", [b.created.task_id])).rows;
  assert.ok(inputCounts.length > 0); assert.ok(inputCounts.every(r => r.task_id === b.created.task_id && r.actor_id === b.c.id && r.usage_known && r.cost_state === "known"));
  const before = calls(), r = await call(b.c, "POST", b.url + "/repair-checkpoint", checkpoint(b));
  assert.equal(r.status, 409); assert.equal(r.data.error.code, "DESKTOP_REPAIR_USAGE_UNSAFE");
  assert.equal((await repairRow(b.created.task_id)).state, "closed"); assert.equal((await executionRow(b.created.task_id)).state, "stopping");
  assert.equal((await inference(b.begun.credential.token)).statusCode, 401); assert.equal(calls(), before);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM ledger WHERE task_id=$1 AND kind='charge'", [b.created.task_id])).rows[0].n, 0);
  const after = (await s.db.control.query("SELECT * FROM current_ai_provider_requests WHERE task_id=$1 AND channel='generation'", [b.created.task_id])).rows[0];
  assert.equal(after.state, "unknown"); assert.equal(after.cost_state, "unknown"); assert.equal(after.usage_known, false);
  assert.deepEqual(await snapshot(f.a.created.task_id), f.aSnapshot);
});

test("211 B accepted tool operation blocks repair without pretending the side effect never occurred", async () => {
  const f = await sequentialFixture(), { b } = f; await admit(b); const before = calls();
  // Durable accepted-company-operation fixture on cp_control, not fabricated
  // native success. Its unresolved effect stays accepted/reconciling forever.
  const operation = (await s.db.control.query("INSERT INTO tool_operations(tenant_id,task_id,call_id,action,state,input_hash) VALUES($1,$2,$3,'file_write','accepted',$4) RETURNING *", [b.tenant, b.created.task_id, randomUUID(), hash("accepted synthetic operation")])).rows[0];
  const r = await call(b.c, "POST", b.url + "/repair-checkpoint", checkpoint(b));
  assert.equal(r.status, 409); assert.equal(r.data.error.code, "DESKTOP_REPAIR_USAGE_UNSAFE");
  assert.equal((await repairRow(b.created.task_id)).state, "closed"); assert.equal(calls(), before);
  const retained = (await s.db.control.query("SELECT * FROM tool_operations WHERE id=$1", [operation.id])).rows[0];
  assert.equal(retained.state, "accepted"); assert.equal(retained.task_id, b.created.task_id);
  assert.equal((await holdRow(b.created.task_id)).status, "reserved");
  assert.deepEqual(await snapshot(f.a.created.task_id), f.aSnapshot);
});

test("211 sequential ancestry proof rejects cancelled/failed/quarantined/special ancestors and wrong device binding without borrowing A hold", async () => {
  const f = await sequentialFixture(), { a, b } = f, at = f.aSnapshot.task;
  await admit(b); const before = calls();
  const checks: [string, unknown[]][] = [
    ["UPDATE tasks SET cancel_requested=true WHERE id=$1", [at.id]],
    ["UPDATE tasks SET status='failed' WHERE id=$1", [at.id]],
    ["UPDATE tasks SET content_state='quarantined' WHERE id=$1", [at.id]],
    ["UPDATE tasks SET input_context=$2 WHERE id=$1", [at.id, { ...at.input_context, workflow_marker: "not an ordinary sequential parent" }]],
  ];
  for (const [change, args] of checks) {
    // Roll back the complete negative fixture, including status-trigger effects.
    // No permanent deletion/restoration and no immutable identity mutation.
    const rollback = new Error("rollback owned 211 ancestry predicate fixture");
    await assert.rejects(s.db.tx(async tx => {
      assert.equal((await tx.query("SELECT desktop_repair_scope_211($1) allowed", [b.created.task_id])).rows[0].allowed, true);
      await tx.query(change, args);
      assert.equal((await tx.query("SELECT desktop_repair_scope_211($1) allowed", [b.created.task_id])).rows[0].allowed, false);
      throw rollback;
    }, b.tenant, true, b.c.id), (e: any) => e === rollback || (change.includes("input_context") && e.code === "23514"));
    assert.equal(await repairRow(b.created.task_id), undefined, "ancestor negative probe must not leave a repair proof");
    assert.deepEqual(await snapshot(a.created.task_id), f.aSnapshot, "negative fixture is fully rolled back");
  }
  // Exercise immutable identity through the request boundary, not an UPDATE.
  const wrongDevice = await call(b.c, "POST", b.url + "/repair-checkpoint", { ...checkpoint(b), device_id: randomUUID() });
  assert.equal(wrongDevice.status, 409); assert.equal(wrongDevice.data.error.code, "DESKTOP_SESSION_BINDING_CHANGED");
  assert.equal(await repairRow(b.created.task_id), undefined);
  assert.equal(calls(), before); assert.equal((await holdRow(a.created.task_id)).status, f.aSnapshot.hold.status);
  assert.equal((await holdRow(b.created.task_id)).amount_micros, "2000000");
  assert.deepEqual(await snapshot(a.created.task_id), f.aSnapshot);
});

test("211 settled A source withdrawal blocks waiting-B continuation and prepared-B turn/inference without new provider spend", async () => {
  for (const stage of ["waiting", "prepared"] as const) {
    const f = await sequentialFixture({ aSource: true }), { a, b } = f, w = await waiting(b, false);
    const proof = (await s.db.control.query("SELECT * FROM task_source_reads WHERE task_id=$1 AND kind='asset_version'", [a.created.task_id])).rows;
    assert.equal(proof.length, 1); assert.equal(proof[0].asset_version_id, f.aSource.version_id);
    assert.equal((await s.db.tx(tx => tx.query("SELECT desktop_repair_scope_211($1) allowed", [b.created.task_id]), b.tenant, true, b.c.id)).rows[0].allowed, true);
    const prepared = stage === "prepared" ? await ok(b.c, "POST", b.url + "/repair-continuation", nextBody(b, w.repair)) : undefined;
    const before = calls(), hold = await holdRow(b.created.task_id);
    const deleted = await call(b.web, "POST", b.base.replace("/desktop-executions", "/deletions"), { target_type: "asset", target_id: f.aSource.id, project_id: b.project, reason: "Withdraw original A source before B repair proceeds" });
    assert.equal(deleted.status, 202, JSON.stringify(deleted.data));
    assert.equal((await s.db.control.query("SELECT state FROM assets WHERE id=$1", [f.aSource.id])).rows[0].state, "deleted");
    assert.equal((await taskRow(a.created.task_id)).content_state, "active", "ancestor itself remains active; actual source was withdrawn");
    assert.equal((await s.db.tx(tx => tx.query("SELECT desktop_repair_scope_211($1) allowed", [b.created.task_id]), b.tenant, true, b.c.id)).rows[0].allowed, false);
    if (prepared) {
      const turn = await call(b.c, "POST", b.url + "/repair-turn-admission", turnBody(b, prepared));
      assert.ok([404, 409].includes(turn.status), JSON.stringify(turn.data));
      const inferenceDenied = await inference(prepared.credential.token);
      assert.ok([404, 409].includes(inferenceDenied.statusCode), inferenceDenied.body);
    } else {
      const denied = await call(b.c, "POST", b.url + "/repair-continuation", nextBody(b, w.repair));
      assert.ok([404, 409].includes(denied.status), JSON.stringify(denied.data));
    }
    assert.equal(calls(), before); assert.deepEqual(await holdRow(b.created.task_id), hold);
    assert.equal((await holdRow(a.created.task_id)).status, f.aSnapshot.hold.status);
    assert.equal((await taskRow(a.created.task_id)).charged_micros, f.aSnapshot.task.charged_micros);
    const cancelled = await ok(b.c, "POST", b.url + "/cancel", {});
    assert.equal(cancelled.cancel_requested, true); assert.equal((await repairRow(b.created.task_id)).state, "closed");
    if (stage === "waiting") {
      assert.equal(cancelled.status, "cancelled"); assert.equal(cancelled.state, "finished");
    } else {
      // Running cancellation is an intent, not proof that the local process ended.
      assert.equal(cancelled.status, "running"); assert.equal(cancelled.state, "running");
      assert.equal((await holdRow(b.created.task_id)).status, "reserved");
      const cancelledInference = await inference(prepared!.credential.token);
      assert.equal(cancelledInference.statusCode, 409); assert.equal(cancelledInference.json().error.code, "DESKTOP_REPAIR_SCOPE_UNSUPPORTED");
      const finished = await ok(b.c, "POST", b.url + "/finish", { ...complete, status: "interrupted",
        thread_id: w.body.thread_id, turn_id: w.body.turn_id, output: "" });
      assert.equal(finished.status, "cancelled"); assert.equal(finished.state, "finished");
    }
    assert.equal((await taskRow(b.created.task_id)).status, "cancelled");
    assert.equal((await executionRow(b.created.task_id)).state, "finished");
    assert.equal((await holdRow(b.created.task_id)).status, "released");
    assert.equal((await taskRow(b.created.task_id)).charged_micros, "0"); assert.equal(calls(), before);
    assert.equal((await taskRow(a.created.task_id)).charged_micros, f.aSnapshot.task.charged_micros);
    // Permanent source withdrawal is never restored by fixture cleanup.
  }
});

