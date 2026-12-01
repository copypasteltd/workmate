// Preserve historical test bytes; select the source-bound write-intent fixture contract.
import assert from "node:assert/strict";
import {readdir,readFile} from "node:fs/promises";
import {spawn} from "node:child_process";
import {createHash} from "node:crypto";
const base=new URL("../tests/",import.meta.url);
const original=await readFile(new URL("file-grant-root-209-v1.test.ts",base),"utf8");
const current=await readFile(new URL("file-grant-root-210-v1.test.ts",base),"utf8");
const mapping=JSON.parse(await readFile(new URL("fixtures/file-grant-root-210-v1-mapping.json",base),"utf8"));
assert.equal(createHash("sha256").update(original).digest("hex"),mapping.originalSha256);
assert.equal(mapping.expandedCaseCount,14);
let rewritten=original;for(const patch of mapping.patches){assert.equal(rewritten.split(patch.old).length,2);rewritten=rewritten.replace(patch.old,patch.new);}
assert.equal(current,rewritten,"Only the reviewed fixture hooks may change; keep all original cases and assertions");
assert.deepEqual(current.split(String.fromCharCode(10)).filter(line=>line.includes("assert.")),original.split(String.fromCharCode(10)).filter(line=>line.includes("assert.")));
const historical=new Set(["file-grant-root-209-v1.test.ts"]),selected=new Map(),plain=[];
for(const name of await readdir(base)){if(!name.endsWith(".test.ts")||historical.has(name))continue;const match=/^(.*)-v([0-9]+)[.]test[.]ts$/.exec(name);if(!match)plain.push("tests/"+name);else if(!selected.has(match[1])||selected.get(match[1]).version<Number(match[2]))selected.set(match[1],{version:Number(match[2]),file:"tests/"+name});}
const files=[...plain,...[...selected.values()].map(v=>v.file)].sort();
if(process.argv.length===3&&process.argv[2]==="--list")console.log(JSON.stringify(files));
else {const child=spawn(process.execPath,["--import","tsx","--test","--test-concurrency=1",...process.argv.slice(2),...files],{stdio:"inherit",windowsHide:true});child.once("error",error=>{console.error(error.message);process.exitCode=1;});child.once("exit",code=>{process.exitCode=code??1;});}
