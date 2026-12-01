import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";
import { Database } from "../src/db.js";
import { loadConfig } from "../src/config.js";
import { assertCurrentSchema, requiredSchemaVersion } from "../src/schema-compatibility.js";
import { claimWorkflowAdvanceCandidates } from "../src/workflow-advance-cursor.js";
import { runMigrations } from "../scripts/migration-runner.js";
import { isolatedTestEnvironment } from "./native-test-environment.js";

test("populated 166 upgrades through runner to 167 without rewriting run state or historical migration checksums", { timeout: 900000 }, async () => {
  const isolated = await isolatedTestEnvironment({ throughVersion: 166 });
  const db = new Database(loadConfig({ ...isolated.env, NODE_ENV: "test", DEMO_MODE: "true", WORKER_ENABLED: "false" }));
  const owner = new pg.Client({ connectionString: isolated.env.OWNER_DATABASE_URL });
  let connected = false;
  try {
    assert.equal(requiredSchemaVersion, 167, "source candidate requires explicit owner upgrade, not an assertion of production deployment");
    await assert.rejects(assertCurrentSchema(db), /SCHEMA_UPGRADE_REQUIRED/);
    // Historical SQL166 fixture uses its real published shared-workflow shape.
    // The current application is intentionally not started on the older schema.
    const ids = await db.tx(async (tx) => {
      const user = (await tx.query("INSERT INTO users(email) VALUES($1) RETURNING id,auth_version", ["upgrade-fairness-" + randomUUID() + "@example.invalid"])).rows[0];
      const tenant = (await tx.query("INSERT INTO tenants(name,data_mode) VALUES('Isolated SQL166 fairness fixture','simulated') RETURNING id")).rows[0];
      const project = (await tx.query("INSERT INTO projects(tenant_id,name) VALUES($1,'Historical queue checks') RETURNING id", [tenant.id])).rows[0];
      const definition = { steps: [{ kind: "approval", message: "Review the explicit historical fixture" }] };
      const workflow = (await tx.query("INSERT INTO workflows(tenant_id,project_id,name,definition,created_by,state) VALUES($1,$2,'Historical fair queue',$3,$4,'published') RETURNING id", [tenant.id, project.id, definition, user.id])).rows[0];
      const runs: string[] = [];
      for (let i = 0; i < 21; i++) runs.push((await tx.query(
        "INSERT INTO workflow_runs(tenant_id,project_id,workflow_id,created_by,actor_auth_version,definition,created_at) VALUES($1,$2,$3,$4,$5,$6,'2026-10-01T00:00:00Z'::timestamptz+$7::integer*interval '1 second') RETURNING id",
        [tenant.id, project.id, workflow.id, user.id, user.auth_version, definition, i],
      )).rows[0].id);
      return runs;
    }, undefined, true);
    const before = (await db.control.query("SELECT to_jsonb(r) body FROM workflow_runs r ORDER BY id")).rows;
    const history = (await db.control.query("SELECT version,source_sha256,applied_at FROM schema_migrations ORDER BY version")).rows;
    assert.equal(history.length, 166);
    await owner.connect(); connected = true;
    await runMigrations(owner, "SQL166 to SQL167 fair checking metadata", { throughVersion: 167 });
    await assertCurrentSchema(db);
    assert.deepEqual((await db.control.query("SELECT version,source_sha256,applied_at FROM schema_migrations WHERE version<=166 ORDER BY version")).rows, history);
    const applied = (await db.control.query("SELECT source_sha256 FROM schema_migrations WHERE version=167")).rows[0];
    assert.match(applied.source_sha256, /^[a-f0-9]{64}$/);
    assert.equal((await db.control.query("SELECT count(*)::int n FROM workflow_advance_checks")).rows[0].n, 0, "upgrade adds metadata without manufacturing earlier inspections");
    assert.deepEqual((await claimWorkflowAdvanceCandidates(db, false)).map((r) => r.id), ids.slice(0, 20));
    assert.equal((await claimWorkflowAdvanceCandidates(db, false))[0].id, ids[20]);
    assert.deepEqual((await db.control.query("SELECT to_jsonb(r) body FROM workflow_runs r ORDER BY id")).rows, before);
    const checks = (await db.control.query("SELECT * FROM workflow_advance_checks ORDER BY run_id")).rows;
    await runMigrations(owner, "unchanged SQL167 replay", { throughVersion: 167 });
    assert.deepEqual((await db.control.query("SELECT * FROM workflow_advance_checks ORDER BY run_id")).rows, checks);
    await db.control.query("DELETE FROM workflow_runs WHERE id=$1", [ids[0]]);
    assert.equal((await db.control.query("SELECT count(*)::int n FROM workflow_advance_checks WHERE run_id=$1", [ids[0]])).rows[0].n, 0, "FK cascade removes maintenance metadata with the original run");
  } finally {
    if (connected) await owner.end();
    await db.close();
    await isolated.cleanup();
  }
});
