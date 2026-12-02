import { before, after, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { desktopRuntime } from "../src/desktop-runtime.js";
import { desktopStartupProtocol } from "../src/desktop-startup-recovery.js";
import { desktopRepairProtocol } from "../src/desktop-repair-continuation.js";
import { defaults } from "../src/plans.js";
import { hash } from "../src/lib.js";

// Authored for the lead's frozen native batch; never executed during authoring.
// This pin is a SYNTHETIC runtime identity. No Codex process is launched, no
// exact native executable is attested, and no production provider is contacted.
let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>;
let s: Awaited<ReturnType<typeof buildApp>>, providerCalls = 0;
type Client = { id: string; cookie?: string; csrf?: string; access_token?: string };
const ownedFixtures: { project: string; created: { task_id: string }; c: Client; url: string }[] = [];
const provider = createServer(async (req, res) => {
  const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
  const body = JSON.parse(Buffer.concat(chunks).toString());
  assert.equal(body.model, "desktop-synthetic");
  assert.equal(req.headers.authorization, "Bearer synthetic-desktop-provider");
  if (req.url === "/v1/responses/input_tokens") {
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ object: "response.input_tokens", input_tokens: 10 })); return;
  }
  assert.equal(req.url, "/v1/responses"); providerCalls++;
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  const emit = (type: string, data: any) => res.write("event: " + type + "\ndata: " + JSON.stringify({ type, ...data }) + "\n\n");
  const message = { type: "message", id: "msg_223_" + providerCalls, role: "assistant", status: "completed", content: [{ type: "output_text", text: "Synthetic recovered correction", annotations: [] }] };
  emit("response.created", { response: { id: "resp_223_" + providerCalls, status: "in_progress", output: [] } });
  emit("response.output_item.done", { item: message });
  emit("response.completed", { response: { id: "resp_223_" + providerCalls, status: "completed", output: [message], usage: { input_tokens: 10, output_tokens: 20 } } }); res.end();
});
async function call(c: Client | undefined, method: string, url: string, body?: any, requestKey: string = randomUUID()) {
  const raw = await s.app.inject({ method: method as any, url, headers: {
    ...(c?.cookie ? { cookie: c.cookie, "x-csrf-token": c.csrf! } : {}),
    ...(c?.access_token ? { Authorization: "Bearer " + c.access_token } : {}),
    "Idempotency-Key": requestKey, ...(body === undefined ? {} : { "Content-Type": "application/json" }),
  }, payload: body === undefined ? undefined : JSON.stringify(body) });
  return { status: raw.statusCode, data: raw.json(), raw };
}
async function ok(c: Client | undefined, method: string, url: string, body?: any, requestKey?: string) {
  const r = await call(c, method, url, body, requestKey); assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data;
}
async function fixture() {
  const challenge = await ok(undefined, "POST", "/v1/auth/challenge", { email: "recovered-223-" + randomUUID() + "@example.invalid" });
  const mail = JSON.parse(await readFile(s.db.config.DATA_DIR + "/mailbox/" + challenge.challenge_id + ".json", "utf8"));
  const signed = await call(undefined, "POST", "/v1/auth/verify", { challenge_id: challenge.challenge_id, code: mail.text.match(/\b\d{6}\b/)[0] }); assert.equal(signed.status, 200);
  const web: Client = { id: signed.data.user.id, csrf: signed.data.csrf_token, cookie: signed.raw.cookies[0].name + "=" + signed.raw.cookies[0].value };
  const w = await ok(web, "POST", "/v1/tenants", { name: "Recovered repair 223", project_name: "Original local owner" });
  const tenant = w.tenant.id, project = w.project.id, base = "/v1/tenants/" + tenant + "/projects/" + project + "/desktop-executions";
  await s.db.control.query("UPDATE wallets SET credit_limit_micros=100000000 WHERE tenant_id=$1", [tenant]);
  await s.db.control.query("INSERT INTO entitlements(tenant_id,plan,starts_at,ends_at,reason,plan_body) VALUES($1,'business',now()-interval '1 minute',now()+interval '1 day','Synthetic recovered repair 223',$2)", [tenant, defaults.business]);
  const verifier = randomBytes(32).toString("base64url"), redirect = "http://127.0.0.1:18249/callback";
  const issued = await ok(web, "POST", "/v1/auth/native/authorize", { client_id: "desktop", redirect_uri: redirect, state: randomBytes(32).toString("hex"), code_challenge: createHash("sha256").update(verifier).digest("base64url") });
  const token = await ok(undefined, "POST", "/v1/auth/native/token", { client_id: "desktop", redirect_uri: redirect, code: new URL(issued.redirect).searchParams.get("code"), code_verifier: verifier });
  const c = { id: web.id, access_token: token.access_token };
  const fields = { device_id: randomUUID(), local_session_id: randomUUID(), workspace_hash: hash("owned 223 " + randomUUID()), runtime_version: desktopRuntime.pinned_version, runtime_sha256: desktopRuntime.windows_x64_sha256 };
  const created = await ok(c, "POST", base, { ...fields, title: "Original recovered task 223", prompt: "Keep original task and reservation", role_key: "fullstack", budget_micros: 1000000 });
  const url = base + "/" + created.task_id;
  const begun = await ok(c, "POST", url + "/start", { ...fields, startup_protocol: desktopStartupProtocol });
  const binding = { ...fields, startup_fencing_token: begun.startup.fencing_token, contract_sha256: begun.startup.contract_sha256 };
  const recovery = { ...binding, expected_attempt: 1, stage: "initialize" };
  const f = { tenant, project, web, c, fields, created, url, begun, binding, recovery }; ownedFixtures.push(f); return f;
}
const taskRow = async (id: string) => (await s.db.control.query("SELECT * FROM tasks WHERE id=$1", [id])).rows[0];
const executionRow = async (id: string) => (await s.db.control.query("SELECT * FROM desktop_executions WHERE task_id=$1", [id])).rows[0];
const repairRow = async (id: string) => (await s.db.control.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1", [id])).rows[0];
const recoveryRow = async (id: string) => (await s.db.control.query("SELECT * FROM desktop_startup_recoveries WHERE task_id=$1", [id])).rows[0];
const holds = async (id: string) => (await s.db.control.query("SELECT * FROM reservations WHERE task_id=$1", [id])).rows;
const grant = { id: "synthetic-local-grant-223", revision: 1, mode: "workspace-write" };
const failure = { ref: hash("synthetic exact failed call 223"), tool: "file_write", kind: "file", code: "FILE_ARGUMENT_INVALID", state: "failed", effect: "not_performed", repairable: true, partial: false };
type Fixture = Awaited<ReturnType<typeof fixture>>;
async function recovered(f: Fixture, admit = true) {
  // Never manufacture startup_attempt=2 with SQL: exercise both real HTTP routes.
  const receipt = await ok(f.c, "POST", f.url + "/startup-recovery", f.recovery);
  assert.equal(receipt.startup.attempt, 2);
  const binding = { ...f.binding, startup_fencing_token: receipt.startup.fencing_token };
  if (admit) await ok(f.c, "POST", f.url + "/turn-admission", binding);
  return { receipt, binding };
}
function checkpoint(binding: any) {
  return { protocol: desktopRepairProtocol, ...binding, thread_id: "synthetic-native-thread-223", turn_id: "first-recovered-turn-223", native_status: "completed", ledger_sha256: hash("sealed synthetic native ledger 223"), grant, failures: [failure] };
}
async function inference(secret: string) {
  return s.app.inject({ method: "POST", url: "/v1/desktop-inference/v1/responses", headers: { Authorization: "Bearer " + secret }, payload: {
    model: "desktop-synthetic", reasoning: { effort: "max" }, stream: true, store: false, input: [{ role: "user", content: "One synthetic recovered response" }],
  } });
}
async function waiting(f: Fixture, paid = false) {
  const r = await recovered(f); if (paid) { const result = await inference(r.receipt.credential.token); assert.equal(result.statusCode, 200, result.body); }
  const body = checkpoint(r.binding), key = randomUUID();
  const result = await ok(f.c, "POST", f.url + "/repair-checkpoint", body, key);
  return { ...r, body, key, repair: result.repair };
}
function nextBody(f: Fixture, repair: any) {
  return { protocol: desktopRepairProtocol, ...f.fields, checkpoint_id: repair.id, expected_revision: repair.revision, grant, correction: "Correct the exact original failed file path with the existing permission grant." };
}
function turnBody(f: Fixture, w: any, receipt: any) {
  return { protocol: desktopRepairProtocol, ...f.fields, checkpoint_id: w.repair.id, expected_revision: 2, startup_fencing_token: receipt.startup.fencing_token, contract_sha256: receipt.startup.contract_sha256 };
}
function sourceMetadata(repair: any, frozen?: any) {
  assert.equal(repair.source_startup_attempt, 2); assert.match(repair.source_startup_recovery_sha256, /^[a-f0-9]{64}$/);
  if (frozen) assert.equal(repair.source_startup_recovery_sha256, frozen.source_startup_recovery_sha256);
}
const rollback = Symbol("223 rollback successful observation");
async function rolledBack(f: Fixture, action: (tx: any) => Promise<void>, control = true) {
  try { await s.db.tx(async tx => { await action(tx); throw rollback; }, f.tenant, control, f.c.id); }
  catch (error) { if (error !== rollback) throw error; }
}
before(async () => {
  await new Promise<void>(resolve => provider.listen(0, "127.0.0.1", resolve));
  isolated = await isolatedTestEnvironment();
  s = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", DEV_MAILBOX: "true", WORKER_ENABLED: "false", DEMO_MODE: "false",
    AI_BASE_URL: "http://127.0.0.1:" + (provider.address() as { port: number }).port + "/v1", AI_ALLOWED_HOSTS: "127.0.0.1", AI_API_KEY: "synthetic-desktop-provider", AI_MODEL: "desktop-synthetic", AI_VERIFIED: "true",
    AI_INPUT_HKD_MICROS_PER_MILLION: "1000000", AI_OUTPUT_HKD_MICROS_PER_MILLION: "1000000", AI_INPUT_COUNT_VERIFIED: "true", AI_INPUT_COUNT_HKD_MICROS_PER_CALL: "0", AI_SCOPE_TTL_MS: "300000",
  }), { worker: false });
});
afterEach(async () => {
  for (const f of ownedFixtures.splice(0)) {
    await s.db.control.query("UPDATE projects SET archived=false WHERE id=$1", [f.project]);
    const t = await taskRow(f.created.task_id);
    if (["running", "needs_input"].includes(t.status)) await call(f.c, "POST", f.url + "/finish", { status: "failed", output: "Synthetic fixture closed", thread_id: "synthetic-native-thread-223", turn_id: "synthetic-close-223" });
  }
});
after(async () => {
  try { await s?.app.close(); provider.closeAllConnections(); await new Promise<void>(resolve => provider.close(() => resolve())); }
  finally { await isolated?.cleanup(); }
});

test("223 recovered first turn completes one paid checkpoint/correction on original task, hold, deadline and contract", async () => {
  const f = await fixture(), original = await taskRow(f.created.task_id), originalExecution = await executionRow(original.id), originalHolds = await holds(original.id);
  const w = await waiting(f, true), source = await recoveryRow(original.id), suspended = await repairRow(original.id);
  assert.equal(source.state, "ready"); assert.equal(source.proof.safe, true); assert.equal(source.proof.worker_attempt, 1);
  assert.equal(source.target_fencing_token, w.binding.startup_fencing_token); assert.notEqual(source.source_fencing_token, source.target_fencing_token);
  sourceMetadata(w.repair); sourceMetadata(suspended, w.repair);
  const digest = (await s.db.tx(tx => tx.query("SELECT desktop_repair_recovery_digest_223($1,$2) digest", [original.id, source.target_fencing_token]), f.tenant, true, f.c.id)).rows[0].digest;
  assert.equal(w.repair.source_startup_recovery_sha256, digest);
  assert.equal(suspended.source_fencing_token, source.target_fencing_token); assert.equal(suspended.attempt, 1);
  assert.equal(w.repair.state, "waiting"); assert.equal(w.repair.revision, 1); assert.equal(w.repair.remaining_budget_micros, "999970");
  const pending = await taskRow(original.id), admittedStartup = await executionRow(original.id);
  assert.equal(pending.status, "needs_input"); assert.equal(pending.attempt, 1); assert.equal(pending.accrued_micros, "30");
  assert.equal(admittedStartup.client_report, null); assert.equal(admittedStartup.startup_attempt, 2); assert.equal(admittedStartup.startup_state, "turn_admitted");
  assert.equal(new Date(admittedStartup.startup_deadline_at).toISOString(), new Date(originalExecution.startup_deadline_at).toISOString());
  assert.deepEqual(await holds(original.id), originalHolds);
  assert.deepEqual((await ok(f.c, "POST", f.url + "/repair-checkpoint", w.body, w.key)).repair, w.repair);
  const heartbeat = await ok(f.c, "POST", f.url + "/heartbeat", {}); sourceMetadata(heartbeat.repair, w.repair);
  assert.equal((await call(f.c, "POST", f.url + "/finish", { status: "completed", output: "Premature", thread_id: w.body.thread_id, turn_id: w.body.turn_id })).status, 409);
  const beforeDenied = providerCalls;
  assert.equal((await inference(f.begun.credential.token)).statusCode, 401); // A
  assert.equal((await inference(w.receipt.credential.token)).statusCode, 401); // B
  assert.equal(providerCalls, beforeDenied);
  const body = nextBody(f, w.repair), key = randomUUID(), prepared = await ok(f.c, "POST", f.url + "/repair-continuation", body, key);
  assert.equal(prepared.task_id, original.id); assert.equal(prepared.startup.attempt, 2); assert.equal(prepared.repair.state, "preparing"); sourceMetadata(prepared.repair, w.repair);
  assert.equal(prepared.startup.contract_sha256, f.begun.startup.contract_sha256); assert.equal(prepared.credential.expires_at, f.begun.credential.expires_at);
  assert.notEqual(prepared.startup.fencing_token, source.target_fencing_token); // Current C; proof still targets frozen source B.
  const current = await taskRow(original.id), currentExecution = await executionRow(original.id);
  assert.equal(current.attempt, 1); assert.equal(current.budget_micros, original.budget_micros); assert.equal(current.accrued_micros, "30");
  assert.equal(currentExecution.startup_turn_key, admittedStartup.startup_turn_key); assert.equal(currentExecution.startup_attempt, 2);
  assert.equal(new Date(currentExecution.startup_deadline_at).toISOString(), new Date(originalExecution.startup_deadline_at).toISOString());
  assert.deepEqual(await holds(original.id), originalHolds);
  const scopeAtC = (await s.db.tx(tx => tx.query("SELECT desktop_repair_startup_source_223($1) source, desktop_repair_scope_223($1) scope, desktop_repair_recovery_digest_223($1,$2) digest", [original.id, suspended.source_fencing_token]), f.tenant, true, f.c.id)).rows[0];
  assert.equal(scopeAtC.source, true); assert.equal(scopeAtC.scope, true); assert.equal(scopeAtC.digest, suspended.source_startup_recovery_sha256);
  assert.equal((await inference(prepared.credential.token)).statusCode, 409); assert.equal(providerCalls, beforeDenied);
  const replay = await ok(f.c, "POST", f.url + "/repair-continuation", body, key);
  assert.equal(replay.credential.token, prepared.credential.token); assert.equal(replay.repair.continuation_key, prepared.repair.continuation_key); sourceMetadata(replay.repair, w.repair);
  const turn = turnBody(f, w, prepared), turnKey = randomUUID(), admission = await ok(f.c, "POST", f.url + "/repair-turn-admission", turn, turnKey);
  sourceMetadata(admission.repair, w.repair); assert.equal(admission.repair.state, "turn_admitted");
  assert.deepEqual((await ok(f.c, "POST", f.url + "/repair-turn-admission", turn, turnKey)).repair, admission.repair);
  const response = await inference(prepared.credential.token); assert.equal(response.statusCode, 200, response.body);
  const frozen = await repairRow(original.id); assert.equal(frozen.source_fencing_token, source.target_fencing_token); assert.equal(frozen.target_fencing_token, current.fencing_token);
  const report = { status: "completed", output: "Synthetic corrected exact-ref report", thread_id: w.body.thread_id, turn_id: "corrective-turn-223" };
  const done = await ok(f.c, "POST", f.url + "/finish", report); assert.equal(done.status, "succeeded"); assert.equal(done.charged_micros, "60");
  await ok(f.c, "POST", f.url + "/finish", report);
  assert.equal((await repairRow(original.id)).state, "closed"); assert.equal((await taskRow(original.id)).attempt, 1);
  assert.equal((await holds(original.id)).length, 1);
  assert.equal((await s.db.control.query("SELECT count(*)::integer n FROM ledger WHERE task_id=$1 AND kind='charge'", [original.id])).rows[0].n, 1);
  assert.equal((await call(f.c, "POST", f.url + "/repair-continuation", body, key)).status, 409);
});

test("223 recovered checkpoint requires first turn admission, source B fence and original contract", async () => {
  const f = await fixture(), r = await recovered(f, false), body = checkpoint(r.binding), before = providerCalls;
  assert.equal((await call(f.c, "POST", f.url + "/repair-checkpoint", body)).status, 409);
  assert.equal(await repairRow(f.created.task_id), undefined);
  await ok(f.c, "POST", f.url + "/turn-admission", r.binding);
  for (const change of [{ startup_fencing_token: f.binding.startup_fencing_token }, { startup_fencing_token: randomUUID() }, { contract_sha256: hash("other original contract") }]) {
    assert.equal((await call(f.c, "POST", f.url + "/repair-checkpoint", { ...body, ...change })).status, 409);
  }
  assert.equal(await repairRow(f.created.task_id), undefined); assert.equal(providerCalls, before);
});

test("223 actual checkpoint HTTP rejects unknown/partial effects and caller supplied recovery hash or new budget", async () => {
  const f = await fixture(), r = await recovered(f), body = checkpoint(r.binding), before = providerCalls;
  for (const failureChange of [{ state: "unknown" }, { effect: "performed" }, { partial: true }, { repairable: false }]) {
    assert.equal((await call(f.c, "POST", f.url + "/repair-checkpoint", { ...body, failures: [{ ...failure, ...failureChange }] })).status, 400);
  }
  for (const extra of [{ source_startup_attempt: 2 }, { source_startup_recovery_sha256: hash("forged proof") }, { budget_micros: 1 }]) {
    assert.equal((await call(f.c, "POST", f.url + "/repair-checkpoint", { ...body, ...extra })).status, 400);
  }
  assert.equal(await repairRow(f.created.task_id), undefined); assert.equal(providerCalls, before);
});

test("223 checkpoint, permit and corrective turn bind exact request key/body and do not grant another startup or repair", async () => {
  const f = await fixture(), w = await waiting(f), before = providerCalls;
  assert.equal((await call(f.c, "POST", f.url + "/repair-checkpoint", { ...w.body, ledger_sha256: hash("changed ledger") }, w.key)).status, 409);
  assert.equal((await call(f.c, "POST", f.url + "/repair-checkpoint", w.body)).status, 409);
  assert.equal((await call(f.c, "POST", f.url + "/startup-recovery", { ...f.recovery, startup_fencing_token: w.binding.startup_fencing_token, expected_attempt: 2 })).status, 400);
  const body = nextBody(f, w.repair), key = randomUUID(), prepared = await ok(f.c, "POST", f.url + "/repair-continuation", body, key);
  assert.equal((await call(f.c, "POST", f.url + "/repair-continuation", body)).status, 409);
  assert.equal((await call(f.c, "POST", f.url + "/repair-continuation", { ...body, correction: "Different original correction" }, key)).status, 409);
  const turn = turnBody(f, w, prepared), turnKey = randomUUID();
  assert.equal((await call(f.c, "POST", f.url + "/repair-turn-admission", { ...turn, startup_fencing_token: w.binding.startup_fencing_token })).status, 409);
  await ok(f.c, "POST", f.url + "/repair-turn-admission", turn, turnKey);
  assert.equal((await call(f.c, "POST", f.url + "/repair-turn-admission", turn)).status, 409);
  assert.equal((await call(f.c, "POST", f.url + "/repair-turn-admission", { ...turn, expected_revision: 3 }, turnKey)).status, 409);
  assert.equal((await call(f.c, "POST", f.url + "/repair-checkpoint", { ...w.body, startup_fencing_token: prepared.startup.fencing_token, turn_id: "second-checkpoint-223" })).status, 409);
  assert.equal((await repairRow(f.created.task_id)).revision, 3); assert.equal(providerCalls, before);
});

test("223 current C authority rechecks revoked project access without consuming a turn or dispatching provider", async () => {
  const f = await fixture(), w = await waiting(f), body = nextBody(f, w.repair), key = randomUUID();
  const prepared = await ok(f.c, "POST", f.url + "/repair-continuation", body, key), turn = turnBody(f, w, prepared), before = providerCalls;
  await s.db.control.query("UPDATE projects SET archived=true WHERE id=$1", [f.project]);
  for (const route of ["repair-continuation", "repair-turn-admission"]) {
    const denied = await call(f.c, "POST", f.url + "/" + route, route === "repair-continuation" ? body : turn, route === "repair-continuation" ? key : randomUUID());
    assert.ok([403, 404].includes(denied.status), JSON.stringify(denied.data));
  }
  assert.notEqual((await inference(prepared.credential.token)).statusCode, 200); assert.equal(providerCalls, before);
  assert.equal((await repairRow(f.created.task_id)).state, "preparing");
  await s.db.control.query("UPDATE projects SET archived=false WHERE id=$1", [f.project]);
  const admitted = await ok(f.c, "POST", f.url + "/repair-turn-admission", turn); sourceMetadata(admitted.repair, w.repair);
});

test("223 immutable original deadline and expired waiting lease cannot be renewed by heartbeat or correction", async () => {
  const f = await fixture(), w = await waiting(f), body = nextBody(f, w.repair), deadline = w.repair.deadline_at;
  await assert.rejects(s.db.tx(tx => tx.query("UPDATE desktop_executions SET startup_deadline_at=startup_deadline_at+interval '1 minute' WHERE task_id=$1", [f.created.task_id]), f.tenant, true, f.c.id), { code: "23514" });
  await assert.rejects(s.db.tx(tx => tx.query("UPDATE desktop_repair_continuations SET deadline_at=deadline_at+interval '1 minute' WHERE task_id=$1", [f.created.task_id]), f.tenant, true, f.c.id), { code: "23514" });
  await s.db.control.query("UPDATE tasks SET lease_until=clock_timestamp()-interval '1 second' WHERE id=$1", [f.created.task_id]);
  const before = providerCalls;
  assert.equal((await call(f.c, "POST", f.url + "/heartbeat", {})).status, 409);
  assert.equal((await call(f.c, "POST", f.url + "/repair-continuation", body)).status, 409);
  assert.equal(new Date((await repairRow(f.created.task_id)).deadline_at).toISOString(), deadline);
  assert.equal(providerCalls, before);
  await ok(f.c, "POST", f.url + "/cancel", {});
});

test("223 SQL preserves frozen recovered source metadata, proof hash, budget and original permission grant", async () => {
  const f = await fixture(), w = await waiting(f), original = await repairRow(f.created.task_id);
  const mutations = [
    "UPDATE desktop_repair_continuations SET source_startup_attempt=1,source_startup_recovery_sha256=NULL WHERE task_id=$1",
    "UPDATE desktop_repair_continuations SET source_startup_recovery_sha256=repeat('b',64) WHERE task_id=$1",
    "UPDATE desktop_repair_continuations SET source_fencing_token=gen_random_uuid() WHERE task_id=$1",
    "UPDATE desktop_repair_continuations SET original_budget_micros=original_budget_micros+1 WHERE task_id=$1",
    `UPDATE desktop_repair_continuations SET "grant"=jsonb_set("grant",'{revision}','2') WHERE task_id=$1`,
  ];
  for (const sql of mutations) await assert.rejects(rolledBack(f, tx => tx.query(sql, [f.created.task_id])), { code: "23514" });
  await assert.rejects(rolledBack(f, tx => tx.query("UPDATE desktop_startup_recoveries SET proof=jsonb_set(proof,'{safe}','false') WHERE task_id=$1", [f.created.task_id])), { code: "23514" });
  assert.deepEqual(await repairRow(f.created.task_id), original); sourceMetadata(original, w.repair);
});

test("223 no ready recovery gives no digest, guarded startup2 forging fails, SQL helpers remain control-only", async () => {
  const f = await fixture(), t = await taskRow(f.created.task_id);
  assert.equal(await recoveryRow(t.id), undefined);
  const proof = (await s.db.tx(tx => tx.query("SELECT desktop_repair_recovery_digest_223($1,$2) digest", [t.id, t.fencing_token]), f.tenant, true, f.c.id)).rows[0];
  assert.equal(proof.digest, null);
  // SQL133 makes startup2-without-ready unreachable; preserve its triggers.
  // A transaction is rolled back on either rejection or unexpected acceptance.
  await assert.rejects(rolledBack(f, tx => tx.query("UPDATE desktop_executions SET startup_attempt=2 WHERE task_id=$1", [t.id]), false), { code: "23514" });
  assert.equal((await executionRow(t.id)).startup_attempt, 1);
  const absent = (await s.db.tx(tx => tx.query("SELECT desktop_repair_startup_source_223($1) source, desktop_repair_scope_223($1) scope", [randomUUID()]), f.tenant, true, f.c.id)).rows[0];
  assert.equal(absent.source, false); assert.equal(absent.scope, false);
  for (const query of ["SELECT desktop_repair_scope_223($1)", "SELECT desktop_repair_recovery_digest_223($1,$2)"]) {
    const values = query.includes("$2") ? [t.id, t.fencing_token] : [t.id];
    await assert.rejects(s.db.tx(tx => tx.query(query, values), f.tenant, false, f.c.id), { code: "42501" });
  }
  assert.equal(await recoveryRow(t.id), undefined);
});

test("223 cp_app can read only its own repair record and cannot mutate recovered authority", async () => {
  const f = await fixture(), w = await waiting(f), stranger = await fixture();
  const own = await s.db.tx(tx => tx.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1", [f.created.task_id]), f.tenant, false, f.c.id);
  assert.equal(own.rows.length, 1); sourceMetadata(own.rows[0], w.repair);
  const invisible = await s.db.tx(tx => tx.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1", [f.created.task_id]), stranger.tenant, false, stranger.c.id);
  assert.equal(invisible.rows.length, 0);
  const wrongOwnerSource = await s.db.tx(tx => tx.query("SELECT desktop_repair_startup_source_223($1) source", [f.created.task_id]), stranger.tenant, false, stranger.c.id);
  assert.equal(wrongOwnerSource.rows[0].source, false);
  const ownSource = await s.db.tx(tx => tx.query("SELECT desktop_repair_startup_source_223($1) source", [f.created.task_id]), f.tenant, false, f.c.id);
  assert.equal(ownSource.rows[0].source, true);
  await assert.rejects(s.db.tx(tx => tx.query("UPDATE desktop_repair_continuations SET source_startup_recovery_sha256=repeat('b',64) WHERE task_id=$1", [f.created.task_id]), f.tenant, false, f.c.id), { code: "42501" });
  await assert.rejects(s.db.tx(tx => tx.query("DELETE FROM desktop_repair_continuations WHERE task_id=$1", [f.created.task_id]), f.tenant, false, f.c.id), { code: "42501" });
});
