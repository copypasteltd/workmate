import { audioSubtitles } from "./audio-production-model.js";

/** Serialize already validated transcript documents, not provider input. Only the
 * parser can establish provider timing provenance (including explicit segments:[]).
 * Empty recognition is not a claim that the source audio was silent. */
export function audioSubtitleArtifacts(document: {
  cues?: Parameters<typeof audioSubtitles>[0];
  text?: unknown;
  timing_source?: unknown;
}): { srt: string; vtt: string } | undefined {
  const cues = document.cues;
  if (!Array.isArray(cues)) return undefined;
  if (!cues.length && !(document.timing_source === "provider_segments_rounded_to_millisecond"
    && typeof document.text === "string" && !document.text.trim())) return undefined;
  // The existing serializer yields an actual zero-byte SRT and WEBVTT header for
  // zero cues; do not introduce placeholder text, synthetic times or a new status.
  return { srt: audioSubtitles(cues, false), vtt: audioSubtitles(cues, true) };
}
