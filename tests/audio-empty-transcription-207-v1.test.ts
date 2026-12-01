import { before, beforeEach, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { audioProviderFixture, withAudioCustomerConfirmation } from "./audio-production-fixture.js";
import { nativeVideoFixture, startNativeVideo, videoActor, videoOK, videoCall } from "./desktop-video-fixture.js";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { AudioProduction } from "../src/audio-production.js";
import { TaskBusinessTools } from "../src/task-business-tools.js";
import { projectAccess } from "../src/access.js";
import { saveAsset } from "../src/storage.js";
import { canonical, hash } from "../src/lib.js";
import { taskProviderBudgetReceipt } from "../src/provider-budgets.js";
import { outcomeFeedback, ToolDeliveryUnconfirmed } from "../src/tool-outcome-ledger.js";

// Real isolated native database and storage, real generated non-speech tone,
// loopback-only provider reporting exactly {text:"",segments:[]}. This does not
// infer source silence from an empty provider recognition or promise ASR accuracy.
let owned: Awaited<ReturnType<typeof isolatedTestEnvironment>>, provider: Awaited<ReturnType<typeof audioProviderFixture>>,
  s: Awaited<ReturnType<typeof buildApp>>, audio: AudioProduction;
const emptySha256 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
const rights = { authorized: true, reference: "Owned explicit synthetic 207 non-speech tone", purpose: "Separately confirmed exact empty-recognition regression" };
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
  provider.state.transcript = { text: "", segments: [] }; provider.text.state.textItem = undefined;
  const policy = (await s.db.control.query(
    "INSERT INTO ai_gateway_policy_versions(data_mode,version,global_slots,tenant_slots,actor_slots,text_slots,image_slots,video_slots,audio_slots," +
    "verification_slots,global_rpm,tenant_rpm,actor_rpm,text_rpm,image_rpm,video_rpm,audio_rpm,verification_rpm,reason) " +
    "VALUES('configured_services',(SELECT coalesce(max(version),0)+1 FROM ai_gateway_policy_versions WHERE data_mode='configured_services')," +
    "1000,1000,1000,1000,1000,1000,1000,1000,100000,100000,100000,100000,100000,100000,100000,100000,'Explicit synthetic audio 207 capacity') RETURNING id")).rows[0];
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
  assert.equal(task.private_owner, f.c.id);
  const u = (await s.db.control.query("SELECT * FROM users WHERE id=$1", [f.c.id])).rows[0];
  const actor = { id: u.id, email: u.email, name: u.name, authVersion: u.auth_version, audience: "user" as const, sessionId: "", sessionHash: "" };
  const authorize = async (tx: any) => {
    await projectAccess(tx, actor, f.tenant, f.project, "write");
    const current = (await tx.query("SELECT * FROM tasks WHERE id=$1 FOR UPDATE", [task.id])).rows[0];
    assert.equal(current.fencing_token, task.fencing_token); assert.equal(current.status, "running");
  };
  const tool = () => {
    const current = new TaskBusinessTools(s.db, s.catalog, s.storage, { authorize,
      inference: async () => { throw new Error("No reasoning requests in empty-recognition fixture"); } })
      .build(task, actor, task.fencing_token, s.catalog.forTask(task)).find(tool => tool.name === "audio_produce");
    assert.ok(current); return current;
  };
  return { ...f, ...start, task, actor, authorize, tool };
}
type Fixture = Awaited<ReturnType<typeof fixture>>;
async function source(f: Fixture) {
  return s.db.tx(tx => saveAsset(tx, s.storage, { tenant: f.tenant, project: f.project, user: f.c.id, privateOwner: f.c.id,
    name: "explicit-synthetic-non-speech-tone-207.wav", mime: "audio/wav", kind: "fixture_source", bytes: provider.bytes }), f.tenant, false, f.c.id);
}
function transcription(asset: any, timestamps = true) {
  return { kind: "transcription", source: { asset_id: asset.id, version: asset.version.version }, locale: "zh-HK", timestamps, rights };
}
async function confirmed(f: Fixture, input: unknown, callId = "audio_empty_207_" + randomUUID()) {
  return withAudioCustomerConfirmation(s, f.web, f.base, f.task.id, () => f.tool().run(input, callId), hash(canonical(input))) as Promise<any>;
}
async function bytes(asset: any) {
  const version = (await s.db.control.query("SELECT storage_key FROM asset_versions WHERE asset_id=$1 AND version=$2", [asset.id, asset.version])).rows[0];
  return s.storage.get(version.storage_key);
}
async function receipt(f: Fixture) {
  return s.db.tx(tx => taskProviderBudgetReceipt(tx, f.task.id), f.tenant, true, f.c.id);
}
async function persisted(f: Fixture) {
  return (await s.db.control.query("SELECT " +
    "(SELECT count(*)::int FROM ai_audio_jobs WHERE task_id=$1) AS jobs," +
    "(SELECT count(*)::int FROM audio_authorizations WHERE task_id=$1) AS proposals," +
    "(SELECT count(*)::int FROM ai_audio_job_events WHERE job_id IN(SELECT id FROM ai_audio_jobs WHERE task_id=$1)) AS events," +
    "(SELECT count(*)::int FROM ai_audio_job_artifacts WHERE job_id IN(SELECT id FROM ai_audio_jobs WHERE task_id=$1)) AS artifacts," +
    "(SELECT budget_micros::text FROM tasks WHERE id=$1) AS budget", [f.task.id])).rows[0];
}

test("207 actual company empty timed recognition completes the unchanged triplet gate with exact private zero-cue files and known positive input cost", async () => {
  const f = await fixture(), asset = await source(f), before = provider.calls.length, input = transcription(asset);
  const initial = await persisted(f), done = await confirmed(f, input);
  assert.equal(done.task_id, f.task.id); assert.equal(done.state, "completed"); assert.equal(done.delivery_state, "available");
  assert.equal(done.authorization_basis, "independent_customer_session"); assert.equal(done.usage_state, "confirmed_company_tariff");
  assert.equal(done.duration_ms, 2000); assert.equal(done.quoted_units, "2000"); assert.equal(done.billable_units, "2000");
  assert.equal(done.quoted_micros, "10000"); assert.equal(done.actual_micros, "10000"); assert.equal(done.accounting.cost_state, "known");
  assert.equal(done.accounting.original_usage_known, true); assert.equal(done.accounting.confirmed_micros, "10000");
  assert.deepEqual(done.assets.map((a: any) => a.kind).sort(), ["raw_response", "srt", "transcript", "vtt"]);
  const job = (await s.db.control.query("SELECT * FROM ai_audio_jobs WHERE id=$1", [done.id])).rows[0];
  assert.equal(job.source_sha256, asset.version.sha256); assert.equal(job.usage_known, true); assert.equal(job.private_owner, f.c.id);
  const raw = done.assets.find((a: any) => a.kind === "raw_response"), transcript = done.assets.find((a: any) => a.kind === "transcript");
  const srt = done.assets.find((a: any) => a.kind === "srt"), vtt = done.assets.find((a: any) => a.kind === "vtt");
  const original = Buffer.from('{"text":"","segments":[]}');
  assert.deepEqual(await bytes(raw), original); assert.equal(raw.sha256, hash(original)); assert.equal(job.response_sha256, hash(original));
  assert.equal(Number(job.response_bytes), original.length);
  const document = JSON.parse((await bytes(transcript)).toString("utf8"));
  assert.equal(document.text, ""); assert.deepEqual(document.cues, []); assert.equal(document.timing_source, "provider_segments_rounded_to_millisecond");
  assert.equal(document.audio_job_id, done.id); assert.equal(document.revision, 1); assert.equal(document.duration_ms, 2000);
  assert.equal(srt.bytes, "0"); assert.equal(srt.sha256, emptySha256); assert.deepEqual(await bytes(srt), Buffer.alloc(0));
  assert.deepEqual(await bytes(vtt), Buffer.from("WEBVTT\n\n")); assert.doesNotMatch((await bytes(vtt)).toString(), /-->|00:00/);
  for (const output of done.assets) {
    assert.equal((await s.db.control.query("SELECT private_owner FROM assets WHERE id=$1", [output.id])).rows[0].private_owner, f.c.id);
    const preview = await videoOK(s, f.c, "GET", `${f.base}/audio-jobs/${done.id}/preview?kind=${output.kind}&revision=${output.revision}`);
    assert.equal(preview.bytes, Number(output.bytes)); assert.equal(preview.sha256, output.sha256);
    assert.deepEqual(Buffer.from(preview.base64, "base64"), await bytes(output));
    const download = await s.app.inject({ method: "GET", url: `${f.base}/assets/${output.id}/download?version=${output.version}`,
      headers: { authorization: `Bearer ${f.c.access_token}`, "X-Tenant-ID": f.tenant } });
    assert.equal(download.statusCode, 200); assert.equal(download.rawPayload.length, Number(output.bytes)); assert.equal(hash(download.rawPayload), output.sha256);
  }
  const committed = await persisted(f), cost = await receipt(f);
  assert.equal(committed.jobs, initial.jobs + 1); assert.equal(committed.proposals, initial.proposals + 1); assert.equal(committed.artifacts, 4);
  assert.equal(committed.budget, initial.budget); assert.equal(cost.knownChargeMicros, 10000); assert.equal(cost.uncertain, false);
  for (let i = 0; i < 3; i++) {
    assert.deepEqual((await audio.read(f.actor, f.tenant, f.project, done.id)).assets, done.assets);
    assert.deepEqual((await audio.execute(f.task, done.id, f.authorize)).assets, done.assets);
  }
  assert.deepEqual(await persisted(f), committed); assert.deepEqual(await receipt(f), cost);
  assert.equal(provider.calls.length, before + 1); assert.equal(provider.calls[before].source_sha256, asset.version.sha256);
  assert.deepEqual(provider.calls[before].fields, { model: "synthetic-transcription-v1", language: "zh", response_format: "verbose_json", "timestamp_granularities[]": "segment" });
  const peer = await videoActor(s);
  await s.db.control.query("INSERT INTO memberships(tenant_id,user_id,role,status) VALUES($1,$2,'member','active')", [f.tenant, peer.c.id]);
  await s.db.control.query("INSERT INTO project_members(tenant_id,project_id,user_id,role) VALUES($1,$2,$3,'editor')", [f.tenant, f.project, peer.c.id]);
  assert.equal((await videoCall(s, peer.c, "GET", `${f.base}/audio-jobs/${done.id}/preview?kind=srt`)).status, 404);
  assert.notEqual((await s.app.inject({ method: "GET", url: `${f.base}/assets/${srt.id}/download?version=${srt.version}`,
    headers: { authorization: `Bearer ${peer.c.access_token}`, "X-Tenant-ID": f.tenant } })).statusCode, 200);
  await s.db.control.query("UPDATE assets SET state='quarantined',moderation_version=moderation_version+1 WHERE id=$1", [asset.id]);
  assert.deepEqual((await audio.read(f.actor, f.tenant, f.project, done.id)).assets, []);
  assert.notEqual((await videoCall(s, f.c, "GET", `${f.base}/audio-jobs/${done.id}/preview?kind=srt`)).status, 200);
  assert.notEqual((await s.app.inject({ method: "GET", url: `${f.base}/assets/${srt.id}/download?version=${srt.version}`,
    headers: { authorization: `Bearer ${f.c.access_token}`, "X-Tenant-ID": f.tenant } })).statusCode, 200);
  assert.equal((await receipt(f)).knownChargeMicros, 10000); assert.equal(provider.calls.length, before + 1);
});

test("207 timestamps:false legacy API keeps empty recognition raw plus transcript only, with no invented timed formats", async () => {
  const f = await fixture(), asset = await source(f), before = provider.calls.length, input = transcription(asset, false); provider.state.timestamps = false;
  const prepared = await withAudioCustomerConfirmation(s, f.web, f.base, f.task.id,
    () => audio.prepare(f.task, f.task.fencing_token, input, "legacy_empty_207_" + randomUUID(), f.authorize), hash(canonical(input)));
  const done = await audio.execute(f.task, prepared.id, f.authorize);
  assert.equal(done.state, "completed"); assert.equal(done.delivery_state, "available"); assert.equal(done.actual_micros, "10000");
  assert.deepEqual(done.assets.map(a => a.kind).sort(), ["raw_response", "transcript"]);
  assert.deepEqual(await bytes(done.assets.find(a => a.kind === "raw_response")), Buffer.from('{"text":""}'));
  const document = (await audio.preview(f.actor, f.tenant, f.project, done.id, "transcript") as any).document;
  assert.equal(document.text, ""); assert.deepEqual(document.cues, []); assert.equal(document.timing_source, "none");
  assert.equal((await videoCall(s, f.c, "GET", `${f.base}/audio-jobs/${done.id}/preview?kind=srt`)).status, 404);
  assert.equal(provider.calls.length, before + 1); assert.equal(provider.calls[before].fields.response_format, "json");
  assert.equal(provider.calls[before].fields["timestamp_granularities[]"], undefined);
});

test("207 true with empty text but missing segments remains unknown and cannot pass company delivery or replay its upstream POST", async () => {
  const f = await fixture(), asset = await source(f), before = provider.calls.length; provider.state.timestamps = false;
  await assert.rejects(confirmed(f, transcription(asset)), error => {
    assert.ok(error instanceof ToolDeliveryUnconfirmed); const feedback = outcomeFeedback(error, f.tool());
    assert.equal(feedback.operation_outcome, "unverified"); assert.equal(feedback.can_correct_arguments, false); return true;
  });
  const job = (await s.db.control.query("SELECT * FROM ai_audio_jobs WHERE task_id=$1", [f.task.id])).rows[0];
  assert.equal(job.state, "unknown"); assert.equal(job.usage_known, false); assert.equal(job.billable_units, null); assert.equal(job.delivery_state, "pending");
  const committed = await persisted(f); assert.equal(committed.jobs, 1); assert.equal(committed.proposals, 1); assert.equal(committed.artifacts, 0);
  for (let i = 0; i < 2; i++) {
    const metadata = await audio.read(f.actor, f.tenant, f.project, job.id);
    assert.equal(metadata.actual_micros, null); assert.equal(metadata.usage_state, "awaiting_confirmation"); assert.deepEqual(metadata.assets, []);
    assert.equal((await audio.execute(f.task, job.id, f.authorize)).state, "unknown");
  }
  assert.deepEqual(await persisted(f), committed); assert.equal(provider.calls.length, before + 1);
});

test("207 permitted empty-cue manual revisions retain transcript-only current revision and never acquire provider timing provenance", async () => {
  const f = await fixture(), asset = await source(f), done = await confirmed(f, transcription(asset)), count = provider.calls.length;
  const raw = done.assets.find((a: any) => a.kind === "raw_response"), original = await bytes(raw);
  let current = done;
  for (const text of ["", "Customer retained text without timed cues"]) {
    current = await videoOK(s, f.c, "POST", `${f.base}/audio-jobs/${done.id}/subtitles`, {
      expected_revision: current.revision, text, cues: [], reason: "Explicit customer empty-cue manual revision",
    });
    const outputs = current.assets.filter((a: any) => a.revision === current.subtitle_revision);
    assert.deepEqual(outputs.map((a: any) => a.kind), ["transcript"]);
    const preview = await videoOK(s, f.c, "GET", `${f.base}/audio-jobs/${done.id}/preview?kind=transcript`);
    assert.equal(preview.document.text, text); assert.deepEqual(preview.document.cues, []); assert.equal(preview.document.timing_source, "none");
    assert.equal((await videoCall(s, f.c, "GET", `${f.base}/audio-jobs/${done.id}/preview?kind=srt`)).status, 404);
  }
  const originalSrt = await videoOK(s, f.c, "GET", `${f.base}/audio-jobs/${done.id}/preview?kind=srt&revision=1`);
  assert.equal(originalSrt.bytes, 0); assert.equal(originalSrt.base64, ""); assert.equal(originalSrt.sha256, emptySha256);
  assert.deepEqual(await bytes(raw), original); assert.equal((await receipt(f)).knownChargeMicros, 10000); assert.equal(provider.calls.length, count);
});
