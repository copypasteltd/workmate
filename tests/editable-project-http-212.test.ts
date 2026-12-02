// Direct authenticated HTTP/file regression only. No template-ready, model, Worker or native Codex qualification.
// Original full portable package suite stays unchanged and its failures remain OPEN.
import { withUnadmittedToolRetry } from "./task-tool-protocol-199.js";
import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { createCanvas } from "@napi-rs/canvas";
import { unzipSync, zipSync } from "fflate";
import { PNG } from "pngjs";
import { PDFDocument } from "pdf-lib";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { historyLogin, type HistoryClient } from "./admin-history-fixture.js";
import { loadConfig } from "../src/config.js";
import { buildApp } from "../src/server.js";
import { saveAsset } from "../src/storage.js";
import { canonical, hash } from "../src/lib.js";
import { vectorInput, slidesInput, editableDesignSchema } from "../src/editable-design-model.js";
import { readDesignSource, readDesignChart } from "../src/editable-design-tools.js";
import { Worker } from "../src/worker.js";
import { ErasureService } from "../src/erasure.js";
import { CodexRuntimeAdapter, type RuntimeContext, type RuntimeResult } from "../src/runtime.js";

let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>, s: Awaited<ReturnType<typeof buildApp>>;
before(async () => { isolated = await isolatedTestEnvironment(); s = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", DEMO_MODE: "true", WORKER_ENABLED: "false", DEV_MAILBOX: "true" }), { worker: false }); });
after(async () => { try { await s?.app.close(); } finally { await isolated?.cleanup(); } });
async function call(c: HistoryClient | null, method: string, url: string, body?: unknown, key = randomUUID()) {
  const raw = await s.app.inject({ method: method as any, url, headers: { origin: s.db.config.WEB_ORIGIN,
    ...(c ? { cookie: c.cookie, "x-csrf-token": c.csrf, ...(c.tenant ? { "x-tenant-id": c.tenant } : {}) } : {}), "idempotency-key": key,
    ...(body === undefined ? {} : { "content-type": "application/json" }) }, ...(body === undefined ? {} : { payload: JSON.stringify(body) }) });
  let data: any = null; try { data = raw.json(); } catch {} return { status: raw.statusCode, data, raw };
}
function ok(r: Awaited<ReturnType<typeof call>>) { assert.ok(r.status >= 200 && r.status < 300, `${r.status} ${JSON.stringify(r.data)}`); return r.data; }
const pixels = (color: string) => { const c = createCanvas(32, 32), g = c.getContext("2d"); g.fillStyle = color; g.fillRect(0, 0, 32, 32); return c.toBuffer("image/png"); };
const counts = async (tenant: string) => (await s.db.control.query(`SELECT (SELECT count(*)::int FROM creative_projects WHERE tenant_id=$1) AS projects,
  (SELECT count(*)::int FROM assets WHERE tenant_id=$1) AS assets,(SELECT count(*)::int FROM ledger WHERE tenant_id=$1) AS ledger,
  (SELECT count(*)::int FROM current_ai_provider_requests WHERE tenant_id=$1) AS model_calls`, [tenant])).rows[0];

async function fixture(kind: "vector" | "presentation" = "presentation", branded = false) {
  const user = await historyLogin(s), w = ok(await call(user, "POST", "/v1/tenants", { name: "Editable studio", project_name: "Original work" }));
  user.tenant = w.tenant.id; const tenant = w.tenant.id as string, sourceId = w.project.id as string,
    targetId = ok(await call(user, "POST", `/v1/tenants/${tenant}/projects`, { name: "Destination work" })).id as string,
    base = `/v1/tenants/${tenant}/projects/${sourceId}`, target = `/v1/tenants/${tenant}/projects/${targetId}`;
  const asset = (project: string, name: string, bytes: Buffer, mime = "image/png", metadata = {}, privateOwner?: string) => s.db.tx(tx => saveAsset(tx, s.storage,
    { tenant, project, user: user.id, name, bytes, mime, metadata, ...(privateOwner ? { privateOwner } : {}) }), tenant, false, user.id);
  const product = await asset(sourceId, "Product.png", pixels("#bcc8d0")), originalLogo = await asset(sourceId, "Original Logo.png", pixels("#15171a")),
    targetLogo = await asset(targetId, "Destination Logo.png", pixels("#2352df"));
  const scope = (campaign: string) => JSON.stringify({ campaign, currency: "HKD", account_id: "source-account", attribution_definition: "7d click", conversion_definition: "Purchase", date_from: "2026-10-01", date_to: "2026-10-02" });
  const rows = [{ id: randomUUID(), metric_id: "spend", label: "Launch", value: "123.450000000001", unit: "HKD", null_reason: null, scope: scope("Launch") },
    { id: randomUUID(), metric_id: "spend", label: "Retargeting", value: null, unit: "HKD", null_reason: "No imported value", scope: scope("Retargeting") }];
  const evidence = await asset(sourceId, "Chart snapshot.json", Buffer.from(JSON.stringify({ schema: "copypaste-imported-design-evidence-1", provenance: "user_attested_import", rows })), "application/json", { design_evidence_provenance: "user_attested_import" });
  const brandDefinition = (destination: boolean) => ({ schema_version: 2, name: destination ? "Destination brand" : "Original brand", colors: destination ? ["#e7eefc", "#2352df", "#15171a"] : ["#f6f6f4", "#15171a"], tone: "Clear and useful",
    font_bindings: [{ key: destination ? "display" : "body", label: "Noto Sans TC", source: { builtin: "noto-sans-tc" }, rights: { source: "Noto project", license: "SIL Open Font License 1.1", channels: ["web"], valid_until: null } }],
    facts: [], logos: [{ key: destination ? "identity" : "mark", asset_id: destination ? targetLogo.id : originalLogo.id, version: 1, usage: "Campaign Logo", min_width: 64, clear_space: 16 }], locales: ["en-HK"], channels: ["web"] });
  const sourceBrand = branded ? ok(await call(user, "POST", base + "/brand/definitions", brandDefinition(false))) : null,
    targetBrand = branded ? ok(await call(user, "POST", target + "/brand/definitions", brandDefinition(true))) : null;
  const scene = { width: 800, height: 600, background: "#f6f6f4", layers: [
    { kind: "text", id: "headline", x: 24, y: 24, w: 560, h: 80, text: "A new chapter.", font_size: 32, weight: 700, color: "#15171a" },
    { kind: "image", id: "product", x: 24, y: 150, w: 250, h: 240, asset_version_id: product.version.id, sha256: product.version.sha256, alt: "Actual product pixels" },
    { kind: "chart", id: "chart", x: 320, y: 150, w: 450, h: 300, source_version_id: evidence.version.id, sha256: evidence.version.sha256, title: "Campaign spend", evidence_ids: rows.map(r => r.id), color: "#2352df" },
    ...(branded ? [{ kind: "image", id: "logo", x: 670, y: 24, w: 96, h: 96, asset_version_id: originalLogo.version.id, sha256: originalLogo.version.sha256, alt: "Original brand Logo" }] : []),
  ] };
  const common = { title: "Campaign review", locale: "en-HK", ...(branded ? { brand: { id: sourceBrand.id, version: 1, channel: "web", locale: "en-HK" } } : {}) },
    input = kind === "vector" ? vectorInput.parse({ ...common, purpose: "Campaign vector", scene }) : slidesInput.parse({ ...common, audience: "Marketing team", decision: "Review campaign", slides: [{ id: "opening", title: "Launch", notes: "Original speaker notes", scene }, { id: "next", title: "Next steps", notes: "Keep both pages", scene: structuredClone(scene) }] });
  const source = await asset(sourceId, kind + ".source.json", Buffer.from(JSON.stringify({ schema: editableDesignSchema, kind, input, input_sha256: hash(canonical(input)), data_mode: "simulated" })), "application/json", { editable_design_schema: editableDesignSchema, design_kind: kind, data_mode: "simulated" });
  const createBody = { name: "Original editable " + kind, source_version_id: source.version.id, sha256: source.version.sha256, confirm_project_sharing: true };
  const key = randomUUID(), original = ok(await call(user, "POST", base + "/editable-projects", createBody, key));
  const archive = async (id = original.id, version = 1, projectBase = base) => { const r = await call(user, "GET", `${projectBase}/creative-project-packages/${id}?expected_version=${version}`); assert.equal(r.status, 200, JSON.stringify(r.data)); return r.raw.rawPayload; };
  const prepare = async (sourceBytes?: Buffer) => {
    const bytes = sourceBytes ?? await archive();
    const upload = await asset(targetId, kind + ".zip", bytes, "application/zip"), selection = { asset_id: upload.id, version: 1, sha256: upload.version.sha256 },
      preview = ok(await call(user, "POST", target + "/creative-project-packages/preview", selection));
    const body: any = { ...selection, name: "Restored " + kind, preview_hash: preview.preview_hash, confirm_project_sharing: true, confirm_media_rights: true, confirm_imported_evidence: true };
    if (branded) { const brand_target = { binding: { id: targetBrand.id, version: 1, channel: "web", locale: "en-HK" }, fonts: [{ source_key: "body", target_key: "display" }], facts: [], logos: [{ source_key: "mark", target_key: "identity" }], colors: [{ from: "#f6f6f4", to: "#e7eefc" }] };
      const review = ok(await call(user, "POST", target + "/creative-project-packages/brand-preview", { ...selection, brand_target }));
      Object.assign(body, { brand_target, brand_review_hash: review.review_hash, confirm_brand_review: true }); }
    return { upload, selection, preview, body };
  };
  return { user, tenant, sourceId, targetId, base, target, asset, product, evidence, rows, input, source, original, createBody, key, archive, prepare, sourceBrand, targetBrand, targetLogo };
}
type Fixture = Awaited<ReturnType<typeof fixture>>;
async function detail(f: Fixture, id = f.original.id, base = f.base, version?: number) { return ok(await call(f.user, "GET", `${base}/editable-projects/${id}${version ? "?version=" + version : ""}`)); }
async function download(f: Fixture, file: any, base = f.base) { const r = await call(f.user, "GET", `${base}/assets/${file.asset_id}/download`); assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(hash(r.raw.rawPayload), file.sha256); return r.raw.rawPayload; }

for (const kind of ["vector", "presentation"] as const) test(`${kind}: real fixed source creates a shared workspace, version history and actual editable image/chart deliverables`, async () => {
  const f = await fixture(kind), before = await counts(f.tenant);
  assert.deepEqual(ok(await call(f.user, "POST", f.base + "/editable-projects", f.createBody, f.key)), f.original);
  assert.equal(ok(await call(f.user, "GET", f.base + "/editable-projects/requests/" + f.key + "?operation=create")).result.id, f.original.id);
  assert.ok(ok(await call(f.user, "GET", f.base + "/editable-projects/sources")).items.some((v: any) => v.source_version_id === f.source.version.id));
  const p = await detail(f), input = structuredClone(p.input), scene = kind === "vector" ? input.scene : input.slides[0].scene;
  scene.layers[0].text = "Revised and ready."; if (kind === "presentation") { input.slides.reverse(); input.slides[0].notes = "Edited notes"; }
  const update = { name: "Edited campaign", expected_version: 1, input }, updateKey = randomUUID(), saved = ok(await call(f.user, "PUT", `${f.base}/editable-projects/${p.id}`, update, updateKey)); assert.equal(saved.version, 2);
  assert.deepEqual(ok(await call(f.user, "PUT", `${f.base}/editable-projects/${p.id}`, update, updateKey)), saved);
  assert.equal((await call(f.user, "PUT", `${f.base}/editable-projects/${p.id}`, update)).status, 409);
  assert.deepEqual((await detail(f, p.id, f.base, 1)).input, f.input); assert.deepEqual((await detail(f)).input, input);
  for (const version of [1, 2]) { const preview = ok(await call(f.user, "GET", `${f.base}/editable-projects/${p.id}/preview?version=${version}&page=1`));
    assert.equal(hash(Buffer.from(preview.base64, "base64")), preview.sha256); const image = PNG.sync.read(Buffer.from(preview.base64, "base64")); assert.equal(image.width, 800); }
  const renderKey = randomUUID(), rendered = ok(await call(f.user, "POST", `${f.base}/editable-projects/${p.id}/render`, { expected_version: 2 }, renderKey));
  assert.deepEqual(ok(await call(f.user, "POST", `${f.base}/editable-projects/${p.id}/render`, { expected_version: 2 }, renderKey)), rendered);
  assert.equal(rendered.data_provenance, "user_attested_import");
  const file = (suffix: string) => { const file = rendered.files.find((v: any) => v.name.endsWith(suffix)); assert.ok(file, suffix); return file; };
  const png = PNG.sync.read(await download(f, file(".png"))); assert.deepEqual([...png.data.subarray((200 * png.width + 100) * 4, (200 * png.width + 100) * 4 + 4)], [188, 200, 208, 255]);
  assert.equal((await PDFDocument.load(await download(f, file("review.pdf")))).getPageCount(), kind === "vector" ? 1 : 2);
  assert.match((await download(f, file("evidence.csv"))).toString(), /123\.450000000001/);
  if (kind === "presentation") { const parts = unzipSync(await download(f, file("presentation.pptx"))); assert.ok(parts["ppt/slides/slide2.xml"]); assert.match(Buffer.from(parts["ppt/notesSlides/notesSlide1.xml"]).toString(), /Edited notes/); }
  const zipped = unzipSync(await download(f, file("editable-design.zip"))); assert.ok(zipped["manifest.json"]); assert.ok(zipped["fonts/CopyPasteSansTC-Regular.ttf"]);
  const after = await counts(f.tenant); assert.equal(after.projects, before.projects); assert.equal(after.ledger, before.ledger); assert.equal(after.model_calls, before.model_calls);
});
