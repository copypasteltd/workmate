import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { directoryUserDisplaySql } from "../src/admin-directory.js";
import { advanceAdminDataJobs } from "../src/admin-data-jobs.js";
import { canonical, hash, seal, unseal } from "../src/lib.js";
import type { DataTarget } from "../src/admin-data-model.js";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { historyCall, historyLogin, historyOk, type HistoryClient, type System } from "./admin-history-fixture.js";
import { overviewAdmin, overviewBind } from "./admin-overview-fixture-160-v2.js";

// Real native PostgreSQL and registered HTTP handlers; no mirrored JS classifier.
let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>, s: System;
let user: HistoryClient, reader: HistoryClient, contactReader: HistoryClient;
const permissions = ["admin.users.read", "admin.jobs.create", "admin.jobs.read", "admin.exports.create", "admin.exports.download"];
const jobs = "/v1/admin/data-jobs";
const alias = (id: string) => "用户-" + createHash("sha256").update("admin-user-display:v1:" + id, "utf8").digest("hex").slice(0, 24);

before(async () => {
  isolated = await isolatedTestEnvironment();
  s = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", DEMO_MODE: "true", DEV_MAILBOX: "true", WORKER_ENABLED: "false" }), { worker: false });
  // historyLogin submits no name: auth itself must persist the email local part.
  user = await historyLogin(s, "private220-" + randomUUID() + "@example.invalid");
  reader = (await overviewAdmin(s, permissions)).client!;
  contactReader = (await overviewAdmin(s, [...permissions, "admin.users.contact.read"])).client!;
});
after(async () => {
  try { await s?.app.close(); } finally { await isolated?.cleanup(); }
});

const stored = async (id: string) => (await s.db.control.query("SELECT name,version,auth_version FROM users WHERE id=$1", [id])).rows[0];
const list = (c: HistoryClient, id: string, q?: string) => historyOk(s, c, "GET", "/v1/admin/users?" + new URLSearchParams({ user_id: id, ...(q === undefined ? {} : { q }) }));
const detail = (c: HistoryClient, id: string) => historyOk(s, c, "GET", "/v1/admin/users/" + id);
const exportCommand = (id: string, q?: string) => ({ kind: "export", source: "users", filters: { user_id: id, ...(q === undefined ? {} : { q }) }, reason: "Explicit synthetic contact projection regression" });
const prepare = (c: HistoryClient, id: string, q?: string) => historyOk(s, c, "POST", jobs + "/previews", exportCommand(id, q));
const confirm = (c: HistoryClient, p: any) => historyOk(s, c, "POST", jobs, { preview_id: p.id, definition_hash: p.definition_hash });
const download = (c: HistoryClient, id: string, suffix = "") => s.app.inject({ method: "GET", url: jobs + "/" + id + "/download" + suffix, headers: { cookie: c.cookie, origin: s.db.config.ADMIN_ORIGIN } });
async function synthetic(name: string) {
  return (await s.db.control.query("INSERT INTO users(email,name) VALUES($1,$2) RETURNING id,email,name,version,auth_version", ["hidden220-" + randomUUID() + "@example.invalid", name])).rows[0];
}
function redacted(row: any, id: string) {
  assert.equal(row.id, id);
  assert.equal(row.display_name, alias(id));
  assert.equal(Object.hasOwn(row, "contact"), false);
  assert.match(row.masked_contact, /\*\*\*/);
}
async function finish(c: HistoryClient, id: string) {
  await advanceAdminDataJobs(s.db);
  const out = await historyOk(s, c, "GET", jobs + "/" + id);
  assert.equal(out.state, "succeeded");
  assert.equal(out.counts.succeeded, 1);
  return out;
}
// PostgreSQL CASE is evaluated over parameterized VALUES, including null names
// that cannot be created through the normal auth schema. Expected classes are explicit.
async function project(cases: { id: string; email: string; name: string | null; hidden: boolean }[]) {
  const values: unknown[] = [];
  const tuples = cases.map((v, index) => {
    const start = values.length; values.push(index, v.id, v.email, v.name);
    return `($${start + 1}::integer,$${start + 2}::uuid,$${start + 3}::text,$${start + 4}::text)`;
  });
  return (await s.db.control.query(`SELECT u.id,u.name,${directoryUserDisplaySql("false")} AS public_name,${directoryUserDisplaySql("true")} AS contact_name FROM (VALUES ${tuples.join(",")}) AS u(ordinal,id,email,name) ORDER BY u.ordinal`, values)).rows;
}

test("OTP default name is projected consistently by directory, detail and account-control without storage mutation", async () => {
  const before = await stored(user.id);
  assert.equal(before.name, user.email.split("@")[0]);
  const page = await list(reader, user.id), one = await detail(reader, user.id);
  assert.equal(page.items.length, 1);
  redacted(page.items[0], user.id); redacted(one.user, user.id);
  const control = await historyOk(s, reader, "GET", `/v1/admin/users/${user.id}/account-control`);
  assert.equal(control.display_name, alias(user.id));
  assert.ok(!JSON.stringify(control).includes(before.name));
  const full = await detail(contactReader, user.id);
  assert.equal(full.user.display_name, before.name); assert.equal(full.user.contact, user.email);
  assert.deepEqual(await stored(user.id), before);
});

test("directory search cannot probe the hidden local part or email, but can find the public alias", async () => {
  const before = await stored(user.id);
  for (const q of [before.name, user.email, before.name.toUpperCase(), "%", "_"]) {
    assert.deepEqual((await list(reader, user.id, q)).items, [], q);
  }
  redacted((await list(reader, user.id, alias(user.id))).items[0], user.id);
  assert.equal((await list(contactReader, user.id, user.email)).items[0].id, user.id);
  assert.deepEqual(await stored(user.id), before);
});

test("safe public nicknames, Unicode and punctuation remain visible and searchable with literal filters", async () => {
  for (const name of ["海港研究員", "Élodie 山田", "Public_%\\nickname"]) {
    const u = await synthetic(name), before = await stored(u.id);
    const page = await list(reader, u.id, name), one = await detail(reader, u.id);
    assert.equal(page.items.length, 1); assert.equal(page.items[0].display_name, name);
    assert.equal(one.user.display_name, name); assert.equal(Object.hasOwn(one.user, "contact"), false);
    assert.deepEqual(await stored(u.id), before);
  }
});

test("native SQL covers risky name classes and preserves the authorized contact projection", async () => {
  const id = randomUUID(), email = "Private.Local+220@example.invalid";
  const cases = [
    { name: null, hidden: true }, { name: "", hidden: true },
    { name: " \t\n\v\f\r ", hidden: true },
    { name: "PRIVATE.LOCAL+220", hidden: true },
    { name: " \tprivate.local+220\r", hidden: true },
    { name: "Private.Local+220@EXAMPLE.INVALID", hidden: true },
    { name: "聯絡 [PRIVATE.LOCAL+220@example.invalid] 同事", hidden: true },
    { name: "Other.Person+tag@elsewhere.invalid", hidden: true },
    { name: "mail !#$%&*+-/=?^_{}|~.tag@host.example", hidden: true },
    { name: "海港研究員", hidden: false }, { name: "Élodie 山田", hidden: false },
    { name: "  Public nickname  ", hidden: false },
  ].map(v => ({ ...v, id, email }));
  const rows = await project(cases);
  assert.equal(rows.length, cases.length);
  rows.forEach((row, n) => {
    const expected = cases[n];
    assert.equal(row.public_name, expected.hidden ? alias(id) : expected.name, JSON.stringify(expected));
    assert.equal(row.contact_name, expected.name === null || expected.name === "" ? email.split("@")[0] : expected.name);
    assert.equal(row.name, expected.name);
  });
  // Identity stability across risky renames; aliases must be bound to the id, not email.
  const other = randomUUID(), changed = await project([{ id, email: "changed@example.invalid", name: "changed", hidden: true }, { id: other, email, name: null, hidden: true }]);
  assert.equal(changed[0].public_name, alias(id));
  assert.equal(changed[1].public_name, alias(other));
  assert.notEqual(changed[0].public_name, changed[1].public_name);
});

test("tenant field grants and project denies constrain contact visibility independently of user read scope", async () => {
  const owner = await historyLogin(s), outside = await historyLogin(s);
  const w = await historyOk(s, owner, "POST", "/v1/tenants", { name: "Synthetic projection scope", project_name: "Synthetic private scope" });
  const a = await overviewAdmin(s, []), c = a.client!;
  await overviewBind(s, a.id, ["admin.users.read"], "tenant", w.tenant.id);
  redacted((await detail(c, owner.id)).user, owner.id);
  assert.deepEqual((await list(c, outside.id)).items, []);
  assert.equal((await historyCall(s, c, "GET", "/v1/admin/users/" + outside.id)).status, 404);
  await overviewBind(s, a.id, ["admin.users.contact.read"], "tenant", w.tenant.id);
  assert.equal((await detail(c, owner.id)).user.contact, owner.email);
  await overviewBind(s, a.id, ["admin.users.contact.read"], "project", w.project.id, "deny");
  redacted((await detail(c, owner.id)).user, owner.id);
  assert.deepEqual((await list(c, owner.id, owner.email)).items, []);
  await overviewBind(s, a.id, ["admin.users.read"], "tenant", w.tenant.id, "deny");
  assert.deepEqual((await list(c, owner.id)).items, []);
});

test("complete HTTP export freezes the alias before encryption and downloads actual redacted CSV", async () => {
  const before = await stored(user.id), p = await prepare(reader, user.id);
  assert.equal(p.sample.length, 1); redacted(p.sample[0], user.id);
  const pre = (await s.db.control.query("SELECT payload_ciphertext,payload_hash FROM admin_data_previews WHERE id=$1", [p.id])).rows[0];
  const frozen: DataTarget[] = JSON.parse(unseal(s.db.config.MASTER_KEY!, pre.payload_ciphertext));
  assert.equal(hash(canonical(frozen)), pre.payload_hash); redacted(frozen[0].row, user.id);
  assert.ok(!JSON.stringify(frozen).includes(before.name)); assert.ok(!JSON.stringify(frozen).includes(user.email));
  const j = await confirm(reader, p); await finish(reader, j.id);
  const items = (await s.db.control.query("SELECT payload_ciphertext,payload_hash FROM admin_data_items WHERE job_id=$1", [j.id])).rows;
  assert.equal(items.length, 1);
  const text = unseal(s.db.config.MASTER_KEY!, items[0].payload_ciphertext);
  assert.equal(hash(text), items[0].payload_hash); redacted(JSON.parse(text), user.id);
  const file = await download(reader, j.id);
  assert.equal(file.statusCode, 200, file.body); assert.match(String(file.headers["content-type"]), /text\/csv/);
  assert.match(String(file.headers["cache-control"]), /no-store/);
  assert.ok(file.body.includes(alias(user.id))); assert.ok(file.body.includes(user.id));
  assert.ok(!file.body.includes(before.name)); assert.ok(!file.body.includes(user.email));
  const lines = file.body.replace(/^\uFEFF/, "").trim().split("\r\n");
  assert.equal(lines.length, 2); assert.ok(!lines[0].split(",").includes('"contact"'));
  const manifest = await download(reader, j.id, "?format=manifest");
  assert.equal(manifest.statusCode, 200); assert.equal(manifest.json().manifest.targets[0].id, user.id);
  assert.deepEqual(await stored(user.id), before);
});

test("export selection searches the same public alias and safe nickname as the directory", async () => {
  for (const q of [user.email.split("@")[0], user.email]) {
    const r = await historyCall(s, reader, "POST", jobs + "/previews", exportCommand(user.id, q));
    assert.equal(r.status, 409); assert.equal(r.data.error.code, "NO_TARGETS");
  }
  redacted((await prepare(reader, user.id, alias(user.id))).sample[0], user.id);
  const safe = await synthetic("可公開別名-" + randomUUID());
  assert.equal((await prepare(reader, safe.id, safe.name)).sample[0].display_name, safe.name);
});

test("a structurally valid historical raw-name projection cannot confirm under the current projection", async () => {
  const p = await prepare(reader, user.id);
  const pre = (await s.db.control.query("SELECT * FROM admin_data_previews WHERE id=$1", [p.id])).rows[0];
  const legacy: DataTarget[] = JSON.parse(unseal(s.db.config.MASTER_KEY!, pre.payload_ciphertext));
  const source = (await s.db.control.query("SELECT encode(sha256(convert_to(to_jsonb(u)::text,'UTF8')),'hex') AS digest FROM users u WHERE id=$1", [user.id])).rows[0].digest;
  // Seed the prior projection protocol, without replacing a handler or SQL helper.
  legacy[0].row.display_name = user.email.split("@")[0];
  legacy[0].fingerprint = hash(canonical({ source_hash: source, row: legacy[0].row }));
  const targets = legacy.map(({ id, version, fingerprint }) => ({ id, version, fingerprint }));
  const manifest = { ...pre.manifest, targets }, payload = canonical(legacy);
  const definition = hash(canonical({ command: pre.command, access_hash: pre.access_hash, policy_version_id: null, targets, retry_of: null }));
  // Preview records are immutable. Insert an independent historical fixture; never disable its guard.
  const legacyId = (await s.db.control.query("INSERT INTO admin_data_previews(principal_id,session_id,auth_version,access_hash,command,definition_hash,retry_of,manifest,payload_ciphertext,payload_hash) VALUES($1,$2,$3,$4,$5,$6,NULL,$7,$8,$9) RETURNING id", [pre.principal_id, pre.session_id, pre.auth_version, pre.access_hash, pre.command, definition, manifest, seal(s.db.config.MASTER_KEY!, payload), hash(payload)])).rows[0].id;
  const r = await historyCall(s, reader, "POST", jobs, { preview_id: legacyId, definition_hash: definition });
  assert.equal(r.status, 409); assert.equal(r.data.error.code, "PREVIEW_STALE");
  assert.equal((await s.db.control.query("SELECT count(*)::int AS n FROM admin_data_jobs WHERE preview_id=$1", [legacyId])).rows[0].n, 0);
});

test("raw source hashing rejects non-versioned registration facts even when version and public projection are unchanged", async () => {
  const u = await historyLogin(s), before = await stored(u.id), p = await prepare(reader, u.id);
  await s.db.control.query("UPDATE users SET registration_source='admin' WHERE id=$1", [u.id]);
  assert.equal((await stored(u.id)).version, before.version);
  redacted((await detail(reader, u.id)).user, u.id);
  assert.deepEqual((await prepare(reader, u.id)).sample[0], p.sample[0], "Public projection did not change; raw-source fingerprint must still invalidate the preview");
  const r = await historyCall(s, reader, "POST", jobs, { preview_id: p.id, definition_hash: p.definition_hash });
  assert.equal(r.status, 409); assert.equal(r.data.error.code, "PREVIEW_STALE");
});

test("revoking contact authority blocks old export creation and download, while fresh previews are redacted", async () => {
  const a = await overviewAdmin(s, permissions), c = a.client!;
  const binding = await overviewBind(s, a.id, ["admin.users.contact.read"]);
  const p = await prepare(c, user.id);
  assert.equal(p.sample[0].contact, user.email); assert.equal(p.sample[0].display_name, user.email.split("@")[0]);
  const j = await confirm(c, p); await finish(c, j.id);
  const full = await download(c, j.id); assert.equal(full.statusCode, 200); assert.ok(full.body.includes(user.email));
  const pending = await prepare(c, user.id);
  await s.db.control.query("DELETE FROM admin_bindings WHERE id=$1", [binding]);
  const create = await historyCall(s, c, "POST", jobs, { preview_id: pending.id, definition_hash: pending.definition_hash });
  assert.equal(create.status, 409); assert.equal(create.data.error.code, "PREVIEW_STALE");
  const denied = await download(c, j.id); assert.equal(denied.statusCode, 403); assert.equal(denied.json().error.code, "ACCESS_CHANGED");
  assert.ok(!denied.body.includes(user.email));
  redacted((await prepare(c, user.id)).sample[0], user.id);
  redacted((await detail(c, user.id)).user, user.id);
});

test("account preview redacts outward names while retaining the original optimistic snapshot", async () => {
  const operator = await overviewAdmin(s, ["admin.users.read", "admin.users.profile.write", "admin.approvals.read"]);
  const row = await stored(user.id), body = { expected_version: row.version, reason: "Synthetic labels-only preview, no profile execution", labels: ["privacy-preview"] };
  const preview = await historyOk(s, operator.client!, "POST", "/v1/admin/users/" + user.id + "/profile/preview", body);
  assert.equal(preview.before.display_name, alias(user.id));
  assert.ok(!JSON.stringify(preview).includes(row.name));
  const internal = (await s.db.control.query("SELECT payload FROM admin_previews WHERE id=$1", [preview.id])).rows[0].payload;
  assert.equal(internal.before.display_name, row.name);
  assert.deepEqual(await stored(user.id), row);
  await overviewBind(s, operator.id, ["admin.users.contact.read"]);
  const authorized = await historyOk(s, operator.client!, "POST", "/v1/admin/users/" + user.id + "/profile/preview", body);
  assert.equal(authorized.before.display_name, row.name); assert.deepEqual(await stored(user.id), row);
});

