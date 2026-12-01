import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import type { PoolClient } from "pg";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { canonical, hash } from "../src/lib.js";

let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>;
let system: Awaited<ReturnType<typeof buildApp>>;
interface Client { id: string; email: string; cookie: string; csrf: string }
async function call(c: Client | undefined, method: string, url: string, payload?: unknown, key: string = randomUUID()) {
  const raw = await system.app.inject({ method: method as any, url, headers: {
    origin: "http://localhost:4317", "idempotency-key": key,
    ...(c ? { cookie: c.cookie, "x-csrf-token": c.csrf } : {}),
    ...(payload === undefined ? {} : { "content-type": "application/json" }),
  }, payload: payload === undefined ? undefined : JSON.stringify(payload) });
  return { status: raw.statusCode, data: raw.json() as any, raw };
}
async function ok(c: Client, method: string, url: string, payload?: unknown) {
  const response = await call(c, method, url, payload);
  assert.equal(response.status, 200, JSON.stringify(response.data));
  return response.data;
}
async function user(): Promise<Client> {
  const email = "memory209-" + randomUUID() + "@example.invalid";
  const challenge = await call(undefined, "POST", "/v1/auth/challenge", { email });
  assert.equal(challenge.status, 200);
  const mail = JSON.parse(await readFile(system.db.config.DATA_DIR + "/mailbox/" + challenge.data.challenge_id + ".json", "utf8"));
  const response = await call(undefined, "POST", "/v1/auth/verify", {
    challenge_id: challenge.data.challenge_id, code: mail.text.match(/\b\d{6}\b/)[0],
  });
  assert.equal(response.status, 200, JSON.stringify(response.data));
  return { id: response.data.user.id, email, csrf: response.data.csrf_token,
    cookie: response.raw.cookies[0].name + "=" + response.raw.cookies[0].value };
}
async function fixture() {
  const owner = await user();
  const workspace = await ok(owner, "POST", "/v1/tenants", { name: "R209 memory replay", project_name: "P1" });
  const tenant = workspace.tenant.id as string, p1 = workspace.project.id as string;
  const p2 = (await ok(owner, "POST", "/v1/tenants/" + tenant + "/projects", { name: "P2" })).id as string;
  const base = (project: string) => "/v1/tenants/" + tenant + "/projects/" + project;
  const body = { name: "Accepted R209 memory", content: "R209 original body " + randomUUID(), scope: "project", expires_at: null };
  return { owner, tenant, p1, p2, base, body };
}
type Fixture = Awaited<ReturnType<typeof fixture>>;
async function counts(f: Fixture) {
  return (await system.db.control.query(
    "SELECT (SELECT count(*)::int FROM memories WHERE tenant_id=$1) AS memories," +
    "(SELECT count(*)::int FROM memory_versions WHERE tenant_id=$1) AS versions," +
    "(SELECT count(*)::int FROM audit_log WHERE tenant_id=$1 AND action LIKE 'memory.%') AS audits," +
    "(SELECT count(*)::int FROM request_replays WHERE action=$2) AS replays",
    [f.tenant, "memory.create:" + f.tenant],
  )).rows[0];
}
async function insertReplay(f: Fixture, key: string, response: unknown, body = f.body, revoked = false, actor = f.owner.id) {
  await system.db.control.query(
    "INSERT INTO request_replays(actor_id,action,key,input_hash,response,revoked_at) VALUES($1,$2,$3,$4,$5,CASE WHEN $6::boolean THEN clock_timestamp() ELSE NULL END)",
    [actor, "memory.create:" + f.tenant, key, hash(canonical(body)), JSON.stringify(response), revoked],
  );
}
function noBody(response: Awaited<ReturnType<typeof call>>, body: string) {
  assert.ok(!response.raw.body.includes(body), "failure must not include accepted or foreign content");
  assert.equal(response.data.content, undefined);
}
before(async () => {
  isolated = await isolatedTestEnvironment();
  system = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", WORKER_ENABLED: "false",
    AI_BASE_URL: "http://127.0.0.1:9/v1", AI_ALLOWED_HOSTS: "127.0.0.1",
    AI_API_KEY: "controlled-r209-not-a-real-key", AI_MODEL: "controlled-fixture", AI_VERIFIED: "true",
    AI_INPUT_HKD_MICROS_PER_MILLION: "1000000", AI_OUTPUT_HKD_MICROS_PER_MILLION: "1000000",
  }), { worker: false });
});
after(async () => { try { if (system) await system.app.close(); } finally { await isolated?.cleanup(); } });

test("R209 same project/key/body replays once; cross-project collision and changed body do not create", async () => {
  const f = await fixture(), key = randomUUID();
  const created = await call(f.owner, "POST", f.base(f.p1) + "/memories", f.body, key);
  assert.equal(created.status, 200, JSON.stringify(created.data));
  const before = await counts(f);
  assert.deepEqual(before, { memories: 1, versions: 1, audits: 1, replays: 1 });
  const same = await call(f.owner, "POST", f.base(f.p1) + "/memories", f.body, key);
  assert.equal(same.status, 200); assert.deepEqual(same.data, created.data);
  const other = await call(f.owner, "POST", f.base(f.p2) + "/memories", f.body, key);
  assert.equal(other.status, 409); assert.equal(other.data.error.code, "IDEMPOTENCY_SCOPE_CONFLICT"); noBody(other, f.body.content);
  const changed = await call(f.owner, "POST", f.base(f.p1) + "/memories", { ...f.body, content: "different" }, key);
  assert.equal(changed.status, 409); assert.equal(changed.data.error.code, "IDEMPOTENCY_CONFLICT");
  assert.deepEqual(await counts(f), before);
  assert.equal((await system.db.control.query("SELECT count(*)::int AS n FROM memories WHERE project_id=$1", [f.p2])).rows[0].n, 0);
});

test("R209 hand-inserted legacy receipt remains compatible; PATCH returns the original accepted v1 without effects", async () => {
  const f = await fixture();
  const created = await ok(f.owner, "POST", f.base(f.p1) + "/memories", f.body);
  const key = randomUUID(); await insertReplay(f, key, created);
  const legacy = await call(f.owner, "POST", f.base(f.p1) + "/memories", f.body, key);
  assert.equal(legacy.status, 200); assert.deepEqual(legacy.data, created);
  const patched = await ok(f.owner, "PATCH", f.base(f.p1) + "/memories/" + created.id,
    { ...f.body, name: "Patched metadata", content: "Patched newer content", expected_version: 1 });
  assert.equal(patched.version, 2);
  const before = await counts(f);
  const replayed = await call(f.owner, "POST", f.base(f.p1) + "/memories", f.body, key);
  assert.equal(replayed.status, 200); assert.deepEqual(replayed.data, created);
  assert.deepEqual(await counts(f), before);
  const receipt = (await system.db.control.query("SELECT response FROM request_replays WHERE actor_id=$1 AND action=$2 AND key=$3", [f.owner.id, "memory.create:" + f.tenant, key])).rows[0];
  assert.deepEqual(receipt.response, created);
});

test("R209 legacy revoked empty tombstone wins in both projects even when input differs", async () => {
  const f = await fixture(), key = randomUUID(); await insertReplay(f, key, {}, f.body, true);
  const before = await counts(f);
  for (const project of [f.p1, f.p2]) for (const body of [f.body, { ...f.body, content: "changed tombstone request" }]) {
    const result = await call(f.owner, "POST", f.base(project) + "/memories", body, key);
    assert.equal(result.status, 410); assert.equal(result.data.error.code, "REQUEST_RESULT_REMOVED"); noBody(result, f.body.content);
  }
  assert.deepEqual(await counts(f), before); assert.equal(before.memories, 0);
});

test("R209 actual DELETE scrubs response and source but keeps uniqueness and 410 across projects", async () => {
  const f = await fixture(), key = randomUUID();
  const created = await call(f.owner, "POST", f.base(f.p1) + "/memories", f.body, key); assert.equal(created.status, 200);
  await ok(f.owner, "DELETE", f.base(f.p1) + "/memories/" + created.data.id, { expected_version: 1 });
  const receipt = (await system.db.control.query("SELECT response,revoked_at FROM request_replays WHERE actor_id=$1 AND action=$2 AND key=$3", [f.owner.id, "memory.create:" + f.tenant, key])).rows[0];
  assert.deepEqual(receipt.response, {}); assert.ok(receipt.revoked_at);
  const versions = (await system.db.control.query("SELECT content FROM memory_versions WHERE memory_id=$1", [created.data.id])).rows;
  assert.ok(versions.every(v => v.content === null));
  const before = await counts(f);
  for (const project of [f.p1, f.p2]) {
    const result = await call(f.owner, "POST", f.base(project) + "/memories", f.body, key);
    assert.equal(result.status, 410); assert.equal(result.data.error.code, "REQUEST_RESULT_REMOVED"); noBody(result, f.body.content);
  }
  assert.deepEqual(await counts(f), before);
});

test("R209 current deleted/expired/quarantined/moderation-revised and scrubbed old v1 never return cached content", async () => {
  const f = await fixture();
  for (const state of ["deleted", "expired", "quarantined", "moderation", "scrubbed"] as const) {
    const key = randomUUID(), body = { ...f.body, content: f.body.content + "-" + state };
    const created = await call(f.owner, "POST", f.base(f.p1) + "/memories", body, key); assert.equal(created.status, 200);
    const id = created.data.id;
    if (state === "expired") await system.db.control.query("UPDATE memories SET expires_at=clock_timestamp()-interval '1 second' WHERE id=$1", [id]);
    else if (state === "moderation") await system.db.control.query("UPDATE memories SET moderation_version=moderation_version+1 WHERE id=$1", [id]);
    else if (state === "scrubbed") {
      const tx = await system.db.control.connect();
      try { await tx.query("BEGIN"); await tx.query("SELECT set_config('app.erasing_content','true',true)");
        await tx.query("UPDATE memory_versions SET content=NULL WHERE memory_id=$1 AND version=1", [id]); await tx.query("COMMIT");
      } catch (error) { await tx.query("ROLLBACK"); throw error; } finally { tx.release(); }
    } else await system.db.control.query("UPDATE memories SET content_state=$2 WHERE id=$1", [id, state]);
    const before = await counts(f);
    const result = await call(f.owner, "POST", f.base(f.p1) + "/memories", body, key);
    assert.equal(result.status, 410, state + ": " + JSON.stringify(result.data)); noBody(result, body.content);
    assert.deepEqual(await counts(f), before);
  }
});

test("R209 real active admin to member/P2-editor downgrade denies cached project POST before replay", async () => {
  const f = await fixture(), admin = await user(), key = randomUUID();
  await system.db.control.query("INSERT INTO memberships(tenant_id,user_id,role) VALUES($1,$2,'admin')", [f.tenant, admin.id]);
  const created = await call(admin, "POST", f.base(f.p1) + "/memories", f.body, key); assert.equal(created.status, 200);
  await system.db.control.query("DELETE FROM project_members WHERE tenant_id=$1 AND user_id=$2", [f.tenant, admin.id]);
  // Admin override remains real; deleting project membership alone is NOT revocation.
  assert.equal((await call(admin, "GET", f.base(f.p1) + "/memories")).status, 200);
  const membership = (await system.db.control.query("SELECT version FROM memberships WHERE tenant_id=$1 AND user_id=$2", [f.tenant, admin.id])).rows[0];
  await ok(f.owner, "PATCH", "/v1/tenants/" + f.tenant + "/members/" + admin.id,
    { role: "member", status: "active", version: membership.version, project_ids: [f.p2] });
  const authority = (await system.db.control.query("SELECT m.role,m.status,p.project_id,p.role AS project_role FROM memberships m JOIN project_members p ON p.tenant_id=m.tenant_id AND p.user_id=m.user_id WHERE m.tenant_id=$1 AND m.user_id=$2", [f.tenant, admin.id])).rows;
  assert.equal(authority.length, 1); assert.equal(authority[0].role, "member"); assert.equal(authority[0].status, "active");
  assert.equal(authority[0].project_id, f.p2); assert.equal(authority[0].project_role, "editor");
  assert.equal((await call(admin, "GET", f.base(f.p2) + "/memories")).status, 200);
  assert.equal((await call(admin, "GET", f.base(f.p1) + "/memories")).status, 404);
  const before = await counts(f), denied = await call(admin, "POST", f.base(f.p2) + "/memories", f.body, key);
  assert.equal(denied.status, 403); noBody(denied, f.body.content); assert.deepEqual(await counts(f), before);
});

test("R209 tenant/personal null-project legacy scopes still replay globally after current URL prechecks", async () => {
  const f = await fixture();
  for (const scope of ["tenant", "personal"]) {
    const body = { ...f.body, scope }, key = randomUUID();
    const created = await call(f.owner, "POST", f.base(f.p1) + "/memories", body, key); assert.equal(created.status, 200);
    assert.equal(created.data.project_id, null);
    assert.equal(created.data.private_owner, scope === "personal" ? f.owner.id : null);
    const before = await counts(f), replayed = await call(f.owner, "POST", f.base(f.p2) + "/memories", body, key);
    assert.equal(replayed.status, 200); assert.deepEqual(replayed.data, created.data); assert.deepEqual(await counts(f), before);
  }
});

test("R209 malformed/foreign legacy responses fail closed without creating, echoing or replacing cache", async () => {
  const f = await fixture(), foreign = await fixture();
  const good = await ok(f.owner, "POST", f.base(f.p1) + "/memories", f.body);
  const foreignMemory = await ok(foreign.owner, "POST", foreign.base(foreign.p1) + "/memories", foreign.body);
  for (const response of [{}, [], null, { ...good, unrecognized: "unknown" }, { ...good, tenant_id: foreign.tenant },
    { ...good, id: foreignMemory.id }, { ...good, private_owner: foreign.owner.id },
    { ...good, content: foreign.body.content }, { ...good, version: 2 }, { ...good, id: randomUUID() }]) {
    const key = randomUUID(); await insertReplay(f, key, response);
    const before = await counts(f), result = await call(f.owner, "POST", f.base(f.p1) + "/memories", f.body, key);
    assert.ok([409, 410].includes(result.status), JSON.stringify(result.data));
    noBody(result, f.body.content); noBody(result, foreign.body.content); assert.deepEqual(await counts(f), before);
    const saved = (await system.db.control.query("SELECT response FROM request_replays WHERE actor_id=$1 AND action=$2 AND key=$3", [f.owner.id, "memory.create:" + f.tenant, key])).rows[0];
    assert.deepEqual(saved.response, response);
  }
});



// Set bounded PG statements on every cp_app connection in this file's isolated pool.
// This is not a production/database-wide setting and is always reset after the race.
async function appStatementTimeout(milliseconds: number) {
  const clients: PoolClient[] = [];
  try {
    await Promise.all(Array.from({ length: 12 }, async () => { clients.push(await system.db.app.connect()); }));
    for (const client of clients) await client.query("SELECT set_config('statement_timeout',$1,false)", [String(milliseconds)]);
  } finally { for (const client of clients) client.release(); }
}

test("R209 bounded real HTTP conversation DELETE/replay race never forms parent-memory deadlock", { timeout: 30000 }, async () => {
  const f = await fixture();
  await appStatementTimeout(5000);
  try {
    for (let round = 0; round < 3; round++) {
      const conversation = await ok(f.owner, "POST", f.base(f.p1) + "/conversations", { name: "R209 lock order " + round });
      const key = randomUUID(), body = { ...f.body, scope: "conversation", conversation_id: conversation.id };
      const created = await call(f.owner, "POST", f.base(f.p1) + "/memories", body, key);
      assert.equal(created.status, 200, JSON.stringify(created.data));
      const [replayed, deleted] = await Promise.all([
        call(f.owner, "POST", f.base(f.p1) + "/memories", body, key),
        call(f.owner, "DELETE", f.base(f.p1) + "/conversations/" + conversation.id, { expected_version: conversation.version }),
      ]);
      assert.ok([200, 404, 409, 410].includes(replayed.status), JSON.stringify(replayed.data));
      assert.ok([200, 409].includes(deleted.status), JSON.stringify(deleted.data));
      assert.ok(!replayed.raw.body.includes("40P01") && !deleted.raw.body.includes("40P01"));
      if (replayed.status === 200) assert.deepEqual(replayed.data, created.data);
      else noBody(replayed, body.content);
      if (deleted.status === 200) {
        const receipt = (await system.db.control.query("SELECT response,revoked_at FROM request_replays WHERE actor_id=$1 AND action=$2 AND key=$3", [f.owner.id, "memory.create:" + f.tenant, key])).rows[0];
        assert.deepEqual(receipt.response, {}); assert.ok(receipt.revoked_at);
      }
      assert.equal((await system.db.control.query("SELECT count(*)::int AS n FROM memories WHERE conversation_id=$1", [conversation.id])).rows[0].n, 1);
    }
  } finally { await appStatementTimeout(0); }
});

test("R209 simultaneous same-key creates exactly one memory/version/audit/replay row", async () => {
  const f = await fixture(), key = randomUUID();
  const results = await Promise.all(Array.from({ length: 8 }, () => call(f.owner, "POST", f.base(f.p1) + "/memories", f.body, key)));
  for (const result of results) { assert.equal(result.status, 200, JSON.stringify(result.data)); assert.deepEqual(result.data, results[0].data); }
  assert.deepEqual(await counts(f), { memories: 1, versions: 1, audits: 1, replays: 1 });
});
