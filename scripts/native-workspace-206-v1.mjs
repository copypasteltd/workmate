/**
 * Round 206 native source validation. Default is a persisted plan, never execution.
 * Deliberately does not use npm lifecycle scripts, bootstrap/verify, .env, a DB,
 * real gateways, packaging, deployment, network changes, Git writes or publishing.
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdir, readFile, writeFile, stat, realpath, open } from "node:fs/promises";
import { createHash, randomUUID } from "node:crypto";
import { createRunControl, runOwnedProcess } from "./native-workspace-206-process-v1.mjs";
import {
  COMPONENTS, Workspace206Error, canonicalWorkspaceRoot, discoverWorkspace,
  normalizeRelativePath, resolveExistingWithin, isWithinWorkspace,
  assertWritableWithin, inspectRepository, enforceRepositoryStage, minimalSystemEnvironment,
} from "./workspace-layout-206-v1.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WORKER = path.join(HERE, "native-workspace-206-worker-v1.mjs");
const TASKS = ["typecheck", "build", "test"];
export const HELP = "Native workspace 206 (source validation only)\n" +
  "  node native-workspace-206-v1.mjs --root ABSOLUTE_WORKSPACE [options]\n" +
  "  --layout auto|independent|legacy     Default: auto; never searches ancestors\n" +
  "  --components all|backend,web,...     Default: all six components\n" +
  "  --tasks typecheck,build,test         Default: typecheck,build\n" +
  "  --tests-file PATH                   JSON {component:[\"tests/name.test.ts\"]}\n" +
  "  --test-file component=tests/x.test.mjs  Repeatable exact files, no globs\n" +
  "  --stage development|release         Release adds clean-tree admission, NOT deployment\n" +
  "  --require-clean                     Also require clean trees in development\n" +
  "  --node ABSOLUTE_NODE                Default: current process.execPath\n" +
  "  --node-arg=--max-old-space-size=8192 Repeatable resource/diagnostic whitelist only\n" +
  "  --npm-cli ABSOLUTE_NPM_CLI_JS        Optional explicit offline version probe; no npm PATH needed\n" +
  "  --git ABSOLUTE_GIT                  Optional Git executable, default git\n" +
  "  --runs-dir RELATIVE_PATH            Default: .workmate-native-206/runs within root\n" +
  "  --timeout-ms 1800000                Per step 1000..7200000\n" +
  "  --plan | --dry-run                  Default; writes unique plan/receipt only\n" +
  "  --execute                          Only switch enabling controlled commands\n" +
  "Tests are selected files, never full product or external/production acceptance.\n";

function fail(code, message, details) { throw new Workspace206Error(code, message, details); }
function uniqueList(value, allowed, label) {
  const list = value.split(",");
  if (!list.length || list.some((item) => !allowed.includes(item)) || new Set(list).size !== list.length) fail("INVALID_ARGUMENT", label + " contains unknown, empty or duplicate items");
  return allowed.filter((item) => list.includes(item));
}
export function validateNodeArgument(value) {
  if (typeof value !== "string" || value.length > 100) fail("UNSAFE_NODE_ARGUMENT", "Node arguments must be from the explicit resource/diagnostic whitelist");
  if (["--enable-source-maps", "--trace-warnings", "--no-warnings"].includes(value)) return value;
  const match = /^--max-old-space-size=([1-9]\d*)$/.exec(value);
  if (match && Number(match[1]) >= 128 && Number(match[1]) <= 32768) return value;
  fail("UNSAFE_NODE_ARGUMENT", "Node arguments may not load code, environment files, network inspectors or override the controlled entry point");
}
export function validateTestFile(value) {
  const clean = normalizeRelativePath(value, "selected test file");
  if (!/^tests\/(?:[A-Za-z0-9_][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_][A-Za-z0-9_.-]*\.test\.(?:ts|mjs|js|cts|mts)$/.test(clean)) fail("INVALID_TEST_FILE", "Select exact relative tests/name.test.ts, .mjs, .js, .cts or .mts files; no globs, options or directories");
  return clean;
}
export function parseArguments(argv) {
  const options = { root: undefined, layout: "auto", components: [...COMPONENTS], tasks: ["typecheck", "build"], stage: "development", requireClean: false, node: process.execPath, nodeArgs: [], npmCli: undefined, git: "git", runsDir: ".workmate-native-206/runs", timeoutMs: 1800000, execute: false, testsFile: undefined, testFiles: [], help: false };
  const seen = new Set();
  const valueOptions = new Set(["root", "layout", "components", "tasks", "stage", "node", "node-arg", "npm-cli", "git", "runs-dir", "timeout-ms", "tests-file", "test-file"]);
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (typeof argument !== "string" || /[\x00-\x1f\x7f]/.test(argument)) fail("INVALID_ARGUMENT", "Arguments must not contain control characters");
    if (argument === "--help") { options.help = true; continue; }
    if (["--execute", "--plan", "--dry-run", "--require-clean"].includes(argument)) {
      if (seen.has(argument)) fail("INVALID_ARGUMENT", "Repeated switch " + argument);
      seen.add(argument);
      if (argument === "--execute") options.execute = true;
      if (argument === "--require-clean") options.requireClean = true;
      continue;
    }
    const match = /^--([a-z-]+)(?:=(.*))?$/.exec(argument);
    if (!match || !valueOptions.has(match[1])) fail("INVALID_ARGUMENT", "Unknown argument; no arbitrary command/script passthrough is allowed");
    const key = match[1];
    if (seen.has(key) && !["node-arg", "test-file"].includes(key)) fail("INVALID_ARGUMENT", "Repeated option --" + key);
    seen.add(key);
    const value = match[2] ?? argv[++index];
    if (typeof value !== "string" || !value || /[\x00-\x1f\x7f]/.test(value) || (value.startsWith("--") && key !== "node-arg")) fail("INVALID_ARGUMENT", "Missing or invalid value for --" + key);
    switch (key) {
      case "root": options.root = value; break;
      case "layout": options.layout = value; break;
      case "components": options.components = value === "all" ? [...COMPONENTS] : uniqueList(value, COMPONENTS, "components"); break;
      case "tasks": options.tasks = uniqueList(value, TASKS, "tasks"); break;
      case "stage": options.stage = value; break;
      case "node": options.node = value; break;
      case "node-arg": options.nodeArgs.push(validateNodeArgument(value)); break;
      case "npm-cli": options.npmCli = value; break;
      case "git": options.git = value; break;
      case "runs-dir": options.runsDir = normalizeRelativePath(value, "runs directory"); break;
      case "timeout-ms":
        if (!/^[1-9]\d*$/.test(value) || Number(value) < 1000 || Number(value) > 7200000) fail("INVALID_ARGUMENT", "timeout-ms must be an integer in 1000..7200000");
        options.timeoutMs = Number(value); break;
      case "tests-file": options.testsFile = value; break;
      case "test-file": {
        const selected = /^([a-z]+)=(.+)$/.exec(value);
        if (!selected || !COMPONENTS.includes(selected[1])) fail("INVALID_TEST_SELECTION", "test-file must be component=tests/exact.test.ts");
        options.testFiles.push([selected[1], validateTestFile(selected[2])]); break;
      }
    }
  }
  if (options.execute && (seen.has("--plan") || seen.has("--dry-run"))) fail("INVALID_ARGUMENT", "--execute cannot be combined with a plan/dry-run switch");
  if (!["auto", "independent", "legacy"].includes(options.layout)) fail("INVALID_ARGUMENT", "Invalid layout");
  if (!["development", "release"].includes(options.stage)) fail("INVALID_ARGUMENT", "Invalid stage");
  if (!options.help && (!options.root || !path.isAbsolute(options.root))) fail("ROOT_REQUIRED", "An explicit absolute --root is required");
  if (options.git !== "git" && !path.isAbsolute(options.git)) fail("INVALID_ARGUMENT", "Explicit Git executable must be absolute");
  if ((options.testsFile || options.testFiles.length) && !options.tasks.includes("test")) fail("INVALID_TEST_SELECTION", "A test selection requires --tasks including test");
  if (new Set(options.nodeArgs).size !== options.nodeArgs.length) fail("INVALID_ARGUMENT", "Duplicate Node arguments are not allowed");
  return options;
}

export async function loadTestSelection(options, workspace) {
  const selections = Object.fromEntries(COMPONENTS.map((name) => [name, []]));
  if (options.testsFile) {
    const relative = path.isAbsolute(options.testsFile) ? path.relative(workspace.root, options.testsFile).replaceAll(path.sep, "/") : options.testsFile;
    const manifest = await resolveExistingWithin(workspace.root, relative, { label: "selected tests manifest" });
    if ((await stat(manifest)).size > 512 * 1024) fail("INVALID_TEST_SELECTION", "Selected test manifest exceeds 512 KiB");
    let value;
    try { value = JSON.parse(await readFile(manifest, "utf8")); } catch { fail("INVALID_TEST_SELECTION", "Selected test manifest is not valid JSON"); }
    if (!value || Array.isArray(value) || typeof value !== "object" || Object.keys(value).length === 0) fail("INVALID_TEST_SELECTION", "Selected test manifest must be a nonempty component-to-file-array object");
    for (const [component, files] of Object.entries(value)) {
      if (!COMPONENTS.includes(component) || !Array.isArray(files) || files.length === 0) fail("INVALID_TEST_SELECTION", "Test manifest component keys and nonempty arrays must be explicit");
      selections[component].push(...files.map(validateTestFile));
    }
  }
  for (const [component, file] of options.testFiles) selections[component].push(validateTestFile(file));
  for (const component of COMPONENTS) {
    const files = selections[component];
    if (files.length > 1000 || new Set(files).size !== files.length) fail("INVALID_TEST_SELECTION", "Selected files must be unique, at most 1000 per component");
    if (files.length && !options.components.includes(component)) fail("INVALID_TEST_SELECTION", "Manifest includes tests for an unselected component", { component });
    if (options.tasks.includes("test") && options.components.includes(component) && !files.length) fail("TEST_SELECTION_REQUIRED", "Each selected test component needs explicit files", { component });
    for (const file of files) {
      const resolved = await resolveExistingWithin(workspace.root, workspace.repositories[component].relative + "/" + file, { label: "selected test file" });
      if (!isWithinWorkspace(workspace.repositories[component].directory, resolved)) fail("OUTSIDE_REPOSITORY", "A selected test file resolves outside its own component");
    }
    files.sort();
  }
  return selections;
}

async function absoluteTool(value, label, basename) {
  if (!path.isAbsolute(value) || /[\x00-\x1f\x7f]/.test(value)) fail("INVALID_TOOL", label + " must be an absolute local file path");
  let file;
  try { file = await realpath(value); if (!(await stat(file)).isFile()) throw new Error(); }
  catch { fail("TOOL_UNAVAILABLE", label + " is not an existing file", { path: value }); }
  if (basename && path.basename(file) !== basename) fail("INVALID_TOOL", label + " must name " + basename);
  return file;
}
const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
async function fileBinding(file) { return { path: file, sha256: sha256(await readFile(file)) }; }
function componentPath(workspace, name, relative) { return workspace.repositories[name].relative + "/" + relative; }

export async function createPlan(options, { runDirectory, inspect = inspectRepository, control } = {}) {
  control?.throwIfCancelled();
  const workspace = await discoverWorkspace(options);
  control?.throwIfCancelled();
  if (!runDirectory || !isWithinWorkspace(workspace.root, runDirectory)) fail("UNSAFE_RUN_DIRECTORY", "A unique run directory within the workspace is required");
  const blockers = [];
  const noteBlocker = (error, component, task) => blockers.push({ code: error.code ?? "PREFLIGHT_FAILED", message: error.message, component: component ?? null, task: task ?? null, details: error.details ?? {} });
  const states = [];
  for (const name of COMPONENTS) {
    control?.throwIfCancelled();
    try { states.push(await inspect(workspace.repositories[name], { git: options.git, env: isolatedEnvironment(runDirectory, options.node), checkStatus: options.stage === "release" || options.requireClean || options.components.includes(name), control })); }
    catch (error) { if (error.code === "RUN_INTERRUPTED") throw error; noteBlocker(error, name); }
  }
  try { enforceRepositoryStage(states, options); } catch (error) { noteBlocker(error); }
  const selections = await loadTestSelection(options, workspace);
  let node = options.node;
  let npmCli = null;
  try { node = await absoluteTool(node, "Node executable"); } catch (error) { noteBlocker(error); }
  if (options.npmCli) { try { npmCli = await absoluteTool(options.npmCli, "npm CLI", "npm-cli.js"); } catch (error) { noteBlocker(error); } }
  const bindings = [];
  const requireFile = async (name, relative) => {
    let file;
    try { file = await resolveExistingWithin(workspace.root, componentPath(workspace, name, relative), { label: name + " " + relative }); }
    catch (error) { if (relative.startsWith("node_modules/")) fail("DEPENDENCY_UNAVAILABLE", name + " local dependency is missing: " + relative + "; no install or skip is performed", { component: name, dependency: relative }); throw error; }
    if (!isWithinWorkspace(workspace.repositories[name].directory, file)) fail("OUTSIDE_REPOSITORY", "Required input resolves outside its component");
    return file;
  };
  // Bind the controlled launcher and worker, rather than trusting package lifecycle scripts.
  for (const file of [fileURLToPath(import.meta.url), WORKER, path.join(HERE, "workspace-layout-206-v1.mjs"), path.join(HERE, "native-workspace-206-process-v1.mjs")]) {
    if (!isWithinWorkspace(workspace.root, await realpath(file))) fail("OUTSIDE_WORKSPACE", "The 206 entry point itself must be inside the explicit workspace root");
    bindings.push(await fileBinding(file));
  }
  const steps = [];
  function add(component, task, label, args) {
    steps.push({ id: String(steps.length + 1).padStart(3, "0") + "-" + component + "-" + task, component, task, label, executable: node, args: [...options.nodeArgs, ...args], cwd: workspace.repositories[component]?.directory ?? workspace.root, timeoutMs: options.timeoutMs });
  }
  add("toolchain", "node-version", "Validate native Node >=22.14", [WORKER, "node-version"]);
  if (npmCli) add("toolchain", "npm-version", "Explicit offline npm CLI version (no lifecycle)", [npmCli, "--version"]);
  for (const name of options.components) {
    control?.throwIfCancelled();
    const repo = workspace.repositories[name];
    for (const relative of ["package.json", "tsconfig.json"]) {
      try { bindings.push(await fileBinding(await requireFile(name, relative))); }
      catch (error) { noteBlocker(error, name); }
    }
    const output = path.join(runDirectory, "artifacts", name);
    for (const task of options.tasks) {
      try {
        if (task === "test") {
          const files = selections[name];
          const typed = files.some((file) => /\.(?:ts|cts|mts)$/.test(file));
          if (typed) await requireFile(name, "node_modules/tsx/dist/esm/index.mjs");
          for (const file of files) bindings.push(await fileBinding(await requireFile(name, file)));
          add(name, task, "Selected Node test files only (not full product)", [...(typed ? ["--import", "tsx"] : []), "--test", "--test-concurrency=1", ...files]);
          continue;
        }
        // Tests using only Node builtins require no node_modules. Compiler/build tasks do.
        const tsc = await requireFile(name, "node_modules/typescript/bin/tsc");
        const tscArgs = task === "typecheck" ? ["--noEmit"] : ["--outDir", path.join(output, "dist")];
        if (["web", "admin", "extension"].includes(name) && task === "build") tscArgs.splice(0, tscArgs.length, "--noEmit");
        add(name, task, "TypeScript " + task, [tsc, ...tscArgs]);
        if (name === "desktop" && task === "typecheck") {
          await requireFile(name, "renderer/tsconfig.json");
          add(name, task, "Desktop renderer TypeScript", [tsc, "--noEmit", "-p", "renderer/tsconfig.json"]);
        }
        if (task !== "build") continue;
        if (["web", "admin", "desktop"].includes(name)) {
          await requireFile(name, "node_modules/vite/dist/node/index.js");
          await requireFile(name, "node_modules/@vitejs/plugin-react/package.json");
          await requireFile(name, name === "desktop" ? "renderer/index.html" : "index.html");
          add(name, task, "Isolated Vite source build; envFile/configFile disabled", [WORKER, "vite-build", name, repo.directory, path.join(output, name === "desktop" ? "renderer-dist" : "dist"), workspace.root]);
        }
        if (name === "backend") {
          for (const file of ["src/cloud-api-bootstrap.cjs", "src/cloud-sqlite-bootstrap.cjs", "assets/audio/LICENSE.txt", "assets/audio/protocol-tone-v1.wav", "assets/audio/protocol-tone-v1.mp3"]) await requireFile(name, file);
          add(name, task, "Copy compiled backend runtime assets inside this run", [WORKER, "backend-assets", repo.directory, path.join(output, "dist"), workspace.root]);
        }
        if (name === "desktop" || name === "extension") {
          await requireFile(name, "node_modules/esbuild/lib/main.js");
          if (name === "desktop") {
            for (const file of ["src/deployment.ts", "src/update-trust.ts", "src/native-host.ts", "src/local-program-host.cs", "src/update-installer-host.cs", "assets/icon-16.png", "assets/icon-48.png", "assets/icon-128.png", "assets/icon-256.png", "assets/icon.ico", "assets/native-host.cmd", "assets/browser-shell.html", "assets/browser-shell.js"]) await requireFile(name, file);
            if (process.platform !== "win32") fail("NATIVE_BUILD_PLATFORM", "Complete desktop source-build includes Windows native hosts; use native Windows (no virtualization)");
            const windows = minimalSystemEnvironment().SystemRoot ?? minimalSystemEnvironment().SYSTEMROOT ?? "C:\\Windows";
            await absoluteTool(path.join(windows, "Microsoft.NET/Framework64/v4.0.30319/csc.exe"), "Windows C# compiler");
          } else {
            for (const file of ["deployment.json", "manifest-key.txt", "public/sidepanel.html", "public/icon-16.png", "public/icon-48.png", "public/icon-128.png"]) await requireFile(name, file);
          }
          add(name, task, "Isolated native source bundle; no trust/config generation or registration", [WORKER, name === "desktop" ? "desktop-hosts" : "extension-build", repo.directory, output, workspace.root]);
        }
      } catch (error) { noteBlocker(error, name, task); }
    }
  }
  return {
    schema: "workmate-native-workspace-206/v1", round: 206, mode: options.execute ? "execute" : "plan",
    status: blockers.length ? "blocked" : "planned", root: workspace.root, layout: workspace.layout, prefix: workspace.prefix,
    runDirectory, options: { ...options, node, npmCli }, repositories: states, selections,
    scope: { components: options.components, tasks: options.tasks, tests: options.tasks.includes("test") ? "selected-files" : "not-requested", sourceBuild: true, fullProductAcceptance: false, productionDeployment: false, externalProfessionalAcceptance: "not-performed", packaging: "not-performed" },
    constraints: ["No .env loading or inherited business secrets", "No dependency installation or lifecycle scripts", "No database provisioning, migration, external gateways or model calls", "No Docker/WSL/virtualization, network configuration, deployment or Git writes", "Run-scoped temporary/home/cache/output paths remain within --root", "Every repository HEAD/branch checked; development status only selected components, release/require-clean status all", "Trusted source/test code is not an OS security sandbox"],
    blockers, steps, bindings,
  };
}

export function isolatedEnvironment(runDirectory, node, source = process.env) {
  const home = path.join(runDirectory, "home"), temp = path.join(runDirectory, "tmp"), cache = path.join(runDirectory, "cache");
  const base = minimalSystemEnvironment(source);
  const pathKey = Object.keys(base).find((key) => key.toLowerCase() === "path");
  const originalPath = pathKey ? base[pathKey] : "";
  if (pathKey) delete base[pathKey];
  return { ...base, PATH: path.dirname(node) + (originalPath ? path.delimiter + originalPath : ""),
    HOME: home, USERPROFILE: home, APPDATA: path.join(home, "AppData", "Roaming"), LOCALAPPDATA: path.join(home, "AppData", "Local"),
    TMP: temp, TEMP: temp, TMPDIR: temp, XDG_CACHE_HOME: cache, XDG_CONFIG_HOME: path.join(home, ".config"), XDG_DATA_HOME: path.join(home, ".local", "share"),
    NODE_COMPILE_CACHE: path.join(cache, "node"), npm_config_cache: path.join(cache, "npm"), npm_config_userconfig: path.join(runDirectory, "empty.npmrc"), npm_config_globalconfig: path.join(runDirectory, "empty-global.npmrc"),
    npm_config_offline: "true", npm_config_ignore_scripts: "true", npm_config_audit: "false", npm_config_fund: "false", npm_config_update_notifier: "false",
    PLAYWRIGHT_BROWSERS_PATH: path.join(cache, "playwright"), ELECTRON_CACHE: path.join(cache, "electron"), ELECTRON_BUILDER_CACHE: path.join(cache, "electron-builder"),
    NO_UPDATE_NOTIFIER: "1", CI: "1", COPYPASTE_NATIVE_WORKSPACE_206: "1", COPYPASTE_NATIVE_WORKSPACE_206_RUN: runDirectory,
  };
}

async function writeNewJson(file, value) {
  const handle = await open(file, "wx");
  try { await handle.writeFile(JSON.stringify(value, null, 2) + "\n"); await handle.sync(); }
  finally { await handle.close(); }
}
export async function allocateRun(root, relative = ".workmate-native-206/runs") {
  const runs = await assertWritableWithin(root, relative);
  await mkdir(runs, { recursive: true });
  const runId = new Date().toISOString().replace(/[:.]/g, "-") + "-" + randomUUID();
  const directory = await assertWritableWithin(root, relative + "/" + runId);
  await mkdir(directory); // Collision never overwrites historical runs.
  for (const child of ["logs", "tmp", "home", "home/AppData/Roaming", "home/AppData/Local", "home/.config", "home/.local/share", "cache", "cache/npm", "cache/node"]) await mkdir(path.join(directory, child), { recursive: true });
  await writeFile(path.join(directory, "empty.npmrc"), "", { flag: "wx" });
  await writeFile(path.join(directory, "empty-global.npmrc"), "", { flag: "wx" });
  return { id: runId, directory };
}
async function validateBindings(plan) {
  for (const binding of plan.bindings) if (sha256(await readFile(binding.path)) !== binding.sha256) fail("PLAN_INPUT_CHANGED", "Controlled input changed after planning; start a fresh run", { path: binding.path });
}
async function checkGitAgain(plan, control) {
  control?.throwIfCancelled();
  const states = [];
  for (const name of COMPONENTS) states.push(await inspectRepository({ component: name, directory: plan.repositories.find((repo) => repo.component === name).directory }, { git: plan.options.git, env: isolatedEnvironment(plan.runDirectory, plan.options.node), checkStatus: plan.options.stage === "release" || plan.options.requireClean || plan.options.components.includes(name), control }));
  enforceRepositoryStage(states, plan.options);
  for (const state of states) if (state.commit !== plan.repositories.find((repo) => repo.component === state.component).commit) fail("GIT_HEAD_CHANGED", "Git HEAD changed since the plan was created");
  return states;
}
export async function runStep(step, env, runDirectory, { control, maxLogBytes = 32 * 1024 * 1024, processLimits = {}, processDependencies = {} } = {}) {
  control?.throwIfCancelled();
  const logPath = path.join(runDirectory, "logs", step.id + ".log");
  const log = await open(logPath, "wx");
  const startedAt = new Date().toISOString();
  let logFailure = null, chain = Promise.resolve();
  const logHash = createHash("sha256");
  const append = (bytes) => {
    if (logFailure) return;
    logHash.update(bytes);
    chain = chain.then(() => log.writeFile(bytes)).catch((error) => { logFailure = error.code ?? "LOG_WRITE_FAILED"; control?.cancel("LOG_WRITE_FAILED"); });
  };
  try {
    const header = Buffer.from(JSON.stringify({ event: "started", step, startedAt }) + "\n");
    if (!Number.isSafeInteger(maxLogBytes) || maxLogBytes <= header.length) fail("INVALID_LOG_LIMIT", "Log limit must leave space for the bounded step header");
    append(header);
    const result = await runOwnedProcess(step.executable, step.args, { cwd: step.cwd, env, timeoutMs: step.timeoutMs, control, maxOutputBytes: maxLogBytes - header.length, outputLimitCode: "LOG_LIMIT", onOutput: (_channel, bytes) => append(bytes), ...processLimits }, processDependencies);
    await chain; // At most maxLogBytes can be queued, including header; no unbounded Buffer chain.
    const cancelled = Boolean(control?.cancelled || result.cancelled);
    const status = cancelled ? "interrupted" : result.cleanupState === "unknown" || !result.closeObserved ? "unknown" : result.exitCode === 0 && !result.signal && !result.spawnError && !result.stopReason && !result.timedOut && !logFailure && !result.cleanupError ? "passed" : "failed";
    const { stdout: _stdout, stderr: _stderr, ...lifecycle } = result;
    const receipt = { schema: "workmate-native-step-206/v1", id: step.id, status, startedAt, finishedAt: new Date().toISOString(), command: { executable: step.executable, args: step.args, cwd: step.cwd, shell: false }, ...lifecycle, cancelled, stopReason: control?.stopReason ?? result.stopReason, logFailure, maxLogBytes, logBytes: header.length + result.retainedBytes, log: logPath, logSha256: null };
    await log.sync(); await log.close();
    receipt.logSha256 = logHash.digest("hex");
    await writeNewJson(path.join(runDirectory, "logs", step.id + ".receipt.json"), receipt);
    return receipt;
  } catch (error) { try { await log.close(); } catch {} throw error; }
}

export async function executePlan(plan, { control = createRunControl({ installSignals: false }), recheck = checkGitAgain, stepOptions = {}, afterStep } = {}) {
  if (!plan.options.execute || plan.mode !== "execute") fail("EXECUTE_REQUIRED", "A plan is not an execution authorization; pass --execute to a fresh invocation");
  if (plan.blockers.length) fail("PLAN_BLOCKED", "Blocked preflight cannot execute");
  const completed = [];
  const interrupted = () => ({ status: "interrupted", cancelled: true, stopReason: control.stopReason, completed, notRun: plan.steps.slice(completed.length).map((entry) => entry.id) });
  try {
    control.throwIfCancelled();
    const env = { ...isolatedEnvironment(plan.runDirectory, plan.options.node), COPYPASTE_NATIVE_WORKSPACE_206_GIT: plan.options.git };
    for (const relative of ["tmp", "home", "home/AppData/Roaming", "home/AppData/Local", "home/.config", "home/.local/share", "cache", "cache/npm", "cache/node", "artifacts"]) {
      control.throwIfCancelled();
      await mkdir(await assertWritableWithin(plan.root, path.relative(plan.root, path.join(plan.runDirectory, relative)).replaceAll(path.sep, "/")), { recursive: true });
    }
    for (const step of plan.steps) {
      control.throwIfCancelled();
      await validateBindings(plan);
      control.throwIfCancelled();
      await recheck(plan, control);
      control.throwIfCancelled();
      const receipt = await runStep(step, env, plan.runDirectory, { ...stepOptions, control });
      completed.push(receipt);
      await afterStep?.(receipt, control);
      if (control.cancelled || receipt.status === "interrupted") return interrupted();
      if (receipt.status !== "passed") return { status: receipt.status === "unknown" ? "unknown" : "failed", completed, notRun: plan.steps.slice(completed.length).map((entry) => entry.id), stopReason: receipt.stopReason };
    }
    control.throwIfCancelled();
    const finalRepositories = await recheck(plan, control);
    control.throwIfCancelled();
    return { status: "passed-selected-scope", completed, notRun: [], finalRepositories };
  } catch (error) { if (control.cancelled || error.code === "RUN_INTERRUPTED") return interrupted(); throw error; }
}

export async function main(argv = process.argv.slice(2)) {
  let run = null, root = null, plan = null;
  const startedAt = new Date().toISOString();
  const control = createRunControl();
  try {
    control.throwIfCancelled();
    const options = parseArguments(argv);
    if (options.help) { console.log(HELP); return 0; }
    root = await canonicalWorkspaceRoot(options.root);
    run = await allocateRun(root, options.runsDir);
    plan = await createPlan(options, { runDirectory: run.directory, control });
    control.throwIfCancelled();
    await writeNewJson(path.join(run.directory, "plan.json"), plan);
    let result = { status: plan.blockers.length ? "blocked" : "planned-not-executed", completed: [], notRun: plan.steps.map((step) => step.id) };
    if (options.execute && !plan.blockers.length) result = await executePlan(plan, { control });
    if (control.cancelled) result = { ...result, status: "interrupted", cancelled: true, stopReason: control.stopReason };
    const receipt = { schema: "workmate-native-run-206/v1", round: 206, runId: run.id, startedAt, finishedAt: new Date().toISOString(), root, plan: path.join(run.directory, "plan.json"), scope: plan.scope, ...result, blockers: plan.blockers, productionAcceptance: false };
    await writeNewJson(path.join(run.directory, "receipt.json"), receipt);
    console.log(JSON.stringify({ status: receipt.status, runId: run.id, receipt: path.join(run.directory, "receipt.json"), plan: receipt.plan, blockers: plan.blockers, scope: plan.scope }, null, 2));
    return control.cancelled || result.status === "interrupted" ? 130 : ["planned-not-executed", "passed-selected-scope"].includes(result.status) ? 0 : result.status === "blocked" ? 2 : 1;
  } catch (error) {
    const failure = { schema: "workmate-native-run-206/v1", round: 206, runId: run?.id ?? null, status: control.cancelled || error.code === "RUN_INTERRUPTED" ? "interrupted" : "blocked", cancelled: control.cancelled, stopReason: control.stopReason, startedAt, finishedAt: new Date().toISOString(), root, code: error.code ?? "RUN_FAILED", message: error.message, details: error.details ?? {}, productionAcceptance: false, priorStepReceipts: run ? path.join(run.directory, "logs") : null };
    if (run) { try { await writeNewJson(path.join(run.directory, "receipt.json"), failure); } catch (writeError) { failure.receiptWriteError = writeError.code ?? "RECEIPT_WRITE_FAILED"; } }
    console.error(JSON.stringify(failure, null, 2));
    return control.cancelled || error.code === "RUN_INTERRUPTED" ? 130 : 2;
  } finally { control.dispose(); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await main();
