// Real pinned-font production renderer regression; no database, provider or native Codex.
// Bounded deterministic invariant checks, not whole-Unicode or professional layout acceptance.
import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { GlobalFonts, createCanvas, type FontKey } from "@napi-rs/canvas";
import { PNG } from "pngjs";
import { vectorInput, type DesignLayer } from "../src/editable-design-model.js";
import { renderEditableDesign, editableFontFiles } from "../src/editable-design-render.js";
import { Problem } from "../src/lib.js";

type TextLayer = Extract<DesignLayer, { kind: "text" }>;
const weights = [400, 700] as const;
const aligns = ["left", "center", "right"] as const;
const faces = [
  [400, "CopyPasteSansTC-Regular.ttf", "f12f41d51287b45b636d9b1232e50c1ee03118c1ab65d713f8fe3468e88bf391"],
  [700, "CopyPasteSansTC-Bold.ttf", "a06b8d91e4211d2a8ed90e70a50425ed3423f154fb691d08451f422b5a80feb1"],
] as const;
const backend = fileURLToPath(new URL("../", import.meta.url));
const resources = () => ({ images: new Map<string, Buffer>(), charts: new Map() });
function input(text: string, opts: Partial<TextLayer> = {}) {
  return vectorInput.parse({ title: "212 bounded wrap regression", locale: "zh-HK",
    purpose: "Direct production renderer regression, no DB/API/provider",
    scene: { width: 256, height: 256, background: "#FFFFFF", layers: [
      { kind: "text", id: "probe", x: 16, y: 16, w: 20, h: 224,
        text, font_size: 40, weight: 400, color: "#000000", align: "left", line_height: 1.4, ...opts },
    ] },
  });
}
const layer = (v: ReturnType<typeof input>) => v.scene.layers[0] as TextLayer;
function nextDown(n: number) {
  assert.ok(n > 1 && Number.isFinite(n));
  const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, n);
  b.setBigUint64(0, b.getBigUint64(0) - 1n); return b.getFloat64(0);
}
function isProblem(code: string, message?: string) {
  return (e: unknown) => e instanceof Problem && e.status === 422 && e.code === code &&
    (message === undefined || e.message === message);
}
const wideError = isProblem("DESIGN_LAYOUT_INVALID", "Text probe contains a glyph wider than its box");
async function fixture(body: (f: { dir: string; measure: (s: string, weight?: 400 | 700, size?: number) => number }) => Promise<void>) {
  // Nothing in OS temp; only this UUID-owned .data subtree is ever removed.
  const dir = path.join(backend, ".data", "editable-font-wrap-212-" + randomUUID());
  await mkdir(dir, { recursive: true });
  const keys: FontKey[] = [];
  const names = new Map<400 | 700, string>();
  try {
    for (const [weight, file, sha] of faces) {
      const bytes = await readFile(path.join(backend, "assets/fonts/copypaste-sans-tc", file));
      assert.equal(createHash("sha256").update(bytes).digest("hex"), sha);
      const family = "Prepared212_" + randomUUID().replaceAll("-", "") + "_" + weight;
      const key = GlobalFonts.register(bytes, family); assert.ok(key);
      keys.push(key); names.set(weight, family);
    }
    const context = createCanvas(1, 1).getContext("2d");
    const measure = (s: string, weight: 400 | 700 = 400, size = 40) => {
      assert.ok(GlobalFonts.has(names.get(weight)!), "The independent pinned-font oracle must not silently fall back");
      context.font = weight + " " + size + 'px "' + names.get(weight) + '"';
      return context.measureText(s).width;
    };
    await body({ dir, measure });
  } finally {
    try { GlobalFonts.removeBatch(keys); } finally { await rm(dir, { recursive: true, force: true }); }
  }
}
function decodeXml(s: string) {
  return s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'").replace(/&amp;/g, "&");
}
async function rendered(v: ReturnType<typeof input>, f: { dir: string; measure: (s: string, weight?: 400 | 700, size?: number) => number }) {
  // No fake context, copied wrap, helper export, or alternate renderer.
  const result = await renderEditableDesign("vector", v, resources(), "simulated");
  const files = new Map(result.files.map(x => [x.name, x.bytes]));
  const svg = files.get("brand-vector.svg")!.toString("utf8");
  const png = files.get("brand-vector.png")!;
  assert.match(svg, /<text\b/);
  assert.doesNotMatch(files.get("brand-vector.outlined.svg")!.toString(), /<text\b/);
  const text = svg.match(/<text\b[^>]*data-layer-id="probe"[^>]*>([\s\S]*?)<\/text>/);
  assert.ok(text);
  const lines = [...text[1].matchAll(/<tspan\b[^>]*>([^<]*)<\/tspan>/g)].map(m => decodeXml(m[1]));
  assert.ok(lines.length > 0);
  const l = layer(v);
  for (const line of lines) assert.ok(f.measure(line, l.weight, l.font_size) <= l.w,
    JSON.stringify({ line, width: f.measure(line, l.weight, l.font_size), limit: l.w }));
  assert.equal(lines.join(""), l.text.replace(/\r\n?/g, "\n").replaceAll("\n", ""));
  assert.deepEqual([PNG.sync.read(png).width, PNG.sync.read(png).height], [256, 256]);
  for (const [weight, , sha] of faces) assert.ok(GlobalFonts.has("CPEditable_" + sha + "_" + weight), "Pinned production face survives a completed render");
  const stem = randomUUID();
  await writeFile(path.join(f.dir, stem + ".input.json"), JSON.stringify(v), { flag: "wx" });
  await writeFile(path.join(f.dir, stem + ".svg"), svg, { flag: "wx" });
  await writeFile(path.join(f.dir, stem + ".png"), png, { flag: "wx" });
  return { result, svg, lines };
}

test("212-1 single over-wide grapheme remains a 422 layout error, both pinned weights", { concurrency: false }, async () => {
  await fixture(async f => { for (const weight of weights) {
    assert.ok(f.measure("中", weight) > 20);
    await assert.rejects(renderEditableDesign("vector", input("中", { weight }), resources(), "simulated"), wideError);
  } });
});

test("212-2 prefix then over-wide grapheme must reject before any delivery result", { concurrency: false }, async () => {
  await fixture(async f => { for (const weight of weights) for (const prefix of ["i", "ii"]) {
    assert.ok(f.measure("i", weight) <= 20 && f.measure("中", weight) > 20);
    await assert.rejects(renderEditableDesign("vector", input(prefix + "中", { weight, h: 224 }), resources(), "simulated"), wideError);
  } });
});

test("212-3 exact glyph boundary fits; one representable double below rejects without tolerance", { concurrency: false }, async () => {
  await fixture(async f => { for (const weight of weights) {
    const w = f.measure("中", weight); assert.ok(w >= 1 && w < 224);
    for (const text of ["中", "i中"]) {
      const ok = await rendered(input(text, { w, weight }), f);
      assert.deepEqual(ok.lines, text === "中" ? ["中"] : ["i", "中"]);
      await assert.rejects(renderEditableDesign("vector", input(text, { w: nextDown(w), weight }), resources(), "simulated"), wideError);
    }
  } });
});

test("212-4 fitting ASCII+CJK preserve editable text, complete copy, pinned faces and native PNG", { concurrency: false }, async () => {
  await fixture(async f => { for (const weight of weights) for (const align of aligns) {
    const text = "i中W文", w = f.measure(text, weight);
    const r = await rendered(input(text, { w, weight, align }), f);
    assert.deepEqual(r.lines, [text]);
    assert.match(r.svg, new RegExp('text-anchor="' + ({ left: "start", center: "middle", right: "end" }[align]) + '"'));
    assert.deepEqual(r.result.font.static_faces.map(x => [x.weight, x.sha256]), faces.map(x => [x[0], x[2]]));
  } });
});

test("212-5 CRLF/CR normalization, leading/interior/trailing empty paragraphs and alignment remain intact", { concurrency: false }, async () => {
  await fixture(async f => { for (const align of aligns) {
    const r = await rendered(input("\r\ni\r\n\r中\n", { w: 180, h: 224, font_size: 12, align }), f);
    assert.deepEqual(r.lines, ["", "i", "", "中", ""]);
  }
  // Whole empty text is outside the public schema; empty paragraphs are not.
  assert.throws(() => input(""));
  });
});

test("212-6 grapheme clusters only when the shipped font admits them; unsupported emoji never forced", { concurrency: false }, async t => {
  await fixture(async f => {
    // The pinned cmap includes this existing positive domain: do not let the
    // complex-grapheme invariant pass vacuously if every candidate is rejected.
    await editableFontFiles(["e\u0301"]);
    let admitted = 0;
    for (const cluster of ["e\u0301", "中\uFE00", "\u263A\uFE0F", "👩‍💻"]) {
      assert.equal([...new Intl.Segmenter("zh-HK", { granularity: "grapheme" }).segment(cluster)].length, 1);
      try { await editableFontFiles([cluster]); }
      catch (e) { if (isProblem("VIDEO_GLYPH_MISSING")(e)) { t.diagnostic("Outside shipped-font domain: " + JSON.stringify(cluster)); continue; } throw e; }
      admitted++;
      for (const weight of weights) {
        const w = Math.max(1, f.measure(cluster, weight));
        const r = await rendered(input("i" + cluster, { w, weight }), f);
        assert.ok(r.lines.includes(cluster)); // no codepoint split inside an admitted cluster
        if (w > 1) await assert.rejects(renderEditableDesign("vector", input("i" + cluster, { w: nextDown(w), weight }), resources(), "simulated"), wideError);
      }
    }
    assert.ok(admitted > 0, "Pinned supported combining grapheme must have real positive coverage");
    t.diagnostic("Admitted complex-grapheme count=" + admitted + "; unsupported font-domain inputs were explicitly rejected.");
  });
});

test("212-7 unsupported glyph stays explicit VIDEO_GLYPH_MISSING; vertical overflow keeps original details", { concurrency: false }, async () => {
  await fixture(async () => {
    await assert.rejects(renderEditableDesign("vector", input("\u{10FFFF}", { w: 180 }), resources(), "simulated"), isProblem("VIDEO_GLYPH_MISSING"));
    await assert.rejects(renderEditableDesign("vector", input("i\ni", { w: 180, h: 60 }), resources(), "simulated"), (e: unknown) => {
      assert.ok(e instanceof Problem); assert.equal(e.status, 422); assert.equal(e.code, "DESIGN_TEXT_OVERFLOW");
      assert.equal(e.message, "Enlarge this text box, reduce copy or split the slide; text is never silently cut off");
      assert.deepEqual(e.details, { layer_id: "probe", required_height: 110, available_height: 60 }); return true;
    });
  });
});

test("212-8 finite domain invariant: schema-valid min-width and fixed-font subsets never return an oversized tspan", { concurrency: false }, async () => {
  await fixture(async f => {
    // Finite deterministic enumeration, not a claim of whole-Unicode fuzzing. No fast-check dependency.
    for (const weight of weights) for (const text of ["i", "中", "i中", "中i"]) for (const w of [1, 20, 80]) {
      const v = input(text, { weight, w }); // validates the real public min w=1, min font_size unchanged
      const containsWide = [...new Intl.Segmenter("zh-HK", { granularity: "grapheme" }).segment(text)]
        .some(p => f.measure(p.segment, weight) > w);
      if (containsWide) await assert.rejects(renderEditableDesign("vector", v, resources(), "simulated"), wideError);
      else await rendered(v, f); // measures emitted production tspans, does not duplicate the wrapping algorithm
    }
  });
});

test("212-9 production rendering retains another pinned-face consumer and bounds stable aliases across calls", { concurrency: false }, async () => {
  await fixture(async f => {
    const sentinel = weights.map(weight => [weight, f.measure("i中W文", weight), f.measure("e\u0301", weight)] as const);
    await rendered(input("i中W文", { w: 220 }), f);
    const stable = faces.map(([weight, , sha]) => "CPEditable_" + sha + "_" + weight).sort();
    const registered = () => GlobalFonts.families.map(x => x.family).filter(x => x.startsWith("CPEditable_")).sort();
    assert.deepEqual(registered(), stable);
    for (let i = 0; i < 3; i++) {
      await Promise.all(weights.map(weight => rendered(input("i中W文", { w: 220, weight }), f)));
      for (const [weight, mixed, combining] of sentinel) {
        assert.equal(f.measure("i中W文", weight), mixed);
        assert.equal(f.measure("e\u0301", weight), combining);
      }
      assert.deepEqual(registered(), stable, "Repeated calls keep exactly two fixed production aliases");
    }
    // These are concurrent async calls, not a claim that synchronous native draw blocks overlap.
  });
});
