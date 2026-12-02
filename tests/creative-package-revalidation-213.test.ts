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

// HTTP and selector regressions use real sources, fonts, rendering and PostgreSQL.
import { selectEditablePackage } from "../src/creative-package-editable.js";
import { createPackageOperation, createPackagePreviewReuse, type PackagePreviewReuse } from "../src/creative-package-operation.js";

async function selection(f: Fixture, reuse: PackagePreviewReuse, pOverride?: any) {
  return s.db.tx(async tx => {
    const p = pOverride ?? (await tx.query("SELECT * FROM creative_projects WHERE id=$1 AND project_id=$2", [f.original.id, f.sourceId])).rows[0];
    return selectEditablePackage(tx, s.storage, s.db, f.sourceId, p, { previews: { reuse, scope: {
      actor: f.user.id, tenant: f.tenant, project: f.sourceId, creative: p.id, version: p.version,
    } } });
  }, f.tenant, false, f.user.id);
}

for (const kind of ["vector", "presentation"] as const) test(kind + ": one request generates previews once and still rereads every real resource", async () => {
  const f = await fixture(kind), reuse = createPackagePreviewReuse({ actor: f.user.id, tenant: f.tenant, project: f.sourceId, creative: f.original.id, version: 1 });
  let generations = 0, reads = 0;
  const observed: PackagePreviewReuse = { clear: () => reuse.clear(), take: (scope, identity, generate, operation) =>
    reuse.take(scope, identity, async () => { generations++; return generate(); }, operation) };
  const get = s.storage.get.bind(s.storage);
  s.storage.get = async key => { reads++; return get(key); };
  try {
    const first = await selection(f, observed), firstReads = reads;
    assert.equal(generations, 1); assert.ok(firstReads >= 2);
    const second = await selection(f, observed);
    assert.equal(generations, 1, "Postcheck must reuse PNGs without another editable render");
    assert.ok(reads >= firstReads * 2, "Postcheck must reread the actual source bytes");
    assert.deepEqual(second.manifest, first.manifest);
    const pages = second.files.filter(p => p.path.startsWith("previews/"));
    assert.equal(pages.length, kind === "vector" ? 1 : 2);
    for (const p of pages) { assert.equal(hash(p.content!), p.sha256); assert.ok(PNG.sync.read(p.content!).width > 0); }
  } finally { s.storage.get = get; reuse.clear(); }
});

test("the same saved version cannot reuse previews after its input or renderer profile changes", async () => {
  const f = await fixture("vector"), p = (await s.db.control.query("SELECT * FROM creative_projects WHERE id=$1", [f.original.id])).rows[0];
  for (const change of ["input", "profile"] as const) {
    const reuse = createPackagePreviewReuse({ actor: f.user.id, tenant: f.tenant, project: f.sourceId, creative: f.original.id, version: 1 });
    await selection(f, reuse);
    const changed = structuredClone(p);
    if (change === "input") changed.body.input.scene.layers[0].text = "Changed at the same version";
    else changed.body.renderer_profile.font_sha256 = "0".repeat(64);
    await assert.rejects(selection(f, reuse, changed), (e: any) => e.code === (change === "input" ? "VERSION_CONFLICT" : "PACKAGE_RENDERER_UNSUPPORTED"));
    reuse.clear();
  }
});

test("a quarantined source or brand is revalidated before a prepared preview can be reused", async () => {
  for (const kind of ["source", "brand"] as const) {
    const f = await fixture("vector", kind === "brand"), reuse = createPackagePreviewReuse({ actor: f.user.id, tenant: f.tenant, project: f.sourceId, creative: f.original.id, version: 1 });
    await selection(f, reuse);
    if (kind === "source") await s.db.control.query("UPDATE assets SET state='quarantined' WHERE id=$1", [f.product.id]);
    else await s.db.control.query("UPDATE brand_profiles SET content_state='quarantined' WHERE id=$1", [f.sourceBrand.id]);
    await assert.rejects(selection(f, reuse), (e: any) => e.code === (kind === "source" ? "NOT_FOUND" : "BRAND_SOURCE_UNAVAILABLE") && e.status === (kind === "source" ? 404 : 409));
    reuse.clear();
  }
});

test("source withdrawal while the archive reads its file denies the final HTTP response and success audit", async () => {
  const f = await fixture("vector"), before = await counts(f.tenant), original = s.storage.stream.bind(s.storage);
  let withdrawn = false;
  s.storage.stream = async key => {
    const stream = await original(key);
    if (!withdrawn) { withdrawn = true; await s.db.control.query("UPDATE assets SET state='quarantined' WHERE id=$1", [f.product.id]); }
    return stream;
  };
  try {
    const r = await call(f.user, "GET", f.base + "/creative-project-packages/" + f.original.id + "?expected_version=1");
    assert.ok(withdrawn); assert.equal(r.status, 404, JSON.stringify(r.data));
    assert.deepEqual(await counts(f.tenant), before);
    const n = (await s.db.control.query("SELECT count(*)::int AS n FROM audit_log WHERE action='creative.package.export' AND target=$1 AND outcome='succeeded'", [f.original.id])).rows[0].n;
    assert.equal(n, 0);
  } finally { s.storage.stream = original; }
});

test("cancellation before selection performs no source read or preview generation", async () => {
  const f = await fixture("vector"), p = (await s.db.control.query("SELECT * FROM creative_projects WHERE id=$1", [f.original.id])).rows[0], controller = new AbortController();
  controller.abort(); const operation = createPackageOperation(controller.signal);
  const get = s.storage.get.bind(s.storage); let reads = 0;
  s.storage.get = async key => { reads++; return get(key); };
  try {
    await assert.rejects(s.db.tx(tx => selectEditablePackage(tx, s.storage, s.db, f.sourceId, p, { operation }), f.tenant, false, f.user.id), (e: any) => e.code === "CREATIVE_PACKAGE_INTERRUPTED" && e.status === 499);
    assert.equal(reads, 0);
  } finally { s.storage.get = get; }
});

test("the unchanged 180s signal abort during real archive streaming returns504 without a success audit or charge", async t => {
  const f = await fixture("vector"), before = await counts(f.tenant), deadline = new AbortController();
  const nativeTimeout = AbortSignal.timeout.bind(AbortSignal), stream = s.storage.stream.bind(s.storage);
  t.mock.method(AbortSignal, "timeout", (ms: number) => ms === 180000 ? deadline.signal : nativeTimeout(ms));
  let streamed = false;
  s.storage.stream = async key => { const input = await stream(key); streamed = true; deadline.abort(new DOMException("Budget expired", "TimeoutError")); return input; };
  try {
    const r = await call(f.user, "GET", f.base + "/creative-project-packages/" + f.original.id + "?expected_version=1");
    assert.ok(streamed); assert.equal(r.status, 504, JSON.stringify(r.data));
    assert.equal(r.data.error.code, "CREATIVE_PACKAGE_TIMEOUT");
    assert.deepEqual(await counts(f.tenant), before);
    const n = (await s.db.control.query("SELECT count(*)::int AS n FROM audit_log WHERE action='creative.package.export' AND target=$1 AND outcome='succeeded'", [f.original.id])).rows[0].n;
    assert.equal(n, 0);
  } finally { s.storage.stream = stream; }
});
