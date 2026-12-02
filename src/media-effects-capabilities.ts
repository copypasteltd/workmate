import { Problem } from "./lib.js";

export type EffectsEncoderHelp = { filters: string; encoders: string; scale: string; xfade: string; image2: string };
// A successful -h exit alone is not evidence: FFmpeg can print "Unknown filter"
// with exit0. Inspect fixed capability names; never forward arbitrary user text.
export function assertEffectsEncoderHelp(help: EffectsEncoderHelp) {
  const requiredFilters = ["trim", "setpts", "fps", "scale", "pad", "setsar", "format", "settb", "xfade", "fade", "concat", "overlay", "colorkey", "color", "hqdn3d", "unsharp", "eq", "select"];
  const missing = requiredFilters.filter(name => !new RegExp("^[ .A-Z|]{3,}\\s+" + name + "\\s", "m").test(help.filters));
  if (!/^\s*V[A-Z.]{5}\s+libx264\s/m.test(help.encoders)) missing.push("encoder.libx264");
  for (const option of ["force_original_aspect_ratio", "force_divisible_by"]) if (!new RegExp("\\b" + option + "\\b").test(help.scale)) missing.push("scale." + option);
  for (const transition of ["fade", "slideleft", "wiperight"]) if (!new RegExp("^\\s*" + transition + "\\s", "m").test(help.xfade)) missing.push("xfade." + transition);
  if (!/^\s*-?loop\s/m.test(help.image2)) missing.push("image2.loop");
  if (missing.length) throw new Problem(503, "EFFECT_ENCODER_CAPABILITY_UNAVAILABLE", "The configured native encoder cannot execute the reviewed effects; select a capable encoder and review again", { missing });
}
