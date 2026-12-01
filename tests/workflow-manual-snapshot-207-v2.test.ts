import assert from "node:assert/strict";
import { after, afterEach, before, test } from "node:test";
import { randomUUID } from "node:crypto";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { Catalog } from "../src/catalog.js";
import { advanceWorkflows } from "../src/business.js";
import { settle } from "../src/billing.js";
import { defaults } from "../src/plans.js";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { historyLogin, type HistoryClient } from "./admin-history-fixture.js";

// Real HTTP injection, restricted app transactions and fresh native Postgres.
// Only catalog deployment/completion is synthetic; no model/provider is called.
let s: Awaited<ReturnType<typeof buildApp>>,
  isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>;
let baseline: { roles: any[]; assistant: any; historical: any[] };
before(async () => {
  isolated = await isolatedTestEnvironment();
  s = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", DEMO_MODE: "true",
    DEV_MAILBOX: "true", WORKER_ENABLED: "false" }), { worker: false });
  baseline = { roles: structuredClone(s.catalog.roles), assistant: structuredClone(s.catalog.defaultAssistant),
    historical: structuredClone(s.catalog.historicalRoles) };
});
afterEach(async () => {
  s.catalog.roles = structuredClone(baseline.roles);
  s.catalog.defaultAssistant = structuredClone(baseline.assistant);
  s.catalog.historicalRoles = structuredClone(baseline.historical);
  await s.db.control.query("UPDATE workflow_runs SET state='cancelled' WHERE private_owner IS NULL AND state IN ('running','awaiting_approval')");
});
after(async () => { try { await s?.app.close(); } finally { await isolated?.cleanup(); } });

async function call(c: HistoryClient, url: string, body?: any, key: string = randomUUID()) {
  // Protocol-only wiring: preserve every 207 case and assertion unchanged.
  const decision = url.match(/^(.*)\/workflow-runs\/([^/]+)\/decision$/);
  if (decision && body?.decision) {
    const snapshot = await s.app.inject({ method: "GET", url: decision[1] + "/workflows",
      headers: { cookie: c.cookie, ...(c.tenant ? { "x-tenant-id": c.tenant } : {}) } });
    assert.equal(snapshot.statusCode, 200, snapshot.body);
    const run = snapshot.json().runs.find((r: any) => r.id === decision[2]);
    assert.ok(run?.approval, "Review a current server-projected shared approval binding");
    body = { ...run.approval, ...body };
  }
  const raw = await s.app.inject({ method: "POST", url, headers: { origin: s.db.config.WEB_ORIGIN,
    cookie: c.cookie, "x-csrf-token": c.csrf, ...(c.tenant ? { "x-tenant-id": c.tenant } : {}), "idempotency-key": key },
    ...(body === undefined ? {} : { payload: body }) });
  return { status: raw.statusCode, data: raw.json() };
}
async function ok(c: HistoryClient, url: string, body?: any, key?: string) {
  const r = await call(c, url, body, key);
  assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data;
}
async function fixture() {
  const owner = await historyLogin(s), w = await ok(owner, "/v1/tenants", {
    name: "207 isolated workflow snapshot company", project_name: "Versioned manual work" });
  owner.tenant = w.tenant.id;
  const tenant = w.tenant.id, project = w.project.id, base = `/v1/tenants/${tenant}/projects/${project}`;
  await ok(owner, `/v1/tenants/${tenant}/demo-credit`, {});
  await s.db.control.query("INSERT INTO entitlements(tenant_id,plan,starts_at,ends_at,reason,plan_body) VALUES($1,'business',now()-interval '1 minute',now()+interval '1 day','Explicit 207 local fixture',$2)", [tenant, defaults.business]);
  return { owner, tenant, project, base };
}
type Fixture = Awaited<ReturnType<typeof fixture>>;
const codex = (role_key = "fullstack") => ({ kind: "codex", role_key,
  prompt: "Produce only an explicitly synthetic local workflow receipt", budget_micros: 100000 });
const approval = { kind: "approval", message: "Review the frozen next step" };
async function published(f: Fixture, steps: any[]) {
  const w = await ok(f.owner, f.base + "/workflows", { name: "207 manual frozen workflow", definition: { steps } });
  await ok(f.owner, f.base + `/workflows/${w.id}/publish`, {}); return w;
}
const accept = (f: Fixture, w: any, key?: string) => ok(f.owner, f.base + `/workflows/${w.id}/run`, undefined, key);
const runRow = async (id: string) => (await s.db.control.query("SELECT * FROM workflow_runs WHERE id=$1", [id])).rows[0];
const taskRow = async (id: string) => (await s.db.control.query("SELECT * FROM tasks WHERE id=$1", [id])).rows[0];
const advance = (catalog = s.catalog) => advanceWorkflows(s.db, catalog, s.storage);
async function money(f: Fixture) {
  return (await s.db.control.query(`SELECT
    (SELECT count(*)::int FROM tasks WHERE project_id=$1) AS tasks,
    (SELECT count(*)::int FROM reservations WHERE tenant_id=$2) AS reservations,
    (SELECT coalesce(sum(reserved_micros),0)::text FROM wallets WHERE tenant_id=$2) AS reserved`, [f.project, f.tenant])).rows[0];
}
function deploy(catalog: Catalog, key: string, retain = true) {
  const old = structuredClone(catalog.role(key)), next = { ...structuredClone(old), version: "207.0.0-synthetic" };
  if (retain) catalog.historicalRoles.push(old);
  if (key === "assistant") catalog.defaultAssistant = next;
  else catalog.roles = catalog.roles.map(r => r.role_key === key ? next : r);
  return old;
}
async function rebuilt() {
  const c = new Catalog(); await c.load();
  c.runtimeProfile = s.catalog.runtimeProfile;
  c.capabilityVersions = new Map(s.catalog.capabilityVersions); return c;
}

test("207 manual route persists parsed definition, workflow version and every unique role including assistant before any reservation", async () => {
  const f = await fixture(), w = await published(f, [codex(), codex("assistant"), codex()]);
  const before = await money(f), r = await accept(f, w), saved = await runRow(r.id);
  assert.equal(saved.workflow_version, w.version);
  assert.deepEqual(saved.definition, w.definition);
  assert.deepEqual(saved.role_hashes, { fullstack: s.catalog.digest(s.catalog.role("fullstack")),
    assistant: s.catalog.digest(s.catalog.role("assistant")) });
  assert.deepEqual(r.role_hashes, saved.role_hashes); assert.deepEqual(await money(f), before);
});

test("207 accepted run survives current deployment before first child and an entirely rebuilt catalog across approval; actual enqueueTask rows retain the digest", async () => {
  const f = await fixture(), w = await published(f, [codex(), approval, codex()]), r = await accept(f, w);
  const frozen = r.role_hashes.fullstack; deploy(s.catalog, "fullstack");
  assert.notEqual(s.catalog.digest(s.catalog.role("fullstack")), frozen);
  await advance(); const first = await runRow(r.id), child = await taskRow(first.active_task);
  assert.ok(child); assert.equal(child.role_hash, frozen); assert.equal(Number(child.budget_micros), 100000);
  // Explicit zero-usage fixture completion, not a claimed model execution.
  await s.db.tx(async tx => { await settle(tx, f.tenant, child.id, 0, f.owner.id);
    await tx.query("UPDATE tasks SET status='succeeded' WHERE id=$1", [child.id]); }, f.tenant, true, f.owner.id);
  await advance(); assert.equal((await runRow(r.id)).state, "awaiting_approval");
  await ok(f.owner, f.base + `/workflow-runs/${r.id}/decision`, { decision: "approve" });
  const fresh = await rebuilt(); deploy(fresh, "fullstack"); await advance(fresh);
  const second = await runRow(r.id); assert.ok(second.active_task); assert.notEqual(second.active_task, child.id);
  assert.equal((await taskRow(second.active_task)).role_hash, frozen);
  assert.deepEqual(second.role_hashes, r.role_hashes); assert.equal(second.workflow_version, r.workflow_version);
});

test("207 same-key replay returns original acceptance after catalog deployment without re-freezing or reserving", async () => {
  const f = await fixture(), w = await published(f, [codex()]), key = randomUUID();
  const r = await accept(f, w, key); await advance(); const before = await money(f), original = await runRow(r.id);
  deploy(s.catalog, "fullstack", false);
  assert.notEqual(s.catalog.digest(s.catalog.role("fullstack")), r.role_hashes.fullstack);
  const replay = await accept(f, w, key); assert.deepEqual(replay, r); assert.deepEqual(await money(f), before);
  const saved = await runRow(r.id); assert.deepEqual(saved.role_hashes, r.role_hashes);
  assert.equal(saved.workflow_version, r.workflow_version); assert.equal(saved.active_task, original.active_task);
  assert.equal((await s.db.control.query("SELECT count(*)::int AS n FROM workflow_runs WHERE workflow_id=$1", [w.id])).rows[0].n, 1);
});

test("207 workflow source quarantine tombstones same-key acceptance and blocks new-key work without new runs or reservations", async () => {
  const f = await fixture(), w = await published(f, [codex()]), key = randomUUID();
  const r = await accept(f, w, key); await advance();
  await s.db.control.query("UPDATE workflows SET state='draft',content_state='quarantined',moderation_version=moderation_version+1 WHERE id=$1", [w.id]);
  const tombstone = (await s.db.control.query("SELECT response,revoked_at FROM request_replays WHERE actor_id=$1 AND action=$2 AND key=$3",
    [f.owner.id, `workflow.run:${w.id}`, key])).rows[0];
  assert.ok(tombstone.revoked_at); assert.deepEqual(tombstone.response, {});
  const before = await money(f), original = await runRow(r.id);
  const replay = await call(f.owner, f.base + `/workflows/${w.id}/run`, undefined, key);
  assert.equal(replay.status, 410); assert.equal(replay.data.error.code, "REQUEST_RESULT_REMOVED");
  const newRequest = await call(f.owner, f.base + `/workflows/${w.id}/run`);
  assert.equal(newRequest.status, 409); assert.equal(newRequest.data.error.code, "WORKFLOW_NOT_PUBLISHED");
  assert.deepEqual(await money(f), before);
  const saved = await runRow(r.id); assert.deepEqual(saved.role_hashes, r.role_hashes);
  assert.equal(saved.workflow_version, r.workflow_version); assert.equal(saved.active_task, original.active_task);
  assert.equal((await s.db.control.query("SELECT count(*)::int AS n FROM workflow_runs WHERE workflow_id=$1", [w.id])).rows[0].n, 1);
});

test("207 assistant is pinned across approval and missing retained assistant version fails instead of using replacement", async () => {
  const f = await fixture(), w = await published(f, [approval, codex("assistant")]), r = await accept(f, w);
  await advance(); assert.equal((await runRow(r.id)).state, "awaiting_approval");
  const fresh = await rebuilt(); deploy(fresh, "assistant");
  await ok(f.owner, f.base + `/workflow-runs/${r.id}/decision`, { decision: "approve" });
  await advance(fresh); const child = await taskRow((await runRow(r.id)).active_task);
  assert.equal(child.role_key, "assistant"); assert.equal(child.role_hash, r.role_hashes.assistant);
  const w2 = await published(f, [codex("assistant")]), r2 = await accept(f, w2), missing = await rebuilt();
  deploy(missing, "assistant", false); const before = await money(f); await advance(missing);
  assert.equal((await runRow(r2.id)).error_code, "ROLE_VERSION_CHANGED"); assert.deepEqual(await money(f), before);
});

test("207 legacy empty and incomplete snapshots fail explicitly before enqueue, never refill from installed current", async () => {
  const f = await fixture();
  for (const hashes of [{}, { assistant: s.catalog.digest(s.catalog.role("assistant")) }]) {
    const w = await published(f, [codex()]);
    // Real legacy row fixture: these columns were omitted by the former manual route.
    const r = (await s.db.control.query("INSERT INTO workflow_runs(tenant_id,project_id,workflow_id,created_by,actor_auth_version,definition,role_hashes) VALUES($1,$2,$3,$4,(SELECT auth_version FROM users WHERE id=$4),$5,$6) RETURNING *",
      [f.tenant, f.project, w.id, f.owner.id, w.definition, hashes])).rows[0];
    const before = await money(f); await advance(); const failed = await runRow(r.id);
    assert.equal(failed.state, "failed"); assert.equal(failed.error_code, "WORKFLOW_ROLE_SNAPSHOT_MISSING");
    assert.equal(failed.active_task, null); assert.deepEqual(failed.role_hashes, hashes); assert.deepEqual(await money(f), before);
  }
});

test("207 a removed retained non-assistant role fails ROLE_VERSION_CHANGED and keeps its accepted snapshot", async () => {
  const f = await fixture(), w = await published(f, [codex()]), r = await accept(f, w);
  const fresh = await rebuilt(); deploy(fresh, "fullstack", false);
  const before = await money(f); await advance(fresh); const failed = await runRow(r.id);
  assert.equal(failed.state, "failed"); assert.equal(failed.error_code, "ROLE_VERSION_CHANGED");
  assert.deepEqual(failed.role_hashes, r.role_hashes); assert.deepEqual(await money(f), before);
});

test("207 noCodex approval and analytics runs may have empty hashes and advance normally", async () => {
  const f = await fixture(), dataset = await ok(f.owner, f.base + "/analytics/import", {
    name: "207 local source", currency: "HKD", account_id: "synthetic", attribution_definition: "7d click", conversion_definition: "Purchase",
    csv: "date,channel,campaign,impressions,clicks,spend,conversions,revenue,currency\n2026-10-01,Google,Launch,100,10,10,1,20,HKD" });
  const w = await published(f, [{ kind: "analytics.summary", dataset_id: dataset.id }, approval]), r = await accept(f, w);
  assert.deepEqual(r.role_hashes, {}); const before = await money(f);
  await advance(); assert.equal((await runRow(r.id)).cursor, 1);
  await advance(); assert.equal((await runRow(r.id)).state, "awaiting_approval");
  await ok(f.owner, f.base + `/workflow-runs/${r.id}/decision`, { decision: "approve" });
  await advance(); assert.equal((await runRow(r.id)).state, "succeeded"); assert.deepEqual(await money(f), before);
});

test("207 acceptance validates actual bound packages, current enabled control and capability readiness without inserting runs", async () => {
  const f = await fixture(), w = await published(f, [codex()]), original = s.catalog.role("fullstack");
  s.catalog.roles = s.catalog.roles.map(role => role.role_key === "fullstack" ? { ...role, skill_bindings: [{ skill_key: "207-not-installed", version: "1.0.0" }] } : role);
  assert.equal((await call(f.owner, f.base + `/workflows/${w.id}/run`)).data.error.code, "SKILL_MISSING");
  s.catalog.roles = s.catalog.roles.map(role => role.role_key === "fullstack" ? original : role);
  const entry = (await s.db.control.query("INSERT INTO catalog_entries(kind,key,version,state,body) VALUES('role','fullstack',207,'published',$1) RETURNING id", [{ enabled: false }])).rows[0];
  try { assert.equal((await call(f.owner, f.base + `/workflows/${w.id}/run`)).data.error.code, "ROLE_DISABLED"); }
  finally { await s.db.control.query("DELETE FROM catalog_entries WHERE id=$1", [entry.id]); }
  const verified = s.db.config.AI_VERIFIED; s.db.config.AI_VERIFIED = false;
  try { assert.equal((await call(f.owner, f.base + `/workflows/${w.id}/run`)).data.error.code, "AI_SETUP_REQUIRED"); }
  finally { s.db.config.AI_VERIFIED = verified; }
  assert.equal((await s.db.control.query("SELECT count(*)::int AS n FROM workflow_runs WHERE workflow_id=$1", [w.id])).rows[0].n, 0);
  assert.equal((await money(f)).tasks, 0);
});

test("207 current withdrawal and authorization governance still cancel an accepted frozen run before child creation", async () => {
  const f = await fixture(), w = await published(f, [codex()]), r = await accept(f, w);
  await s.db.control.query("UPDATE workflows SET state='draft' WHERE id=$1", [w.id]);
  await advance(); assert.equal((await runRow(r.id)).error_code, "WORKFLOW_UNAVAILABLE");
  const w2 = await published(f, [codex()]), r2 = await accept(f, w2);
  await s.db.control.query("UPDATE users SET auth_version=auth_version+1 WHERE id=$1", [f.owner.id]);
  await advance(); assert.equal((await runRow(r2.id)).error_code, "AUTHORIZATION_CHANGED");
  assert.equal((await money(f)).tasks, 0);
});
