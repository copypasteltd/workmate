import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdir, mkdtemp, writeFile, readFile, rm, symlink } from "node:fs/promises";
import { spawn } from "node:child_process";
import {
  COMPONENTS, PACKAGE_NAMES, Workspace206Error, isWithinWorkspace, normalizeRelativePath,
  canonicalWorkspaceRoot, resolveExistingWithin, assertWritableWithin, discoverWorkspace,
  inspectRepository, enforceRepositoryStage, minimalSystemEnvironment, runGitReadOnly, sanitizeGitDiagnostic,
} from "../scripts/workspace-layout-206-v1.mjs";

const delivery = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixtureBase = path.join(delivery, ".data", "workspace-layout-206-tests");
async function fixture(t) {
  await mkdir(fixtureBase, { recursive: true });
  const root = await mkdtemp(path.join(fixtureBase, "case-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  return root;
}
async function put(root, relative, content) {
  const target = path.join(root, relative);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, content);
}
async function layoutAt(root, prefix = "", legacy = false) {
  for (const component of COMPONENTS) {
    const name = legacy ? "copypaste-" + (component === "backend" ? "platform" : component) : component;
    await put(root, prefix + name + "/package.json", JSON.stringify({ name: PACKAGE_NAMES[component], version: "0.0.206" }));
  }
}
const code = (expected) => (error) => error instanceof Workspace206Error && error.code === expected;

// Deterministic generated domains, no new testing dependency and no random seed drift.
test("206 containment rejects sibling-prefix escapes across POSIX and Windows path domains", () => {
  for (const [api, root, separator] of [[path.posix, "/owned/root", "/"], [path.win32, "D:\\owned\\root", "\\"]]) {
    for (let index = 0; index < 128; index += 1) {
      const segment = "repo-" + index;
      const child = api.join(root, segment, "nested", "file.mjs");
      assert.equal(isWithinWorkspace(root, child, { pathApi: api }), true);
      assert.equal(isWithinWorkspace(root, api.join(root + "-sibling", segment), { pathApi: api }), false);
      assert.equal(isWithinWorkspace(root, api.join(root, "..", segment), { pathApi: api }), false);
      assert.equal(api.relative(root, child).startsWith(".." + separator), false);
    }
    assert.equal(isWithinWorkspace(root, root, { pathApi: api }), false);
    assert.equal(isWithinWorkspace(root, root, { pathApi: api, allowRoot: true }), true);
  }
  assert.equal(isWithinWorkspace("D:\\owned", "E:\\owned\\child", { pathApi: path.win32 }), false);
});

test("206 relative normalization is idempotent and rejects traversal/options/drive domains", () => {
  for (let index = 0; index < 256; index += 1) {
    const relative = "tests/group-" + index + "/safe_" + index + ".test.mjs";
    assert.equal(normalizeRelativePath(normalizeRelativePath(relative)), relative);
    assert.equal(normalizeRelativePath(relative.replaceAll("/", "\\")), relative);
    for (const prefix of ["../", "./", "/", "C:/", "//host/", "x/../", "--option/"]) {
      assert.throws(() => normalizeRelativePath(prefix + relative), code("UNSAFE_PATH"));
    }
  }
  for (const value of ["", ".", "..", "a//b", "a/", "a\0b", "a\nb", "a:b", "https://host/a"]) assert.throws(() => normalizeRelativePath(value), code("UNSAFE_PATH"));
});

test("206 root is explicit; no cwd, parent or environment fallback", async (t) => {
  const root = await fixture(t);
  assert.equal(await canonicalWorkspaceRoot(root), root);
  for (const value of [undefined, "", ".", "../workmate"]) await assert.rejects(canonicalWorkspaceRoot(value), code("ROOT_REQUIRED"));
  await assert.rejects(canonicalWorkspaceRoot(path.join(root, "missing")), code("ROOT_UNAVAILABLE"));
});

test("206 discovers independent branch layout at root and workmate prefix", async (t) => {
  const root = await fixture(t);
  await layoutAt(root, "workmate/");
  const found = await discoverWorkspace({ root });
  assert.equal(found.layout, "independent");
  assert.equal(found.prefix, "workmate/");
  assert.equal(Object.keys(found.repositories).length, 6);
  for (const component of COMPONENTS) assert.equal(found.repositories[component].directory, path.join(root, "workmate", component));
  const narrower = await discoverWorkspace({ root: path.join(root, "workmate") });
  assert.equal(narrower.prefix, "");
  assert.equal(narrower.repositories.backend.packageName, "@copypaste/platform");
});

test("206 discovers legacy layout without editing or invoking historical scripts", async (t) => {
  const root = await fixture(t);
  await layoutAt(root, "dev/", true);
  const found = await discoverWorkspace({ root });
  assert.equal(found.layout, "legacy");
  assert.equal(found.repositories.backend.relative, "dev/copypaste-platform");
  assert.equal(found.repositories.delivery.relative, "dev/copypaste-delivery");
});

test("206 refuses ambiguous, incomplete and identity-mismatched workspace groups", async (t) => {
  const root = await fixture(t);
  await layoutAt(root);
  await layoutAt(root, "dev/", true);
  await assert.rejects(discoverWorkspace({ root }), code("AMBIGUOUS_LAYOUT"));
  assert.equal((await discoverWorkspace({ root, layout: "legacy" })).layout, "legacy");
  await put(root, "backend/package.json", JSON.stringify({ name: "@not-the/platform" }));
  await assert.rejects(discoverWorkspace({ root, layout: "independent" }), code("WRONG_REPOSITORY"));
  const empty = await fixture(t);
  await put(empty, "backend/package.json", JSON.stringify({ name: PACKAGE_NAMES.backend }));
  await assert.rejects(discoverWorkspace({ root: empty }), code("LAYOUT_UNAVAILABLE"));
});

test("206 checks realpath escapes and rejects symlink output ancestors", async (t) => {
  const root = await fixture(t);
  const outside = await fixture(t);
  await put(root, "inside/file.mjs", "local");
  await put(outside, "file.mjs", "outside");
  assert.equal(await resolveExistingWithin(root, "inside/file.mjs"), path.join(root, "inside/file.mjs"));
  await symlink(outside, path.join(root, "outside-link"), process.platform === "win32" ? "junction" : "dir");
  await assert.rejects(resolveExistingWithin(root, "outside-link/file.mjs"), code("OUTSIDE_WORKSPACE"));
  await assert.rejects(assertWritableWithin(root, "outside-link/output.json"), code("OUTPUT_SYMLINK"));
  await symlink(path.join(root, "inside"), path.join(root, "inside-link"), process.platform === "win32" ? "junction" : "dir");
  await assert.rejects(assertWritableWithin(root, "inside-link/output.json"), code("OUTPUT_SYMLINK"));
  assert.equal(await assertWritableWithin(root, "new/nested/output.json"), path.join(root, "new/nested/output.json"));
});

test("206 stage policy allows recorded development changes but requires clean release", () => {
  const states = COMPONENTS.map((component) => ({ component, clean: component !== "delivery" }));
  assert.equal(enforceRepositoryStage(states), states);
  assert.throws(() => enforceRepositoryStage(states, { stage: "release" }), code("DIRTY_REPOSITORIES"));
  assert.throws(() => enforceRepositoryStage(states, { requireClean: true }), code("DIRTY_REPOSITORIES"));
  assert.equal(enforceRepositoryStage(states.map((state) => ({ ...state, clean: true })), { stage: "release" }).length, 6);
});

test("206 real Git readback binds the owned component branch, without writes or author identity", async () => {
  const state = await inspectRepository({ component: "delivery", directory: delivery });
  assert.equal(state.branch, "delivery");
  assert.match(state.commit, /^[a-f0-9]{40,64}$/);
  assert.equal(typeof state.clean, "boolean");
  await assert.rejects(inspectRepository({ component: "backend", directory: delivery }), code("WRONG_BRANCH"));
});

test("206 real temporary Git commands honor existing scratch and record selected status", async (t) => {
  const root = await fixture(t), repo = path.join(root, "repo"), home = path.join(root, "home"), temp = path.join(root, "tmp");
  for (const directory of [repo, home, temp]) await mkdir(directory);
  const git = process.env.COPYPASTE_NATIVE_WORKSPACE_206_GIT ?? (process.platform === "win32" ? "C:/Program Files/Git/cmd/git.exe" : "git");
  const env = { ...minimalSystemEnvironment(), HOME: home, USERPROFILE: home, TMP: temp, TEMP: temp, TMPDIR: temp, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: path.join(home, "no-global-config") };
  // Fixture-only plumbing: no product repository writes, commit command, author config or network.
  const localGit = (args, input = "") => new Promise((resolve, reject) => {
    const child = spawn(git, ["-C", repo, ...args], { env, shell: false, windowsHide: true, stdio: ["pipe", "pipe", "pipe"] });
    let output = "", error = "";
    const deadline = setTimeout(() => { child.kill("SIGKILL"); reject(new Error("fixture Git timeout")); }, 30000);
    child.stdout.on("data", (bytes) => output += bytes); child.stderr.on("data", (bytes) => error += bytes);
    child.once("error", reject); child.once("close", (status) => { clearTimeout(deadline); status === 0 ? resolve(output.trim()) : reject(new Error("fixture Git failed: " + sanitizeGitDiagnostic(error))); });
    child.stdin.end(input);
  });
  await localGit(["init", "--quiet", "--initial-branch=delivery"]);
  const tree = await localGit(["hash-object", "-w", "-t", "tree", "--stdin"]);
  const commit = await localGit(["hash-object", "-w", "-t", "commit", "--stdin"], "tree " + tree + "\nauthor Fixture <fixture@example.invalid> 1 +0000\ncommitter Fixture <fixture@example.invalid> 1 +0000\n\n206 inert fixture\n");
  await localGit(["update-ref", "refs/heads/delivery", commit]);
  const repository = { component: "delivery", directory: repo };
  assert.equal((await inspectRepository(repository, { git, env })).clean, true);
  await put(repo, "untracked-many/nested/file.txt", "fixture");
  const dirty = await inspectRepository(repository, { git, env });
  assert.equal(dirty.clean, false);
  assert.equal(dirty.statusChecked, true);
  assert.deepEqual(dirty.changes, ["?? untracked-many/"]);
  const metadataOnly = await inspectRepository(repository, { git, env, checkStatus: false });
  assert.equal(metadataOnly.clean, null);
  assert.equal(metadataOnly.statusChecked, false);
  assert.equal(metadataOnly.commit, commit);
  await assert.rejects(runGitReadOnly(git, ["-C", repo, "not-a-real-206-command"], { cwd: repo, env }), (error) => {
    assert.equal(error.code, "GIT_CHECK_FAILED");
    assert.equal(typeof error.details.causeCode, "number");
    assert.match(error.details.stderr, /not a git command/);
    assert.ok(error.details.stderr.length <= 2048);
    return true;
  });
  await assert.rejects(runGitReadOnly(git, ["--version"], { cwd: repo, env, maxBytes: 1 }), (error) => error.code === "GIT_CHECK_FAILED" && error.details.causeCode === "GIT_OUTPUT_LIMIT");
});

test("206 Git diagnostic causes redact URL credentials, token fields and control bytes", () => {
  const redacted = sanitizeGitDiagnostic("fatal https://user:password@private.invalid/path?token=SECRET token=SECRET api_key=SECRET ghp_FAKE0123456789 \u0000" + "x".repeat(5000));
  for (const value of ["password@", "token=SECRET", "api_key=SECRET", "ghp_FAKE0123456789", "\u0000"]) assert.equal(redacted.includes(value), false);
  assert.ok(redacted.length <= 2048);
});

test("206 metadata commands inherit only OS variables, never secrets, hooks or proxies", () => {
  const env = minimalSystemEnvironment({ PATH: "native-tools", SystemRoot: "C:/Windows", OPENAI_API_KEY: "not-propagated", DATABASE_URL: "not-propagated", NODE_OPTIONS: "--env-file=.env", GIT_DIR: "other-repo", HTTP_PROXY: "proxy", TMP: "outside" });
  assert.deepEqual(env, { PATH: "native-tools", SystemRoot: "C:/Windows" });
});
