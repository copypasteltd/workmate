// Copied in full from desktop-repair-continuation-208.test.ts with fs.copyFile,
// then reduced to helpers/hooks. No old 208 test declarations are imported here.
// Real isolated native PostgreSQL + Fastify inject + native PKCE; provider traffic
// is loopback synthetic SSE/JSON only. Runtime pins are request-body constants:
// no Codex executable is launched, and this is NOT a native-binary E2E claim.
import { before, after, afterEach } from "node:test";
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

export let s: Awaited<ReturnType<typeof buildApp>>;
let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>;
let providerCalls = 0;
let providerMode: "known" | "unknown" = "known";
export const calls = () => providerCalls;
export const setProviderMode = (mode: "known" | "unknown") => { providerMode = mode; };
const provider = createServer(async (req, res) => {
  const chunks = []; for await (const b of req) chunks.push(Buffer.from(b));
  const body = JSON.parse(Buffer.concat(chunks).toString());
  assert.equal(body.model, "desktop-synthetic");
  assert.equal(req.headers.authorization, "Bearer synthetic-desktop-provider");
  assert.ok(["127.0.0.1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress!));
  if (req.url === "/v1/responses/input_tokens") {
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ object: "response.input_tokens", input_tokens: 10 })); return;
  }
  assert.equal(req.url, "/v1/responses"); providerCalls++;
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  const emit = (type: string, data: any) => res.write("event: " + type + "\ndata: " + JSON.stringify({ type, ...data }) + "\n\n");
  const message = { type: "message", id: "msg_211_" + providerCalls, role: "assistant", status: "completed", content: [{ type: "output_text", text: "Synthetic sequential task response", annotations: [] }] };
  emit("response.created", { response: { id: "resp_211_" + providerCalls, status: "in_progress", output: [] } });
  emit("response.output_item.done", { item: message });
  if (providerMode === "known") emit("response.completed", { response: { id: "resp_211_" + providerCalls, status: "completed", output: [message], usage: { input_tokens: 10, output_tokens: 20 } } });
  // Unknown mode deliberately ends without usage: durable accounting must stay
  // unknown. Never rewrite an effected request to none/known during cleanup.
  res.end();
});
export type Client = { id: string; cookie?: string; csrf?: string; access_token?: string };
export async function call(c: Client | undefined, method: string, url: string, body?: any, requestKey: string = randomUUID()) {
  const raw = await s.app.inject({ method: method as any, url, headers: {
    ...(c?.cookie ? { cookie: c.cookie, "x-csrf-token": c.csrf! } : {}),
    ...(c?.access_token ? { Authorization: "Bearer " + c.access_token } : {}),
    "Idempotency-Key": requestKey, ...(body === undefined ? {} : { "Content-Type": "application/json" }),
  }, payload: body === undefined ? undefined : JSON.stringify(body) });
  return { status: raw.statusCode, data: raw.json(), raw };
}
export async function ok(c: Client | undefined, method: string, url: string, body?: any, requestKey?: string) {
  const r = await call(c, method, url, body, requestKey);
  assert.equal(r.status, 200, JSON.stringify(r.data)); return r.data;
}
export async function signedWeb(): Promise<Client> {
  const challenge = await ok(undefined, "POST", "/v1/auth/challenge", { email: "sequential-211-" + randomUUID() + "@example.invalid" });
  const mail = JSON.parse(await readFile(s.db.config.DATA_DIR + "/mailbox/" + challenge.challenge_id + ".json", "utf8"));
  const signed = await call(undefined, "POST", "/v1/auth/verify", { challenge_id: challenge.challenge_id, code: mail.text.match(/\b\d{6}\b/)[0] });
  assert.equal(signed.status, 200, JSON.stringify(signed.data));
  return { id: signed.data.user.id, csrf: signed.data.csrf_token, cookie: signed.raw.cookies[0].name + "=" + signed.raw.cookies[0].value };
}
export async function nativeClient(web: Client): Promise<Client> {
  const verifier = randomBytes(32).toString("base64url"), redirect = "http://127.0.0.1:18249/callback";
  const issued = await ok(web, "POST", "/v1/auth/native/authorize", { client_id: "desktop", redirect_uri: redirect, state: randomBytes(32).toString("hex"), code_challenge: createHash("sha256").update(verifier).digest("base64url") });
  const token = await ok(undefined, "POST", "/v1/auth/native/token", { client_id: "desktop", redirect_uri: redirect, code: new URL(issued.redirect).searchParams.get("code"), code_verifier: verifier });
  return { id: web.id, access_token: token.access_token };
}
type Fields = { device_id: string; local_session_id: string; workspace_hash: string; runtime_version: string; runtime_sha256: string };
export type TaskFixture = { tenant: string; project: string; base: string; c: Client; web: Client; fields: Fields; created: any; begun: any; binding: any; url: string };
const ownedFixtures: TaskFixture[] = [];
const restores: (() => Promise<unknown>)[] = [];
export const restoreAfterTest = (restore: () => Promise<unknown>) => restores.push(restore);
export const taskRow = async (id: string) => (await s.db.control.query("SELECT * FROM tasks WHERE id=$1", [id])).rows[0];
export const executionRow = async (id: string) => (await s.db.control.query("SELECT * FROM desktop_executions WHERE task_id=$1", [id])).rows[0];
export const repairRow = async (id: string) => (await s.db.control.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1", [id])).rows[0];
export const holdRow = async (id: string) => (await s.db.control.query("SELECT * FROM reservations WHERE task_id=$1", [id])).rows[0];
export const budgetRows = async (id: string) => (await s.db.control.query("SELECT * FROM ai_request_budget_envelopes WHERE task_id=$1 ORDER BY created_at,id", [id])).rows;
export async function snapshot(id: string) {
  return { task: await taskRow(id), execution: await executionRow(id), repair: await repairRow(id), hold: await holdRow(id),
    ledger: (await s.db.control.query("SELECT * FROM ledger WHERE task_id=$1 ORDER BY created_at,id", [id])).rows,
    requests: (await s.db.control.query("SELECT * FROM current_ai_provider_requests WHERE task_id=$1 ORDER BY created_at,id", [id])).rows };
}
export const complete = { status: "completed", output: "Synthetic client report", thread_id: "synthetic-native-thread", turn_id: "synthetic-finish" };
export async function inference(secret: string) {
  return s.app.inject({ method: "POST", url: "/v1/desktop-inference/v1/responses", headers: { Authorization: "Bearer " + secret }, payload: {
    model: "desktop-synthetic", reasoning: { effort: "max" }, stream: true, store: false, input: [{ role: "user", content: "One synthetic response" }],
  } });
}
export const grant = { id: "synthetic-local-grant", revision: 1, mode: "workspace-write" };
export const failure = { ref: hash("synthetic sequential failed file call"), tool: "file_write", kind: "file", code: "FILE_ARGUMENT_INVALID", state: "failed", effect: "not_performed", repairable: true, partial: false };
export function checkpoint(f: TaskFixture) {
  return { protocol: desktopRepairProtocol, ...f.binding, thread_id: "synthetic-native-thread", turn_id: "first-native-turn", native_status: "completed", ledger_sha256: hash("sealed synthetic ledger " + f.created.task_id), grant, failures: [failure] };
}
export async function admit(f: TaskFixture, key = randomUUID()) {
  await ok(f.c, "POST", f.url + "/turn-admission", f.binding, key); return key;
}
export async function waiting(f: TaskFixture, paid = true) {
  const startupKey = await admit(f);
  if (paid) { const r = await inference(f.begun.credential.token); assert.equal(r.statusCode, 200, r.body); }
  const body = checkpoint(f), key = randomUUID(), r = await ok(f.c, "POST", f.url + "/repair-checkpoint", body, key);
  return { ...r, body, key, startupKey };
}
export const nextBody = (f: TaskFixture, r: any) => ({ protocol: desktopRepairProtocol, ...f.fields, checkpoint_id: r.id, expected_revision: r.revision, grant, correction: "Correct only the original failed exact file reference." });
export const turnBody = (f: TaskFixture, prepared: any) => ({ protocol: desktopRepairProtocol, ...f.fields, checkpoint_id: prepared.repair.id, expected_revision: 2, startup_fencing_token: prepared.startup.fencing_token, contract_sha256: prepared.startup.contract_sha256 });
export async function correction(f: TaskFixture, w: any, paid = false) {
  const body = nextBody(f, w.repair), key = randomUUID();
  const prepared = await ok(f.c, "POST", f.url + "/repair-continuation", body, key);
  const turn = turnBody(f, prepared), turnKey = randomUUID();
  await ok(f.c, "POST", f.url + "/repair-turn-admission", turn, turnKey);
  if (paid) { const r = await inference(prepared.credential.token); assert.equal(r.statusCode, 200, r.body); }
  return { prepared, body, key, turn, turnKey };
}
async function prepareTask(owner: Pick<TaskFixture, "tenant" | "project" | "base" | "c" | "web" | "fields">, title: string, budget: number) {
  const created = await ok(owner.c, "POST", owner.base, { ...owner.fields, title, prompt: "Own task budget, hold, deadline and one first native turn", role_key: "fullstack", budget_micros: budget });
  const f: TaskFixture = { ...owner, created, url: owner.base + "/" + created.task_id, begun: undefined, binding: undefined };
  // Register ownership before start so a start failure cannot leak a prepared task.
  ownedFixtures.push(f);
  f.begun = await ok(f.c, "POST", f.url + "/start", { ...f.fields, startup_protocol: desktopStartupProtocol });
  f.binding = { ...f.fields, startup_fencing_token: f.begun.startup.fencing_token, contract_sha256: f.begun.startup.contract_sha256 };
  return f;
}
/** API-created A -> B is a sequential follow-up, not a parentless root.
 * A and B share the actual native family/device/session; lineage is never edited.
 * Startup attempt 1 is task-local, NOT the session's first-ever task. */
export async function sequentialFixture(options: { aRepair?: boolean; aPaid?: boolean; aSource?: boolean } = {}) {
  const web = await signedWeb(), w = await ok(web, "POST", "/v1/tenants", { name: "Sequential 211 fixture", project_name: "Same native session" });
  const tenant = w.tenant.id, project = w.project.id, base = "/v1/tenants/" + tenant + "/projects/" + project + "/desktop-executions";
  await s.db.control.query("UPDATE wallets SET credit_limit_micros=100000000 WHERE tenant_id=$1", [tenant]);
  await s.db.control.query("INSERT INTO entitlements(tenant_id,plan,starts_at,ends_at,reason,plan_body) VALUES($1,'business',now()-interval '1 minute',now()+interval '1 day','Synthetic sequential 211 fixture',$2)", [tenant, defaults.business]);
  const c = await nativeClient(web);
  const fields = { device_id: randomUUID(), local_session_id: randomUUID(), workspace_hash: hash("owned 211 " + randomUUID()), runtime_version: desktopRuntime.pinned_version, runtime_sha256: desktopRuntime.windows_x64_sha256 };
  const a = await prepareTask({ tenant, project, base, c, web, fields }, "A settled before new sequential task", 1000000);
  let aWaiting: any, aCorrection: Awaited<ReturnType<typeof correction>> | undefined, aStartupKey: string;
  if (options.aRepair) {
    aWaiting = await waiting(a, options.aPaid ?? false); aStartupKey = aWaiting.startupKey;
    aCorrection = await correction(a, aWaiting);
  } else {
    aStartupKey = await admit(a);
    if (options.aPaid) { const r = await inference(a.begun.credential.token); assert.equal(r.statusCode, 200, r.body); }
  }
  let aSource: any;
  if (options.aSource) {
    const boundary = "source211_" + randomUUID(), text = "Exact synthetic approved source read by A";
    const uploaded = await s.app.inject({ method: "POST", url: base.replace("/desktop-executions", "/assets"), headers: {
      cookie: web.cookie!, "x-csrf-token": web.csrf!, "Idempotency-Key": randomUUID(), "Content-Type": "multipart/form-data; boundary=" + boundary,
    }, payload: Buffer.from("--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"source211.txt\"\r\nContent-Type: text/plain\r\n\r\n" + text + "\r\n--" + boundary + "--\r\n") });
    assert.equal(uploaded.statusCode, 200, uploaded.body); aSource = uploaded.json();
    const v = (await s.db.control.query("SELECT * FROM asset_versions WHERE asset_id=$1 ORDER BY version DESC LIMIT 1", [aSource.id])).rows[0];
    // Explicit guarded provenance fixture while A is running, NOT a claim that
    // Codex or a native binary performed this read. Source bytes came via API.
    await s.db.tx(async tx => {
      await tx.query("SELECT set_config('app.task_id',$1,true)", [a.created.task_id]);
      await tx.query("INSERT INTO task_source_reads(tenant_id,project_id,task_id,kind,resource_id,asset_version_id,sha256) VALUES($1,$2,$3,'asset_version',$4,$4,$5)", [tenant, project, a.created.task_id, v.id, v.sha256]);
    }, tenant, true, c.id);
    aSource.version_id = v.id;
  }
  const aDone = await ok(c, "POST", a.url + "/finish", complete);
  assert.equal(aDone.status, "succeeded"); assert.equal((await executionRow(a.created.task_id)).state, "finished");
  const aSnapshot = await snapshot(a.created.task_id), startAt = Date.now();
  const b = await prepareTask(a, "B fresh sequential follow-up; not A continuation", 2000000);
  assert.notEqual(b.created.task_id, a.created.task_id);
  assert.equal((await taskRow(b.created.task_id)).parent_id, a.created.task_id, "real service lineage must not be replaced with a fake root");
  const ae = aSnapshot.execution, be = await executionRow(b.created.task_id);
  for (const field of ["tenant_id", "project_id", "actor_id", "native_family_id", "device_id", "local_session_id", "workspace_hash", "runtime_sha256"]) assert.equal(be[field], ae[field], field);
  return { a, b, aDone, aSnapshot, aWaiting, aCorrection, aStartupKey, startAt, aSource };
}

/** Only API closure of this test's owned tasks, outside any held row-lock tx.
 * No invented reconciliation, deleted history, disabled triggers or usage edits.
 * B is closed before A; locks/statement deadlines are bounded per DB connection. */
export async function cleanupOwnedFixtures() {
  providerMode = "known";
  const errors: unknown[] = [];
  for (const restore of restores.splice(0).reverse()) { try { await restore(); } catch (e) { errors.push(e); } }
  for (const f of ownedFixtures.splice(0).reverse()) {
    try {
      await s.db.tx(async tx => { await tx.query("SET LOCAL lock_timeout='3s'"); await tx.query("SET LOCAL statement_timeout='15s'"); await tx.query("SELECT task_id FROM desktop_executions WHERE task_id=$1 FOR UPDATE", [f.created.task_id]); }, f.tenant, true, f.c.id);
      const d = await executionRow(f.created.task_id);
      if (!d || ["finished", "reconciling"].includes(d.state)) continue;
      const closed = await call(f.c, "POST", f.url + "/cancel", {});
      assert.equal(closed.status, 200, JSON.stringify(closed.data));
    } catch (e) { errors.push(e); }
  }
  if (errors.length) throw new AggregateError(errors, "Owned 211 fixture cleanup failed; no locks are retained");
}
export function installFixtureHooks() {
  before(async () => {
    isolated = await isolatedTestEnvironment();
    // Only test-owned connection strings, never global env or role settings.
    for (const key of ["DATABASE_URL", "CONTROL_DATABASE_URL", "QUEUE_DATABASE_URL"] as const) {
      const url = new URL(isolated.env[key]!);
      url.searchParams.set("options", "-c lock_timeout=3000 -c statement_timeout=15000 -c idle_in_transaction_session_timeout=15000");
      isolated.env[key] = url.href;
    }
    await new Promise<void>(resolve => provider.listen(0, "127.0.0.1", resolve));
    s = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", DEV_MAILBOX: "true", WORKER_ENABLED: "false", DEMO_MODE: "false",
      AI_BASE_URL: "http://127.0.0.1:" + (provider.address() as { port: number }).port + "/v1", AI_ALLOWED_HOSTS: "127.0.0.1", AI_API_KEY: "synthetic-desktop-provider", AI_MODEL: "desktop-synthetic", AI_VERIFIED: "true",
      AI_INPUT_HKD_MICROS_PER_MILLION: "1000000", AI_OUTPUT_HKD_MICROS_PER_MILLION: "1000000", AI_INPUT_COUNT_VERIFIED: "true", AI_INPUT_COUNT_HKD_MICROS_PER_CALL: "0", AI_SCOPE_TTL_MS: "300000",
    }), { worker: false });
  });
  afterEach(cleanupOwnedFixtures);
  after(async () => {
    try { await s?.app.close(); }
    finally {
      provider.closeAllConnections();
      if (provider.listening) await new Promise<void>(resolve => provider.close(() => resolve()));
      await isolated?.cleanup();
    }
  });
}
