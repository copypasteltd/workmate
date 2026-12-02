import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, after, test } from "node:test";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { canonical, hash } from "../src/lib.js";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { overviewAdmin } from "./admin-overview-fixture-160-v2.js";
import { historyCall, historyOk, type System } from "./admin-history-fixture.js";

// Explicit synthetic publication facts in a native disposable DB. No provider,
// Codex executable, validation request or real production qualification is run.
let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>, s: System;
let admin: Awaited<ReturnType<typeof overviewAdmin>>, reader: Awaited<ReturnType<typeof overviewAdmin>>;
const a = "https://gateway-a.example.invalid/v1", b = "https://gateway-b.example.invalid/v1";
const ids: Record<string, { capability: string; publication: string; release: string; body: any }> = {};
const base = "/v1/admin/operational-readiness";
function configuration(gateway: string) {
  return loadConfig({ ...isolated.env, NODE_ENV: "test", DEMO_MODE: "false", DEV_MAILBOX: "true", WORKER_ENABLED: "false",
    AI_BASE_URL: gateway, AI_ALLOWED_HOSTS: "gateway-a.example.invalid,gateway-b.example.invalid", AI_API_KEY: "synthetic-readiness-only-no-provider",
    AI_MODEL: "synthetic-text", AI_VERIFIED: "true", AI_INPUT_HKD_MICROS_PER_MILLION: "100", AI_OUTPUT_HKD_MICROS_PER_MILLION: "200",
    AI_IMAGE_MODEL: "synthetic-image", AI_IMAGE_VERIFIED: "true", AI_IMAGE_HKD_MICROS_PER_IMAGE: "1000" });
}
before(async () => {
  isolated = await isolatedTestEnvironment();
  s = await buildApp(configuration(a), { worker: false });
  admin = await overviewAdmin(s, ["admin.catalog.read"]);
  reader = await overviewAdmin(s, ["admin.overview.read"]);
  for (const profile of ["internal-text-v1", "internal-image2-v1"]) {
    const capability = s.catalog.capabilityVersions.get(profile)!;
    assert.equal(capability.ready, true);
    assert.equal(capability.body.gateway_fingerprint, hash(a));
    await s.db.tx(async tx => {
      const definition = { profile_key: profile, kernel: "codex", gateway_policy: "company_internal_only", model_alias: capability.body.model_alias, reason: "Explicit synthetic readiness fixture, not verified provider evidence" };
      const release = (await tx.query("INSERT INTO capability_releases(profile_key,data_mode,version,definition,definition_hash,runtime_profile_id,gateway_fingerprint,created_by,reason) VALUES($1,'configured_services',1,$2,$3,$4,$5,$6,$7) RETURNING id", [profile, definition, hash(canonical(definition)), s.catalog.runtimeProfile.id, hash(a), admin.id, definition.reason])).rows[0];
      const validation = (await tx.query("INSERT INTO capability_validations(release_id,principal_id,session_id,idempotency_hash,payload_hash,execution_nonce,state,capability_version_id,result,finished_at,expires_at) VALUES($1,$2,$3,$4,$5,$6,'passed',$7,$8,now(),now()+interval '1 hour') RETURNING id", [release.id, admin.id, randomUUID(), randomUUID(), hash("synthetic validation"), randomUUID(), capability.id, { synthetic_fixture: true, no_provider_called: true }])).rows[0];
      const operation = (await tx.query("INSERT INTO admin_operations(principal_id,action,payload_hash,payload,idempotency_key,state) VALUES($1,'fixture.readiness.publication',$2,$3,$4,'succeeded') RETURNING id", [admin.id, hash("synthetic operation"), { synthetic_fixture: true }, randomUUID()])).rows[0];
      const publication = (await tx.query("INSERT INTO capability_publications(profile_key,data_mode,release_id,validation_id,operation_id,actor_id) VALUES($1,'configured_services',$2,$3,$4,$5) RETURNING id", [profile, release.id, validation.id, operation.id, admin.id])).rows[0];
      await tx.query("INSERT INTO capability_heads(profile_key,data_mode,publication_id,revision) VALUES($1,'configured_services',$2,1)", [profile, publication.id]);
      ids[profile] = { capability: capability.id, publication: publication.id, release: release.id, body: structuredClone(capability.body) };
    }, undefined, true);
  }
});
after(async () => { try { await s?.app.close(); } finally { await isolated?.cleanup(); } });
const report = () => historyOk(s, admin.client, "GET", base);
const image = (r: any) => r.capabilities.find((v: any) => v.profile_key === "internal-image2-v1");
const check = (r: any, key: string) => r.checks.find((v: any) => v.key === key);
const current = () => s.db.tx(tx => s.catalog.currentCapabilities(tx), undefined, true);

test("215 unchanged published gateway is currently ready without claiming upstream or professional acceptance", async () => {
  const r = await report();
  assert.equal(image(r).ready, true); assert.equal(image(r).verified_ready, true); assert.equal(image(r).configuration_issue, null);
  assert.equal(check(r, "image").state, "ready");
  assert.equal(s.catalog.available(s.db.config, { model_bindings: [{ profile_key: "internal-image2-v1", required: true }] }, "execute", await current()).available, true);
  assert.match(r.acceptance_policy, /does not certify professional/);
  assert.equal(check(r, "mail").state, "test_only"); assert.equal(check(r, "production_profile").state, "test_only");
});

test("215 actual app restart retains published A over bootstrap B but never reports stale gateway as currently ready", async () => {
  const runtime = s.catalog.runtimeProfile.id;
  await s.app.close(); s = await buildApp(configuration(b), { worker: false });
  assert.equal(s.catalog.runtimeProfile.id, runtime);
  const selected = await current(), cap = selected.get("internal-image2-v1");
  assert.equal(cap.id, ids["internal-image2-v1"].capability); assert.equal(cap.publication_id, ids["internal-image2-v1"].publication);
  assert.deepEqual(cap.body, ids["internal-image2-v1"].body); assert.equal(cap.body.gateway_fingerprint, hash(a));
  assert.notEqual(s.catalog.capabilityVersions.get("internal-image2-v1")!.id, cap.id);
  assert.equal(s.catalog.capabilityVersions.get("internal-image2-v1")!.body.gateway_fingerprint, hash(b));
  const r = await report();
  assert.equal(image(r).verified_ready, true); assert.equal(image(r).ready, false); assert.equal(image(r).configuration_issue, "CAPABILITY_GATEWAY_CHANGED");
  assert.equal(check(r, "image").state, "setup_required"); assert.equal(check(r, "text").state, "setup_required");
  assert.equal(s.catalog.available(s.db.config, { model_bindings: [{ profile_key: "internal-image2-v1", required: true }] }, "execute", selected).available, false);
  assert.equal(JSON.stringify(r).includes("synthetic-readiness-only-no-provider"), false);
});

test("215 restoring the exact gateway reuses original publication and does not rewrite historical verification", async () => {
  await s.app.close(); s = await buildApp(configuration(a), { worker: false });
  const r = await report(); assert.equal(image(r).ready, true); assert.equal(image(r).configuration_issue, null);
  const cap = (await current()).get("internal-image2-v1");
  assert.equal(cap.id, ids["internal-image2-v1"].capability); assert.equal(cap.publication_id, ids["internal-image2-v1"].publication);
  const publications = await s.db.control.query("SELECT count(*)::int AS n FROM capability_publications"); assert.equal(publications.rows[0].n, 2);
});

test("215 runtime configuration mode drift is not reported as current readiness", async () => {
  const mode = s.db.config.DEMO_MODE;
  try { s.db.config.DEMO_MODE = true; const r = await report(); assert.equal(image(r).ready, false); assert.equal(image(r).verified_ready, true); assert.equal(image(r).configuration_issue, "CAPABILITY_DATA_MODE_CHANGED"); assert.equal(check(r, "image").configured, false); }
  finally { s.db.config.DEMO_MODE = mode; }
});

test("215 revocation remains unavailable while original publication bytes remain intact", async () => {
  await s.db.control.query("UPDATE internal_capability_versions SET revoked=true WHERE id=$1", [ids["internal-image2-v1"].capability]);
  const r = await report(); assert.equal(image(r).ready, false); assert.equal(image(r).verified_ready, false); assert.equal(image(r).configuration_issue, "CAPABILITY_REVOKED");
  assert.equal(check(r, "image").configured, false);
  const body = (await s.db.control.query("SELECT body FROM internal_capability_versions WHERE id=$1", [ids["internal-image2-v1"].capability])).rows[0].body;
  assert.deepEqual(body, ids["internal-image2-v1"].body);
});

test("215 current readiness still requires independent Admin catalog authority and excludes credential material", async () => {
  assert.equal((await historyCall(s, reader.client, "GET", base)).status, 403);
  assert.equal((await historyCall(s, null, "GET", base)).status, 401);
  const r = await report(), raw = JSON.stringify(r);
  assert.equal(raw.includes(s.db.config.MASTER_KEY!), false); assert.equal(raw.includes(s.db.config.AI_API_KEY!), false);
  assert.equal(r.kernel, "codex"); assert.equal(r.capabilities.length, 5);
});
