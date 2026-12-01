import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { audioWireLanguage } from "../src/audio-wire-language.js";
import { capabilityAudioPlan, capabilityAudioReference } from "../src/capability-audio-plan.js";
import { capabilityDocument, capabilityBody } from "../src/capability-verification.js";
import { loadConfig } from "../src/config.js";
import { listenLoopbackHTTP } from "../src/loopback-http.js";
import { AIRequestFailure, internalAIRequest, finishInternalAIRequest, type AIRequestAuthority } from "../src/internal-ai-gateway.js";

const model = "audio-wire-207-fixture";
const document = capabilityDocument.parse({ profile_key: "internal-transcription-v1", kernel: "codex",
  gateway_policy: "company_internal_only", model_alias: model, reasoning_effort: null,
  rates: [1], locales: ["en", "zh-HK", "yue-HK"], timestamps: true });
const plan = capabilityAudioPlan(document);

function body(language: string, timestamps: boolean, mime: "audio/wav" | "audio/mpeg", bytes: Uint8Array) {
  const form = new FormData();
  form.set("model", model);
  form.set("language", language);
  form.set("file", new Blob([new Uint8Array(bytes)], { type: mime }), mime === "audio/wav" ? "source.wav" : "source.mp3");
  form.set("response_format", timestamps ? "verbose_json" : "json");
  if (timestamps) form.set("timestamp_granularities[]", "segment");
  return form;
}

test("207 finite locale mapping covers all locales x timestamps x containers without mutating frozen plan", () => {
  const frozen = JSON.stringify(plan);
  assert.equal(plan.quality_scope, "protocol_only");
  assert.equal(plan.cases.length, 12);
  for (const spec of plan.cases) {
    assert.equal(spec.kind, "transcription");
    if (spec.kind !== "transcription") throw new Error("Unexpected speech case");
    const form = body(audioWireLanguage(spec.locale), spec.timestamps, spec.mime_type, new Uint8Array([1]));
    assert.equal(form.get("language"), spec.locale === "en" ? "en" : "zh");
    assert.equal(form.get("response_format"), spec.timestamps ? "verbose_json" : "json");
    assert.equal(form.get("timestamp_granularities[]"), spec.timestamps ? "segment" : null);
    assert.equal((form.get("file") as Blob).type, spec.mime_type);
  }
  assert.equal(JSON.stringify(plan), frozen);
  assert.equal(plan.cases.filter(spec => spec.locale === "yue-HK").length, 4);
});

test("207 unknown locale values fail closed without coercion or fallback", () => {
  for (const invalid of [undefined, null, false, true, 0, 1, NaN, {}, [], ["en"], "", "en-US", "zh", "yue", "EN", "yue-hk", " yue-HK", "zh-HK ", "fr", "__proto__", new String("en"), { toString: () => "en" }]) {
    assert.throws(() => audioWireLanguage(invalid), TypeError);
  }
});

test("207 both real callers pin FormData language to the shared finite helper", async () => {
  for (const file of ["audio-production.ts", "capability-audio-verification.ts"]) {
    const source = await readFile(new URL("../src/" + file, import.meta.url), "utf8");
    assert.ok(source.includes('import { audioWireLanguage } from "./audio-wire-language.js"'));
    assert.ok(source.includes('body.set("language", audioWireLanguage(spec.locale))'));
    assert.equal(source.split('body.set("language"').length - 1, 1);
  }
});

test("207 frozen plan through real internalAIRequest admits zh wire language; raw yue and arbitrary codes send zero HTTP", async t => {
  const received: { path: string; form: FormData }[] = [];
  const server = createServer(async (req, res) => {
    try {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      const form = await new Response(Buffer.concat(chunks), { headers: { "content-type": req.headers["content-type"]! } }).formData();
      received.push({ path: req.url!, form });
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ text: "protocol fixture only" }));
    } catch { res.destroy(); }
  });
  const port = await listenLoopbackHTTP(server);
  t.after(async () => { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); });
  const config = loadConfig({ NODE_ENV: "test", AI_BASE_URL: "http://127.0.0.1:" + port + "/v1",
    AI_ALLOWED_HOSTS: "127.0.0.1", AI_API_KEY: randomUUID(), AI_MODEL: model, AI_VERIFIED: "true" });
  const limits = capabilityBody(config, document).limits;
  let admissions = 0, dispatches = 0;
  const authority: AIRequestAuthority = { taskId: randomUUID(), capabilityVersionId: randomUUID(), budgeted: true,
    authorize: async () => { admissions++; return { dispatch: async () => { dispatches++; }, finish: async () => {} }; } };
  const submit = (form: FormData) => internalAIRequest(config, { operation: "audio.transcriptions", model,
    operationId: randomUUID(), audioLimits: limits, body: form, signal: new AbortController().signal, authority });
  const frozen = JSON.stringify(plan);
  for (const spec of plan.cases) {
    if (spec.kind !== "transcription") throw new Error("Unexpected speech case");
    const reference = await capabilityAudioReference(spec.mime_type);
    const response = await submit(body(audioWireLanguage(spec.locale), spec.timestamps, spec.mime_type, reference.bytes));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { text: "protocol fixture only" });
    await finishInternalAIRequest(response, { state: "completed", httpStatus: 200 });
    const last = received.at(-1)!;
    assert.equal(last.path, "/v1/audio/transcriptions");
    assert.equal(last.form.get("language"), spec.locale === "en" ? "en" : "zh");
    assert.equal(last.form.get("response_format"), spec.timestamps ? "verbose_json" : "json");
    assert.equal(last.form.get("timestamp_granularities[]"), spec.timestamps ? "segment" : null);
    assert.deepEqual(Buffer.from(await (last.form.get("file") as Blob).arrayBuffer()), reference.bytes);
  }
  assert.equal(JSON.stringify(plan), frozen);
  assert.equal(received.length, 12);
  assert.equal(admissions, 12);
  assert.equal(dispatches, 12);
  for (const raw of ["yue", "yue-HK", "zh-HK", "fr", "arbitrary-code", ""]) {
    await assert.rejects(() => submit(body(raw, false, "audio/wav", new Uint8Array([1]))),
      (error: unknown) => error instanceof AIRequestFailure && error.code === "AI_AUDIO_SPECIFICATION_CHANGED" && !error.dispatched);
  }
  assert.equal(received.length, 12, "rejected raw language must never reach provider HTTP");
  assert.equal(admissions, 12, "rejected raw language must not enter admission");
  assert.equal(dispatches, 12);
});
