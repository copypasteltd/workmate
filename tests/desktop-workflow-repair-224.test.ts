import { before, after, afterEach, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { desktopStartupProtocol } from "../src/desktop-startup-recovery.js";
import { desktopPublicRepair, desktopRepairProtocol, closeDesktopRepair } from "../src/desktop-repair-continuation.js";
import { assertDesktopRepairScope } from "../src/desktop-repair-scope.js";
import { nativeTestHeartbeats224 } from "./native-test-heartbeats-224.js";
import { canonical, hash } from "../src/lib.js";
import { saveAsset } from "../src/storage.js";
import { nativeVideoFixture, videoCall, videoOK, videoActor } from "./desktop-video-fixture.js";

// Authored only: the independent lead owns the native execution batch.
// The pinned runtime identity, native thread/turn and sealed local failure below
// are SYNTHETIC attestations. This suite never launches Codex or attests its binary.
// Only a loopback SSE model runs when the lead executes this suite; no production
// provider, OS/browser action, external write, or native tool is exercised.
let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>;
let s: Awaited<ReturnType<typeof buildApp>>, paidCalls = 0, inputCountCalls = 0;
const providerFaults: string[] = [];
const provider = createServer(async (req, res) => {
  try {
    const chunks: Buffer[] = []; for await (const chunk of req) chunks.push(Buffer.from(chunk));
    const body = JSON.parse(Buffer.concat(chunks).toString());
    assert.equal(body.model, "desktop-synthetic");
    assert.equal(req.headers.authorization, "Bearer synthetic-workflow-provider-224");
    if (req.url === "/v1/responses/input_tokens") {
      inputCountCalls++;
      res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ object: "response.input_tokens", input_tokens: 10 }));
      return;
    }
    assert.equal(req.url, "/v1/responses"); paidCalls++;
    res.writeHead(200, { "Content-Type": "text/event-stream" });
    const emit = (type: string, data: any) => res.write("event: " + type + "\ndata: " + JSON.stringify({ type, ...data }) + "\n\n");
    const message = { type: "message", id: "msg_224_" + paidCalls, role: "assistant", status: "completed",
      content: [{ type: "output_text", text: "Synthetic exact workflow correction", annotations: [] }] };
    emit("response.created", { response: { id: "resp_224_" + paidCalls, status: "in_progress", output: [] } });
    emit("response.output_item.done", { item: message });
    emit("response.completed", { response: { id: "resp_224_" + paidCalls, status: "completed", output: [message], usage: { input_tokens: 10, output_tokens: 20 } } });
    res.end();
  } catch (error) {
    providerFaults.push(String(error)); res.writeHead(500).end();
  }
});
before(async () => {
  isolated = await isolatedTestEnvironment();
  await new Promise<void>(resolve => provider.listen(0, "127.0.0.1", resolve));
  s = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", DEV_MAILBOX: "true", WORKER_ENABLED: "false", DEMO_MODE: "false",
    AI_BASE_URL: "http://127.0.0.1:" + (provider.address() as { port: number }).port + "/v1", AI_ALLOWED_HOSTS: "127.0.0.1",
    AI_API_KEY: "synthetic-workflow-provider-224", AI_MODEL: "desktop-synthetic", AI_VERIFIED: "true",
    AI_INPUT_HKD_MICROS_PER_MILLION: "1000000", AI_OUTPUT_HKD_MICROS_PER_MILLION: "1000000",
    AI_INPUT_COUNT_VERIFIED: "true", AI_INPUT_COUNT_HKD_MICROS_PER_CALL: "0", AI_SCOPE_TTL_MS: "300000",
  }), { worker: false });
});
after(async () => {
  try { await s?.app.close(); assert.deepEqual(providerFaults, []); }
  finally {
    provider.closeAllConnections(); await new Promise<void>(resolve => provider.close(() => resolve()));
    await isolated?.cleanup();
  }
});

const heartbeat = nativeTestHeartbeats224(() => s);
const call = (f: { c: any }, method: string, url: string, body?: unknown, key?: string) => heartbeat.call(f.c, method, url, body, key);
const ok = async (f: { c: any }, method: string, url: string, body?: unknown, key?: string) => { const result = await call(f, method, url, body, key); assert.equal(result.status, 200, JSON.stringify(result.data)); return result.data; };
const taskRow = async (id: string) => (await s.db.control.query("SELECT * FROM tasks WHERE id=$1", [id])).rows[0];
const executionRow = async (id: string) => (await s.db.control.query("SELECT * FROM desktop_executions WHERE task_id=$1", [id])).rows[0];
const repairRow = async (id: string) => (await s.db.control.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1", [id])).rows[0];
const runRow = async (id: string) => (await s.db.control.query("SELECT * FROM workflow_runs WHERE id=$1", [id])).rows[0];
const holds = async (id: string) => (await s.db.control.query("SELECT * FROM reservations WHERE task_id=$1", [id])).rows;
const grant = { id: "synthetic-native-grant-224", revision: 1, mode: "workspace-write" };
const failure = { ref: hash("synthetic sealed exact file call 224"), tool: "file_write", kind: "file", code: "FILE_ARGUMENT_INVALID",
  state: "failed", effect: "not_performed", repairable: true, partial: false };
const owned: { project: string; c: any; root: { url: string; created: { task_id: string } } }[] = [];

async function rootFixture(role_key = "workflow-consultant") {
  const f = await nativeVideoFixture(s);
  const created = await ok(f, "POST", f.base + "/desktop-executions", { ...f.fields, role_key, budget_micros: 1000000,
    title: "Synthetic native workflow repair 224", prompt: "Create a private bounded workflow using company tools; never invent customer approval." });
  const url = f.base + "/desktop-executions/" + created.task_id;
  const begun = await ok(f, "POST", url + "/start", { ...f.fields, startup_protocol: desktopStartupProtocol });
  const binding = { ...f.fields, startup_fencing_token: begun.startup.fencing_token, contract_sha256: begun.startup.contract_sha256 };
  await ok(f, "POST", url + "/turn-admission", binding);
  const result = { ...f, root: { created, url, begun, binding } }; owned.push(result); return result;
}
type Root = Awaited<ReturnType<typeof rootFixture>>;
async function company(f: Root, tool: string, args: unknown) {
  return (await ok(f, "POST", f.root.url + "/tools", { tool, arguments: args, call_id: "wf224_" + randomUUID(),
    thread_id: "synthetic-parent-thread-224", turn_id: "synthetic-parent-turn-224", startup_fencing_token: f.root.binding.startup_fencing_token })).output;
}
async function workflowFixture(admitChild = true) {
  const f = await rootFixture(), before = paidCalls, beforeCounts = inputCountCalls;
  const source = await s.db.tx(tx => saveAsset(tx, s.storage, { tenant: f.tenant, project: f.project, user: f.c.id,
    name: "workflow-224-input.txt", mime: "text/plain", kind: "file", bytes: Buffer.from("Authorized fixed release checklist source 224") }), f.tenant, false, f.c.id);
  const version = (await s.db.control.query("SELECT * FROM asset_versions WHERE asset_id=$1 AND version=1", [source.id])).rows[0];
  await company(f, "asset_text_read", { asset_id: source.id });
  const definition = {
    steps: [{ kind: "codex", role_key: "fullstack", prompt: "Write a release checklist from the fixed source.", budget_micros: 1000000, on_failure: "review" }],
    input_schema: { fields: [{ key: "source", type: "file", required: true }, { key: "intent", type: "text", required: true }] },
    output_schema: { fields: [{ key: "checklist", type: "text", step_index: 0, required: true }] },
  };
  const draft = await company(f, "workflow_save", { name: "Explicit same-child repair 224", definition });
  const published = await company(f, "workflow_publish", { workflow_id: draft.workflow_id, expected_version: draft.version });
  const requested = await company(f, "workflow_run", { workflow_id: published.workflow_id, version: published.version,
    definition_hash: published.definition_hash, inputs: { source: version.id, intent: "release-224" } });
  const runURL = f.root.url + "/workflow-runs/" + requested.run.id;
  assert.equal(requested.customer_confirmation_required, true); assert.equal(requested.run.authorized, false);
  const approved = await ok(f, "POST", runURL + "/decision", { expected_revision: requested.run.revision, stage: "launch", decision: "approve",
    definition_hash: published.definition_hash, input_hash: requested.run.input_hash });
  const first = await ok(f, "POST", runURL + "/advance", { expected_revision: approved.run.revision });
  assert.equal(first.action, "codex");
  const childURL = f.base + "/desktop-executions/" + first.child.task_id;
  const fields = first.child.fields;
  const begun = await ok(f, "POST", childURL + "/start", { ...fields, startup_protocol: desktopStartupProtocol });
  const binding = { ...fields, startup_fencing_token: begun.startup.fencing_token, contract_sha256: begun.startup.contract_sha256 };
  if (admitChild) await ok(f, "POST", childURL + "/turn-admission", binding);
  assert.equal(paidCalls, before, "Parent control-plane tools and launch approval must not run paid inference");
  assert.equal(inputCountCalls, beforeCounts, "Parent control-plane tools must not admit model input counting");
  assert.notEqual(fields.local_session_id, f.fields.local_session_id);
  return { ...f, source, version, definition, published, runURL, run: first.run,
    child: { id: first.child.task_id, url: childURL, fields, begun, binding } };
}
type Fixture = Awaited<ReturnType<typeof workflowFixture>>;
function checkpoint(fields: any, binding: any) {
  return { protocol: desktopRepairProtocol, ...fields, startup_fencing_token: binding.startup_fencing_token, contract_sha256: binding.contract_sha256,
    thread_id: "synthetic-child-thread-224", turn_id: "synthetic-child-first-turn-224", native_status: "completed",
    ledger_sha256: hash("full synthetic child sealed ledger 224"), grant, failures: [failure] };
}
async function inference(secret: string) {
  return s.app.inject({ method: "POST", url: "/v1/desktop-inference/v1/responses", headers: { Authorization: "Bearer " + secret }, payload: {
    model: "desktop-synthetic", reasoning: { effort: "max" }, stream: true, store: false,
    input: [{ role: "user", content: "One explicit synthetic workflow response" }],
  } });
}
async function waiting(f: Fixture, paid = false) {
  if (paid) { const response = await inference(f.child.begun.credential.token); assert.equal(response.statusCode, 200, response.body); }
  const body = checkpoint(f.child.fields, f.child.binding), key = randomUUID();
  const receipt = await ok(f, "POST", f.child.url + "/repair-checkpoint", body, key);
  return { body, key, repair: receipt.repair };
}
function continuation(f: Fixture, repair: any) {
  return { protocol: desktopRepairProtocol, ...f.child.fields, checkpoint_id: repair.id, expected_revision: repair.revision, grant,
    correction: "Correct only the exact original failed file path, using the existing grant and original workflow step budget." };
}
function turnBody(f: Fixture, repair: any, prepared: any) {
  return { protocol: desktopRepairProtocol, ...f.child.fields, checkpoint_id: repair.id, expected_revision: prepared.repair.revision,
    startup_fencing_token: prepared.startup.fencing_token, contract_sha256: prepared.startup.contract_sha256 };
}
const freeze = (run: any) => ({ id: run.id, state: run.state, revision: run.revision, cursor: run.cursor, active_task: run.active_task,
  results: run.results, workflow_version: run.workflow_version, definition: run.definition, role_hashes: run.role_hashes,
  input_values: run.input_values, input_files: run.input_files, input_hash: run.input_hash, named_outputs: run.named_outputs });
async function proof(f: Root, taskId: string, tx?: any) {
  const query = "SELECT desktop_repair_workflow_source_224($1) source, desktop_repair_scope_224($1) scope, desktop_repair_workflow_matches_224($1) matches";
  return tx ? (await tx.query(query, [taskId])).rows[0]
    : (await s.db.tx(t => t.query(query, [taskId]), f.tenant, true, f.c.id)).rows[0];
}
function sourceMetadata(f: Fixture, source: any, frozen?: any) {
  assert.ok(source); assert.deepEqual(Object.keys(source).sort(),
    ["run_id", "root_task_id", "cursor", "run_revision", "definition_sha256", "input_hash", "source_sha256"].sort());
  assert.equal(source.run_id, f.run.id); assert.equal(source.root_task_id, f.root.created.task_id);
  assert.equal(source.cursor, f.run.cursor); assert.equal(source.run_revision, f.run.revision);
  assert.equal(source.definition_sha256, f.published.definition_hash); assert.equal(source.input_hash, f.run.input_hash);
  assert.match(source.source_sha256, /^[a-f0-9]{64}$/);
  if (frozen) assert.deepEqual(source, frozen);
}
const rollback = Symbol("224 successful observation must roll back");
async function rolledBack(f: Root, action: (tx: any) => Promise<void>, control = true) {
  try { await s.db.tx(async tx => { await action(tx); throw rollback; }, f.tenant, control, f.c.id); }
  catch (error) { if (error !== rollback) throw error; }
}
// A mutant either hits an existing immutability guard (23514), or reaches the
// real SQL and TS authority checks. Never bypass a guard to manufacture a state.
async function rejectedScopeMutation(f: Fixture, sql: string, values: unknown[]) {
  const baseline = await proof(f, f.child.id), existingRepair = await repairRow(f.child.id);
  let observed = false;
  await rolledBack(f, async tx => {
    await tx.query("SAVEPOINT scope_mutant_224");
    try { await tx.query(sql, values); }
    catch (error) {
      if ((error as { code?: string }).code !== "23514") throw error;
      await tx.query("ROLLBACK TO SAVEPOINT scope_mutant_224"); observed = true; return;
    }
    const observedProof = await proof(f, f.child.id, tx);
    if (observedProof.source !== null) assert.notDeepEqual(observedProof.source, baseline.source, "A currently valid fresh proof must differ from the original source");
    assert.equal(observedProof.scope, false);
    if (existingRepair) assert.equal(observedProof.matches, false, "Fresh authority cannot replace the immutable repair source");
    const t = (await tx.query("SELECT * FROM tasks WHERE id=$1", [f.child.id])).rows[0];
    const d = (await tx.query("SELECT * FROM desktop_executions WHERE task_id=$1", [f.child.id])).rows[0];
    await assert.rejects(assertDesktopRepairScope(tx, t, d), { code: "DESKTOP_REPAIR_SCOPE_UNSUPPORTED" });
    observed = true;
  });
  assert.equal(observed, true, "Each variant must reach a real guard or both real scope predicates");
}
async function assertWait(f: Fixture, frozen: any) {
  const result = await ok(f, "POST", f.runURL + "/advance", { expected_revision: frozen.revision });
  assert.equal(result.action, "wait"); assert.equal(result.waiting_for, "exact_child_repair");
  assert.deepEqual(freeze(await runRow(f.run.id)), frozen);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM tasks WHERE desktop_workflow_run_id=$1", [f.run.id])).rows[0].n, 1);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM asset_versions WHERE metadata->>'workflow_run_id'=$1", [f.run.id])).rows[0].n, 0);
}
async function assertDenied(f: Fixture, url: string, body: unknown) {
  const result = await call(f, "POST", url, body);
  assert.ok([403, 404, 409].includes(result.status), JSON.stringify(result.data));
}
afterEach(async () => {
  await heartbeat.stopAll();
  for (const f of owned.splice(0)) {
    // No native process exists. API cancellation and ordinary recovery retain
    // known charges; no trigger is disabled and no business row is erased.
    await call(f, "POST", f.root.url + "/cancel", {});
    const tasks = (await s.db.control.query("SELECT id,status FROM tasks WHERE project_id=$1 AND execution_location='desktop' ORDER BY (desktop_workflow_run_id IS NULL),created_at", [f.project])).rows;
    for (const task of tasks) {
      const url = f.root.url.slice(0, f.root.url.lastIndexOf("/")) + "/" + task.id;
      if (task.status === "queued") await call(f, "POST", url + "/cancel", {});
      if (["running", "needs_input"].includes(task.status)) await call(f, "POST", url + "/finish", { status: "failed", output: "Synthetic HTTP fixture closed; no native operation was performed.",
        thread_id: "synthetic-child-thread-224", turn_id: "synthetic-cleanup-turn-224" });
    }
    await s.db.control.query("UPDATE tasks SET lease_until=clock_timestamp()-interval '1 second' WHERE project_id=$1 AND execution_location='desktop' AND status IN ('running','needs_input')", [f.project]);
  }
  await s.desktopExecutions.recover();
});

test("224 same workflow child repairs once via HTTP, pays 30 then 60, retains both holds and captures actual output once", async () => {
  const f = await workflowFixture(), beforeCalls = paidCalls, original = await taskRow(f.child.id), originalD = await executionRow(f.child.id);
  const originalRoot = await taskRow(f.root.created.task_id), parentHolds = await holds(originalRoot.id), childHolds = await holds(original.id);
  const frozen = freeze(await runRow(f.run.id));
  assert.equal(parentHolds.length, 1); assert.equal(childHolds.length, 1);
  assert.equal(parentHolds[0].status, "reserved"); assert.equal(childHolds[0].status, "reserved"); assert.notEqual(parentHolds[0].task_id, childHolds[0].task_id);
  const w = await waiting(f, true), saved = await repairRow(original.id);
  sourceMetadata(f, w.repair.workflow_source); sourceMetadata(f, saved.workflow_source, w.repair.workflow_source);
  assert.equal(w.repair.source_startup_attempt, 1); assert.equal(w.repair.source_startup_recovery_sha256, null);
  assert.equal(w.repair.state, "waiting"); assert.equal(w.repair.revision, 1); assert.equal(w.repair.remaining_budget_micros, "999970");
  assert.equal((await taskRow(original.id)).status, "needs_input"); assert.equal((await taskRow(original.id)).accrued_micros, "30");
  assert.equal((await taskRow(originalRoot.id)).status, "running"); assert.equal((await executionRow(original.id)).state, "repair_pending");
  assert.deepEqual((await proof(f, original.id)).source, w.repair.workflow_source); assert.equal((await proof(f, original.id)).scope, true);
  assert.equal((await proof(f, original.id)).matches, true);
  await assertWait(f, frozen); await assertWait(f, frozen);
  assert.deepEqual(await holds(original.id), childHolds); assert.deepEqual(await holds(originalRoot.id), parentHolds);
  assert.deepEqual((await ok(f, "POST", f.child.url + "/repair-checkpoint", w.body, w.key)).repair, w.repair);
  const heartbeat = await ok(f, "POST", f.child.url + "/heartbeat", {}); sourceMetadata(f, heartbeat.repair.workflow_source, w.repair.workflow_source);
  await ok(f, "POST", f.root.url + "/heartbeat", {});
  assert.equal((await call(f, "POST", f.child.url + "/finish", { status: "completed", output: "Premature", thread_id: w.body.thread_id, turn_id: w.body.turn_id })).status, 409);
  assert.equal((await inference(f.child.begun.credential.token)).statusCode, 401); assert.equal(paidCalls, beforeCalls + 1);
  const body = continuation(f, w.repair), key = randomUUID(), prepared = await ok(f, "POST", f.child.url + "/repair-continuation", body, key);
  assert.equal(prepared.task_id, original.id); assert.equal(prepared.startup.attempt, 1); assert.equal(prepared.repair.state, "preparing");
  assert.notEqual(prepared.startup.fencing_token, f.child.binding.startup_fencing_token);
  assert.equal(prepared.startup.contract_sha256, f.child.binding.contract_sha256);
  assert.equal(prepared.credential.expires_at, f.child.begun.credential.expires_at);
  sourceMetadata(f, prepared.repair.workflow_source, w.repair.workflow_source);
  assert.deepEqual((await proof(f, original.id)).source, w.repair.workflow_source);
  await assertWait(f, frozen);
  const replay = await ok(f, "POST", f.child.url + "/repair-continuation", body, key);
  assert.equal(replay.credential.token, prepared.credential.token); assert.equal(replay.repair.continuation_key, prepared.repair.continuation_key);
  for (const changed of [{}, { correction: "A second correction" }, { grant: { ...grant, revision: 2 } }])
    assert.equal((await call(f, "POST", f.child.url + "/repair-continuation", { ...body, ...changed }, Object.keys(changed).length ? key : randomUUID())).status, 409);
  assert.equal((await inference(prepared.credential.token)).statusCode, 409); assert.equal(paidCalls, beforeCalls + 1);
  const turn = turnBody(f, w.repair, prepared), turnKey = randomUUID();
  const admitted = await ok(f, "POST", f.child.url + "/repair-turn-admission", turn, turnKey);
  assert.equal(admitted.repair.state, "turn_admitted"); sourceMetadata(f, admitted.repair.workflow_source, w.repair.workflow_source);
  assert.deepEqual((await ok(f, "POST", f.child.url + "/repair-turn-admission", turn, turnKey)).repair, admitted.repair);
  assert.equal((await call(f, "POST", f.child.url + "/repair-turn-admission", turn)).status, 409);
  await assertWait(f, frozen);
  const corrected = await inference(prepared.credential.token); assert.equal(corrected.statusCode, 200, corrected.body);
  const current = await taskRow(original.id), currentD = await executionRow(original.id);
  assert.equal(current.id, original.id); assert.equal(current.attempt, 1); assert.equal(current.parent_id, original.parent_id);
  assert.equal(current.budget_micros, original.budget_micros); assert.equal(current.role_key, original.role_key); assert.equal(current.role_hash, original.role_hash);
  assert.equal(currentD.startup_attempt, 1); assert.equal(currentD.local_session_id, originalD.local_session_id);
  assert.equal(currentD.startup_turn_key, originalD.startup_turn_key);
  assert.equal(new Date(currentD.startup_deadline_at).toISOString(), new Date(originalD.startup_deadline_at).toISOString());
  assert.deepEqual(await holds(original.id), childHolds); assert.deepEqual(await holds(originalRoot.id), parentHolds);
  const output = "Synthetic corrected release checklist 224\n" + "Verified full source-bound checklist line\n".repeat(210);
  const finish = { status: "completed", output, thread_id: w.body.thread_id, turn_id: "synthetic-child-corrective-turn-224" };
  const done = await ok(f, "POST", f.child.url + "/finish", finish);
  assert.equal(done.status, "succeeded"); assert.equal(done.charged_micros, "60"); assert.equal(paidCalls, beforeCalls + 2);
  await ok(f, "POST", f.child.url + "/finish", finish);
  assert.equal((await repairRow(original.id)).state, "closed");
  sourceMetadata(f, (await repairRow(original.id)).workflow_source, w.repair.workflow_source);
  assert.deepEqual(freeze(await runRow(f.run.id)), frozen, "Child finish must not advance the parent itself");
  const advanced = await ok(f, "POST", f.runURL + "/advance", { expected_revision: frozen.revision });
  assert.equal(advanced.action, "terminal"); assert.equal(advanced.run.state, "succeeded"); assert.equal(advanced.run.cursor, frozen.cursor + 1);
  assert.equal(advanced.run.active_task, null); assert.equal(advanced.run.results.length, 1);
  assert.equal(advanced.run.results[0].task_id, original.id); assert.equal(advanced.run.results[0].charged_micros, "60");
  assert.equal(advanced.run.results[0].result_origin, "desktop_client_report");
  assert.ok(advanced.run.results[0].output.length < output.length); assert.equal(advanced.run.named_outputs.checklist, output);
  const file = advanced.run.results[0].output_file;
  const stored = (await s.db.control.query("SELECT * FROM asset_versions WHERE id=$1", [file.asset_version_id])).rows[0];
  const bytes = await s.storage.get(stored.storage_key);
  assert.equal(bytes.toString("utf8"), output); assert.equal(hash(bytes), file.sha256); assert.equal(file.sha256, hash(output));
  const finalRun = freeze(await runRow(f.run.id));
  await ok(f, "POST", f.runURL + "/advance", { expected_revision: advanced.run.revision });
  assert.deepEqual(freeze(await runRow(f.run.id)), finalRun);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM asset_versions WHERE metadata->>'workflow_run_id'=$1", [f.run.id])).rows[0].n, 1);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM tasks WHERE desktop_workflow_run_id=$1", [f.run.id])).rows[0].n, 1);
  assert.equal((await holds(original.id)).length, 1); assert.equal((await holds(original.id))[0].task_id, childHolds[0].task_id);
  assert.equal((await holds(original.id))[0].status, "settled"); assert.deepEqual(await holds(originalRoot.id), parentHolds);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM ledger WHERE task_id=$1 AND kind='charge'", [original.id])).rows[0].n, 1);
});

test("224 scope admits only ordinary workflow startup1 child and preserves standalone null source", async () => {
  const f = await workflowFixture(false), body = checkpoint(f.child.fields, f.child.binding), beforeCalls = paidCalls;
  assert.equal((await call(f, "POST", f.child.url + "/repair-checkpoint", body)).status, 409);
  assert.equal(await repairRow(f.child.id), undefined);
  await ok(f, "POST", f.child.url + "/turn-admission", f.child.binding);
  const allowed = await proof(f, f.child.id); assert.equal(allowed.scope, true); sourceMetadata(f, allowed.source);
  const missing = await proof(f, randomUUID()); assert.equal(missing.source, null); assert.equal(missing.scope, false);
  assert.equal((await proof(f, f.root.created.task_id)).source, null);
  for (const key of ["team", "geo", "solution", "handoff", "schedule", "revision", "dispatch", "nested_workflow"])
    await rejectedScopeMutation(f, "UPDATE tasks SET input_context=input_context||jsonb_build_object($2::text,'{}'::jsonb) WHERE id=$1", [f.child.id, key]);
  await rejectedScopeMutation(f, "UPDATE desktop_executions SET startup_attempt=2 WHERE task_id=$1", [f.child.id]);
  await rejectedScopeMutation(f, "UPDATE tasks SET attempt=2 WHERE id=$1", [f.child.id]);
  await rejectedScopeMutation(f, "UPDATE tasks SET parent_id=$2 WHERE id=$1", [f.child.id, f.root.created.task_id]);
  assert.equal((await executionRow(f.child.id)).startup_attempt, 1); assert.equal(await repairRow(f.child.id), undefined);
  assert.equal(paidCalls, beforeCalls);
  const standalone = await rootFixture("fullstack"), standaloneBody = checkpoint(standalone.fields, standalone.root.binding);
  const receipt = await ok(standalone, "POST", standalone.root.url + "/repair-checkpoint", standaloneBody);
  assert.equal(receipt.repair.workflow_source, null);
  assert.equal((await repairRow(standalone.root.created.task_id)).workflow_source, null);
});

test("224 actual HTTP strict schemas reject forged workflow DTO, unknown or partial failures and altered checkpoint bindings", async () => {
  const f = await workflowFixture(), body = checkpoint(f.child.fields, f.child.binding), beforeCalls = paidCalls;
  const source = (await proof(f, f.child.id)).source;
  for (const extra of [{ workflow_source: source }, { source_sha256: hash("forged workflow authority") }, { run_id: f.run.id },
    { run_revision: f.run.revision }, { source_startup_attempt: 1 }, { source_startup_recovery_sha256: null }, { budget_micros: 2000000 }])
    assert.equal((await call(f, "POST", f.child.url + "/repair-checkpoint", { ...body, ...extra })).status, 400);
  for (const change of [{ state: "unknown" }, { effect: "performed" }, { partial: true }, { repairable: false }])
    assert.equal((await call(f, "POST", f.child.url + "/repair-checkpoint", { ...body, failures: [{ ...failure, ...change }] })).status, 400);
  for (const change of [{ startup_fencing_token: randomUUID() }, { contract_sha256: hash("different child contract") }, { local_session_id: f.fields.local_session_id }])
    assert.equal((await call(f, "POST", f.child.url + "/repair-checkpoint", { ...body, ...change })).status, 409);
  assert.equal(await repairRow(f.child.id), undefined);
  const w = await waiting(f), original = await repairRow(f.child.id), next = continuation(f, w.repair);
  const prepared = await ok(f, "POST", f.child.url + "/repair-continuation", next);
  const turn = turnBody(f, w.repair, prepared);
  for (const extra of [{ workflow_source: source }, { run_revision: source.run_revision }, { budget_micros: 2000000 }]) {
    assert.equal((await call(f, "POST", f.child.url + "/repair-continuation", { ...next, ...extra })).status, 400);
    assert.equal((await call(f, "POST", f.child.url + "/repair-turn-admission", { ...turn, ...extra })).status, 400);
  }
  assert.equal((await call(f, "POST", f.child.url + "/repair-checkpoint", { ...w.body, ledger_sha256: hash("changed sealed ledger") }, w.key)).status, 409);
  assert.equal((await call(f, "POST", f.child.url + "/repair-turn-admission", { ...turn, startup_fencing_token: f.child.binding.startup_fencing_token })).status, 409);
  assert.equal((await repairRow(f.child.id)).state, "preparing");
  sourceMetadata(f, (await repairRow(f.child.id)).workflow_source, original.workflow_source); assert.equal(paidCalls, beforeCalls);
});

test("224 frozen source rejects wrong run, cursor, active child, run revision and owner identity with guarded rollback", async () => {
  const f = await workflowFixture(), w = await waiting(f), original = await repairRow(f.child.id), frozen = freeze(await runRow(f.run.id));
  const other = await workflowFixture();
  const mutations: { sql: string; values: unknown[] }[] = [
    { sql: "UPDATE tasks SET desktop_workflow_run_id=$2 WHERE id=$1", values: [f.child.id, other.run.id] },
    { sql: "UPDATE tasks SET desktop_workflow_cursor=desktop_workflow_cursor+1 WHERE id=$1", values: [f.child.id] },
    { sql: "UPDATE workflow_runs SET cursor=cursor+1 WHERE id=$1", values: [f.run.id] },
    { sql: "UPDATE workflow_runs SET active_task=$2 WHERE id=$1", values: [f.run.id, f.root.created.task_id] },
    { sql: "UPDATE workflow_runs SET revision=revision+1 WHERE id=$1", values: [f.run.id] },
    { sql: "UPDATE workflow_runs SET authorized_at=NULL WHERE id=$1", values: [f.run.id] },
    { sql: "UPDATE desktop_executions SET device_id=$2 WHERE task_id=$1", values: [f.root.created.task_id, randomUUID()] },
    { sql: "UPDATE desktop_executions SET workspace_hash=$2 WHERE task_id=$1", values: [f.root.created.task_id, hash("other root workspace")] },
  ];
  for (const m of mutations) await rejectedScopeMutation(f, m.sql, m.values);
  assert.deepEqual(await repairRow(f.child.id), original); assert.deepEqual(freeze(await runRow(f.run.id)), frozen);
  sourceMetadata(f, (await proof(f, f.child.id)).source, w.repair.workflow_source);
  await assertWait(f, frozen);
});

test("224 original child and parent deadlines remain immutable and expired leases cannot be renewed for correction", async () => {
  for (const owner of ["child", "parent"] as const) {
    const f = await workflowFixture(), w = await waiting(f), original = await repairRow(f.child.id), deadline = w.repair.deadline_at;
    const id = owner === "child" ? f.child.id : f.root.created.task_id, d = await executionRow(id), beforeCalls = paidCalls;
    for (const sql of ["UPDATE desktop_executions SET startup_deadline_at=startup_deadline_at+interval '1 minute' WHERE task_id=$1",
      "UPDATE desktop_repair_continuations SET deadline_at=deadline_at+interval '1 minute' WHERE task_id=$1"])
      await assert.rejects(rolledBack(f, tx => tx.query(sql, [sql.includes("continuations") ? f.child.id : id])), { code: "23514" });
    await heartbeat.stop(owner === "child" ? f.child.url : f.root.url);
    await s.db.control.query("UPDATE tasks SET lease_until=clock_timestamp()-interval '1 second' WHERE id=$1", [id]);
    await assertDenied(f, f.child.url + "/repair-continuation", continuation(f, w.repair));
    await assertDenied(f, f.child.url + "/heartbeat", {});
    if (owner === "parent") await assertDenied(f, f.runURL + "/advance", { expected_revision: f.run.revision });
    assert.equal(new Date((await executionRow(id)).startup_deadline_at).toISOString(), new Date(d.startup_deadline_at).toISOString());
    assert.equal(new Date((await repairRow(f.child.id)).deadline_at).toISOString(), deadline);
    assert.equal((await repairRow(f.child.id)).continuation_key, original.continuation_key); assert.equal(paidCalls, beforeCalls);
  }
});

test("224 explicit parent cancellation revokes waiting or prepared child repair without replacement or late output", async () => {
  for (const phase of ["waiting", "preparing"] as const) {
    const f = await workflowFixture(), w = await waiting(f), beforeCalls = paidCalls;
    const prepared = phase === "preparing" ? await ok(f, "POST", f.child.url + "/repair-continuation", continuation(f, w.repair)) : undefined;
    await ok(f, "POST", f.root.url + "/cancel", {});
    assert.equal((await runRow(f.run.id)).state, "cancelled"); assert.equal((await taskRow(f.child.id)).cancel_requested, true);
    await assertDenied(f, f.child.url + "/repair-continuation", continuation(f, w.repair));
    if (prepared) {
      await assertDenied(f, f.child.url + "/repair-turn-admission", turnBody(f, w.repair, prepared));
      assert.notEqual((await inference(prepared.credential.token)).statusCode, 200);
    }
    assert.notEqual((await inference(f.child.begun.credential.token)).statusCode, 200);
    await s.desktopExecutions.recover();
    assert.equal((await repairRow(f.child.id)).state, "closed");
    assert.equal((await s.db.control.query("SELECT count(*)::int n FROM tasks WHERE desktop_workflow_run_id=$1", [f.run.id])).rows[0].n, 1);
    assert.deepEqual((await runRow(f.run.id)).results, []); assert.equal(paidCalls, beforeCalls);
  }
});

test("224 workflow and fixed input source revocation block continuation, turn admission, inference and capture", async () => {
  const variants = [{ source: "workflow", phase: "waiting" }, { source: "input", phase: "preparing" }, { source: "input", phase: "admitted" }] as const;
  for (const variant of variants) {
    const f = await workflowFixture(), w = await waiting(f), beforeCalls = paidCalls;
    const prepared = variant.phase === "waiting" ? undefined : await ok(f, "POST", f.child.url + "/repair-continuation", continuation(f, w.repair));
    const turn = prepared ? turnBody(f, w.repair, prepared) : undefined;
    if (variant.phase === "admitted") await ok(f, "POST", f.child.url + "/repair-turn-admission", turn);
    if (variant.source === "workflow") await s.db.control.query("UPDATE workflows SET content_state='quarantined' WHERE id=$1", [f.published.workflow_id]);
    else await s.db.control.query("UPDATE assets SET state='quarantined' WHERE id=$1", [f.source.id]);
    const deniedProof = await proof(f, f.child.id); assert.equal(deniedProof.source, null); assert.equal(deniedProof.scope, false);
    await assertDenied(f, f.child.url + "/repair-continuation", continuation(f, w.repair));
    if (prepared) {
      await assertDenied(f, f.child.url + "/repair-turn-admission", turn);
      assert.notEqual((await inference(prepared.credential.token)).statusCode, 200);
    }
    await assertDenied(f, f.runURL + "/advance", { expected_revision: f.run.revision });
    const finished = await call(f, "POST", f.child.url + "/finish", { status: "completed", output: "Denied late output", thread_id: w.body.thread_id, turn_id: "synthetic-denied-turn-224" });
    if (finished.status === 200) assert.notEqual(finished.data.status, "succeeded", "Withdrawal may finalize honestly but must not accept successful delivery");
    else assert.ok([403, 404, 409].includes(finished.status), JSON.stringify(finished.data));
    sourceMetadata(f, (await repairRow(f.child.id)).workflow_source, w.repair.workflow_source);
    assert.equal((await s.db.control.query("SELECT count(*)::int n FROM asset_versions WHERE metadata->>'workflow_run_id'=$1", [f.run.id])).rows[0].n, 0);
    assert.equal(paidCalls, beforeCalls);
  }
});

test("224 workflow metadata, version, grant, role and original budget stay immutable and SQL helpers are control-only", async () => {
  const f = await workflowFixture(), w = await waiting(f), original = await repairRow(f.child.id), frozen = freeze(await runRow(f.run.id));
  const childHolds = await holds(f.child.id), parentHolds = await holds(f.root.created.task_id);
  const replacements: [string, unknown][] = [["run_id", randomUUID()], ["root_task_id", randomUUID()], ["cursor", 1], ["run_revision", f.run.revision + 1],
    ["definition_sha256", hash("another published definition")], ["input_hash", hash("another bound input")], ["source_sha256", hash("another source proof")]];
  for (const [field, value] of replacements)
    await assert.rejects(rolledBack(f, tx => tx.query("UPDATE desktop_repair_continuations SET workflow_source=jsonb_set(workflow_source,ARRAY[$2::text],$3::jsonb) WHERE task_id=$1", [f.child.id, field, JSON.stringify(value)])), { code: "23514" });
  for (const sql of ["UPDATE desktop_repair_continuations SET workflow_source=NULL WHERE task_id=$1",
    "UPDATE desktop_repair_continuations SET original_budget_micros=original_budget_micros+1 WHERE task_id=$1",
    "UPDATE desktop_repair_continuations SET source_startup_attempt=2,source_startup_recovery_sha256=repeat('b',64) WHERE task_id=$1",
    "UPDATE desktop_repair_continuations SET \"grant\"=jsonb_set(\"grant\",'{revision}','2') WHERE task_id=$1"])
    await assert.rejects(rolledBack(f, tx => tx.query(sql, [f.child.id])), { code: "23514" });
  await assert.rejects(rolledBack(f, tx => tx.query("UPDATE workflow_versions SET definition='{}'::jsonb WHERE workflow_id=$1 AND version=$2", [f.published.workflow_id, f.published.version])), /immutable/i);
  await rejectedScopeMutation(f, "UPDATE tasks SET role_hash=$2 WHERE id=$1", [f.child.id, hash("another role")]);
  await rejectedScopeMutation(f, "UPDATE tasks SET budget_micros=budget_micros+1 WHERE id=$1", [f.child.id]);
  const own = await s.db.tx(tx => tx.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1", [f.child.id]), f.tenant, false, f.c.id);
  assert.equal(own.rows.length, 1); sourceMetadata(f, own.rows[0].workflow_source, w.repair.workflow_source);
  const other = await rootFixture();
  const invisible = await s.db.tx(tx => tx.query("SELECT * FROM desktop_repair_continuations WHERE task_id=$1", [f.child.id]), other.tenant, false, other.c.id);
  assert.equal(invisible.rows.length, 0);
  const ownMatch = await s.db.tx(tx => tx.query("SELECT desktop_repair_workflow_matches_224($1) matches", [f.child.id]), f.tenant, false, f.c.id);
  assert.equal(ownMatch.rows[0].matches, true);
  const foreignMatch = await s.db.tx(tx => tx.query("SELECT desktop_repair_workflow_matches_224($1) matches", [f.child.id]), other.tenant, false, other.c.id);
  assert.equal(foreignMatch.rows[0].matches, false);
  for (const functionName of ["desktop_repair_workflow_source_224", "desktop_repair_scope_224"]) {
    await assert.rejects(s.db.tx(tx => tx.query("SELECT " + functionName + "($1)", [f.child.id]), f.tenant, false, f.c.id), { code: "42501" });
    const privileges = (await s.db.control.query("SELECT has_function_privilege('cp_app',$1,'EXECUTE') app,has_function_privilege('cp_queue',$1,'EXECUTE') queue", [functionName + "(uuid)"])).rows[0];
    assert.equal(privileges.app, false); assert.equal(privileges.queue, false);
  }
  await assert.rejects(rolledBack(f, tx => tx.query("UPDATE desktop_repair_continuations SET workflow_source=NULL WHERE task_id=$1", [f.child.id]), false), { code: "42501" });
  assert.deepEqual(await repairRow(f.child.id), original); assert.deepEqual(freeze(await runRow(f.run.id)), frozen);
  assert.deepEqual(await holds(f.child.id), childHolds); assert.deepEqual(await holds(f.root.created.task_id), parentHolds);
  assert.deepEqual(desktopPublicRepair(original)!.workflow_source, w.repair.workflow_source);
});

async function acceptedFinishPhase(f: Fixture) {
  const w = await waiting(f), prepared = await ok(f, "POST", f.child.url + "/repair-continuation", continuation(f, w.repair));
  await ok(f, "POST", f.child.url + "/repair-turn-admission", turnBody(f, w.repair, prepared));
  const response = await inference(prepared.credential.token); assert.equal(response.statusCode, 200, response.body);
  const report = { status: "completed", output: "The exact accepted original-child report", thread_id: w.body.thread_id, turn_id: "accepted-workflow-repair-turn-224" };
  const source = (await repairRow(f.child.id)).workflow_source;
  await s.db.tx(async tx => {
    await tx.query("SELECT * FROM tasks WHERE id=$1 FOR SHARE", [f.root.created.task_id]);
    await tx.query("SELECT * FROM desktop_executions WHERE task_id=$1 FOR SHARE", [f.root.created.task_id]);
    await tx.query("SELECT * FROM workflow_runs WHERE id=$1 FOR SHARE", [f.run.id]);
    await tx.query("SELECT * FROM tasks WHERE id=$1 FOR UPDATE", [f.child.id]);
    await tx.query("SELECT * FROM desktop_executions WHERE task_id=$1 FOR UPDATE", [f.child.id]);
    assert.equal((await tx.query("SELECT desktop_repair_workflow_matches_224($1) ok", [f.child.id])).rows[0].ok, true);
    await closeDesktopRepair(tx, f.child.id);
    await tx.query("UPDATE desktop_executions SET state='stopping',client_report=$2 WHERE task_id=$1", [f.child.id,
      { hash: hash(canonical(report)), status: report.status, thread_id: report.thread_id, turn_id: report.turn_id }]);
    assert.deepEqual((await tx.query("SELECT desktop_repair_workflow_finish_source_224($1) source", [f.child.id])).rows[0].source, source);
    assert.equal((await tx.query("SELECT desktop_repair_workflow_source_224($1) source", [f.child.id])).rows[0].source, null);
  }, f.tenant, true, f.c.id);
  return { report, source, paid: paidCalls };
}
test("224 an interrupted accepted original-child finish resumes once with its frozen source and original report hash", async () => {
  const f = await workflowFixture(), accepted = await acceptedFinishPhase(f), key = randomUUID();
  assert.equal((await call(f, "POST", f.child.url + "/finish", { ...accepted.report, output: "Different report" })).status, 409);
  const done = await ok(f, "POST", f.child.url + "/finish", accepted.report, key);
  assert.equal(done.status, "succeeded"); assert.equal(done.state, "finished");
  assert.equal((await taskRow(f.child.id)).output, accepted.report.output);
  await ok(f, "POST", f.child.url + "/finish", accepted.report, key);
  assert.equal(paidCalls, accepted.paid);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM ledger WHERE task_id=$1 AND kind='charge'", [f.child.id])).rows[0].n, 1);
});
test("224 source withdrawal between durable finish phases fails the original report without output, replay or lost charges", async () => {
  const f = await workflowFixture(), accepted = await acceptedFinishPhase(f), key = randomUUID();
  await s.db.control.query("UPDATE assets SET state='quarantined' WHERE id=$1", [f.source.id]);
  assert.equal((await s.db.control.query("SELECT desktop_repair_workflow_finish_source_224($1) source", [f.child.id])).rows[0].source, null);
  const done = await ok(f, "POST", f.child.url + "/finish", accepted.report, key);
  assert.equal(done.status, "failed"); assert.equal(done.state, "finished");
  const row = await taskRow(f.child.id); assert.equal(row.output, null); assert.equal(row.error_code, "TASK_SOURCE_REVOKED");
  assert.equal(row.charged_micros, "30");
  const saved = await executionRow(f.child.id); assert.equal(saved.client_report.hash, hash(canonical(accepted.report)));
  await ok(f, "POST", f.child.url + "/finish", accepted.report, key);
  assert.equal(paidCalls, accepted.paid); sourceMetadata(f, (await repairRow(f.child.id)).workflow_source, accepted.source);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM ledger WHERE task_id=$1 AND kind='charge'", [f.child.id])).rows[0].n, 1);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM asset_versions WHERE metadata->>'workflow_run_id'=$1", [f.run.id])).rows[0].n, 0);
});

test("224 shared approval rejects only the current owning Desktop family explicitly and keeps other private callers hidden", async () => {
  const f = await workflowFixture(), before = await runRow(f.run.id), url = f.base + "/workflow-runs/" + f.run.id + "/decision";
  const incomplete = { decision: "approve" };
  const binding = { decision: "approve", protocol: "shared-workflow-approval-v1", expected_revision: f.run.revision, expected_cursor: f.run.cursor,
    definition_hash: f.published.definition_hash, workflow_version: f.published.version };
  for (const body of [incomplete, binding]) {
    const own = await call(f, "POST", url, body); assert.equal(own.status, 409); assert.equal(own.data.error.code, "NATIVE_WORKFLOW_CONFIRMATION_REQUIRED");
    const web = await videoCall(s, f.web, "POST", url, body); assert.equal(web.status, 404);
  }
  const foreign = await videoActor(s);
  await s.db.control.query("INSERT INTO memberships(tenant_id,user_id,role,status) VALUES($1,$2,'approver','active')", [f.tenant, foreign.c.id]);
  await s.db.control.query("INSERT INTO project_members(tenant_id,project_id,user_id,role) VALUES($1,$2,$3,'approver')", [f.tenant, f.project, foreign.c.id]);
  assert.equal((await videoCall(s, foreign.c, "POST", url, incomplete)).status, 404);
  assert.equal((await call(f, "POST", f.base + "/workflow-runs/" + randomUUID() + "/decision", incomplete)).status, 404);
  assert.deepEqual(await runRow(f.run.id), before);
  assert.equal((await s.db.control.query("SELECT count(*)::int n FROM request_replays WHERE action=$1", ["shared.workflow.decision:" + f.run.id])).rows[0].n, 0);
  await s.db.control.query("UPDATE workflow_runs SET content_state='quarantined' WHERE id=$1", [f.run.id]);
  assert.equal((await call(f, "POST", url, incomplete)).status, 404);
});
test("224 finish-source missing or null completed status cannot yield a successful finalization proof", async () => {
  const f = await workflowFixture(); await acceptedFinishPhase(f);
  for (const report of [{}, { status: null }, { status: "failed" }, null]) {
    let checked = false;
    await rolledBack(f, async tx => {
      await tx.query("SAVEPOINT malformed_finish_report_224");
      try { await tx.query("UPDATE desktop_executions SET client_report=$2 WHERE task_id=$1", [f.child.id, report]); }
      catch (error) {
        assert.equal((error as { code?: string }).code, "23514");
        await tx.query("ROLLBACK TO SAVEPOINT malformed_finish_report_224"); checked = true; return;
      }
      assert.equal((await tx.query("SELECT desktop_repair_workflow_finish_source_224($1) source", [f.child.id])).rows[0].source, null);
      checked = true;
    });
    assert.equal(checked, true);
  }
});
