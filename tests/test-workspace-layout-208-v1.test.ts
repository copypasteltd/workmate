import assert from "node:assert/strict";
import test from "node:test";
import path from "node:path";
import { mkdir, mkdtemp, writeFile, readFile, rm, symlink } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
const helper: any = await import(new URL("../scripts/test-workspace-layout-208.mjs", import.meta.url).href);
const mapping: any = await import(new URL("../scripts/audio-case-mapping-208.mjs", import.meta.url).href);
const repository = fileURLToPath(new URL("../", import.meta.url));
const companyPin = { kernel: "codex", runtime_version: "0.163.0-alpha.11", windows_x64_sha256: "00c0f1e4099246fddcd67ec620ca8ed50827c7d70e113b7224f7a2933cf2d67c" };
async function fixture(t: any) {
  await mkdir(path.join(repository, ".data"), { recursive: true });
  const owned = await mkdtemp(path.join(repository, ".data/layout-208-"));
  t.after(() => rm(owned, { recursive: true, force: true }));
  const workspaceRoot = path.join(owned, "root"), backendRoot = path.join(workspaceRoot, "workmate/backend"), desktop = path.join(workspaceRoot, "workmate/desktop"), outside = path.join(owned, "outside");
  for (const [directory, name] of [[backendRoot, "@copypaste/platform"], [desktop, "@copypaste/desktop"]]) {
    await mkdir(directory, { recursive: true });
    execFileSync("git", ["init", "--quiet", directory], { windowsHide: true });
    await writeFile(path.join(directory, "package.json"), JSON.stringify({ name }));
  }
  await mkdir(outside); await mkdir(path.join(desktop, "src")); await mkdir(path.join(desktop, "contracts"));
  await writeFile(path.join(desktop, "src/local-agent.ts"), "// Non-executed harness-path fixture\n");
  await writeFile(path.join(desktop, "contracts/local-codex-runtime.json"), JSON.stringify(companyPin));
  return { workspaceRoot, backendRoot, desktop, outside, options: { workspaceRoot, backendRoot } };
}
test("208 layout resolves explicit current sibling desktop with independent real temporary Git repositories", async t => {
  const f = await fixture(t), actual = await helper.resolveTestWorkspace208(f.options);
  assert.equal(actual.desktop, f.desktop); assert.equal(actual.harness, path.join(f.desktop, "src/local-agent.ts"));
});
test("208 layout rejects unknown layout and unknown or symbolic option keys", async t => {
  const f = await fixture(t);
  for (const options of [{ ...f.options, legacy: true }, { ...f.options, [Symbol("root")]: f.workspaceRoot }, { ...f.options, backendRoot: f.desktop }, { workspaceRoot: ".", backendRoot: f.backendRoot }]) await assert.rejects(helper.resolveTestWorkspace208(options));
});
test("208 layout requires present sibling, harness, contract and exact package identity", async t => {
  const f = await fixture(t);
  for (const file of ["src/local-agent.ts", "contracts/local-codex-runtime.json", "package.json"]) {
    const target = path.join(f.desktop, file), saved = await readFile(target); await rm(target);
    await assert.rejects(helper.resolveTestWorkspace208(f.options)); await writeFile(target, saved);
  }
  await writeFile(path.join(f.desktop, "package.json"), JSON.stringify({ name: "unknown" }));
  await assert.rejects(helper.resolveTestWorkspace208(f.options), /identity/);
});
test("208 layout fails for missing sibling and unverified Git identity without falling back to legacy", async t => {
  const f = await fixture(t); await rm(path.join(f.desktop, ".git"), { recursive: true, force: true });
  await assert.rejects(helper.resolveTestWorkspace208(f.options));
  await rm(f.desktop, { recursive: true, force: true });
  await assert.rejects(helper.resolveTestWorkspace208(f.options));
});
test("208 layout rejects sibling symlink escape even if the outside target is a Git repository", async t => {
  const f = await fixture(t); await rm(f.desktop, { recursive: true });
  execFileSync("git", ["init", "--quiet", f.outside], { windowsHide: true });
  await symlink(f.outside, f.desktop, process.platform === "win32" ? "junction" : "dir");
  await assert.rejects(helper.resolveTestWorkspace208(f.options), /escape/);
});
test("208 layout rejects a symlinked source subtree escaping the exact desktop slot", async t => {
  const f = await fixture(t); await rm(path.join(f.desktop, "src"), { recursive: true });
  await writeFile(path.join(f.outside, "local-agent.ts"), "// Must never import\n");
  await symlink(f.outside, path.join(f.desktop, "src"), process.platform === "win32" ? "junction" : "dir");
  await assert.rejects(helper.resolveTestWorkspace208(f.options), /escape|Symlink/);
});
test("208 pin verifier rejects missing, relative, argument-bearing and outside-root binary inputs without executing them", async t => {
  const f = await fixture(t);
  const outside = path.join(f.outside, "not-an-executable.bin"); await writeFile(outside, "inert rejected bytes");
  for (const binary of ["", "relative.exe", "codex --version", "bad\npath", outside, path.join(f.desktop, "missing.exe")]) await assert.rejects(helper.verifyNativeCodex208({ ...f.options, binary }));
  await assert.rejects(helper.verifyNativeCodex208({ ...f.options, binary: outside, expectedSha: "bypass" }), /Unknown option/);
});
test("208 company SHA mismatch fails closed before --version and cannot be replaced by upstream SRI", async t => {
  const f = await fixture(t), binary = path.join(f.desktop, "inert-rejected-payload.bin");
  await writeFile(binary, "not native Codex; this file must not execute");
  await assert.rejects(helper.verifyNativeCodex208({ ...f.options, binary }), /company-locked/);
  await writeFile(path.join(f.desktop, "contracts/local-codex-runtime.json"), JSON.stringify({ ...companyPin, windows_x64_sha256: "f".repeat(64) }));
  await assert.rejects(helper.verifyNativeCodex208({ ...f.options, binary }), /Company SHA/);
});
test("208 exact version remains mandatory independently of the binary override", async t => {
  const f = await fixture(t); await writeFile(path.join(f.desktop, "contracts/local-codex-runtime.json"), JSON.stringify({ ...companyPin, runtime_version: "0.163.0-alpha.11-extra" }));
  await assert.rejects(helper.verifyNativeCodex208({ ...f.options, binary: path.join(f.desktop, "missing.exe") }), /exact runtime version/);
});
test("208 machine mapping preserves every original case name, body and assertion including native audio", async () => {
  const proof = await mapping.verifyAudioMapping208(); assert.equal(proof.cases, 33); assert.ok(proof.assertions > 33);
  assert.equal(proof.original_sha256, proof.normalized_current_sha256);
  assert.equal(proof.mapping[32].name, "real local Codex calls audio through company tools, keeps its native task and settles one charge");
  for (const row of proof.mapping) assert.equal(row.original_sha256, row.normalized_current_sha256);
});
test("208 machine mapping rejects assertion changes, skipped cases and renamed native cases", async () => {
  const old = await readFile(path.join(repository, "tests/audio-production.test.ts"), "utf8"), current = await readFile(path.join(repository, "tests/audio-production-208-v1.test.ts"), "utf8");
  for (const changed of [current.replace("assert.equal(", "assert.notEqual("), current.replace('test("real local Codex', 'test.skip("real local Codex'), current.replace("settles one charge", "pretends one charge")]) await assert.rejects(mapping.audioCaseMapping208(old, changed));
});
