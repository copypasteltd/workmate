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
import { defaults } from "../src/plans.js";
import { hash } from "../src/lib.js";
import { desktopRepairProtocol, desktopRepairCheckpointBody, closeDesktopRepair } from "../src/desktop-repair-continuation.js";
import { canonical } from "../src/lib.js";

let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>, s: Awaited<ReturnType<typeof buildApp>>, providerCalls = 0;
const ownedFixtures: { project: string; created: { task_id: string }; c: Client; url: string }[] = [];
const provider = createServer(async (req, res) => {
  const chunks = []; for await (const b of req) chunks.push(Buffer.from(b));
  const body = JSON.parse(Buffer.concat(chunks).toString()); assert.equal(body.model, "desktop-synthetic");
  assert.equal(req.headers.authorization, "Bearer synthetic-desktop-provider");
  if (req.url === "/v1/responses/input_tokens") { res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ object: "response.input_tokens", input_tokens: 10 })); return; }
  assert.equal(req.url, "/v1/responses"); providerCalls++;
  res.writeHead(200, { "Content-Type": "text/event-stream" });
  const emit = (type: string, data: any) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  const message = { type: "message", id: "msg_recovery_" + providerCalls, role: "assistant", status: "completed", content: [{ type: "output_text", text: "Synthetic company response", annotations: [] }] };
  emit("response.created", { response: { id: "resp_recovery_" + providerCalls, status: "in_progress", output: [] } });
  emit("response.output_item.done", { item: message });
  emit("response.completed", { response: { id: "resp_recovery_" + providerCalls, status: "completed", output: [message], usage: { input_tokens: 10, output_tokens: 20 } } }); res.end();
});
type Client = { id: string; cookie?: string; csrf?: string; access_token?: string };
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
async function fixture(startup = true) {
  const challenge = await ok(undefined, "POST", "/v1/auth/challenge", { email: "recovery-" + randomUUID() + "@example.invalid" });
  const mail = JSON.parse(await readFile(s.db.config.DATA_DIR + "/mailbox/" + challenge.challenge_id + ".json", "utf8"));
  const signed = await call(undefined, "POST", "/v1/auth/verify", { challenge_id: challenge.challenge_id, code: mail.text.match(/\b\d{6}\b/)[0] }); assert.equal(signed.status, 200);
  const web: Client = { id: signed.data.user.id, csrf: signed.data.csrf_token, cookie: signed.raw.cookies[0].name + "=" + signed.raw.cookies[0].value };
  const w = await ok(web, "POST", "/v1/tenants", { name: "Recovery fixture", project_name: "Original local owner" });
  const tenant = w.tenant.id, project = w.project.id, base = `/v1/tenants/${tenant}/projects/${project}/desktop-executions`;
  await s.db.control.query("UPDATE wallets SET credit_limit_micros=100000000 WHERE tenant_id=$1", [tenant]);
  await s.db.control.query("INSERT INTO entitlements(tenant_id,plan,starts_at,ends_at,reason,plan_body) VALUES($1,'business',now()-interval '1 minute',now()+interval '1 day','Synthetic recovery fixture',$2)", [tenant, defaults.business]);
  const verifier = randomBytes(32).toString("base64url"), redirect = "http://127.0.0.1:18249/callback";
  const issued = await ok(web, "POST", "/v1/auth/native/authorize", { client_id: "desktop", redirect_uri: redirect, state: randomBytes(32).toString("hex"), code_challenge: createHash("sha256").update(verifier).digest("base64url") });
  const token = await ok(undefined, "POST", "/v1/auth/native/token", { client_id: "desktop", redirect_uri: redirect, code: new URL(issued.redirect).searchParams.get("code"), code_verifier: verifier });
  const c = { id: web.id, access_token: token.access_token };
  const fields = { device_id: randomUUID(), local_session_id: randomUUID(), workspace_hash: hash("owned " + randomUUID()), runtime_version: desktopRuntime.pinned_version, runtime_sha256: desktopRuntime.windows_x64_sha256 };
  const created = await ok(c, "POST", base, { ...fields, title: "Recovery original task", prompt: "Keep the original reservation", role_key: "fullstack", budget_micros: 1000000 });
  const url = base + "/" + created.task_id;
  const begun = await ok(c, "POST", url + "/start", { ...fields, ...(startup ? { startup_protocol: desktopStartupProtocol } : {}) });
  const binding = { ...fields, startup_fencing_token: begun.startup?.fencing_token, contract_sha256: begun.startup?.contract_sha256 };
  const recovery = { ...binding, expected_attempt: 1, stage: "initialize" };
  const result = { tenant, project, c, web, fields, created, begun, binding, recovery, url };
  ownedFixtures.push(result); return result;
}
const taskRow = async (id: string) => (await s.db.control.query("SELECT * FROM tasks WHERE id=$1", [id])).rows[0];
const executionRow = async (id: string) => (await s.db.control.query("SELECT * FROM desktop_executions WHERE task_id=$1", [id])).rows[0];
const complete = { status: "completed", output: "Client report", thread_id: "native-thread", turn_id: "native-turn" };
async function inference(secret: string) {
  return s.app.inject({ method: "POST", url: "/v1/desktop-inference/v1/responses", headers: { Authorization: "Bearer " + secret }, payload: {
    model: "desktop-synthetic", reasoning: { effort: "max" }, stream: true, store: false, input: [{ role: "user", content: "One synthetic response" }],
  } });
}
before(async () => {
  await new Promise<void>(resolve => provider.listen(0, "127.0.0.1", resolve)); isolated = await isolatedTestEnvironment();
  s = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", DEV_MAILBOX: "true", WORKER_ENABLED: "false", DEMO_MODE: "false",
    AI_BASE_URL: `http://127.0.0.1:${(provider.address() as { port: number }).port}/v1`, AI_ALLOWED_HOSTS: "127.0.0.1", AI_API_KEY: "synthetic-desktop-provider", AI_MODEL: "desktop-synthetic", AI_VERIFIED: "true",
    AI_INPUT_HKD_MICROS_PER_MILLION: "1000000", AI_OUTPUT_HKD_MICROS_PER_MILLION: "1000000", AI_INPUT_COUNT_VERIFIED: "true", AI_INPUT_COUNT_HKD_MICROS_PER_CALL: "0", AI_SCOPE_TTL_MS: "300000",
  }), { worker: false });
});
after(async () => { try { await s?.app.close(); provider.closeAllConnections(); await new Promise<void>(resolve => provider.close(() => resolve())); } finally { await isolated?.cleanup(); } });
afterEach(async () => {
  for (const f of ownedFixtures.splice(0)) {
    await s.db.control.query("UPDATE projects SET archived=false WHERE id=$1", [f.project]);
    const t = await taskRow(f.created.task_id);
    if (["running","needs_input"].includes(t.status)) await call(f.c,"POST",f.url+"/finish",{status:"failed",output:"Synthetic native fixture closed",thread_id:"synthetic-thread",turn_id:"synthetic-turn"});
  }
});
// The runtime pin above is a synthetic native identity only: these tests never
// launch Codex, emulate an exact native binary, or contact a production provider.
const grant={id:"synthetic-local-grant",revision:1,mode:"workspace-write"};
const failure={ref:hash("synthetic original failed call"),tool:"file_write",kind:"file",code:"FILE_ARGUMENT_INVALID",state:"failed",effect:"not_performed",repairable:true,partial:false};
function checkpoint(f:Awaited<ReturnType<typeof fixture>>) {
  return {protocol:desktopRepairProtocol,...f.binding,thread_id:"synthetic-native-thread",turn_id:"first-native-turn",native_status:"completed",ledger_sha256:hash("sealed synthetic native ledger"),grant,failures:[failure]};
}
async function waiting(f:Awaited<ReturnType<typeof fixture>>, paid=true) {
  await ok(f.c,"POST",f.url+"/turn-admission",f.binding);
  if(paid) {const r=await inference(f.begun.credential.token); assert.equal(r.statusCode,200,r.body);}
  const b=checkpoint(f), k=randomUUID(), r=await ok(f.c,"POST",f.url+"/repair-checkpoint",b,k);
  return {...r,body:b,key:k};
}
const nextBody=(f:Awaited<ReturnType<typeof fixture>>,r:any)=>({protocol:desktopRepairProtocol,...f.fields,checkpoint_id:r.id,expected_revision:r.revision,grant,correction:"Use the correct exact original file path, not the invalid argument."});
const repairRow=async(id:string)=>(await s.db.control.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1",[id])).rows[0];

test("208 original task repair retains hold, accrued cost, attempt, contract and startup turn; only corrective turn can dispatch",async()=>{
  const f=await fixture(), original=await taskRow(f.created.task_id);
  const hold=(await s.db.control.query("SELECT * FROM reservations WHERE task_id=$1",[original.id])).rows[0];
  const w=await waiting(f), d=await executionRow(original.id), pending=await taskRow(original.id);
  assert.equal(w.repair.state,"waiting"); assert.equal(w.repair.revision,1);assert.equal(d.client_report,null);
  assert.equal(pending.status,"needs_input");assert.equal(pending.attempt,original.attempt);assert.equal(pending.accrued_micros,"30");
  assert.equal((await s.db.control.query("SELECT * FROM reservations WHERE task_id=$1",[original.id])).rows[0].status,"reserved");
  assert.equal((await ok(f.c,"GET",f.url)).repair.id,w.repair.id);
  assert.ok(!JSON.stringify((await ok(f.c,"GET",f.url)).repair).includes("credential"));
  assert.equal((await inference(f.begun.credential.token)).statusCode,401);
  const beforeOld=providerCalls, oldCall=await call(f.c,"POST",f.url+"/tools",{tool:"deliver_text",arguments:{},call_id:"old-call",thread_id:"synthetic-native-thread",turn_id:"first-native-turn",startup_fencing_token:original.fencing_token});
  assert.equal(oldCall.status,409);assert.equal(providerCalls,beforeOld);
  const same=await ok(f.c,"POST",f.url+"/repair-checkpoint",w.body,w.key);assert.deepEqual(same.repair,w.repair);
  const hb=await ok(f.c,"POST",f.url+"/heartbeat",{});assert.equal(hb.repair.state,"waiting");assert.ok(new Date(hb.lease_until).getTime()>Date.now());
  assert.equal((await call(f.c,"POST",f.url+"/finish",complete)).status,409,"checkpoint is not a final report");
  const sourceStartup=await executionRow(original.id),body=nextBody(f,w.repair),k=randomUUID();
  const prepared=await ok(f.c,"POST",f.url+"/repair-continuation",body,k);
  assert.equal(prepared.task_id,original.id);assert.equal(prepared.repair.state,"preparing");assert.equal(prepared.repair.revision,2);
  assert.equal(prepared.startup.contract_sha256,f.begun.startup.contract_sha256);assert.equal(prepared.credential.expires_at,f.begun.credential.expires_at);
  assert.notEqual(prepared.credential.token,f.begun.credential.token);assert.notEqual(prepared.startup.fencing_token,original.fencing_token);
  const current=await taskRow(original.id), exec=await executionRow(original.id);
  assert.equal(current.attempt,original.attempt);assert.equal(current.budget_micros,original.budget_micros);assert.equal(current.accrued_micros,"30");
  assert.equal(exec.startup_turn_key,sourceStartup.startup_turn_key);assert.equal(exec.startup_state,"turn_admitted");assert.equal(exec.startup_attempt,1);
  const freshHold=(await s.db.control.query("SELECT * FROM reservations WHERE task_id=$1",[original.id])).rows[0];assert.deepEqual(freshHold,hold);
  const zeroBefore=providerCalls;assert.equal((await inference(prepared.credential.token)).statusCode,409);assert.equal(providerCalls,zeroBefore);
  const newTool=await call(f.c,"POST",f.url+"/tools",{tool:"deliver_text",arguments:{},call_id:"premature-new-call",thread_id:"synthetic-native-thread",turn_id:"corrective-turn",startup_fencing_token:prepared.startup.fencing_token});assert.equal(newTool.status,409);
  const ackLost=await ok(f.c,"POST",f.url+"/repair-continuation",body,k);assert.equal(ackLost.credential.token,prepared.credential.token);assert.equal(ackLost.repair.continuation_key,prepared.repair.continuation_key);
  const turn={protocol:desktopRepairProtocol,...f.fields,checkpoint_id:w.repair.id,expected_revision:2,startup_fencing_token:prepared.startup.fencing_token,contract_sha256:prepared.startup.contract_sha256}, turnKey=randomUUID();
  const admission=await ok(f.c,"POST",f.url+"/repair-turn-admission",turn,turnKey);assert.equal(admission.repair.state,"turn_admitted");
  await ok(f.c,"POST",f.url+"/repair-turn-admission",turn,turnKey);
  assert.equal((await call(f.c,"POST",f.url+"/repair-turn-admission",turn)).status,409);
  assert.equal((await inference(prepared.credential.token)).statusCode,200);
  const done=await ok(f.c,"POST",f.url+"/finish",{...complete,thread_id:"synthetic-native-thread",turn_id:"corrective-turn",output:"Synthetic corrected exact-ref delivery"});
  assert.equal(done.status,"succeeded");assert.equal(done.charged_micros,"60");assert.equal((await repairRow(original.id)).state,"closed");
  assert.equal((await s.db.control.query("SELECT count(*)::integer n FROM reservations WHERE task_id=$1",[original.id])).rows[0].n,1);
  assert.equal((await s.db.control.query("SELECT count(*)::integer n FROM ledger WHERE task_id=$1 AND kind='charge'",[original.id])).rows[0].n,1);
  assert.equal((await call(f.c,"POST",f.url+"/repair-continuation",body,k)).status,409);
});

test("208 strict native proof rejects unknown, pending, partial, performed, invalid refs, extra fields and all unbounded failure variants",()=>{
  const minimal={device_id:randomUUID(),local_session_id:randomUUID(),workspace_hash:hash("workspace"),runtime_version:desktopRuntime.pinned_version,runtime_sha256:desktopRuntime.windows_x64_sha256,protocol:desktopRepairProtocol,startup_fencing_token:randomUUID(),contract_sha256:hash("contract"),thread_id:"synthetic",turn_id:"first",native_status:"completed",ledger_sha256:hash("ledger"),grant,failures:[failure]};
  assert.equal(desktopRepairCheckpointBody.safeParse(minimal).success,true);
  for(const change of [{native_status:"failed"},{ledger_sha256:"bad"},{native_family_id:randomUUID()},{budget_micros:1},{storageFault:true},{failures:[]},{failures:[failure,failure]}])assert.equal(desktopRepairCheckpointBody.safeParse({...minimal,...change}).success,false,JSON.stringify(change));
  for(const change of [{ref:"bad"},{state:"unknown"},{state:"pending"},{effect:"performed"},{partial:true},{repairable:false},{kind:"unknown"},{code:"raw model says okay"},{newGrant:grant}])assert.equal(desktopRepairCheckpointBody.safeParse({...minimal,failures:[{...failure,...change}]}).success,false,JSON.stringify(change));
});

test("208 two different continuation requests race for exactly one permit, same-key lost ACK reads one receipt",async()=>{
  const f=await fixture(),w=await waiting(f,false),body=nextBody(f,w.repair),ka=randomUUID(),kb=randomUUID();
  const replies=await Promise.all([call(f.c,"POST",f.url+"/repair-continuation",body,ka),call(f.c,"POST",f.url+"/repair-continuation",body,kb)]);
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
  const winner=replies[0].status===200?0:1, replay=await ok(f.c,"POST",f.url+"/repair-continuation",body,winner===0?ka:kb);
  assert.equal(replay.credential.token,replies[winner].data.credential.token);assert.equal((await repairRow(f.created.task_id)).revision,2);
  assert.equal((await s.db.control.query("SELECT count(*)::integer n FROM desktop_repair_continuations WHERE task_id=$1",[f.created.task_id])).rows[0].n,1);
});

test("208 changed grant, scope, ledger or contract and current permission revocation cannot continue",async()=>{
  const f=await fixture(),w=await waiting(f,false),body=nextBody(f,w.repair);
  for(const changed of [{grant:{...grant,revision:2}},{grant:{...grant,mode:"full-access"}},{checkpoint_id:randomUUID()},{expected_revision:2},{device_id:randomUUID()},{ledger_sha256:hash("new")},{budget_micros:999}])assert.ok([400,409].includes((await call(f.c,"POST",f.url+"/repair-continuation",{...body,...changed})).status));
  await s.db.control.query("UPDATE projects SET archived=true WHERE id=$1",[f.project]);
  assert.ok([403,404].includes((await call(f.c,"POST",f.url+"/repair-continuation",body)).status));
  await s.db.control.query("UPDATE projects SET archived=false WHERE id=$1",[f.project]);
  assert.equal((await repairRow(f.created.task_id)).state,"waiting");
});

test("208 waiting heartbeat cannot revive expiry; known idle cancel retains cumulative charge and blocks continuation",async()=>{
  const f=await fixture(),w=await waiting(f),body=nextBody(f,w.repair);
  await s.db.control.query("UPDATE tasks SET lease_until=clock_timestamp()-interval '1 second' WHERE id=$1",[f.created.task_id]);
  assert.equal((await call(f.c,"POST",f.url+"/heartbeat",{})).status,409);assert.equal((await call(f.c,"POST",f.url+"/repair-continuation",body)).status,409);
  const cancelled=await ok(f.c,"POST",f.url+"/cancel",{});assert.equal(cancelled.status,"cancelled");assert.equal(cancelled.charged_micros,"30");
  assert.equal((await call(f.c,"POST",f.url+"/repair-continuation",body)).status,409);assert.equal((await repairRow(f.created.task_id)).state,"closed");
  assert.equal((await inference(f.begun.credential.token)).statusCode,401);
});

test("208 protocol-less old task is never silently upgraded; immutable startup turn remains protected",async()=>{
  const f=await fixture(false);assert.equal((await executionRow(f.created.task_id)).repair_protocol,null);
  const b={...checkpoint(f),startup_fencing_token:(await taskRow(f.created.task_id)).fencing_token,contract_sha256:hash("legacy cannot acquire repair")};
  assert.equal((await call(f.c,"POST",f.url+"/repair-checkpoint",b)).status,409);
  assert.equal(await repairRow(f.created.task_id),undefined);
  const fresh=await fixture(),w=await waiting(fresh,false);
  for(const sql of ["UPDATE desktop_repair_continuations SET original_budget_micros=original_budget_micros+1 WHERE task_id=$1","UPDATE desktop_repair_continuations SET ledger_sha256=repeat('b',64) WHERE task_id=$1",`UPDATE desktop_repair_continuations SET "grant"=jsonb_set("grant",'{revision}','2') WHERE task_id=$1`,"UPDATE desktop_repair_continuations SET state='suspending',revision=0 WHERE task_id=$1","UPDATE desktop_executions SET startup_state='preparing' WHERE task_id=$1"])await assert.rejects(s.db.control.query(sql,[fresh.created.task_id]),{code:"23514"});
  const invisible=await s.db.tx(tx=>tx.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1",[fresh.created.task_id]),f.tenant,false,f.c.id);assert.equal(invisible.rows.length,0);
  await assert.rejects(s.db.tx(tx=>tx.query("UPDATE desktop_repair_continuations SET state='closed',revision=2,closed_at=now() WHERE task_id=$1",[fresh.created.task_id]),fresh.tenant,false,fresh.c.id),{code:"42501"});
  assert.equal(w.repair.revision,1);
});

test("208 generic task cancellation closes one measured repair boundary and never charges twice",async()=>{
  const f=await fixture(),w=await waiting(f),body=nextBody(f,w.repair),url=f.url.replace("/desktop-executions/","/tasks/");
  const r=await ok(f.c,"POST",url+"/cancel",{});assert.equal(r.status,"cancelled");
  const cancelled=await taskRow(f.created.task_id);assert.equal(cancelled.charged_micros,"30");assert.equal(cancelled.lease_until,null);
  const d=await executionRow(f.created.task_id);assert.equal(d.repair_state,"closed");assert.equal(d.credential_hash,null);
  await ok(f.c,"POST",url+"/cancel",{});
  assert.equal((await s.db.control.query("SELECT count(*)::integer n FROM ledger WHERE task_id=$1 AND kind='charge'",[f.created.task_id])).rows[0].n,1);
  assert.equal((await call(f.c,"POST",f.url+"/repair-continuation",body)).status,409);
});

test("208 accepted correction finish survives interruption between durable fence and settlement",async()=>{
  const f=await fixture(),w=await waiting(f,false),prepared=await ok(f.c,"POST",f.url+"/repair-continuation",nextBody(f,w.repair));
  const turn={protocol:desktopRepairProtocol,...f.fields,checkpoint_id:w.repair.id,expected_revision:2,startup_fencing_token:prepared.startup.fencing_token,contract_sha256:prepared.startup.contract_sha256};
  await ok(f.c,"POST",f.url+"/repair-turn-admission",turn);assert.equal((await inference(prepared.credential.token)).statusCode,200);
  const report={status:"completed",output:"Original accepted correction report",thread_id:"synthetic-native-thread",turn_id:"corrective-finish"};
  // Model an interrupted HTTP process immediately after its first committed
  // phase. It has accepted the exact report and fenced runtime, not settled.
  await s.db.tx(async tx=>{
    await tx.query("SELECT * FROM tasks WHERE id=$1 FOR UPDATE",[f.created.task_id]);
    await tx.query("SELECT * FROM desktop_executions WHERE task_id=$1 FOR UPDATE",[f.created.task_id]);
    await closeDesktopRepair(tx,f.created.task_id);
    await tx.query("UPDATE desktop_executions SET state='stopping',client_report=$2 WHERE task_id=$1",[f.created.task_id,{hash:hash(canonical(report)),status:report.status,thread_id:report.thread_id,turn_id:report.turn_id}]);
  },f.tenant,true,f.c.id);
  assert.equal((await call(f.c,"POST",f.url+"/finish",{...report,output:"different"})).status,409);
  const done=await ok(f.c,"POST",f.url+"/finish",report);assert.equal(done.status,"succeeded");
  await ok(f.c,"POST",f.url+"/finish",report);
  assert.equal((await s.db.control.query("SELECT count(*)::integer n FROM ledger WHERE task_id=$1 AND kind='charge'",[f.created.task_id])).rows[0].n,1);
});

test("208 retained admitted request blocks suspension even before uncertain cost, old credential remains fenced",async()=>{
  const f=await fixture();await ok(f.c,"POST",f.url+"/turn-admission",f.binding);
  const t=await taskRow(f.created.task_id);
  await s.db.tx(async tx=>{
    await tx.query("SELECT set_config('app.task_id',$1,true)",[t.id]);
    const capability=(await tx.query("SELECT c.id FROM task_runtime_bindings b JOIN internal_capability_versions c ON c.id=ANY(b.capability_version_ids) WHERE b.task_id=$1 AND c.profile_key='internal-text-v1'",[t.id])).rows[0].id;
    const admitted=(await tx.query("SELECT admit_ai_gateway_request($1,'task',$2,$3,$4,'responses','desktop-synthetic',$5,128) result",[randomUUID(),t.id,capability,t.fencing_token,hash("pending request")])).rows[0].result;
    assert.equal(admitted.admitted,true);
  },f.tenant,false,f.c.id);
  assert.equal((await call(f.c,"POST",f.url+"/repair-checkpoint",checkpoint(f))).status,409);
  assert.equal((await executionRow(t.id)).state,"stopping");assert.equal((await repairRow(t.id)).state,"closed");
  assert.equal((await inference(f.begun.credential.token)).statusCode,401);
});
