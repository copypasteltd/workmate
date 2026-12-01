import assert from "node:assert/strict";
import { before, test } from "node:test";
import { Ajv2020 } from "ajv/dist/2020.js";
import { Catalog } from "../src/catalog.js";
import { TaskBusinessTools } from "../src/task-business-tools.js";
import { audioProductionRequest, audioProductionToolRequest, audioProductionToolSchema, parseAudioTranscription } from "../src/audio-production-model.js";
import { desktopCompanyToolSchema } from "../src/desktop-tool-policy.js";
import { safeToolFeedback, ToolInputFailure } from "../src/runtime-tool-feedback.js";

const rights = { authorized: true, reference: "PRIVATE authorized synthetic audio", purpose: "PRIVATE exact fixture use" };
const transcription = { kind: "transcription", source: { asset_id: "00000000-0000-4000-8000-000000000001", version: 1 },
  locale: "en", timestamps: true, rights };
const speech = { kind: "speech", text: "Owned synthetic speech.", locale: "en", voice: "alloy", speed: 1, rights };
let catalog: Catalog;
before(async () => { catalog = new Catalog(); await catalog.load(); });

function companyTool(location: "cloud" | "desktop") {
  const effects = { transactions: 0, sources: 0, authorizations: 0, inference: 0 };
  const factory = new TaskBusinessTools({ config: { DATA_DIR: ".data/unused-audio-schema-206" },
    tx: async () => { effects.transactions++; throw new Error("Invalid audio input must not reach a database transaction"); } } as any,
  catalog, { get: async () => { effects.sources++; throw new Error("Invalid audio input must not read a source"); } } as any,
  { authorize: async () => { effects.authorizations++; }, inference: async () => { effects.inference++; throw new Error("No model calls in schema tests"); } });
  const tools = factory.build({ id: "00000000-0000-4000-8000-000000000002", tenant_id: "00000000-0000-4000-8000-000000000003",
    project_id: "00000000-0000-4000-8000-000000000004", mode: "execute", execution_location: location, input_context: {},
    fencing_token: "audio-schema-fence" }, {} as any, "audio-schema-fence", catalog.role("video-motion"));
  const tool = tools.find(tool => tool.name === "audio_produce");
  assert.ok(tool, "Current company role registers the actual audio tool");
  return { tool, effects };
}

test("206 audio model and pinned native schemas permit only true timestamps without requiring them for speech", () => {
  const { tool } = companyTool("desktop"), ajv = new Ajv2020({ allErrors: true });
  assert.deepEqual(tool.inputSchema, audioProductionToolSchema);
  for (const declaration of [tool.inputSchema, desktopCompanyToolSchema(tool.inputSchema)]) {
    const schema = declaration as typeof audioProductionToolSchema, validate = ajv.compile(schema);
    assert.deepEqual(schema.properties.timestamps.enum, [true]);
    assert.equal(validate(transcription), true, JSON.stringify(validate.errors));
    assert.equal(validate({ ...transcription, timestamps: false }), false);
    assert.equal(validate(speech), true, JSON.stringify(validate.errors));
    assert.equal(schema.required.includes("timestamps"), false, "Flat native schema must not require transcription fields for speech");
  }
  assert.match(tool.description, /transcript plus SRT and VTT/);
  assert.match(tool.description, /timestamps:false.*rejected before any source read, proposal, audio reservation or dispatch/);
  assert.match(audioProductionToolSchema.properties.timestamps.description, /Required for transcription only/);
  assert.equal(audioProductionToolRequest.safeParse(transcription).success, true);
  assert.equal(audioProductionToolRequest.safeParse(speech).success, true);
  assert.equal(audioProductionToolRequest.safeParse({ ...speech, timestamps: true }).success, false, "Strict speech branch is unchanged");
});

test("206 deterministic optional-input domain rejects through full company handlers before any intent, source, proposal, budget or upstream work", async () => {
  // No added property-testing library: cover wrong types, boolean false, omitted
  // and boundary source versions deterministically through each actual handler.
  const rejectedTimes = [false, undefined, null, 0, 1, -1, "false", "true", [], [true], {}, { timestamps: true }];
  for (const location of ["cloud", "desktop"] as const) {
    const { tool, effects } = companyTool(location);
    for (const locale of ["en", "zh-HK", "yue-HK"]) for (const version of [1, 2, Number.MAX_SAFE_INTEGER]) {
      for (const timestamps of rejectedTimes) {
        const input = { ...transcription, locale, source: { ...transcription.source, version }, timestamps };
        if (timestamps === undefined) delete (input as any).timestamps;
        const before = structuredClone(input);
        await assert.rejects(tool.run(input, "audio-invalid-206"), error => {
          assert.ok(error instanceof ToolInputFailure);
          const feedback = safeToolFeedback(error, tool);
          assert.equal(feedback.category, "validation"); assert.equal(feedback.operation_outcome, "not_performed");
          assert.equal(feedback.can_correct_arguments, true);
          assert.ok(feedback.fields?.some(field => field.path === "arguments.timestamps"));
          assert.doesNotMatch(JSON.stringify(feedback), /PRIVATE/);
          return true;
        });
        assert.deepEqual(input, before, "Admission must not silently mutate or upgrade text-only intent");
      }
    }
    assert.deepEqual(effects, { transactions: 0, sources: 0, authorizations: 0, inference: 0 });
  }
});

test("206 tool-only rejection does not remove lower-level text-only transcription or fabricate its cue times", () => {
  const input = { ...transcription, timestamps: false };
  assert.equal(audioProductionRequest.safeParse(input).success, true);
  assert.equal(audioProductionToolRequest.safeParse(input).success, false);
  const raw = Buffer.from(JSON.stringify({ text: "Exact untimed transcript." }));
  const parsed = parseAudioTranscription(raw, 2000, false);
  assert.equal(parsed.text, "Exact untimed transcript."); assert.deepEqual(parsed.cues, []); assert.equal(parsed.timing_source, "none");
  assert.throws(() => parseAudioTranscription(raw, 2000, true), { code: "AUDIO_TRANSCRIPTION_TIMESTAMPS_MISSING" });
});
