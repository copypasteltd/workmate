import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { randomUUID } from "node:crypto";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { advanceWorkflows } from "../src/business.js";
import { canonical, hash } from "../src/lib.js";
import { eraseReplayContent } from "../src/access.js";
import { sharedWorkflowApproval } from "../src/shared-workflow-approval.js";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { historyLogin, type HistoryClient } from "./admin-history-fixture.js";

// Native isolated PostgreSQL + real authenticated HTTP routes + actual scheduler.
// These workflows contain only approvals and terminate without any Codex/provider call.
let s: Awaited<ReturnType<typeof buildApp>>;
let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>;
before(async () => {
  isolated = await isolatedTestEnvironment();
  s = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", DEMO_MODE: "true",
    DEV_MAILBOX: "true", WORKER_ENABLED: "false" }), { worker: false });
});
afterEach(async () => {
  await s.db.control.query("UPDATE workflow_runs SET state='cancelled' WHERE private_owner IS NULL AND state IN ('running','awaiting_approval')");
});
after(async () => { try { await s?.app.close(); } finally { await isolated?.cleanup(); } });

async function request(c: HistoryClient, method: "POST" | "GET", url: string, body?: any,
  key: string | null = randomUUID(), csrf = c.csrf) {
  const r = await s.app.inject({ method, url, headers: { origin: s.db.config.WEB_ORIGIN,
    cookie: c.cookie, "x-csrf-token": csrf, ...(c.tenant ? { "x-tenant-id": c.tenant } : {}),
    ...(key === null ? {} : { "idempotency-key": key }) },
    ...(body === undefined ? {} : { payload: body }) });
  return { status: r.statusCode, data: r.json() };
}
async function ok(c: HistoryClient, method: "POST" | "GET", url: string, body?: any, key?: string) {
  const r = await request(c, method, url, body, key);
  assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data;
}
async function fixture() {
  const owner = await historyLogin(s), w = await ok(owner, "POST", "/v1/tenants", {
    name: "210 isolated shared approval company", project_name: "Bound step approvals" });
  owner.tenant = w.tenant.id;
  const tenant = w.tenant.id, project = w.project.id;
  const base = "/v1/tenants/" + tenant + "/projects/" + project;
  const definition = { steps: [{ kind: "approval", message: "Review first decision" },
    { kind: "approval", message: "Independently review second decision" }] };
  const workflow = await ok(owner, "POST", base + "/workflows", { name: "Two bound approvals", definition });
  await ok(owner, "POST", base + "/workflows/" + workflow.id + "/publish", {});
  const run = await ok(owner, "POST", base + "/workflows/" + workflow.id + "/run");
  return { owner, tenant, project, base, workflow, run,
    decision: base + "/workflow-runs/" + run.id + "/decision" };
}
type Fixture = Awaited<ReturnType<typeof fixture>>;
const tick = () => advanceWorkflows(s.db, s.catalog, s.storage);
const row = async (id: string) => (await s.db.control.query("SELECT * FROM workflow_runs WHERE id=$1", [id])).rows[0];
async function listed(f: Fixture) {
  const all = await ok(f.owner, "GET", f.base + "/workflows");
  return all.runs.find((r: any) => r.id === f.run.id);
}
async function pending(f: Fixture) {
  await tick(); const r = await listed(f);
  assert.equal(r.state, "awaiting_approval"); assert.ok(r.approval); return r.approval;
}
function rejected(r: { status: number; data: any }, status: number, code: string) {
  assert.equal(r.status, status, JSON.stringify(r.data)); assert.equal(r.data.error.code, code);
}
async function receipts(f: Fixture) {
  return (await s.db.control.query("SELECT * FROM request_replays WHERE action=$1 ORDER BY created_at", [
    "shared.workflow.decision:" + f.run.id])).rows;
}

test("210 GET projects exactly the persisted approval snapshot and never invents a legacy version", async () => {
  const f = await fixture(); assert.equal((await listed(f)).approval, null);
  const a = await pending(f), r = await row(f.run.id);
  assert.deepEqual(a, { protocol: "shared-workflow-approval-v1", expected_revision: r.revision,
    expected_cursor: r.cursor, definition_hash: hash(canonical(r.definition)), workflow_version: r.workflow_version });
  assert.equal(a.workflow_version, f.workflow.version);
  // Explicit legacy shared fixture: historical NULL is not current workflow.version.
  await s.db.control.query("UPDATE workflow_runs SET workflow_version=NULL WHERE id=$1", [r.id]);
  const legacy = (await listed(f)).approval; assert.equal(legacy.workflow_version, null);
  const accepted = await ok(f.owner, "POST", f.decision, { ...legacy, decision: "approve" });
  assert.equal(accepted.workflow_version, null);
  assert.equal((await listed(f)).approval, null);
});

test("210 old same-key receipt cannot approve the next awaiting step; old binding/new key is rejected", async () => {
  const f = await fixture(), a = await pending(f), key = randomUUID();
  const body = { ...a, decision: "approve" };
  const first = await ok(f.owner, "POST", f.decision, body, key);
  assert.equal(first.cursor, 1); assert.equal(first.revision, a.expected_revision + 1);
  await tick(); const second = await listed(f); assert.equal(second.state, "awaiting_approval");
  assert.equal(second.cursor, 1); const before = await row(f.run.id);
  assert.deepEqual(await ok(f.owner, "POST", f.decision, body, key), first);
  assert.deepEqual(await row(f.run.id), before);
  rejected(await request(f.owner, "POST", f.decision, body), 409, "WORKFLOW_APPROVAL_CHANGED");
  rejected(await request(f.owner, "POST", f.decision, { ...second.approval, decision: "approve" }, key),
    409, "IDEMPOTENCY_CONFLICT");
  assert.deepEqual(await row(f.run.id), before);
  const last = await ok(f.owner, "POST", f.decision, { ...second.approval, decision: "approve" });
  assert.equal(last.cursor, 2); assert.equal(last.revision, first.revision + 1);
  await tick(); const done = await listed(f); assert.equal(done.state, "succeeded"); assert.equal(done.approval, null);
  assert.equal((await receipts(f)).length, 2);
});

test("210 concurrent distinct-key approvals apply exactly one cursor/revision effect", async () => {
  const f = await fixture(), a = await pending(f), body = { ...a, decision: "approve" };
  const out = await Promise.all([request(f.owner, "POST", f.decision, body), request(f.owner, "POST", f.decision, body)]);
  assert.deepEqual(out.map(r => r.status).sort(), [200, 409]);
  rejected(out.find(r => r.status === 409)!, 409, "WORKFLOW_APPROVAL_CHANGED");
  const r = await row(f.run.id); assert.equal(r.cursor, 1); assert.equal(r.revision, a.expected_revision + 1);
  assert.equal((await receipts(f)).length, 1);
});

test("210 concurrent same-key approvals replay one immutable receipt", async () => {
  const f = await fixture(), a = await pending(f), body = { ...a, decision: "approve" }, key = randomUUID();
  const out = await Promise.all([request(f.owner, "POST", f.decision, body, key), request(f.owner, "POST", f.decision, body, key)]);
  assert.deepEqual(out.map(r => r.status), [200, 200]); assert.deepEqual(out[0].data, out[1].data);
  const r = await row(f.run.id); assert.equal(r.cursor, 1); assert.equal(r.revision, a.expected_revision + 1);
  assert.equal((await receipts(f)).length, 1);
});

test("210 hash/revision/cursor/version bindings, strict body and mandatory key fail closed without mutation", async () => {
  const f = await fixture(), a = await pending(f), body = { ...a, decision: "approve" }, before = await row(f.run.id);
  for (const patch of [{ definition_hash: "0".repeat(64) }, { expected_revision: a.expected_revision + 1 },
    { expected_cursor: a.expected_cursor + 1 }, { workflow_version: a.workflow_version + 1 }, { workflow_version: null }]) {
    rejected(await request(f.owner, "POST", f.decision, { ...body, ...patch }), 409, "WORKFLOW_APPROVAL_CHANGED");
    assert.deepEqual(await row(f.run.id), before);
  }
  rejected(await request(f.owner, "POST", f.decision, { decision: "approve" }), 409, "WORKFLOW_APPROVAL_BINDING_REQUIRED");
  for (const field of ["protocol", "expected_revision", "expected_cursor", "definition_hash", "workflow_version"]) {
    const missing: any = { ...body }; delete missing[field];
    rejected(await request(f.owner, "POST", f.decision, missing), 409, "WORKFLOW_APPROVAL_BINDING_REQUIRED");
  }
  for (const patch of [{ extra: true }, { protocol: "old" }, { expected_revision: 0 }, { expected_revision: 1.5 },
    { expected_cursor: -1 }, { expected_cursor: 9 }, { expected_cursor: "0" }, { definition_hash: "bad" },
    { workflow_version: 0 }, { workflow_version: "1" }, { decision: "proceed" }]) {
    assert.equal((await request(f.owner, "POST", f.decision, { ...body, ...patch })).status, 400);
  }
  rejected(await request(f.owner, "POST", f.decision, body, null), 400, "IDEMPOTENCY_REQUIRED");
  assert.equal((await request(f.owner, "POST", f.decision, body, randomUUID(), "invalid-csrf")).status, 403);
  assert.deepEqual(await row(f.run.id), before); assert.equal((await receipts(f)).length, 0);
});

test("210 current project permission is required even for an existing receipt", async () => {
  const f = await fixture(), a = await pending(f), actor = await historyLogin(s); actor.tenant = f.tenant;
  await s.db.control.query("INSERT INTO memberships(tenant_id,user_id,role) VALUES($1,$2,'approver')", [f.tenant, actor.id]);
  await s.db.control.query("INSERT INTO project_members(tenant_id,project_id,user_id,role) VALUES($1,$2,$3,'approver')", [f.tenant, f.project, actor.id]);
  const key = randomUUID(), body = { ...a, decision: "approve" };
  await ok(actor, "POST", f.decision, body, key); await tick(); const before = await row(f.run.id);
  await s.db.control.query("UPDATE project_members SET role='viewer' WHERE project_id=$1 AND user_id=$2", [f.project, actor.id]);
  rejected(await request(actor, "POST", f.decision, body, key), 403, "FORBIDDEN");
  await s.db.control.query("DELETE FROM project_members WHERE project_id=$1 AND user_id=$2", [f.project, actor.id]);
  rejected(await request(actor, "POST", f.decision, body, key), 404, "NOT_FOUND");
  assert.deepEqual(await row(f.run.id), before);
});

test("210 cancel uses the real cancellation chain and never schedules a later step", async () => {
  const f = await fixture(), a = await pending(f), key = randomUUID(), body = { ...a, decision: "cancel" };
  const cancelled = await ok(f.owner, "POST", f.decision, body, key);
  assert.equal(cancelled.state, "cancelled"); assert.equal(cancelled.cursor, 0);
  assert.equal(cancelled.error_code, "CANCELLED"); assert.equal(cancelled.revision, a.expected_revision + 1);
  await tick(); assert.equal((await row(f.run.id)).state, "cancelled");
  assert.deepEqual(await ok(f.owner, "POST", f.decision, body, key), cancelled);
  rejected(await request(f.owner, "POST", f.decision, { ...a, decision: "approve" }), 409, "WORKFLOW_APPROVAL_CHANGED");
  assert.equal((await s.db.control.query("SELECT count(*)::int AS n FROM tasks WHERE project_id=$1", [f.project])).rows[0].n, 0);
  assert.equal((await s.db.control.query("SELECT count(*)::int AS n FROM audit_log WHERE target=$1 AND action='workflow.cancel'", [f.run.id])).rows[0].n, 1);
});

test("210 active scope is checked before replay and erasure keeps a non-reusable tombstone", async () => {
  const f = await fixture(), a = await pending(f), key = randomUUID(), body = { ...a, decision: "approve" };
  await ok(f.owner, "POST", f.decision, body, key); await tick();
  await s.db.tx(tx => eraseReplayContent(tx, [f.run.id]), f.tenant, true, f.owner.id);
  const tombstone = (await receipts(f))[0]; assert.ok(tombstone.revoked_at); assert.deepEqual(tombstone.response, {});
  rejected(await request(f.owner, "POST", f.decision, body, key), 410, "REQUEST_RESULT_REMOVED");
  rejected(await request(f.owner, "POST", f.decision, body), 409, "WORKFLOW_APPROVAL_CHANGED");
  assert.equal((await receipts(f)).length, 1);
  await s.db.control.query("UPDATE workflow_runs SET content_state='quarantined' WHERE id=$1", [f.run.id]);
  rejected(await request(f.owner, "POST", f.decision, body, key), 404, "NOT_FOUND");
  // Quarantined runs are entirely hidden by RLS, not exposed with a null approval.
  assert.equal(await listed(f), undefined);
  const publicSnapshot = await ok(f.owner, "GET", f.base + "/workflows");
  assert.equal(publicSnapshot.runs.some((r: any) => r.id === f.run.id), false);
  assert.equal(JSON.stringify(publicSnapshot).includes(f.run.id), false);
  const other = await fixture();
  rejected(await request(other.owner, "POST", other.base + "/workflow-runs/" + f.run.id + "/decision", body, key), 404, "NOT_FOUND");
});

test("210 a private cloud run ID is 404 on the legacy route and has no shared approval projection", async () => {
  const f = await fixture();
  // Explicit control-plane fixture, with every private origin/version/source guard active.
  // No Worker, Codex runtime or provider is started, and the private run stays unauthorized.
  const privateRun = await s.db.tx(async tx => {
    const origin = (await tx.query(
      "INSERT INTO tasks(tenant_id,project_id,created_by,title,prompt,role_key,role_hash,budget_micros,idempotency_key,private_owner,status,mode,lease_until,fencing_token,attempt) VALUES($1,$2,$3,'Private workflow fixture','Prepare only the private-ID isolation fixture','workflow-consultant',$4,100000,$5,$3,'running','execute',now()+interval '10 minutes',$6,1) RETURNING *",
      [f.tenant, f.project, f.owner.id, s.catalog.digest(s.catalog.role("workflow-consultant")), randomUUID(), randomUUID()],
    )).rows[0];
    await tx.query("SELECT set_config('app.task_id',$1,true)", [origin.id]);
    const definition = { steps: [{ kind: "approval", message: "A private approval must never use shared authorization" },
      { kind: "codex", role_key: "assistant", prompt: "This fixture never starts a provider", budget_micros: 100000 }] };
    const roleHashes = { assistant: s.catalog.digest(s.catalog.role("assistant")) };
    const workflow = (await tx.query(
      "INSERT INTO workflows(tenant_id,project_id,name,definition,created_by,private_owner,origin_task_id,state) VALUES($1,$2,'Private 210 isolation fixture',$3,$4,$4,$5,'published') RETURNING *",
      [f.tenant, f.project, definition, f.owner.id, origin.id],
    )).rows[0];
    const sources = (await tx.query("SELECT publication_input_sources(NULL,$1) AS refs", [origin.id])).rows[0].refs;
    await tx.query("INSERT INTO workflow_versions(workflow_id,version,tenant_id,project_id,private_owner,definition,definition_hash,role_hashes,source_refs,published_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,now())",
      [workflow.id, workflow.version, f.tenant, f.project, f.owner.id, definition, hash(canonical(definition)), roleHashes, sources]);
    return (await tx.query("INSERT INTO workflow_runs(tenant_id,project_id,workflow_id,created_by,actor_auth_version,definition,workflow_version,role_hashes,private_owner,origin_task_id,state) VALUES($1,$2,$3,$4,(SELECT auth_version FROM users WHERE id=$4),$5,$6,$7,$4,$8,'awaiting_approval') RETURNING *",
      [f.tenant, f.project, workflow.id, f.owner.id, definition, workflow.version, roleHashes, origin.id])).rows[0];
  }, f.tenant, true, f.owner.id);
  const before = await row(privateRun.id);
  const snapshot = await ok(f.owner, "GET", f.base + "/workflows");
  assert.equal(snapshot.runs.find((r: any) => r.id === privateRun.id).approval, null);
  assert.equal(sharedWorkflowApproval(privateRun), null);
  const body = { decision: "approve", protocol: "shared-workflow-approval-v1", expected_revision: privateRun.revision,
    expected_cursor: privateRun.cursor, definition_hash: hash(canonical(privateRun.definition)), workflow_version: privateRun.workflow_version };
  const url = f.base + "/workflow-runs/" + privateRun.id + "/decision";
  rejected(await request(f.owner, "POST", url, body), 404, "NOT_FOUND");
  rejected(await request(f.owner, "POST", url, { decision: "approve" }), 404, "NOT_FOUND");
  assert.deepEqual(await row(privateRun.id), before);
});
