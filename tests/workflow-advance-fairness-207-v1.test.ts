import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Database } from "../src/db.js";
import { defaults } from "../src/plans.js";
import { authorizeTaskPlan } from "../src/plans.js";
import { reserve, settle } from "../src/billing.js";
import { freezeTaskCapabilities } from "../src/capability-bindings.js";
import { freezeTaskSkills } from "../src/skill-lifecycle.js";
import { canonical, hash } from "../src/lib.js";
import { advanceWorkflows } from "../src/business.js";
import { advanceCloudWorkflows, cloudWorkflowDefinition, publicCloudRun } from "../src/cloud-workflows.js";
import { claimWorkflowAdvanceCandidates } from "../src/workflow-advance-cursor.js";
import { s, startFixture, stopFixture, user, ok, decision } from "./workflow-handoff-fixture-145-v1.js";

// Reuse only isolatedTestEnvironment startup and HTTP login helpers, NOT the
// old template-adoption fixture: its native Codex preflight is outside this test.
// Explicit zero-usage DB-state fixtures below are not template/native execution
// evidence. All triggers, RLS, hashes, fee holds and scheduler checks stay enabled.
before(() => startFixture(), { timeout: 900000 });
after(stopFixture);
const waiting = ["paused", "needs_input", "awaiting_approval"];
const definition = { steps: [{ kind: "codex", role_key: "assistant", prompt: "Produce the explicitly synthetic fairness receipt.", budget_micros: 100000 }] };
const row = async (id: string) => (await s.db.control.query("SELECT * FROM workflow_runs WHERE id=$1", [id])).rows[0];
const tick = async (privatePool: boolean) => privatePool
  ? advanceCloudWorkflows(s.db, s.catalog, s.storage)
  : advanceWorkflows(s.db, s.catalog, s.storage);

async function fixture() {
  const owner = await user();
  const w = await ok(owner, "POST", "/v1/tenants", { name: "207 isolated fair queue", project_name: "Explicit synthetic DB states" });
  const tenant: string = w.tenant.id, project: string = w.project.id;
  await ok(owner, "POST", "/v1/tenants/" + tenant + "/demo-credit", {});
  return { owner, tenant, project, base: `/v1/tenants/${tenant}/projects/${project}` };
}

async function capacity(f: Awaited<ReturnType<typeof fixture>>) {
  await s.db.control.query("UPDATE wallets SET credit_limit_micros=100000000 WHERE tenant_id=$1", [f.tenant]);
  await s.db.control.query(
    "INSERT INTO entitlements(tenant_id,plan,starts_at,ends_at,reason,plan_body) VALUES($1,'business',now()-interval '1 minute',now()+interval '1 day','Isolated fairness fixture; no payment or live AI',$2)",
    [f.tenant, { ...defaults.business, max_active_tasks: 64 }],
  );
}

async function poolFixture(privatePool: boolean) {
  const f = await fixture();
  await capacity(f);
  const ids: string[] = [];
  if (privatePool) {
    // Authoritative, explicitly synthetic DB-state lineage: real user/member,
    // plan authorization, frozen capabilities/skills, reservation, live task fence
    // and DB-generated publication source snapshot. No trigger is disabled and
    // no native/runtime preflight or model call is represented as having run.
    const prepared = await s.db.tx(async (tx) => {
      const actor = (await tx.query("SELECT * FROM users WHERE id=$1", [f.owner.id])).rows[0];
      const role = s.catalog.role("workflow-consultant");
      const plan = await authorizeTaskPlan(tx, f.tenant, f.owner.id, role, 1000000);
      const origin = (await tx.query(
        "INSERT INTO tasks(tenant_id,project_id,created_by,title,prompt,role_key,role_hash,budget_micros,idempotency_key,actor_auth_version,mode,private_owner,input_context,plan_snapshot,execution_location) VALUES($1,$2,$3,'207 synthetic origin','Known-zero fixture preparation; no AI request','workflow-consultant',$4,1000000,$5,$6,'execute',$3,'{}'::jsonb,$7,'cloud') RETURNING *",
        [f.tenant, f.project, f.owner.id, s.catalog.digest(role), randomUUID(), actor.auth_version, plan],
      )).rows[0];
      await freezeTaskCapabilities(tx, s.db.config, s.catalog, origin);
      await freezeTaskSkills(tx, s.catalog, origin);
      await reserve(tx, f.tenant, origin.id, 1000000);
      const reason = (await tx.query("SELECT claim_execution_capacity($1,'text',64,$2) AS reason", [origin.id, randomUUID()])).rows[0].reason;
      assert.equal(reason, null, "real task capacity/fence admits explicit synthetic origin");
      await tx.query("SELECT set_config('app.task_id',$1,true)", [origin.id]);
      const body = cloudWorkflowDefinition.parse(definition);
      const hashes = { assistant: s.catalog.digest(s.catalog.role("assistant")) };
      const requests: any[] = [];
      for (let i = 0; i < 21; i++) {
        const w = (await tx.query("INSERT INTO workflows(tenant_id,project_id,name,definition,created_by,execution_location,private_owner,origin_task_id,state) VALUES($1,$2,$3,$4,$5,'cloud',$5,$6,'published') RETURNING *", [f.tenant, f.project, "207 private fair queue " + i, body, f.owner.id, origin.id])).rows[0];
        await tx.query("INSERT INTO workflow_versions(workflow_id,version,tenant_id,project_id,private_owner,definition,definition_hash,role_hashes,source_refs,published_at) VALUES($1,1,$2,$3,$4,$5,$6,$7,publication_input_sources(NULL,$8),clock_timestamp())", [w.id, f.tenant, f.project, f.owner.id, body, hash(canonical(body)), hashes, origin.id]);
        const run = (await tx.query("INSERT INTO workflow_runs(tenant_id,project_id,workflow_id,created_by,actor_auth_version,definition,workflow_version,role_hashes,execution_location,private_owner,origin_task_id,state,input_values,input_files,input_hash) VALUES($1,$2,$3,$4,$5,$6,1,$7,'cloud',$4,$8,'awaiting_approval','{}'::jsonb,'[]'::jsonb,NULL) RETURNING *", [f.tenant, f.project, w.id, f.owner.id, actor.auth_version, body, hashes, origin.id])).rows[0];
        requests.push(publicCloudRun(run));
      }
      await settle(tx, f.tenant, origin.id, 0, f.owner.id);
      await tx.query("UPDATE tasks SET status='succeeded',output='Explicit known-zero DB-state fixture; no model execution',input_tokens=0,output_tokens=0,lease_until=NULL WHERE id=$1", [origin.id]);
      return { requests, originId: origin.id };
    }, f.tenant, true, f.owner.id);
    const origin = (await s.db.control.query("SELECT status,charged_micros FROM tasks WHERE id=$1", [prepared.originId])).rows[0];
    assert.equal(origin.status, "succeeded"); assert.equal(String(origin.charged_micros), "0");
    for (const run of prepared.requests) {
      const approved = await ok(f.owner, "POST", f.base + "/cloud-workflows/runs/" + run.id + "/decision", decision(run));
      assert.equal(approved.run.state, "running");
      ids.push(run.id);
    }
  } else {
    const workflow = await ok(f.owner, "POST", f.base + "/workflows", { name: "Shared fairness check", definition });
    await ok(f.owner, "POST", f.base + "/workflows/" + workflow.id + "/publish", {});
    for (let i = 0; i < 21; i++) ids.push((await ok(f.owner, "POST", f.base + "/workflows/" + workflow.id + "/run", {})).id);
  }
  assert.equal(ids.length, 21);
  // Distinct old timestamps make the legacy LIMIT 20 counterexample unambiguous.
  await s.db.control.query(
    "UPDATE workflow_runs r SET created_at=clock_timestamp()-interval '1 day'+selected.n*interval '1 second' FROM unnest($1::uuid[]) WITH ORDINALITY selected(id,n) WHERE r.id=selected.id", [ids],
  );
  await tick(privatePool);
  for (const id of ids.slice(0, 20)) assert.ok((await row(id)).active_task, "admitted first-batch child " + id);
  assert.equal((await row(ids[20])).active_task, null);
  // Explicit persisted waiting-state fixtures, not invented scheduling mocks.
  for (let i = 0; i < 20; i++) await s.db.control.query("UPDATE tasks SET status=$2,lease_until=NULL WHERE id=$1", [(await row(ids[i])).active_task, waiting[i % waiting.length]]);
  return { ...f, ids, privatePool };
}

async function quiesce(f: Awaited<ReturnType<typeof poolFixture>>) {
  // Keep later cases isolated without deleting evidence or changing old tests.
  await s.db.control.query("UPDATE workflow_runs SET state='cancelled' WHERE id=ANY($1::uuid[])", [f.ids]);
}

for (const privatePool of [false, true]) test((privatePool ? "private" : "shared") + " pool reaches run 21 behind 20 waiting children, finalizes terminal child and rechecks revocation", { timeout: 300000 }, async () => {
  const f = await poolFixture(privatePool);
  try {
    const old = (await s.db.control.query(
      "SELECT id FROM workflow_runs WHERE state='running' AND execution_location='cloud' AND (private_owner IS NOT NULL)=$1::boolean ORDER BY created_at LIMIT 20", [privatePool],
    )).rows.map((r) => r.id);
    assert.deepEqual(old, f.ids.slice(0, 20));
    assert.ok(!old.includes(f.ids[20]), "legacy selector still excludes runnable run 21");
    // No TTL expiration is needed: durable metadata moves unchanged waiting runs
    // behind the never-checked candidate on the very next bounded tick.
    await tick(privatePool);
    const next = await row(f.ids[20]);
    assert.ok(next.active_task, "run 21 gets a real admitted child");
    assert.equal(next.state, "running");
    for (const id of f.ids.slice(0, 20)) assert.equal((await row(id)).state, "running");
    // Known-zero fixture completion, not a native or model execution claim.
    // Fee admission/holds were real scheduler enqueueTask operations above.
    await s.db.tx(async (tx) => {
      await settle(tx, f.tenant, next.active_task, 0, f.owner.id);
      await tx.query("UPDATE tasks SET status='succeeded',output='Explicit known-zero synthetic fairness receipt',input_tokens=0,output_tokens=0,lease_until=NULL WHERE id=$1", [next.active_task]);
    }, f.tenant, true, f.owner.id);
    const completed = (await s.db.control.query("SELECT status,charged_micros FROM tasks WHERE id=$1", [next.active_task])).rows[0];
    assert.equal(completed.status, "succeeded"); assert.equal(String(completed.charged_micros), "0");
    for (let n = 0; n < 3 && (await row(next.id)).state === "running"; n++) await tick(privatePool);
    const done = await row(next.id);
    assert.equal(done.state, "succeeded");
    assert.equal(done.cursor, 1);
    assert.equal(done.active_task, null);
    assert.ok(done.results.length > 0);
    if (privatePool) assert.equal((await s.db.control.query("SELECT count(*)::int AS n FROM tasks WHERE cloud_workflow_run_id=$1", [next.id])).rows[0].n, 1);
    else assert.equal((await s.db.control.query("SELECT count(*)::int AS n FROM tasks WHERE idempotency_key=$1", ["workflow:" + next.id + ":0"])).rows[0].n, 1);
    // Waiting children remain candidates: an actor auth change is checked on a
    // subsequent rotation rather than hidden by a WHERE active_task exclusion.
    await s.db.control.query("UPDATE users SET auth_version=auth_version+1 WHERE id=$1", [f.owner.id]);
    await tick(privatePool);
    for (const id of f.ids.slice(0, 20)) assert.ok(["failed", "cancelled"].includes((await row(id)).state), "waiting run sees revocation");
  } finally { await quiesce(f); }
});

test("claim metadata survives a new Database, skips locked rows with full-batch replacement, keeps business columns, and deterministically breaks equal-created ties", { timeout: 300000 }, async () => {
  const f = await poolFixture(false);
  try {
    await s.db.control.query("DELETE FROM workflow_advance_checks WHERE run_id=ANY($1::uuid[])", [f.ids]);
    const before = (await s.db.control.query("SELECT to_jsonb(r) AS body FROM workflow_runs r WHERE id=ANY($1::uuid[]) ORDER BY id", [f.ids])).rows;
    const held = await s.db.control.connect();
    let first: Awaited<ReturnType<typeof claimWorkflowAdvanceCandidates>>;
    try {
      await held.query("BEGIN");
      await held.query("SELECT id FROM workflow_runs WHERE id=$1 FOR UPDATE", [f.ids[0]]);
      first = await claimWorkflowAdvanceCandidates(s.db, false);
      assert.equal(first.length, 20);
      assert.deepEqual(first.map((r) => r.id), f.ids.slice(1));
      assert.ok(first.some((r) => r.id === f.ids[20]), "SKIP LOCKED fills the vacated slot");
    } finally { await held.query("ROLLBACK"); held.release(); }
    assert.equal((await s.db.control.query("SELECT count(*)::int n FROM workflow_advance_checks WHERE run_id=ANY($1::uuid[])", [f.ids])).rows[0].n, 20);
    const replacement = new Database(s.db.config);
    try {
      const second = await claimWorkflowAdvanceCandidates(replacement, false, 1);
      assert.deepEqual(second.map((r) => r.id), [f.ids[0]], "durable checked order remains after recreating the Database object");
    } finally { await replacement.close(); }
    assert.deepEqual((await s.db.control.query("SELECT to_jsonb(r) AS body FROM workflow_runs r WHERE id=ANY($1::uuid[]) ORDER BY id", [f.ids])).rows, before, "claim never edits created_at/revision or any other workflow business column");
    const rotated = await claimWorkflowAdvanceCandidates(s.db, false);
    assert.deepEqual(rotated.map((r) => r.id), f.ids.slice(1), "post-claim crash does not starve other checked rows");
    await s.db.control.query("DELETE FROM workflow_advance_checks WHERE run_id=ANY($1::uuid[])", [f.ids]);
    await s.db.control.query("UPDATE workflow_runs SET created_at='2026-10-01T00:00:00Z'::timestamptz WHERE id=ANY($1::uuid[])", [f.ids]);
    assert.deepEqual((await claimWorkflowAdvanceCandidates(s.db, false)).map((r) => r.id), [...f.ids].sort().slice(0, 20));
    // More than a full batch of new arrivals on every round must not make a
    // previously checked waiting run permanently lose to NULL metadata.
    const sentinel = [...f.ids].sort()[0];
    await s.db.control.query("INSERT INTO workflow_advance_checks(run_id,checked_at) SELECT id,statement_timestamp() FROM workflow_runs WHERE id=ANY($1::uuid[]) ON CONFLICT(run_id) DO UPDATE SET checked_at=excluded.checked_at", [f.ids]);
    const workflowId = (await row(sentinel)).workflow_id;
    let lastSeen = 0, visits = 0;
    for (let round = 1; round <= 6; round++) {
      for (let n = 0; n < 21; n++) f.ids.push((await ok(f.owner, "POST", f.base + "/workflows/" + workflowId + "/run", {})).id);
      const checked = await claimWorkflowAdvanceCandidates(s.db, false);
      assert.equal(checked.length, 20);
      if (checked.some((r) => r.id === sentinel)) { lastSeen = round; visits++; }
      assert.ok(round - lastSeen < 4, "old waiting run remains bounded in this finite six-round arrival fixture");
      if (round === 1) assert.ok(checked.some((r) => r.id === sentinel), "NULLS FIRST would instead select 20 newly arrived runs and starve all checked runs");
    }
    assert.ok(visits >= 2, "old waiting run is checked repeatedly while 126 new runs arrive");
    for (const bad of [0, -1, 21, 1.5, NaN, Infinity, "20; DROP TABLE workflow_runs"]) await assert.rejects(claimWorkflowAdvanceCandidates(s.db, false, bad as number), /WORKFLOW_ADVANCE_LIMIT_INVALID/);
    await assert.rejects(claimWorkflowAdvanceCandidates(s.db, "false" as unknown as boolean), /WORKFLOW_ADVANCE_POOL_INVALID/);
  } finally { await quiesce(f); }
});

test("maintenance metadata is FORCE-RLS control-only, with no app or queue read/write grant", async () => {
  const relation = (await s.db.control.query("SELECT relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid='workflow_advance_checks'::regclass")).rows[0];
  assert.deepEqual(relation, { relrowsecurity: true, relforcerowsecurity: true });
  const privileges = (await s.db.control.query(
    "SELECT role,privilege,has_table_privilege(role,'workflow_advance_checks',privilege) AS allowed FROM unnest(ARRAY['cp_app','cp_queue','cp_control']) role CROSS JOIN unnest(ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER']) privilege",
  )).rows;
  for (const p of privileges) assert.equal(p.allowed, p.role === "cp_control" && ["SELECT", "INSERT", "UPDATE", "DELETE"].includes(p.privilege), JSON.stringify(p));
  const publicGrants = (await s.db.control.query("SELECT count(*)::int n FROM pg_class c,aclexplode(c.relacl) a WHERE c.oid='workflow_advance_checks'::regclass AND a.grantee=0")).rows[0].n;
  assert.equal(publicGrants, 0);
  for (const pool of [s.db.app, s.db.queue]) for (const sql of [
    "SELECT * FROM workflow_advance_checks",
    "INSERT INTO workflow_advance_checks(run_id,checked_at) VALUES($1,clock_timestamp())",
    "UPDATE workflow_advance_checks SET checked_at=clock_timestamp()",
    "DELETE FROM workflow_advance_checks",
  ]) await assert.rejects(pool.query(sql, sql.includes("$1") ? [randomUUID()] : []), (e: any) => e.code === "42501");
});
