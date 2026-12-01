import { test } from "node:test";
import assert from "node:assert/strict";
import { audioSubtitles, parseAudioTranscription } from "../src/audio-production-model.js";
import { audioSubtitleArtifacts } from "../src/audio-subtitle-artifacts.js";
import { hash } from "../src/lib.js";

const providerTiming = "provider_segments_rounded_to_millisecond";
const emptySha256 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
const parse = (body: unknown, timestamps = true) => parseAudioTranscription(Buffer.from(JSON.stringify(body)), 2000, timestamps);

test("207 validated empty and whitespace-only provider recognition serializes exact zero-cue files without changing the transcript", () => {
  // Finite deterministic whitespace domain, including every ECMAScript trim
  // character accepted by the existing complete UTF-8 transcription parser.
  const whitespace = ["", " ", "\t", "\n", "\r", "\u00a0", "\u1680", "\u2000", "\u2001", "\u2002", "\u2003", "\u2004", "\u2005",
    "\u2006", "\u2007", "\u2008", "\u2009", "\u200a", "\u2028", "\u2029", "\u202f", "\u205f", "\u3000", "\ufeff"];
  for (const first of whitespace) for (const last of whitespace) {
    const text = first + last, document = parse({ text, segments: [] }), before = structuredClone(document);
    assert.equal(document.timing_source, providerTiming);
    const files = audioSubtitleArtifacts(document); assert.ok(files);
    assert.equal(files.srt, ""); assert.equal(Buffer.byteLength(files.srt), 0); assert.equal(hash(Buffer.from(files.srt)), emptySha256);
    assert.equal(files.vtt, "WEBVTT\n\n"); assert.doesNotMatch(files.vtt, /-->|00:00/);
    assert.equal(document.text, text); assert.deepEqual(document, before, "No normalization of recognized text or invented cues");
  }
});

test("207 empty subtitle files require actual empty recognition and provider timing provenance, not missing document fields", () => {
  const cases = [
    {}, { text: "", timing_source: providerTiming }, { cues: [], timing_source: providerTiming },
    { cues: [], text: null, timing_source: providerTiming }, { cues: [], text: 0, timing_source: providerTiming },
    { cues: [], text: "" }, { cues: [], text: "", timing_source: null }, { cues: [], text: "", timing_source: "none" },
    { cues: [], text: "", timing_source: "customer_manual_revision" }, { cues: [], text: " ", timing_source: "customer_manual_revision" },
    { cues: [], text: "recognized text", timing_source: providerTiming }, { cues: [], text: "\u200b", timing_source: providerTiming },
  ];
  for (const document of cases) assert.equal(audioSubtitleArtifacts(document), undefined, JSON.stringify(document));
  for (const text of ["", " ", "text-only recognition"]) {
    const document = parse({ text, segments: [] }, false);
    assert.equal(document.timing_source, "none"); assert.deepEqual(document.cues, []);
    assert.equal(audioSubtitleArtifacts(document), undefined, "timestamps:false retains transcript-only behavior even for empty text");
  }
});

test("207 existing provider parser still rejects missing segments and nonempty recognition with an empty segment list", () => {
  for (const text of ["", " ", "recognized text"]) for (const segments of [undefined, null, {}, ""]) {
    assert.throws(() => parse({ text, ...(segments === undefined ? {} : { segments }) }),
      (error: any) => error?.code === "AUDIO_TRANSCRIPTION_TIMESTAMPS_MISSING");
  }
  for (const text of ["recognized text", " text ", "\u200b"])
    assert.throws(() => parse({ text, segments: [] }), (error: any) => error?.code === "AUDIO_TRANSCRIPTION_TIMESTAMPS_MISSING");
  for (const body of [{ segments: [] }, { text: null, segments: [] }, { text: 0, segments: [] }])
    assert.throws(() => parse(body), (error: any) => error?.code === "AUDIO_TRANSCRIPTION_INVALID");
});

test("207 nonempty cues retain the existing serializer for provider, manual and historical documents", () => {
  const cues = [{ start_ms: 13, end_ms: 1999, text: "Actual <copy> & words" }];
  for (const timing_source of [providerTiming, "customer_manual_revision", "none", undefined]) {
    const document = { text: cues[0].text, cues: structuredClone(cues), timing_source }, before = structuredClone(document);
    assert.deepEqual(audioSubtitleArtifacts(document), { srt: audioSubtitles(cues, false), vtt: audioSubtitles(cues, true) });
    assert.deepEqual(document, before);
  }
});
