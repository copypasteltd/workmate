import {test} from "node:test";
import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {readFile} from "node:fs/promises";
const exec=promisify(execFile);
test("210 current desktop discovery preserves historical root fixtures and includes all real write/store/approval cases",async()=>{
const {stdout}=await exec(process.execPath,["scripts/run-current-tests-210-v1.mjs","--list"],{cwd:new URL("../",import.meta.url),timeout:15000,maxBuffer:1000000});
const files=JSON.parse(stdout) as string[];assert.equal(new Set(files).size,files.length);assert.ok(!files.includes("tests/file-grant-root-209-v1.test.ts"));
for(const file of ["file-grant-root-210-v1.test.ts","file-write-intents-210-v1.test.ts","file-write-store-210-v1.test.ts","store-lock-210-v1.test.ts","shared-workflow-approval-210-v1.test.ts"]){assert.ok(files.includes("tests/"+file),file);}
assert.ok((await readFile(new URL("./file-grant-root-209-v1.test.ts",import.meta.url),"utf8")).includes("unknown tombstones survive pruning" ) || (await readFile(new URL("./file-grant-root-209-v1.test.ts",import.meta.url),"utf8")).includes("unknown write outcomes survive cache pruning"));
const pkg=JSON.parse(await readFile(new URL("../package.json",import.meta.url),"utf8"));assert.equal(pkg.scripts.test,"node scripts/run-current-tests-210-v1.mjs");
});
