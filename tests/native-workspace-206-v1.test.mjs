import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, writeFile, readFile, readdir, copyFile, rm } from "node:fs/promises";
import { COMPONENTS, PACKAGE_NAMES, Workspace206Error, isWithinWorkspace, discoverWorkspace } from "../scripts/workspace-layout-206-v1.mjs";
import { parseArguments, validateNodeArgument, validateTestFile, isolatedEnvironment, allocateRun, loadTestSelection, executePlan } from "../scripts/native-workspace-206-v1.mjs";
import { validateNodeVersion, validatePublicOrigin, publicAssetInventory } from "../scripts/native-workspace-206-worker-v1.mjs";

const delivery = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixtureBase = path.join(delivery, ".data", "native-workspace-206-tests");
const errorCode = (code) => (error) => error instanceof Workspace206Error && error.code === code;
async function fixture(t) {
  await mkdir(fixtureBase, { recursive: true });
  const root = await mkdtemp(path.join(fixtureBase, "case-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}
async function put(root, relative, content) {
  await mkdir(path.dirname(path.join(root, relative)), { recursive: true });
  await writeFile(path.join(root, relative), content);
}
async function layoutAt(root) {
  for (const name of COMPONENTS) {
    await put(root, name + "/package.json", JSON.stringify({ name: PACKAGE_NAMES[name], version: "0.0.206", scripts: { build: "DO_NOT_EXECUTE", pretest: "DO_NOT_EXECUTE" } }));
    await put(root, name + "/tsconfig.json", JSON.stringify({ compilerOptions: { strict: true } }));
  }
}

test("206 defaults to plan and excludes tests, install, bootstrap and lifecycle actions", () => {
  const options = parseArguments(["--root", path.parse(delivery).root]);
  assert.equal(options.execute, false);
  assert.deepEqual(options.components, COMPONENTS);
  assert.deepEqual(options.tasks, ["typecheck", "build"]);
  assert.equal(options.stage, "development");
  assert.equal(options.npmCli, undefined);
  assert.equal(parseArguments(["--root", delivery, "--dry-run"]).execute, false);
  assert.equal(parseArguments(["--root", delivery, "--execute"]).execute, true);
});

test("206 rejects ambiguous authorization, unknown commands and implicit test discovery", () => {
  for (const suffix of [["--execute", "--plan"], ["--execute", "--dry-run"], ["--execute=true"], ["--tasks", "install"], ["--tasks", "test,deploy"], ["--components", "backend,backend"], ["--component", "backend"], ["--root", delivery], ["--", "arbitrary.js"], ["--git", "git.cmd"], ["--runs-dir", "../outside"], ["--timeout-ms", "NaN"], ["--test-file", "backend=tests/x.test.ts"]]) {
    assert.throws(() => parseArguments(["--root", delivery, ...suffix]), (error) => error instanceof Workspace206Error);
  }
  assert.throws(() => parseArguments([]), errorCode("ROOT_REQUIRED"));
  assert.throws(() => parseArguments(["--root", "relative"]), errorCode("ROOT_REQUIRED"));
});

test("206 Node parameters are explicit resource/diagnostic settings, not code/env injection", () => {
  for (let value = 128; value <= 32768; value += 127) assert.equal(validateNodeArgument("--max-old-space-size=" + value), "--max-old-space-size=" + value);
  for (const value of ["--env-file=.env", "--env-file-if-exists=.env", "--import=attacker.mjs", "--require=attacker.cjs", "-e", "--eval=1", "--inspect", "--inspect-brk", "--test", "--max-old-space-size=0", "--max-old-space-size=32769", "--max-old-space-size=01"]) assert.throws(() => validateNodeArgument(value), errorCode("UNSAFE_NODE_ARGUMENT"));
  const options = parseArguments(["--root", delivery, "--node", process.execPath, "--node-arg=--max-old-space-size=8192", "--node-arg", "--enable-source-maps"]);
  assert.deepEqual(options.nodeArgs, ["--max-old-space-size=8192", "--enable-source-maps"]);
});

test("206 selected test file canonicalization preserves only exact test paths", () => {
  for (const extension of ["ts", "mjs", "js", "mts", "cts"]) {
    for (let index = 0; index < 128; index += 1) {
      const file = "tests/group-" + index + "/case-206-" + index + ".test." + extension;
      assert.equal(validateTestFile(file), file);
      assert.equal(validateTestFile(file.replaceAll("/", "\\")), file);
      assert.equal(validateTestFile(validateTestFile(file)), file);
    }
  }
  for (const file of ["tests/*.test.ts", "tests/", "tests/../run.test.ts", "--test", "src/run.test.ts", "tests/a.ts", "tests/a.test.ts;calc", "C:/tests/a.test.mjs", "tests/a.test.ts\n"]) assert.throws(() => validateTestFile(file), (error) => error instanceof Workspace206Error);
});

test("206 selected manifest never widens components, allows globs or silently drops missing files", async (t) => {
  const root = await fixture(t);
  await layoutAt(root);
  await put(root, "delivery/tests/local.test.mjs", "// selected inert fixture");
  const workspace = await discoverWorkspace({ root });
  const options = parseArguments(["--root", root, "--components", "delivery", "--tasks", "test", "--tests-file", "selected.json"]);
  await put(root, "selected.json", JSON.stringify({ delivery: ["tests/local.test.mjs"] }));
  assert.deepEqual((await loadTestSelection(options, workspace)).delivery, ["tests/local.test.mjs"]);
  for (const manifest of [{ delivery: [] }, { backend: ["tests/local.test.mjs"] }, { unknown: ["tests/local.test.mjs"] }, { delivery: ["tests/*.test.mjs"] }, { delivery: ["tests/local.test.mjs", "tests/local.test.mjs"] }, { delivery: ["tests/missing.test.mjs"] }, ["tests/local.test.mjs"]]) {
    await put(root, "selected.json", JSON.stringify(manifest));
    await assert.rejects(loadTestSelection(options, workspace), (error) => error instanceof Workspace206Error);
  }
  const missing = parseArguments(["--root", root, "--components", "delivery", "--tasks", "test"]);
  await assert.rejects(loadTestSelection(missing, workspace), errorCode("TEST_SELECTION_REQUIRED"));
});

test("206 isolated environment roots every temp/cache/home path and strips inherited business secrets", () => {
  const run = path.join(delivery, ".data", "run-206");
  const env = isolatedEnvironment(run, process.execPath, { Path: "some-tools", SystemRoot: "C:/Windows", OPENAI_API_KEY: "do-not-propagate", DATABASE_URL: "do-not-propagate", NODE_OPTIONS: "--env-file=.env", COPYPASTE_API_ORIGIN: "https://production.invalid", HTTP_PROXY: "remote", HOME: "outside", npm_config_cache: "outside" });
  for (const name of ["TMP", "TEMP", "TMPDIR", "HOME", "USERPROFILE", "APPDATA", "LOCALAPPDATA", "XDG_CACHE_HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME", "NODE_COMPILE_CACHE", "npm_config_cache", "npm_config_userconfig", "npm_config_globalconfig", "PLAYWRIGHT_BROWSERS_PATH", "ELECTRON_CACHE", "ELECTRON_BUILDER_CACHE"]) assert.equal(isWithinWorkspace(run, env[name]), true, name);
  for (const name of ["OPENAI_API_KEY", "DATABASE_URL", "NODE_OPTIONS", "COPYPASTE_API_ORIGIN", "HTTP_PROXY"]) assert.equal(env[name], undefined);
  assert.equal(env.npm_config_offline, "true");
  assert.equal(env.npm_config_ignore_scripts, "true");
  assert.equal(env.PATH.split(path.delimiter)[0], path.dirname(process.execPath));
});

test("206 each plan gets a new run path and preserves previous failure bytes", async (t) => {
  const root = await fixture(t);
  const first = await allocateRun(root);
  await writeFile(path.join(first.directory, "receipt.json"), '{"status":"failed","historical":true}\n', { flag: "wx" });
  const second = await allocateRun(root);
  assert.notEqual(first.id, second.id);
  assert.notEqual(first.directory, second.directory);
  assert.equal(await readFile(path.join(first.directory, "receipt.json"), "utf8"), '{"status":"failed","historical":true}\n');
  assert.equal((await readdir(path.dirname(first.directory))).length, 2);
  await assert.rejects(allocateRun(root, "../outside"), errorCode("UNSAFE_PATH"));
});

test("206 plan-only path cannot execute even if passed directly to the executor", async () => {
  await assert.rejects(executePlan({ mode: "plan", options: { execute: false } }), errorCode("EXECUTE_REQUIRED"));
});

test("206 missing compiler dependencies are explicit blockers, never skipped checks", async (t) => {
  const root = await fixture(t);
  await layoutAt(root);
  for (const file of ["native-workspace-206-v1.mjs", "native-workspace-206-worker-v1.mjs", "workspace-layout-206-v1.mjs", "native-workspace-206-process-v1.mjs"]) {
    await mkdir(path.join(root, "delivery/scripts"), { recursive: true });
    await copyFile(path.join(delivery, "scripts", file), path.join(root, "delivery/scripts", file));
  }
  const module = await import(pathToFileURL(path.join(root, "delivery/scripts/native-workspace-206-v1.mjs")).href);
  const options = module.parseArguments(["--root", root, "--components", "delivery", "--tasks", "typecheck"]);
  const run = await module.allocateRun(root);
  const inspect = async (repo) => ({ component: repo.component, directory: repo.directory, branch: repo.component, commit: "a".repeat(40), clean: false, changes: ["?? new-source.ts"] });
  const plan = await module.createPlan(options, { runDirectory: run.directory, inspect });
  assert.equal(plan.mode, "plan");
  assert.equal(plan.status, "blocked");
  assert.ok(plan.blockers.some((blocker) => blocker.component === "delivery" && blocker.code === "DEPENDENCY_UNAVAILABLE"));
  assert.equal(plan.scope.fullProductAcceptance, false);
  assert.equal(plan.scope.productionDeployment, false);
  assert.equal(plan.steps.some((step) => step.args.some((arg) => /bootstrap|verify\.mjs|\.env|DO_NOT_EXECUTE/.test(arg))), false);
  await assert.rejects(module.executePlan(plan), (error) => error.code === "EXECUTE_REQUIRED");
});

test("206 built-in delivery tests need no node_modules and remain selected scope", async (t) => {
  const root = await fixture(t);
  await layoutAt(root);
  await put(root, "delivery/tests/local.test.mjs", "// inert fixture, never executed by this test");
  await mkdir(path.join(root, "delivery/scripts"), { recursive: true });
  for (const file of ["native-workspace-206-v1.mjs", "native-workspace-206-worker-v1.mjs", "workspace-layout-206-v1.mjs", "native-workspace-206-process-v1.mjs"]) await copyFile(path.join(delivery, "scripts", file), path.join(root, "delivery/scripts", file));
  const module = await import(pathToFileURL(path.join(root, "delivery/scripts/native-workspace-206-v1.mjs")).href);
  const options = module.parseArguments(["--root", root, "--components", "delivery", "--tasks", "test", "--test-file", "delivery=tests/local.test.mjs"]);
  const run = await module.allocateRun(root);
  const inspect = async (repo) => ({ component: repo.component, directory: repo.directory, branch: repo.component, commit: "b".repeat(40), clean: true, changes: [] });
  const plan = await module.createPlan(options, { runDirectory: run.directory, inspect });
  assert.equal(plan.status, "planned");
  assert.equal(plan.scope.tests, "selected-files");
  assert.deepEqual(plan.steps.at(-1).args, ["--test", "--test-concurrency=1", "tests/local.test.mjs"]);
  assert.equal(plan.steps.some((step) => /npm(?:\.cmd)?$/.test(step.executable)), false);
});

test("206 literal public resource links cannot hide missing fonts or icons", async (t) => {
  const root = await fixture(t);
  await put(root, "public/index.html", '<link href="panel.css"><img src="icon.png"><script src="panel.js"></script>');
  await put(root, "public/panel.css", '@font-face{src:url("fonts/local.woff2")}');
  await put(root, "public/icon.png", "fixture-icon");
  await assert.rejects(publicAssetInventory(root, "public"), errorCode("PUBLIC_RESOURCE_MISSING"));
  await put(root, "public/fonts/local.woff2", "fixture-font");
  await assert.rejects(publicAssetInventory(root, "public"), errorCode("PUBLIC_RESOURCE_MISSING")); // web/admin must not exempt generated extension script names.
  const inventory = await publicAssetInventory(root, "public", { allowGenerated: true });
  assert.deepEqual(inventory.map((file) => file.path).sort(), ["fonts/local.woff2", "icon.png", "index.html", "panel.css"]);
  assert.ok(inventory.every((file) => /^[a-f0-9]{64}$/.test(file.sha256)));
});

test("206 Desktop runtime inventory excludes historical screenshot/demo assets", async (t) => {
  const root = await fixture(t);
  await put(root, "assets/browser-shell.html", '<link href="browser-shell.css"><script src="browser-shell.js"></script>');
  await put(root, "assets/browser-shell.css", '@font-face{src:url("../renderer-dist/fonts/local.woff2")}');
  await put(root, "assets/browser-shell.js", "// inert fixture");
  await put(root, "assets/licenses/notice.txt", "license");
  await put(root, "assets/demo/missing-resources.html", '<img src="missing.png">');
  await put(root, "renderer/public/fonts/local.woff2", "fixture-font");
  const inventory = await publicAssetInventory(root, "assets");
  assert.equal(inventory.some((file) => file.path.startsWith("demo/")), false);
  assert.ok(inventory.some((file) => file.path === "licenses/notice.txt"));
});

test("206 blocked CLI with real failing Git closes naturally and retains diagnostics", async (t) => {
  const root = await fixture(t);
  await layoutAt(root);
  await put(root, "delivery/tests/local.test.mjs", "// inert fixture, must never execute");
  await mkdir(path.join(root, "delivery/scripts"), { recursive: true });
  for (const file of ["native-workspace-206-v1.mjs", "native-workspace-206-worker-v1.mjs", "workspace-layout-206-v1.mjs", "native-workspace-206-process-v1.mjs"]) await copyFile(path.join(delivery, "scripts", file), path.join(root, "delivery/scripts", file));
  const outer = await allocateRun(root, "cli-scratch");
  const env = isolatedEnvironment(outer.directory, process.execPath);
  const git = process.env.COPYPASTE_NATIVE_WORKSPACE_206_GIT ?? (process.platform === "win32" ? "C:/Program Files/Git/cmd/git.exe" : "git");
  // Valid unborn temporary repos prevent falling back to an ancestor product Git.
  for (const component of COMPONENTS) await new Promise((resolve, reject) => {
    const child = spawn(git, ["-C", path.join(root, component), "init", "--quiet", "--initial-branch=" + component], { env, shell: false, windowsHide: true, stdio: "ignore" });
    const deadline = setTimeout(() => { child.kill("SIGKILL"); reject(new Error("fixture Git init timeout")); }, 30000);
    child.once("error", (error) => { clearTimeout(deadline); reject(error); });
    child.once("close", (code) => { clearTimeout(deadline); code === 0 ? resolve() : reject(new Error("fixture Git init failed")); });
  });
  const result = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, "delivery/scripts/native-workspace-206-v1.mjs"), "--root", root, "--components", "delivery", "--tasks", "test", "--test-file", "delivery=tests/local.test.mjs", "--git", git], { cwd: root, env, shell: false, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "", stderr = "";
    const deadline = setTimeout(() => { child.kill("SIGKILL"); reject(new Error("blocked CLI did not naturally close")); }, 30000);
    child.stdout.on("data", (bytes) => stdout += bytes); child.stderr.on("data", (bytes) => stderr += bytes);
    child.once("error", (error) => { clearTimeout(deadline); reject(error); });
    child.once("close", (exitCode, signal) => { clearTimeout(deadline); resolve({ exitCode, signal, stdout, stderr }); });
  });
  assert.equal(result.exitCode, 2);
  assert.equal(result.signal, null);
  const summary = JSON.parse(result.stdout);
  assert.equal(summary.status, "blocked");
  assert.ok(summary.blockers.some((blocker) => blocker.code === "GIT_CHECK_FAILED" && blocker.details.stderr));
  const receipt = JSON.parse(await readFile(summary.receipt, "utf8"));
  assert.equal(receipt.completed.length, 0);
  assert.equal(receipt.productionAcceptance, false);
});

test("206 validates Node minimum and inert public origin declarations", () => {
  for (const version of ["22.14.0", "22.99.1", "24.0.0", "26.1.0"]) assert.equal(validateNodeVersion(version), version);
  for (const version of ["20.99.1", "22.13.9", "v24.0.0", "invalid"]) assert.throws(() => validateNodeVersion(version), errorCode("NODE_VERSION_UNSUPPORTED"));
  assert.equal(validatePublicOrigin("https://company.invalid"), "https://company.invalid");
  assert.equal(validatePublicOrigin("http://127.0.0.1:4310"), "http://127.0.0.1:4310");
  for (const value of ["http://remote.invalid", "https://user:password@company.invalid", "https://company.invalid/path", "file:///etc/passwd", "https://company.invalid?key=secret"]) assert.throws(() => validatePublicOrigin(value), (error) => error instanceof Error);
});
