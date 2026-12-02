import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { before, after, test } from "node:test";
import { buildApp } from "../src/server.js";
import { loadConfig } from "../src/config.js";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { overviewAdmin, overviewBind } from "./admin-overview-fixture-160-v2.js";
import { historyCall, historyOk, type System, type HistoryClient } from "./admin-history-fixture.js";
import { usageFixture, reportPermissions, refundConsumption } from "./admin-usage-report-fixture-169-v1.js";
let isolated: Awaited<ReturnType<typeof isolatedTestEnvironment>>, s: System, f: Awaited<ReturnType<typeof usageFixture>>, admin: Awaited<ReturnType<typeof overviewAdmin>>;
const root = "/v1/admin/usage-reports";
before(async () => { isolated = await isolatedTestEnvironment(); s = await buildApp(loadConfig({ ...isolated.env, NODE_ENV: "test", DEMO_MODE: "true", DEV_MAILBOX: "true", WORKER_ENABLED: "false" }), { worker: false }); f = await usageFixture(s); admin = await overviewAdmin(s, reportPermissions); });
after(async () => { try { await s?.app.close(); } finally { await isolated?.cleanup(); } });
async function snapshot(extra: any = {}, c = admin.client) { const saved = await historyOk(s, c, "POST", root, { ...f.filters, ...extra }); return historyOk(s, c, "GET", root + "/" + saved.id); }
import { canonical, hash, seal, unseal } from "../src/lib.js";

// Actual native-DB financial report projection; no model, provider or real payment.
test("214 report and detail preserve the same frozen timezone in both financial time bases", async () => {
  for (const time_basis of ["work_created_at", "ledger_posted_at"]) {
    const report = await snapshot({ user_id: f.first.owner.id, task_id: f.company, time_basis });
    const detail = await historyOk(s, admin.client, "GET", root + "/" + report.id + "/works/task/" + f.company);
    assert.equal(report.timezone, "Asia/Hong_Kong");
    assert.equal(detail.timezone, report.timezone);
    assert.equal(detail.watermark, report.watermark);
    assert.equal(detail.as_of, report.as_of);
    assert.equal(detail.time_basis, time_basis);
    assert.equal(detail.work.confirmed_micros, "875000");
    assert.equal(detail.work.ledger[0].amount_micros, "-875000");
    assert.ok(Number.isFinite(Date.parse(detail.work.ledger[0].created_at)));
  }
});

test("214 request fields cannot override a financial snapshot timezone", async () => {
  for (const timezone of ["UTC", "Asia/Hong_Kong", "+08:00"]) {
    const reply = await historyCall(s, admin.client, "POST", root, { ...f.filters, timezone });
    assert.equal(reply.status, 400, JSON.stringify(reply.data));
  }
  const report = await snapshot({ task_id: f.company });
  const detail = await historyOk(s, admin.client, "GET", root + "/" + report.id + "/works/task/" + f.company);
  assert.equal(detail.timezone, "Asia/Hong_Kong");
});

test("214 report detail takes its timezone from authenticated frozen bytes rather than inventing legacy metadata", async () => {
  const report = await snapshot({ task_id: f.company });
  const row = (await s.db.control.query("SELECT * FROM admin_data_previews WHERE id=$1", [report.id])).rows[0];
  const saved = JSON.parse(unseal(s.db.config.MASTER_KEY!, row.payload_ciphertext));
  for (const timezone of ["UTC", undefined]) {
    const legacy = structuredClone(saved);
    if (timezone === undefined) delete legacy.timezone; else legacy.timezone = timezone;
    const raw = canonical(legacy);
    // New synthetic historical snapshot: no mutation of append-only source facts or prior ciphertext.
    const copy = (await s.db.control.query(
      "INSERT INTO admin_data_previews(principal_id,session_id,auth_version,access_hash,command,definition_hash,manifest,payload_ciphertext,payload_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id",
      [row.principal_id,row.session_id,row.auth_version,row.access_hash,row.command,row.definition_hash,row.manifest,seal(s.db.config.MASTER_KEY!,raw),hash(raw)],
    )).rows[0];
    const page = await historyOk(s, admin.client, "GET", root + "/" + copy.id);
    const detail = await historyOk(s, admin.client, "GET", root + "/" + copy.id + "/works/task/" + f.company);
    assert.equal(page.timezone, timezone); assert.equal(detail.timezone, timezone);
    assert.equal(detail.watermark, page.watermark);
    assert.equal(detail.work.confirmed_micros, "875000");
  }
});

test("214 timezone addition does not relax snapshot ownership or current read authority", async () => {
  const report = await snapshot({ task_id: f.company });
  const unrelated = await overviewAdmin(s, reportPermissions);
  const reply = await historyCall(s, unrelated.client, "GET", root + "/" + report.id + "/works/task/" + f.company);
  assert.equal(reply.status, 404);
  assert.equal((await historyCall(s, null, "GET", root + "/" + report.id)).status, 401);
});
