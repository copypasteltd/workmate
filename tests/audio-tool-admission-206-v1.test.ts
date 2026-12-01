import { before, beforeEach, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { audioProviderFixture, withAudioCustomerConfirmation } from "./audio-production-fixture.js";
import { nativeVideoFixture, startNativeVideo, videoOK } from "./desktop-video-fixture.js";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { AudioProduction } from "../src/audio-production.js";
import { TaskBusinessTools } from "../src/task-business-tools.js";
import { taskCapabilities } from "../src/capability-bindings.js";
import { projectAccess } from "../src/access.js";
import { saveAsset } from "../src/storage.js";
import { canonical, hash } from "../src/lib.js";
import { ToolInputFailure, safeToolFeedback } from "../src/runtime-tool-feedback.js";
import { RuntimeToolLedger, repairArgument, outcomeFeedback, ToolDeliveryUnconfirmed } from "../src/tool-outcome-ledger.js";

// Synthetic, loopback-only fixture. No real business/provider/model service.
let owned: Awaited<ReturnType<typeof isolatedTestEnvironment>>, provider: Awaited<ReturnType<typeof audioProviderFixture>>,
  s: Awaited<ReturnType<typeof buildApp>>, audio: AudioProduction;
const rights = { authorized: true, reference: "Owned explicit synthetic 206 audio", purpose: "A separately confirmed exact synthetic audio operation" };
const speech = { kind: "speech", text: "Hello, owned synthetic audio.", locale: "en", voice: "alloy", speed: 1, rights };
before(async () => {
  owned = await isolatedTestEnvironment(); provider = await audioProviderFixture(owned.directory);
  s = await buildApp(loadConfig({ ...owned.env, NODE_ENV: "test", DEV_MAILBOX: "true", WORKER_ENABLED: "false", DEMO_MODE: "false",
    AI_BASE_URL: provider.origin, AI_ALLOWED_HOSTS: "127.0.0.1", AI_API_KEY: "synthetic-video-provider-fixture", AI_MODEL: "synthetic-audio-reasoning", AI_VERIFIED: "true",
    AI_INPUT_HKD_MICROS_PER_MILLION: "1000000", AI_OUTPUT_HKD_MICROS_PER_MILLION: "1000000", AI_INPUT_COUNT_VERIFIED: "true", AI_INPUT_COUNT_HKD_MICROS_PER_CALL: "0",
    AI_SPEECH_MODEL: "synthetic-speech-v1", AI_SPEECH_VERIFIED: "true", AI_SPEECH_VOICES: "alloy,coral", AI_SPEECH_LOCALES: "en,yue-HK", AI_SPEECH_HKD_MICROS_PER_CHARACTER: "100",
    AI_TRANSCRIPTION_MODEL: "synthetic-transcription-v1", AI_TRANSCRIPTION_VERIFIED: "true", AI_TRANSCRIPTION_LOCALES: "en,zh-HK", AI_TRANSCRIPTION_TIMESTAMPS: "true", AI_TRANSCRIPTION_HKD_MICROS_PER_MILLISECOND: "5",
  }), { worker: false });
  audio = new AudioProduction(s.db, s.catalog, s.storage);
});
beforeEach(async () => {
  provider.state.drop = false; provider.state.corrupt = false; provider.state.status = 200; provider.state.timestamps = true; provider.state.beforeReply = undefined;
  const policy = (await s.db.control.query(
    "INSERT INTO ai_gateway_policy_versions(data_mode,version,global_slots,tenant_slots,actor_slots,text_slots,image_slots,video_slots,audio_slots," +
    "verification_slots,global_rpm,tenant_rpm,actor_rpm,text_rpm,image_rpm,video_rpm,audio_rpm,verification_rpm,reason) " +
    "VALUES('configured_services',(SELECT coalesce(max(version),0)+1 FROM ai_gateway_policy_versions WHERE data_mode='configured_services')," +
    "1000,1000,1000,1000,1000,1000,1000,1000,100000,100000,100000,100000,100000,100000,100000,100000,'Explicit synthetic audio 206 capacity') RETURNING id")).rows[0];
  await s.db.control.query("UPDATE ai_gateway_policy_heads SET policy_version_id=$1 WHERE data_mode='configured_services'", [policy.id]);
  await s.db.control.query("UPDATE execution_capacity_policy SET agent_slots=100 WHERE data_mode='configured_services'");
});
after(async () => {
  try { assert.deepEqual(provider?.errors ?? [], []); assert.deepEqual(provider?.text.errors ?? [], []); }
  finally { try { await s?.app.close(); } finally { try { await provider?.close(); } finally { await owned?.cleanup(); } } }
});

async function fixture() {
  const f = await nativeVideoFixture(s), start = await startNativeVideo(s, f);
  const task = (await s.db.control.query("SELECT * FROM tasks WHERE id=$1", [start.task.task_id])).rows[0];
  const u = (await s.db.control.query("SELECT * FROM users WHERE id=$1", [f.c.id])).rows[0];
  const actor = { id: u.id, email: u.email, name: u.name, authVersion: u.auth_version, audience: "user" as const, sessionId: "", sessionHash: "" };
  const authorize = async (tx: any) => {
    await projectAccess(tx, actor, f.tenant, f.project, "write");
    const current = (await tx.query("SELECT * FROM tasks WHERE id=$1 FOR UPDATE", [task.id])).rows[0];
    assert.equal(current.fencing_token, task.fencing_token); assert.equal(current.status, "running");
  };
  const tool = (signal?: AbortSignal) => {
    const current = new TaskBusinessTools(s.db, s.catalog, s.storage, { authorize,
      inference: async () => { throw new Error("No reasoning requests in company audio fixture"); }, signal })
      .build(task, actor, task.fencing_token, s.catalog.forTask(task)).find(tool => tool.name === "audio_produce");
    assert.ok(current); return current;
  };
  return { ...f, ...start, task, actor, authorize, tool };
}
type Fixture = Awaited<ReturnType<typeof fixture>>;
async function source(f: Fixture) {
  return s.db.tx(tx => saveAsset(tx, s.storage, { tenant: f.tenant, project: f.project, user: f.c.id,
    name: "explicit-synthetic-audio-206.wav", mime: "audio/wav", kind: "fixture_source", bytes: provider.bytes }), f.tenant, false, f.c.id);
}
function transcription(asset: any, timestamps = true) {
  return { kind: "transcription", source: { asset_id: asset.id, version: asset.version.version }, locale: "zh-HK", timestamps, rights };
}
async function effects(f: Fixture) {
  const row = (await s.db.control.query("SELECT " +
    "(SELECT count(*)::int FROM audio_authorizations WHERE task_id=$1) AS proposals," +
    "(SELECT count(*)::int FROM ai_audio_jobs WHERE task_id=$1) AS jobs," +
    "(SELECT count(*)::int FROM task_source_reads WHERE task_id=$1) AS source_reads," +
    "(SELECT coalesce(sum(quoted_micros),0)::text FROM ai_audio_jobs WHERE task_id=$1 AND NOT usage_known) AS audio_hold," +
    "(SELECT count(*)::int FROM ai_audio_job_events WHERE job_id IN(SELECT id FROM ai_audio_jobs WHERE task_id=$1)) AS job_events," +
    "(SELECT jsonb_agg(to_jsonb(e) ORDER BY e.id) FROM ai_request_budget_envelopes e WHERE task_id=$1) AS envelope," +
    "(SELECT count(*)::int FROM ledger WHERE task_id=$1) AS ledger_rows," +
    "(SELECT coalesce(sum(amount_micros),0)::text FROM billing_journal WHERE task_id=$1 AND kind='reserve') AS reserve," +
    "(SELECT budget_micros::text FROM tasks WHERE id=$1) AS budget", [f.task.id])).rows[0];
  return { ...row, calls: provider.calls.length };
}
async function rejectInput(tool: ReturnType<Fixture["tool"]>, input: unknown, callId = "audio_206_" + randomUUID()) {
  let failure: ToolInputFailure | undefined;
  await assert.rejects(tool.run(input, callId), error => {
    assert.ok(error instanceof ToolInputFailure); failure = error;
    const feedback = safeToolFeedback(error, tool);
    assert.equal(feedback.code, "TOOL_INPUT_INVALID"); assert.equal(feedback.category, "validation");
    assert.equal(feedback.operation_outcome, "not_performed"); assert.equal(feedback.can_correct_arguments, true);
    assert.ok(feedback.fields?.some(field => field.path === "arguments.timestamps"));
    return true;
  });
  assert.ok(failure); return failure;
}
async function confirmed(f: Fixture, input: unknown, callId = "audio_206_" + randomUUID()) {
  return withAudioCustomerConfirmation(s, f.web, f.base, f.task.id, () => f.tool().run(input, callId), hash(canonical(input))) as Promise<any>;
}
async function bytes(asset: any) {
  const version = (await s.db.control.query("SELECT storage_key FROM asset_versions WHERE asset_id=$1 AND version=$2", [asset.id, asset.version])).rows[0];
  return s.storage.get(version.storage_key);
}

async function untimedFixture() {
  // Select a NEW immutable text-only snapshot before task creation; never mutate
  // a frozen task binding, disable triggers, or rewrite a prior capability.
  const original = s.catalog.capabilityVersions.get("internal-transcription-v1"), body = structuredClone(original.body);
  body.limits.response_formats = ["json"];
  const fingerprint = hash(canonical(body));
  await s.db.control.query("INSERT INTO internal_capability_versions(fingerprint,profile_key,data_mode,body,ready) VALUES($1,$2,$3,$4,true) ON CONFLICT(fingerprint) DO NOTHING",
    [fingerprint, body.profile_key, body.data_mode, body]);
  const untimed = (await s.db.control.query("SELECT * FROM internal_capability_versions WHERE fingerprint=$1", [fingerprint])).rows[0];
  s.catalog.capabilityVersions.set("internal-transcription-v1", untimed);
  try { return await fixture(); }
  finally { s.catalog.capabilityVersions.set("internal-transcription-v1", original); }
}

test("206 actual company false request has zero effects and can be corrected under the same task, call and original budget", async () => {
  const f = await fixture(), asset = await source(f), input = transcription(asset, false), tool = f.tool();
  const baseline = await effects(f), callId = "audio_correct_206_" + randomUUID();
  const failure = await rejectInput(tool, input, callId);
  assert.deepEqual(await effects(f), baseline, "No proposal, source lineage, job, audio hold or upstream request is added");
  const ledger = new RuntimeToolLedger(), failed = ledger.prepare(tool.name, input), root = "a".repeat(16);
  ledger.fail(tool.name, root, failed.arguments_sha256, outcomeFeedback(failure, tool));
  const corrected = ledger.prepare(tool.name, { ...input, timestamps: true, [repairArgument]: root });
  const done = await confirmed(f, corrected.args, callId);
  ledger.complete(tool.name, corrected.repair);
  assert.equal(ledger.outstanding.length, 0); assert.equal(done.task_id, f.task.id);
  assert.equal(done.state, "completed"); assert.equal(done.delivery_state, "available");
  assert.deepEqual(done.assets.map((a: any) => a.kind).sort(), ["raw_response", "srt", "transcript", "vtt"]);
  const after = await effects(f); assert.equal(after.proposals, baseline.proposals + 1); assert.equal(after.jobs, baseline.jobs + 1);
  assert.equal(after.calls, baseline.calls + 1); assert.equal(after.budget, baseline.budget); assert.equal(after.reserve, baseline.reserve);
});

test("206 true without independently verified timestamp capability rejects before source or paid proposal; old text-only API still works", async t => {
  const f = await untimedFixture(), asset = await source(f), tool = f.tool(), baseline = await effects(f);
  const binding = await s.db.tx(tx => taskCapabilities(tx, s.db.config, s.catalog, f.task), f.tenant, true, f.c.id);
  assert.deepEqual(binding.transcription?.body.limits.response_formats, ["json"], "Ready lower-level text-only capability remains registered");
  const get = t.mock.method(s.storage, "get", async () => { throw new Error("Unverified timestamps must reject before reading source bytes"); });
  try { await rejectInput(tool, transcription(asset)); assert.equal(get.mock.callCount(), 0); }
  finally { get.mock.restore(); }
  assert.deepEqual(await effects(f), baseline);
  provider.state.timestamps = false;
  const input = transcription(asset, false), job = await withAudioCustomerConfirmation(s, f.web, f.base, f.task.id,
    () => audio.prepare(f.task, f.task.fencing_token, input, "legacy_text_206_" + randomUUID(), f.authorize), hash(canonical(input)));
  const done = await audio.execute(f.task, job.id, f.authorize);
  assert.equal(done.state, "completed"); assert.equal(done.delivery_state, "available");
  assert.deepEqual(done.assets.map(a => a.kind).sort(), ["raw_response", "transcript"]);
  const document = (await audio.preview(f.actor, f.tenant, f.project, job.id, "transcript") as any).document;
  assert.equal(document.timing_source, "none"); assert.deepEqual(document.cues, []);
  assert.deepEqual((await audio.read(f.actor, f.tenant, f.project, job.id)).assets, done.assets, "Original text-only receipt stays readable");
  assert.equal(provider.calls.at(-1)?.fields.response_format, "json");
  assert.equal(provider.calls.at(-1)?.fields["timestamp_granularities[]"], undefined);
});

test("206 current verification is required even when frozen schema lists verbose_json", async t => {
  const f = await fixture(), asset = await source(f), baseline = await effects(f), original = s.db.config.AI_TRANSCRIPTION_VERIFIED;
  s.db.config.AI_TRANSCRIPTION_VERIFIED = false;
  const get = t.mock.method(s.storage, "get", async () => { throw new Error("No source access without current verified capability"); });
  try { await rejectInput(f.tool(), transcription(asset)); assert.equal(get.mock.callCount(), 0); }
  finally { get.mock.restore(); s.db.config.AI_TRANSCRIPTION_VERIFIED = original; }
  assert.deepEqual(await effects(f), baseline);
});

test("206 actual company timed transcription still waits for independent customer confirmation before reserving or dispatching", async () => {
  const f = await fixture(), asset = await source(f), controller = new AbortController(), baseline = await effects(f);
  const input = transcription(asset), running = f.tool(controller.signal).run(input, "pending_audio_206_" + randomUUID()).then(value => ({ value }), error => ({ error }));
  let outcome: Awaited<typeof running>;
  try {
    const deadline = Date.now() + 10000;
    for (;;) {
      const list = await videoOK(s, f.web, "GET", f.base + "/audio-authorizations?task_id=" + f.task.id);
      const proposal = list.items.find((row: any) => row.state === "pending");
      if (proposal) {
        assert.equal(proposal.proposal.timestamps, true); assert.equal(proposal.specification_hash, hash(canonical(input)));
        const now = await effects(f); assert.equal(now.proposals, baseline.proposals + 1);
        assert.equal(now.jobs, baseline.jobs); assert.equal(now.audio_hold, baseline.audio_hold); assert.equal(now.calls, baseline.calls);
        break;
      }
      assert.ok(Date.now() < deadline, "The actual customer proposal must become visible"); await delay(20);
    }
  } finally { controller.abort(); outcome = await running; }
  assert.ok("error" in outcome!); const after = await effects(f);
  assert.equal(after.jobs, baseline.jobs); assert.equal(after.calls, baseline.calls); assert.equal(after.audio_hold, baseline.audio_hold);
});

test("206 actual company timed result retains exact original transcript, actual cue times and both downloadable formats", async () => {
  const f = await fixture(), asset = await source(f), before = provider.calls.length, done = await confirmed(f, transcription(asset));
  assert.equal(done.state, "completed"); assert.equal(done.delivery_state, "available"); assert.equal(done.usage_state, "confirmed_company_tariff");
  const document = JSON.parse((await bytes(done.assets.find((a: any) => a.kind === "transcript"))).toString());
  assert.equal(document.text, provider.state.transcript.text); assert.equal(document.timing_source, "provider_segments_rounded_to_millisecond");
  assert.deepEqual(document.cues, [{ start_ms: 0, end_ms: 900, text: "你好，香港。" }, { start_ms: 1000, end_ms: 2000, text: "Hello Hong Kong." }]);
  assert.equal((await bytes(done.assets.find((a: any) => a.kind === "raw_response"))).toString(), JSON.stringify(provider.state.transcript));
  assert.match((await bytes(done.assets.find((a: any) => a.kind === "srt"))).toString(), /00:00:01,000 --> 00:00:02,000/);
  assert.match((await bytes(done.assets.find((a: any) => a.kind === "vtt"))).toString(), /^WEBVTT/);
  assert.equal(provider.calls.length, before + 1); assert.equal(provider.calls[before].source_sha256, asset.version.sha256);
  assert.deepEqual(provider.calls[before].fields, { model: "synthetic-transcription-v1", language: "zh", response_format: "verbose_json", "timestamp_granularities[]": "segment" });
});

test("206 requested timestamps never substitute for actual segments: missing cues remain unknown usage, not a correctable input", async () => {
  const f = await fixture(), asset = await source(f), before = provider.calls.length; provider.state.timestamps = false;
  await assert.rejects(confirmed(f, transcription(asset)), error => {
    assert.ok(error instanceof ToolDeliveryUnconfirmed); const feedback = outcomeFeedback(error, f.tool());
    assert.equal(feedback.operation_outcome, "unverified"); assert.equal(feedback.can_correct_arguments, false); return true;
  });
  const job = (await s.db.control.query("SELECT * FROM ai_audio_jobs WHERE task_id=$1", [f.task.id])).rows[0];
  assert.equal(job.state, "unknown"); assert.equal(job.usage_known, false); assert.equal(job.delivery_state, "pending");
  assert.equal((await audio.read(f.actor, f.tenant, f.project, job.id)).assets.length, 0); assert.equal(provider.calls.length, before + 1);
});

test("206 even actual timed cues and completed usage cannot bypass the unchanged blocked-delivery gate", async () => {
  const f = await fixture(), asset = await source(f), before = provider.calls.length;
  provider.state.beforeReply = async () => { await s.db.control.query("UPDATE assets SET state='quarantined',moderation_version=moderation_version+1 WHERE id=$1", [asset.id]); };
  await assert.rejects(confirmed(f, transcription(asset)), error => {
    assert.ok(error instanceof ToolDeliveryUnconfirmed); assert.equal(outcomeFeedback(error, f.tool()).can_correct_arguments, false); return true;
  });
  const job = (await s.db.control.query("SELECT * FROM ai_audio_jobs WHERE task_id=$1", [f.task.id])).rows[0];
  assert.equal(job.state, "completed"); assert.equal(job.usage_known, true); assert.equal(job.delivery_state, "blocked");
  assert.equal(job.actual_micros, "10000"); assert.equal(provider.calls.length, before + 1);
  assert.equal((await audio.read(f.actor, f.tenant, f.project, job.id)).assets.length, 0);
});

test("206 verification withdrawn after preparation is rechecked before upstream dispatch and is not relabeled as fresh input", async t => {
  const f = await fixture(), asset = await source(f), before = provider.calls.length, original = s.db.config.AI_TRANSCRIPTION_VERIFIED;
  const readSource = s.storage.get.bind(s.storage); let withdrew = false;
  const get = t.mock.method(s.storage, "get", async (key: string) => {
    const raw = await readSource(key);
    const prepared = (await s.db.control.query("SELECT id FROM ai_audio_jobs WHERE task_id=$1 AND state='prepared'", [f.task.id])).rows[0];
    if (prepared && !withdrew) { withdrew = true; s.db.config.AI_TRANSCRIPTION_VERIFIED = false; }
    return raw;
  });
  try {
    await assert.rejects(confirmed(f, transcription(asset)), error => {
      assert.ok(!(error instanceof ToolInputFailure), "A confirmed/prepared receipt must not be declared a fresh no-effect validation");
      assert.equal(outcomeFeedback(error, f.tool()).can_correct_arguments, false); return true;
    });
  } finally { get.mock.restore(); s.db.config.AI_TRANSCRIPTION_VERIFIED = original; }
  assert.equal(withdrew, true, "Withdraw after a real prepared job, not at initial admission"); assert.equal(provider.calls.length, before);
  const job = (await s.db.control.query("SELECT * FROM ai_audio_jobs WHERE task_id=$1", [f.task.id])).rows[0];
  assert.equal(job.state, "cancelled"); assert.equal(job.usage_known, true); assert.equal(job.billable_units, "0"); assert.equal(job.dispatched_at, null);
  assert.equal((await effects(f)).proposals, 1, "Original customer proposal is retained, not erased");
  const binding = await s.db.tx(tx => taskCapabilities(tx, s.db.config, s.catalog, f.task), f.tenant, true, f.c.id);
  assert.equal(job.capability_version_id, binding.transcription?.id, "The original frozen capability is not silently replaced");
});

test("206 speech remains a confirmed company audio delivery without any timestamps argument", async () => {
  const f = await fixture(), before = provider.calls.length, done = await confirmed(f, speech);
  assert.equal(done.kind, "speech"); assert.equal(done.state, "completed"); assert.equal(done.delivery_state, "available");
  assert.equal(done.authorization_basis, "independent_customer_session"); assert.equal(done.usage_state, "confirmed_company_tariff");
  assert.deepEqual(done.assets.map((a: any) => a.kind), ["audio"]); assert.deepEqual(await bytes(done.assets[0]), provider.bytes);
  assert.equal(provider.calls.length, before + 1); assert.equal(provider.calls[before].path, "/v1/audio/speech");
});
