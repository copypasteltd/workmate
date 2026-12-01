/** Finite OpenAI transcription wire mapping, not a dialect-quality claim.
 * Preserve the original locale in the frozen capability, plan and receipt. */
export function audioWireLanguage(locale: unknown): "en" | "zh" {
  switch (locale) {
    case "en": return "en";
    case "zh-HK":
    case "yue-HK": return "zh";
    default: throw new TypeError("Unsupported audio transcription locale");
  }
}
