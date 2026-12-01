import test from "node:test";
import assert from "node:assert/strict";
import pg from "pg";
import { isolatedTestEnvironment } from "./native-test-environment.js";
import { runMigrations } from "../scripts/migration-runner.js";
import { Database } from "../src/db.js";
import { loadConfig } from "../src/config.js";
import { assertCurrentSchema,requiredSchemaVersion } from "../src/schema-compatibility.js";

test("211 native PG upgrades immutable 167/168 history to scoped repair 169 without assigning legacy authority",async()=>{
  const f=await isolatedTestEnvironment({throughVersion:167}),owner=new pg.Client({connectionString:f.env.OWNER_DATABASE_URL});
  const db=new Database(loadConfig({...f.env,NODE_ENV:"test",WORKER_ENABLED:"false",DEMO_MODE:"false"}));
  try{
    await owner.connect();assert.equal(requiredSchemaVersion,169);
    const source=(await owner.query("SELECT source_sha256 FROM schema_migrations WHERE version=133")).rows[0].source_sha256;
    await assert.rejects(assertCurrentSchema(db),/SCHEMA_UPGRADE_REQUIRED/);
    await runMigrations(owner,"Synthetic native repair 167-to-169 fixture");
    await assertCurrentSchema(db);
    assert.equal((await owner.query("SELECT source_sha256 FROM schema_migrations WHERE version=133")).rows[0].source_sha256,source);
    assert.equal((await owner.query("SELECT count(*)::integer n FROM desktop_repair_continuations")).rows[0].n,0);
    const shape=(await owner.query("SELECT relrowsecurity,relforcerowsecurity FROM pg_class WHERE oid='desktop_repair_continuations'::regclass")).rows[0];
    assert.deepEqual(shape,{relrowsecurity:true,relforcerowsecurity:true});
    assert.equal((await owner.query("SELECT has_table_privilege('cp_app','desktop_repair_continuations','UPDATE') allowed")).rows[0].allowed,false);
  }finally{await db.close();await owner.end();await f.cleanup();}
});
