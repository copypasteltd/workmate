import { before, after, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { nativeVideoFixture } from "./desktop-video-fixture.js";
import { nativeTestHeartbeats224 } from "./native-test-heartbeats-224.js";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { desktopStartupProtocol } from "../src/desktop-startup-recovery.js";
import { desktopRepairProtocol, desktopPublicRepair, closeDesktopRepair } from "../src/desktop-repair-continuation.js";
import { canonical, hash } from "../src/lib.js";
import { saveAsset } from "../src/storage.js";

// AUTHORING ONLY. The lead runs this new suite after integrated freeze.
// Runtime identities, thread/turn receipts and sealed local failures are SYNTHETIC.
// When executed, only the local HTTP SSE provider below runs; no Codex binary,
// real provider, browser, OS tool or external write is represented as verified.
let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>;
let s: Awaited<ReturnType<typeof buildApp>>, paidCalls = 0;
const providerFaults: string[] = [];
const provider = createServer(async (req, res) => {
  try {
    const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const body = JSON.parse(Buffer.concat(chunks).toString());
    assert.equal(req.headers.authorization, "Bearer synthetic-team-provider-226");
    assert.equal(body.model, "team-synthetic-226");
    if (req.url === "/v1/responses/input_tokens") {
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ object: "response.input_tokens", input_tokens: 10 })); return;
    }
    assert.equal(req.url, "/v1/responses"); paidCalls++;
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    const emit = (type: string, data: any) => res.write("event: " + type + "\ndata: " + JSON.stringify({ type, ...data }) + "\n\n");
    const item = { type: "message", id: "msg_team_226_" + paidCalls, role: "assistant", status: "completed",
      content: [{ type: "output_text", text: "Explicit synthetic team response", annotations: [] }] };
    emit("response.created", { response: { id: "resp_team_226_" + paidCalls, status: "in_progress", output: [] } });
    emit("response.output_item.done", { item });
    emit("response.completed", { response: { id: "resp_team_226_" + paidCalls, status: "completed", output: [item], usage: { input_tokens: 10, output_tokens: 20 } } }); res.end();
  } catch (error) { providerFaults.push(String(error)); res.writeHead(500).end(); }
});
before(async () => {
  isolated = await isolatedTestEnvironment();
  await new Promise<void>(resolve => provider.listen(0, "127.0.0.1", resolve));
  s = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", DEV_MAILBOX: "true", WORKER_ENABLED: "false", DEMO_MODE: "false",
    AI_BASE_URL: "http://127.0.0.1:" + (provider.address() as { port: number }).port + "/v1", AI_ALLOWED_HOSTS: "127.0.0.1",
    AI_API_KEY: "synthetic-team-provider-226", AI_MODEL: "team-synthetic-226", AI_VERIFIED: "true",
    AI_INPUT_HKD_MICROS_PER_MILLION: "1000000", AI_OUTPUT_HKD_MICROS_PER_MILLION: "1000000",
    AI_INPUT_COUNT_VERIFIED: "true", AI_INPUT_COUNT_HKD_MICROS_PER_CALL: "0", AI_SCOPE_TTL_MS: "300000",
  }), { worker: false });
});
after(async () => {
  try { await heartbeat.stopAll(); await s?.app.close(); assert.deepEqual(providerFaults, []); }
  finally { provider.closeAllConnections(); await new Promise<void>(resolve => provider.close(() => resolve())); await isolated?.cleanup(); }
});
const heartbeat = nativeTestHeartbeats224(() => s);
type Base = Awaited<ReturnType<typeof nativeVideoFixture>>;
type Fixture = Base & { agents: any[]; group: any; review: any; run: any; url: string; coordinator: string };
type Target = { id: string; url: string; fields: any; started: any; binding: any; thread: string; firstTurn: string };
const owned: Fixture[] = [];
const taskRow = async (id: string) => (await s.db.control.query("SELECT * FROM tasks WHERE id=$1", [id])).rows[0];
const executionRow = async (id: string) => (await s.db.control.query("SELECT * FROM desktop_executions WHERE task_id=$1", [id])).rows[0];
const repairRow = async (id: string) => (await s.db.control.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1", [id])).rows[0];
const runRow = async (id: string) => (await s.db.control.query("SELECT * FROM agent_group_runs WHERE id=$1", [id])).rows[0];
const holds = async (id: string) => (await s.db.control.query("SELECT * FROM reservations WHERE task_id=$1", [id])).rows;
async function call(f: Base, method: string, url: string, body?: unknown, key: string = randomUUID()) {
  if (!url.startsWith("/v1/agent-groups")) return heartbeat.call(f.c, method, url, body, key);
  const raw = await s.app.inject({ method: method as any, url, headers: { "x-tenant-id": f.tenant,
    authorization: "Bearer " + f.c.access_token, "idempotency-key": key, ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { payload: JSON.stringify(body) }) });
  return { status: raw.statusCode, data: raw.json(), raw };
}
async function ok(f: Base, method: string, url: string, body?: unknown, key?: string) {
  const result = await call(f, method, url, body, key); assert.ok(result.status >= 200 && result.status < 300, JSON.stringify(result.data)); return result.data;
}
async function fixture() {
  const f = await nativeVideoFixture(s), agents: any[] = [];
  for (const name of ["Coordinator", "Author", "Sibling", "Follower"]) agents.push(await ok(f, "POST", f.base + "/agents", {
    name, role_key: "assistant", instructions: "Explicit synthetic approved native team; use only original assignment and source reads." }));
  const group = await ok(f, "POST", "/v1/agent-groups", { project_id: f.project, name: "Team repair 226", coordinator_agent_id: agents[0].id,
    members: agents.slice(1).map(a => ({ agent_id: a.id, role_description: "One bounded original assignment" })) });
  const url = "/v1/agent-groups/" + group.id + "/native";
  const plan = { expected_version: group.version, brief: "Independent author and sibling; follower reads the succeeded sibling; coordinator waits for all.",
    max_parallelism: 2, coordinator_budget_micros: 100000,
    nodes: agents.slice(1).map((a, i) => ({ key: ["author", "sibling", "follower"][i], agent_id: a.id, title: a.name,
      prompt: "Complete exactly the approved synthetic " + a.name, depends_on: i === 2 ? ["sibling"] : [], budget_micros: 100000 })) };
  const before = paidCalls, review = await ok(f, "POST", url + "/preflight", { plan, binding: f.fields });
  assert.equal(review.funds_reserved_micros, 0); assert.equal(review.confirmation_required, true);
  const created = await ok(f, "POST", url + "/runs", { preflight_id: review.id, expected_version: review.version,
    definition_hash: review.definition_hash, approved_budget_micros: review.approved_budget_micros, confirm: true, binding: f.fields });
  assert.equal(paidCalls, before); assert.equal(created.run.tasks.length, 1);
  const result: Fixture = { ...f, agents, group, review, run: created.run, url, coordinator: created.run.tasks[0].id };
  owned.push(result); return result;
}
async function advance(f: Fixture) {
  const current = await ok(f, "GET", f.url + "/runs/" + f.run.id);
  return ok(f, "POST", f.url + "/runs/" + f.run.id + "/advance", { expected_revision: current.run.revision, binding: f.fields });
}
async function begin(f: Fixture, assignment: any, admit = true): Promise<Target> {
  const id = assignment.task_id, url = f.base + "/desktop-executions/" + id, fields = assignment.fields;
  const started = await ok(f, "POST", url + "/start", { ...fields, startup_protocol: desktopStartupProtocol });
  assert.equal(started.startup.attempt, 1);
  const binding = { ...fields, startup_fencing_token: started.startup.fencing_token, contract_sha256: started.startup.contract_sha256 };
  if (admit) await ok(f, "POST", url + "/turn-admission", binding);
  return { id, url, fields, started, binding, thread: "synthetic-team-thread-" + id, firstTurn: "synthetic-team-first-turn-226" };
}
async function firstMembers(f: Fixture) {
  const first = await advance(f); assert.equal(first.assignments.length, 2);
  const author = first.assignments.find((a: any) => a.step_key === "author"), sibling = first.assignments.find((a: any) => a.step_key === "sibling");
  assert.ok(author); assert.ok(sibling); assert.notEqual(author.fields.local_session_id, sibling.fields.local_session_id);
  return { author, sibling, first };
}
async function inference(token: string) {
  return s.app.inject({ method: "POST", url: "/v1/desktop-inference/v1/responses", headers: { authorization: "Bearer " + token }, payload: {
    model: "team-synthetic-226", reasoning: { effort: "max" }, stream: true, store: false,
    input: [{ role: "user", content: "One explicitly synthetic team turn" }], tools: [], max_output_tokens: 32,
  } });
}
async function paid(token: string) { const result = await inference(token); assert.equal(result.statusCode, 200, result.body); assert.match(result.body, /response.completed/); }
const grant = { id: "synthetic-team-grant-226", revision: 1, mode: "workspace-write" };
const failure = { ref: hash("synthetic sealed exact team file call 226"), tool: "file_write", kind: "file", code: "FILE_ARGUMENT_INVALID",
  state: "failed", effect: "not_performed", repairable: true, partial: false };
function checkpoint(x: Target) {
  return { protocol: desktopRepairProtocol, ...x.binding, thread_id: x.thread, turn_id: x.firstTurn, native_status: "completed",
    ledger_sha256: hash("full synthetic sealed local ledger:" + x.id), grant, failures: [failure] };
}
async function waiting(f: Fixture, x: Target, pay = true) {
  if (pay) await paid(x.started.credential.token);
  const body = checkpoint(x), key = randomUUID(), receipt = await ok(f, "POST", x.url + "/repair-checkpoint", body, key);
  metadata(f, x, receipt.repair); return { body, key, repair: receipt.repair };
}
function continuation(x: Target, repair: any) {
  return { protocol: desktopRepairProtocol, ...x.fields, checkpoint_id: repair.id, expected_revision: repair.revision, grant,
    correction: "Correct only the original exact failed file argument with this original grant and member budget." };
}
function turn(x: Target, w: any, prepared: any) {
  return { protocol: desktopRepairProtocol, ...x.fields, checkpoint_id: w.repair.id, expected_revision: prepared.repair.revision,
    startup_fencing_token: prepared.startup.fencing_token, contract_sha256: prepared.startup.contract_sha256 };
}
function metadata(f: Fixture, x: Target, repair: any, expected?: any) {
  const source = repair.team_source;
  assert.ok(source); assert.deepEqual(Object.keys(source).sort(), ["group_id", "run_id", "coordinator_task_id", "task_id", "step_key", "definition_sha256", "version", "source_sha256"].sort());
  assert.equal(source.group_id, f.group.id); assert.equal(source.run_id, f.run.id); assert.equal(source.coordinator_task_id, f.coordinator);
  assert.equal(source.task_id, x.id); assert.equal(source.version, f.review.version); assert.equal(source.definition_sha256, f.review.definition_hash);
  assert.match(source.source_sha256, /^[a-f0-9]{64}$/); assert.equal(repair.source_startup_attempt, 1);
  assert.equal(repair.source_startup_recovery_sha256, null); assert.equal(repair.workflow_source ?? null, null);
  if (expected) assert.deepEqual(source, expected);
}
async function proof(f: Fixture, x: Target) {
  return (await s.db.tx(tx => tx.query("SELECT desktop_repair_team_source_226($1) source, desktop_repair_team_source_valid_226($1) matches, desktop_repair_scope_226($1) scope, desktop_repair_team_finish_valid_226($1) finish", [x.id]), f.tenant, true, f.c.id)).rows[0];
}
async function attachSource(f: Fixture, x: Target) {
  const asset = await s.db.tx(tx => saveAsset(tx, s.storage, { tenant: f.tenant, project: f.project, user: f.c.id,
    name: "approved-team-input-226.txt", mime: "text/plain", kind: "file", bytes: Buffer.from("Fixed authorized original member input 226") }), f.tenant, false, f.c.id);
  await ok(f, "POST", x.url + "/tools", { tool: "asset_text_read", arguments: { asset_id: asset.id }, call_id: "team_source_" + randomUUID(),
    thread_id: x.thread, turn_id: x.firstTurn, startup_fencing_token: x.binding.startup_fencing_token });
  return asset;
}
async function ordinaryFinish(f: Fixture, assignment: any, status = "completed") {
  const x = await begin(f, assignment); if (status === "completed") await paid(x.started.credential.token);
  await ok(f, "POST", x.url + "/heartbeat", {});
  return ok(f, "POST", x.url + "/finish", { status, output: status === "completed" ? "Synthetic original " + assignment.step_key : "",
    thread_id: x.thread, turn_id: x.firstTurn });
}
async function correction(f: Fixture, x: Target, w: any) {
  const body = continuation(x, w.repair), key = randomUUID(), prepared = await ok(f, "POST", x.url + "/repair-continuation", body, key);
  metadata(f, x, prepared.repair, w.repair.team_source); assert.equal(prepared.task_id, x.id);
  assert.notEqual(prepared.startup.fencing_token, x.binding.startup_fencing_token);
  assert.equal(prepared.startup.contract_sha256, x.binding.contract_sha256);
  assert.equal((await inference(prepared.credential.token)).statusCode, 409);
  await ok(f, "POST", x.url + "/repair-turn-admission", turn(x, w, prepared)); await paid(prepared.credential.token);
  // accrued_micros is a heartbeat snapshot. This authenticated refresh MUST precede 60 assertions.
  await ok(f, "POST", x.url + "/heartbeat", {}); assert.equal((await taskRow(x.id)).accrued_micros, "60");
  return { prepared, body, key, report: { status: "completed", output: "Exact corrected synthetic team result 226", thread_id: x.thread, turn_id: "synthetic-team-corrective-turn-C-226" } };
}
const rollback = Symbol("226 read-only test observation rollback");
async function rolledBack(f: Fixture, action: (tx: any) => Promise<unknown>, control = true, user = f.c.id, tenant = f.tenant) {
  try { await s.db.tx(async tx => { await action(tx); throw rollback; }, tenant, control, user); }
  catch (error) { if (error !== rollback) throw error; }
}
async function noNewTaskOutput(f: Fixture, taskIds: string[], outputs: any[]) {
  const current = (await s.db.control.query("SELECT id,output FROM tasks WHERE agent_group_run_id=$1 ORDER BY id", [f.run.id])).rows;
  assert.deepEqual(current.map(r => r.id), taskIds); assert.deepEqual(current.map(r => r.output), outputs);
}
async function cleanup(f: Fixture) {
  // Real authenticated cancellation and failed reports release original holds/slots.
  // Never SET capacity, lease, task terminal state, reservation status or settlement flags.
  const run = await runRow(f.run.id);
  if (run?.content_state === "active" && run.state === "running") await call(f, "POST", f.url + "/runs/" + f.run.id + "/cancel", { expected_revision: run.revision });
  const tasks = (await s.db.control.query("SELECT id,status FROM tasks WHERE project_id=$1 AND execution_location='desktop' ORDER BY (parent_id IS NULL),id", [f.project])).rows;
  for (const t of tasks) {
    const url = f.base + "/desktop-executions/" + t.id;
    if (["queued", "paused", "awaiting_approval"].includes(t.status)) await call(f, "POST", url + "/cancel", {});
    if (["running", "needs_input"].includes(t.status)) await call(f, "POST", url + "/finish", { status: "failed", output: "Synthetic fixture cleanup; no local side effect.",
      thread_id: "synthetic-team-thread-" + t.id, turn_id: "synthetic-team-cleanup-226" });
    await heartbeat.stop(url);
  }
  await s.desktopExecutions.recover();
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM reservations WHERE task_id IN(SELECT id FROM tasks WHERE project_id=$1) AND status='reserved'", [f.project])).rows[0].n, 0);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM tasks WHERE project_id=$1 AND task_occupies_execution_slot(tasks)", [f.project])).rows[0].n, 0);
}
afterEach(async () => { for (const f of owned.splice(0)) await cleanup(f); await heartbeat.stopAll(); });

test("226 member source1 pays 30 then corrective C pays 60; same task and independent original hold advance", async () => {
  const f = await fixture(), { author } = await firstMembers(f), x = await begin(f, author), before = paidCalls;
  const original = await taskRow(x.id), parent = await taskRow(f.coordinator), ownHold = await holds(x.id), parentHold = await holds(f.coordinator);
  assert.equal(parent.status, "paused"); assert.equal(parent.attempt, 0); assert.equal((await executionRow(parent.id)).state, "prepared");
  assert.equal(original.parent_id, parent.id); assert.equal(ownHold.length, 1); assert.equal(parentHold.length, 1);
  assert.equal(ownHold[0].status, "reserved"); assert.equal(ownHold[0].amount_micros, original.budget_micros);
  assert.notEqual(ownHold[0].task_id, parentHold[0].task_id);
  const w = await waiting(f, x); assert.equal(w.repair.team_source.step_key, "author"); assert.equal((await taskRow(x.id)).accrued_micros, "30");
  assert.equal((await taskRow(x.id)).status, "needs_input"); assert.equal((await proof(f, x)).scope, true);
  assert.equal((await proof(f, x)).matches, true); assert.deepEqual((await proof(f, x)).source, w.repair.team_source);
  assert.equal((await inference(x.started.credential.token)).statusCode, 401);
  assert.deepEqual((await ok(f, "POST", x.url + "/repair-checkpoint", w.body, w.key)).repair, w.repair);
  const leaseBefore = new Date((await taskRow(x.id)).lease_until).getTime();
  // Exercise the existing helper's real 8000ms authenticated heartbeat interval.
  await new Promise<void>(resolve => setTimeout(resolve, 8500));
  assert.ok(new Date((await taskRow(x.id)).lease_until).getTime() > leaseBefore);
  metadata(f, x, await repairRow(x.id), w.repair.team_source);
  const fixed = await correction(f, x, w), current = await taskRow(x.id);
  for (const field of ["id", "parent_id", "attempt", "budget_micros", "role_hash", "agent_group_run_id", "agent_group_node_key"]) assert.equal(current[field], original[field]);
  assert.deepEqual(await holds(x.id), ownHold); assert.deepEqual(await holds(parent.id), parentHold);
  const finished = await ok(f, "POST", x.url + "/finish", fixed.report); assert.equal(finished.status, "succeeded"); assert.equal(finished.charged_micros, "60");
  assert.equal(paidCalls, before + 2); assert.equal((await executionRow(x.id)).client_report.turn_id, fixed.report.turn_id);
  const next = await advance(f); assert.equal(next.run.nodes.find((n: any) => n.step_key === "author").state, "succeeded");
  metadata(f, x, await repairRow(x.id), w.repair.team_source); assert.equal((await holds(x.id)).length, 1);
  assert.equal((await holds(x.id))[0].status, "settled"); assert.deepEqual(await holds(parent.id), parentHold);
});

test("226 sibling success plus newly eligible follower increments revision without changing member repair source", async () => {
  const f = await fixture(), { author, sibling } = await firstMembers(f), x = await begin(f, author), w = await waiting(f, x);
  const ownHold = await holds(x.id), source = structuredClone(w.repair.team_source), revision = (await runRow(f.run.id)).revision;
  const [siblingReceipt, beat] = await Promise.all([ordinaryFinish(f, sibling), ok(f, "POST", x.url + "/heartbeat", {})]);
  assert.equal(siblingReceipt.status, "succeeded"); metadata(f, x, beat.repair, source);
  const advanced = await advance(f); assert.ok(advanced.run.revision > revision);
  assert.ok(advanced.assignments.some((a: any) => a.step_key === "follower")); assert.ok(advanced.assignments.some((a: any) => a.task_id === x.id));
  assert.deepEqual((await proof(f, x)).source, source); assert.equal((await proof(f, x)).scope, true);
  const fixed = await correction(f, x, w); assert.deepEqual(await holds(x.id), ownHold);
  const done = await ok(f, "POST", x.url + "/finish", fixed.report); assert.equal(done.status, "succeeded"); assert.equal(done.charged_micros, "60");
  metadata(f, x, await repairRow(x.id), source); await advance(f);
});

test("226 coordinator starts and repairs only after all original nodes succeed and ordinary queued release", async () => {
  const f = await fixture(), { author, sibling } = await firstMembers(f), url = f.base + "/desktop-executions/" + f.coordinator;
  assert.equal((await call(f, "POST", url + "/start", { ...f.fields, startup_protocol: desktopStartupProtocol })).status, 409);
  assert.equal((await taskRow(f.coordinator)).status, "paused"); assert.equal((await taskRow(f.coordinator)).attempt, 0);
  await ordinaryFinish(f, author); await ordinaryFinish(f, sibling);
  const follower = (await advance(f)).assignments.find((a: any) => a.step_key === "follower"); assert.ok(follower);
  assert.equal((await taskRow(f.coordinator)).status, "paused"); await ordinaryFinish(f, follower);
  const released = await advance(f); assert.ok(released.run.nodes.every((n: any) => n.state === "succeeded"));
  const assignment = released.assignments.find((a: any) => a.task_id === f.coordinator); assert.ok(assignment);
  assert.equal((await taskRow(f.coordinator)).status, "queued"); assert.equal((await taskRow(f.coordinator)).attempt, 0);
  const x = await begin(f, assignment), w = await waiting(f, x); assert.equal(w.repair.team_source.step_key, "coordinator");
  const fixed = await correction(f, x, w), done = await ok(f, "POST", x.url + "/finish", fixed.report);
  assert.equal(done.charged_micros, "60"); assert.equal(done.status, "succeeded");
  const final = await advance(f); assert.equal(final.run.state, "succeeded"); assert.equal(final.run.reserved_micros, 0);
  assert.equal(final.run.charged_micros, 150); assert.equal((await taskRow(x.id)).attempt, 1);
});

test("226 sibling failure/cancel, parent/team cancel, group/input/version withdrawal and project rights block every repair entry", async () => {
  for (const variant of ["sibling_failed", "sibling_cancel", "parent_cancel", "team_cancel", "group", "input", "agent_version", "rights"] as const) {
    const f = await fixture(); let restoreRights = false;
    try {
      const { author, sibling } = await firstMembers(f), x = await begin(f, author), source = await attachSource(f, x), w = await waiting(f, x);
      const body = continuation(x, w.repair), prepared = await ok(f, "POST", x.url + "/repair-continuation", body), before = paidCalls;
      const snapshot = (await s.db.control.query("SELECT id,output FROM tasks WHERE agent_group_run_id=$1 ORDER BY id", [f.run.id])).rows;
      if (variant === "sibling_failed") await ordinaryFinish(f, sibling, "failed");
      if (variant === "sibling_cancel") await ok(f, "POST", f.base + "/desktop-executions/" + sibling.task_id + "/cancel", {});
      if (variant === "parent_cancel") await ok(f, "POST", f.base + "/desktop-executions/" + f.coordinator + "/cancel", {});
      if (variant === "team_cancel") { const r = await runRow(f.run.id); await ok(f, "POST", f.url + "/runs/" + f.run.id + "/cancel", { expected_revision: r.revision }); }
      if (variant === "group") await s.db.control.query("UPDATE agent_groups SET content_state='quarantined' WHERE id=$1", [f.group.id]);
      if (variant === "input") await s.db.control.query("UPDATE assets SET state='quarantined' WHERE id=$1", [source.id]);
      if (variant === "agent_version") await s.db.control.query("UPDATE agents SET content_state='quarantined' WHERE id=$1 AND EXISTS(SELECT 1 FROM agent_versions av WHERE av.agent_id=agents.id AND av.version=$2)", [author.agent_id, author.agent_version]);
      if (variant === "rights") { await s.db.control.query("UPDATE projects SET archived=true WHERE id=$1", [f.project]); restoreRights = true; }
      for (const [path, request] of [["/repair-continuation", body], ["/repair-turn-admission", turn(x, w, prepared)]] as const) {
        const denied = await call(f, "POST", x.url + path, request); assert.ok([403, 404, 409].includes(denied.status), variant + ": " + JSON.stringify(denied.data));
      }
      assert.notEqual((await inference(prepared.credential.token)).statusCode, 200, variant);
      const success = await call(f, "POST", x.url + "/finish", { status: "completed", output: "Must never be published", thread_id: x.thread, turn_id: "forbidden-success-226" });
      if (success.status === 200) assert.notEqual(success.data.status, "succeeded", variant);
      else assert.ok([403, 404, 409].includes(success.status), variant);
      assert.equal(paidCalls, before, variant); metadata(f, x, await repairRow(x.id), w.repair.team_source);
      await noNewTaskOutput(f, snapshot.map(r => r.id), snapshot.map(r => r.output));
    } finally {
      if (restoreRights) await s.db.control.query("UPDATE projects SET archived=false WHERE id=$1", [f.project]);
      await cleanup(f); owned.splice(owned.indexOf(f), 1);
    }
  }
});

test("226 SQL freezes all eight team coordinates and source1/no-recovery proof; cp_app cannot call private authority", async () => {
  const f = await fixture(), { author } = await firstMembers(f), x = await begin(f, author), w = await waiting(f, x), original = await repairRow(x.id);
  const values: [string, unknown][] = [["group_id", randomUUID()], ["run_id", randomUUID()], ["coordinator_task_id", randomUUID()], ["task_id", randomUUID()],
    ["step_key", "sibling"], ["definition_sha256", hash("different team definition")], ["version", f.review.version + 1], ["source_sha256", hash("caller fake private source")]];
  for (const [field, value] of values) await assert.rejects(rolledBack(f, tx => tx.query(
    "UPDATE desktop_repair_continuations SET team_source=jsonb_set(team_source,ARRAY[$2::text],$3::jsonb) WHERE task_id=$1", [x.id, field, JSON.stringify(value)])), { code: "23514" });
  for (const sql of ["UPDATE desktop_repair_continuations SET team_source=NULL WHERE task_id=$1",
    "UPDATE desktop_repair_continuations SET source_startup_attempt=2 WHERE task_id=$1",
    "UPDATE desktop_repair_continuations SET source_startup_recovery_sha256=repeat('a',64) WHERE task_id=$1",
    "UPDATE desktop_repair_continuations SET source_fencing_token=gen_random_uuid() WHERE task_id=$1"]) await assert.rejects(rolledBack(f, tx => tx.query(sql, [x.id])), { code: "23514" });
  const own = await s.db.tx(tx => tx.query("SELECT desktop_repair_team_source_valid_226($1) valid", [x.id]), f.tenant, false, f.c.id);
  assert.equal(own.rows[0].valid, true);
  const foreign = await nativeVideoFixture(s);
  assert.equal((await s.db.tx(tx => tx.query("SELECT desktop_repair_team_source_valid_226($1) valid", [x.id]), foreign.tenant, false, foreign.c.id)).rows[0].valid, false);
  for (const [name, signature, args] of [["desktop_repair_team_source_core_226", "(uuid,boolean)", "$1,false"], ["desktop_repair_team_source_226", "(uuid)", "$1"],
    ["desktop_repair_team_finish_valid_226", "(uuid)", "$1"], ["desktop_repair_scope_226", "(uuid)", "$1"]]) {
    await assert.rejects(s.db.tx(tx => tx.query("SELECT " + name + "(" + args + ")", [x.id]), f.tenant, false, f.c.id), { code: "42501" });
    const privileges = (await s.db.control.query("SELECT has_function_privilege('cp_app',$1,'EXECUTE') app,has_function_privilege('cp_queue',$1,'EXECUTE') queue", [name + signature])).rows[0];
    assert.equal(privileges.app, false); assert.equal(privileges.queue, false);
  }
  await assert.rejects(rolledBack(f, tx => tx.query("UPDATE desktop_repair_continuations SET team_source=NULL WHERE task_id=$1", [x.id]), false), { code: "42501" });
  assert.deepEqual(await repairRow(x.id), original); metadata(f, x, desktopPublicRepair(original), w.repair.team_source);
});

test("226 strict HTTP bodies reject caller authority at checkpoint, correction and turn; lost ACKs never grant twice", async () => {
  const f = await fixture(), { author } = await firstMembers(f), x = await begin(f, author), body = checkpoint(x), before = paidCalls;
  const forgeries = [{ team_source: { group_id: f.group.id } }, { source_startup_attempt: 1 }, { source_startup_recovery_sha256: null },
    { source_sha256: hash("untrusted caller") }, { workflow_source: null }];
  for (const extra of forgeries) assert.equal((await call(f, "POST", x.url + "/repair-checkpoint", { ...body, ...extra })).status, 400);
  for (const change of [{ state: "unknown" }, { effect: "performed" }, { partial: true }, { repairable: false }])
    assert.equal((await call(f, "POST", x.url + "/repair-checkpoint", { ...body, failures: [{ ...failure, ...change }] })).status, 400);
  const w = await waiting(f, x, false), next = continuation(x, w.repair);
  for (const extra of forgeries) assert.equal((await call(f, "POST", x.url + "/repair-continuation", { ...next, ...extra })).status, 400);
  const key = randomUUID(), prepared = await ok(f, "POST", x.url + "/repair-continuation", next, key);
  assert.equal((await ok(f, "POST", x.url + "/repair-continuation", next, key)).credential.token, prepared.credential.token);
  assert.equal((await call(f, "POST", x.url + "/repair-continuation", next)).status, 409);
  assert.equal((await call(f, "POST", x.url + "/repair-continuation", { ...next, correction: "Second correction" }, key)).status, 409);
  const turnBody = turn(x, w, prepared), turnKey = randomUUID();
  for (const extra of forgeries) assert.equal((await call(f, "POST", x.url + "/repair-turn-admission", { ...turnBody, ...extra })).status, 400);
  assert.equal((await inference(prepared.credential.token)).statusCode, 409);
  const admitted = await ok(f, "POST", x.url + "/repair-turn-admission", turnBody, turnKey);
  assert.deepEqual((await ok(f, "POST", x.url + "/repair-turn-admission", turnBody, turnKey)).repair, admitted.repair);
  assert.equal((await call(f, "POST", x.url + "/repair-turn-admission", turnBody)).status, 409);
  assert.equal((await call(f, "POST", x.url + "/repair-checkpoint", { ...body, startup_fencing_token: prepared.startup.fencing_token, turn_id: "second-failure-226" })).status, 409);
  assert.equal(paidCalls, before); assert.equal((await repairRow(x.id)).revision, 3);
});

test("226 team startup2 and nested special-source mutations cannot obtain source1 repair authority", async () => {
  const f = await fixture(), { author } = await firstMembers(f), x = await begin(f, author, false);
  assert.equal((await call(f, "POST", x.url + "/repair-checkpoint", checkpoint(x))).status, 409);
  assert.equal(await repairRow(x.id), undefined); await ok(f, "POST", x.url + "/turn-admission", x.binding);
  const w = await waiting(f, x, false), baseline = await proof(f, x);
  for (const sql of ["UPDATE desktop_executions SET startup_attempt=2 WHERE task_id=$1",
    "UPDATE tasks SET workflow_id=gen_random_uuid() WHERE id=$1", "UPDATE tasks SET desktop_workflow_run_id=gen_random_uuid() WHERE id=$1"]) {
    await rolledBack(f, async tx => {
      await tx.query("SAVEPOINT team_source_mutant_226");
      try { await tx.query(sql, [x.id]); }
      catch (error) {
        if (!["23514", "23503"].includes((error as { code: string }).code)) throw error;
        await tx.query("ROLLBACK TO SAVEPOINT team_source_mutant_226"); return;
      }
      const row = (await tx.query("SELECT desktop_repair_scope_226($1) scope,desktop_repair_team_source_valid_226($1) valid", [x.id])).rows[0];
      assert.equal(row.scope, false); assert.equal(row.valid, false);
    });
  }
  assert.deepEqual(await proof(f, x), baseline); metadata(f, x, await repairRow(x.id), w.repair.team_source);
  const startup = await call(f, "POST", x.url + "/startup-recovery", { ...x.binding, expected_attempt: 1, stage: "initialize" });
  assert.ok([400, 409].includes(startup.status)); assert.equal((await executionRow(x.id)).startup_attempt, 1);
});

test("226 phase-two input withdrawal preserves original report hash and actual60, outputs null, replay never charges twice", async () => {
  const f = await fixture(), { author } = await firstMembers(f), x = await begin(f, author), source = await attachSource(f, x), w = await waiting(f, x), fixed = await correction(f, x, w);
  // Reproduce only the durable first finish transaction. The report and phase-two
  // authorization still use the real HTTP finish route; no successful task is fabricated.
  await s.db.tx(async tx => {
    await tx.query("SELECT id FROM agent_group_runs WHERE id=$1 FOR SHARE", [f.run.id]);
    await tx.query("SELECT id FROM tasks WHERE id=$1 FOR UPDATE", [x.id]);
    await tx.query("SELECT task_id FROM desktop_executions WHERE task_id=$1 FOR UPDATE", [x.id]);
    assert.equal((await tx.query("SELECT desktop_repair_team_source_valid_226($1) valid", [x.id])).rows[0].valid, true);
    await closeDesktopRepair(tx, x.id);
    await tx.query("UPDATE desktop_executions SET state='stopping',client_report=$2 WHERE task_id=$1", [x.id,
      { hash: hash(canonical(fixed.report)), status: fixed.report.status, thread_id: fixed.report.thread_id, turn_id: fixed.report.turn_id }]);
    assert.equal((await tx.query("SELECT desktop_repair_team_finish_valid_226($1) valid", [x.id])).rows[0].valid, true);
  }, f.tenant, true, f.c.id);
  assert.equal((await proof(f, x)).source, null); assert.equal((await proof(f, x)).finish, true);
  assert.equal((await call(f, "POST", x.url + "/finish", { ...fixed.report, output: "Changed report" })).status, 409);
  const snapshot = (await s.db.control.query("SELECT id,output FROM tasks WHERE agent_group_run_id=$1 ORDER BY id", [f.run.id])).rows;
  await s.db.control.query("UPDATE assets SET state='quarantined' WHERE id=$1", [source.id]);
  const before = paidCalls, key = randomUUID(), done = await ok(f, "POST", x.url + "/finish", fixed.report, key);
  assert.equal(done.status, "failed"); assert.equal(done.state, "finished"); assert.equal(done.charged_micros, "60");
  const row = await taskRow(x.id), d = await executionRow(x.id); assert.equal(row.output, null); assert.equal(row.charged_micros, "60");
  assert.equal(row.error_code, "TASK_SOURCE_REVOKED"); assert.equal(row.attempt, 1); assert.equal(d.client_report.hash, hash(canonical(fixed.report)));
  await ok(f, "POST", x.url + "/finish", fixed.report, key);
  assert.equal((await executionRow(x.id)).client_report.hash, d.client_report.hash); assert.equal(paidCalls, before);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM ledger WHERE task_id=$1 AND kind='charge'", [x.id])).rows[0].n, 1);
  assert.equal((await holds(x.id))[0].status, "settled"); metadata(f, x, await repairRow(x.id), w.repair.team_source);
  await noNewTaskOutput(f, snapshot.map(r => r.id), snapshot.map(r => r.output));
});
