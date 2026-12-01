/** Round 206: read-only workspace discovery. Historical launchers are unchanged. */
import path from "node:path";
import { realpath, readFile, stat, lstat } from "node:fs/promises";
import { runOwnedProcess } from "./native-workspace-206-process-v1.mjs";

export const COMPONENTS = Object.freeze(["backend", "web", "admin", "desktop", "extension", "delivery"]);
export const PACKAGE_NAMES = Object.freeze(Object.fromEntries(COMPONENTS.map((name) => [name, "@copypaste/" + (name === "backend" ? "platform" : name)])));
const LEGACY = Object.freeze(Object.fromEntries(COMPONENTS.map((name) => [name, "copypaste-" + (name === "backend" ? "platform" : name)])));
/** Git diagnostics are bounded data; never echo env values, URL credentials or tokens. */
export function sanitizeGitDiagnostic(value) {
  return String(value ?? "").slice(0, 4096)
    .replace(/(?:[a-z][a-z0-9+.-]*:\/\/)[^\s<>"']+/gi, "[redacted-url]")
    .replace(/\b(?:authorization|password|passwd|token|secret|api[_-]?key|credential)\s*[:=]\s*[^\s]+/gi, "[redacted-secret]")
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]+|sk-[A-Za-z0-9_-]{8,})\b/g, "[redacted-token]")
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "?").slice(0, 2048);
}

/** A single owned read-only Git child, with cancellation and bounded close. */
export async function runGitReadOnly(git, args, { cwd, env, timeoutMs = 120000, maxBytes = 16 * 1024 * 1024, control } = {}) {
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 300000) throw new Workspace206Error("INVALID_GIT_DEADLINE", "Git timeout must be in 1..300000 ms");
  const result = await runOwnedProcess(git, args, { cwd, env, timeoutMs, maxOutputBytes: maxBytes, outputLimitCode: "GIT_OUTPUT_LIMIT", collect: true, control });
  if (result.cancelled) throw new Workspace206Error("RUN_INTERRUPTED", "Read-only Git inspection interrupted", { stopReason: result.stopReason, cleanupState: result.cleanupState, cleanupError: result.cleanupError });
  const details = { operation: args.at(-1) === "--untracked-files=normal" ? "status" : args.includes("rev-parse") ? "rev-parse" : args.includes("symbolic-ref") ? "symbolic-ref" : "git-read", causeCode: result.timedOut ? "GIT_TIMEOUT" : result.stopReason ?? result.spawnError ?? result.exitCode, signal: result.signal, timedOut: result.timedOut, timeoutMs, outputBytes: result.outputBytes, cleanupState: result.cleanupState, cleanupError: result.cleanupError, closeObserved: result.closeObserved, stderr: sanitizeGitDiagnostic(result.stderr) };
  if (result.exitCode !== 0 || result.signal || result.stopReason || result.spawnError || !result.closeObserved || result.cleanupError) throw new Workspace206Error("GIT_CHECK_FAILED", "Read-only Git command failed", details);
  return result.stdout;
}

export class Workspace206Error extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.name = "Workspace206Error";
    this.code = code;
    this.details = details;
  }
}

export function isWithinWorkspace(root, target, { allowRoot = false, pathApi = path } = {}) {
  const relative = pathApi.relative(pathApi.resolve(root), pathApi.resolve(target));
  return (allowRoot && relative === "") || (relative !== "" && relative !== ".." && !relative.startsWith(".." + pathApi.sep) && !pathApi.isAbsolute(relative));
}

export function normalizeRelativePath(value, label = "path") {
  if (typeof value !== "string" || !value || value.length > 2048 || /[\x00-\x1f\x7f:]/.test(value)) {
    throw new Workspace206Error("UNSAFE_PATH", label + " must be a bounded relative path without control characters or drive/URL prefixes");
  }
  const normalized = value.replaceAll("\\", "/");
  const parts = normalized.split("/");
  if (normalized.startsWith("/") || parts.some((part) => part === "" || part === "." || part === ".." || part.startsWith("-"))) {
    throw new Workspace206Error("UNSAFE_PATH", label + " must not contain absolute, traversal, empty or option-like segments");
  }
  return parts.join("/");
}

export async function canonicalWorkspaceRoot(value) {
  if (typeof value !== "string" || !value || /[\x00-\x1f\x7f]/.test(value) || !path.isAbsolute(value)) {
    throw new Workspace206Error("ROOT_REQUIRED", "An explicit absolute --root workspace path is required; no environment or ancestor fallback is used");
  }
  try {
    const root = await realpath(path.resolve(value));
    if (!(await stat(root)).isDirectory()) throw new Error("not a directory");
    return root;
  } catch {
    throw new Workspace206Error("ROOT_UNAVAILABLE", "The explicit workspace root must be an existing directory", { root: path.resolve(value) });
  }
}

/** Resolve both lexical and filesystem containment. Symlink escapes fail closed. */
export async function resolveExistingWithin(root, relative, { directory = false, label = "workspace path" } = {}) {
  const clean = normalizeRelativePath(relative, label);
  const candidate = path.resolve(root, clean);
  if (!isWithinWorkspace(root, candidate)) throw new Workspace206Error("OUTSIDE_WORKSPACE", label + " escapes the workspace");
  let resolved;
  try { resolved = await realpath(candidate); }
  catch { throw new Workspace206Error("PATH_UNAVAILABLE", label + " does not exist", { path: candidate }); }
  if (!isWithinWorkspace(root, resolved)) throw new Workspace206Error("OUTSIDE_WORKSPACE", label + " resolves outside the workspace", { path: candidate });
  const info = await stat(resolved);
  if (directory ? !info.isDirectory() : !info.isFile()) throw new Workspace206Error("WRONG_PATH_TYPE", label + " has the wrong filesystem type", { path: candidate });
  return resolved;
}

/** Output paths cannot traverse symlinks (including links which currently point inside). */
export async function assertWritableWithin(root, relative) {
  const clean = normalizeRelativePath(relative, "output path");
  let current = root;
  const parts = clean.split("/");
  for (let index = 0; index < parts.length; index += 1) {
    current = path.join(current, parts[index]);
    try {
      const info = await lstat(current);
      if (info.isSymbolicLink()) throw new Workspace206Error("OUTPUT_SYMLINK", "Output paths may not contain symlinks", { path: current });
      if (index < parts.length - 1 && !info.isDirectory()) throw new Workspace206Error("WRONG_PATH_TYPE", "Output ancestor is not a directory", { path: current });
      const resolved = await realpath(current);
      if (!isWithinWorkspace(root, resolved, { allowRoot: true })) throw new Workspace206Error("OUTSIDE_WORKSPACE", "Output path escapes the workspace");
    } catch (error) {
      if (error.code === "ENOENT") break;
      throw error;
    }
  }
  return path.resolve(root, clean);
}

function candidates(layout) {
  const selected = [];
  if (layout === "auto" || layout === "independent") {
    for (const prefix of ["", "workmate/"]) selected.push({ name: "independent", prefix, paths: Object.fromEntries(COMPONENTS.map((name) => [name, prefix + name])) });
  }
  if (layout === "auto" || layout === "legacy") {
    for (const prefix of ["", "dev/"]) selected.push({ name: "legacy", prefix, paths: Object.fromEntries(COMPONENTS.map((name) => [name, prefix + LEGACY[name]])) });
  }
  return selected;
}

export async function discoverWorkspace({ root: rootInput, layout = "auto" }) {
  if (!["auto", "independent", "legacy"].includes(layout)) throw new Workspace206Error("INVALID_LAYOUT", "layout must be auto, independent or legacy");
  const root = await canonicalWorkspaceRoot(rootInput);
  const matches = [];
  for (const candidate of candidates(layout)) {
    // Only complete candidate groups count; do not mix independent and historical repositories.
    const present = await Promise.all(COMPONENTS.map(async (name) => {
      try { return (await stat(path.join(root, candidate.paths[name], "package.json"))).isFile(); }
      catch (error) { if (error.code === "ENOENT" || error.code === "ENOTDIR") return false; throw error; }
    }));
    if (!present.every(Boolean)) continue;
    const repositories = {};
    for (const name of COMPONENTS) {
      const directory = await resolveExistingWithin(root, candidate.paths[name], { directory: true, label: name + " repository" });
      const manifestPath = await resolveExistingWithin(root, candidate.paths[name] + "/package.json", { label: name + " manifest" });
      let manifest;
      try { manifest = JSON.parse(await readFile(manifestPath, "utf8")); }
      catch { throw new Workspace206Error("INVALID_MANIFEST", name + " package.json must be valid JSON"); }
      if (manifest.name !== PACKAGE_NAMES[name]) throw new Workspace206Error("WRONG_REPOSITORY", name + " package identity does not match", { expected: PACKAGE_NAMES[name], actual: manifest.name ?? null });
      repositories[name] = { component: name, directory, relative: candidate.paths[name], packageName: manifest.name, version: manifest.version ?? null };
    }
    const directories = Object.values(repositories).map((entry) => entry.directory);
    if (new Set(directories).size !== COMPONENTS.length || directories.some((dir, index) => directories.some((other, otherIndex) => index !== otherIndex && isWithinWorkspace(dir, other)))) {
      throw new Workspace206Error("OVERLAPPING_REPOSITORIES", "Every component must resolve to a separate, non-nested repository");
    }
    matches.push({ root, layout: candidate.name, prefix: candidate.prefix, repositories });
  }
  if (matches.length !== 1) throw new Workspace206Error(matches.length ? "AMBIGUOUS_LAYOUT" : "LAYOUT_UNAVAILABLE", matches.length ? "Multiple complete workspace layouts exist; use --layout and a narrower --root" : "No complete six-component workspace layout exists under --root", { matches: matches.map((match) => ({ layout: match.layout, prefix: match.prefix })) });
  return matches[0];
}

export function minimalSystemEnvironment(source = process.env) {
  const allowed = new Set(["path", "systemroot", "windir", "comspec", "pathext", "systemdrive", "number_of_processors", "processor_architecture"]);
  return Object.fromEntries(Object.entries(source).filter(([key, value]) => allowed.has(key.toLowerCase()) && typeof value === "string"));
}

export async function inspectRepository(repository, { git = "git", env = minimalSystemEnvironment(), checkStatus = true, timeoutMs = 120000, control } = {}) {
  const run = async (args) => {
    try {
      return await runGitReadOnly(git, ["-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false", "--no-optional-locks", "-C", repository.directory, ...args], { cwd: repository.directory, env: { ...env, GIT_TERMINAL_PROMPT: "0", GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: path.join(env.HOME ?? repository.directory, ".workmate-native-206-no-global-config"), TMP: env.TMP ?? repository.directory, TEMP: env.TEMP ?? repository.directory, TMPDIR: env.TMPDIR ?? repository.directory, HOME: env.HOME ?? repository.directory, USERPROFILE: env.USERPROFILE ?? repository.directory }, timeoutMs, control });
    } catch (error) { if (error.code === "RUN_INTERRUPTED") throw error; throw new Workspace206Error("GIT_CHECK_FAILED", "Cannot inspect real Git identity for " + repository.component, { ...error.details, operation: args[0], component: repository.component }); }
  };
  const top = await realpath((await run(["rev-parse", "--show-toplevel"])).trim());
  if (top !== repository.directory) throw new Workspace206Error("NOT_INDEPENDENT_REPOSITORY", repository.component + " must be its own Git worktree", { top });
  const branch = (await run(["symbolic-ref", "--quiet", "--short", "HEAD"])).trim();
  if (branch !== repository.component) throw new Workspace206Error("WRONG_BRANCH", repository.component + " must be checked out on its exact component branch", { branch, expected: repository.component });
  const commit = (await run(["rev-parse", "--verify", "HEAD"])).trim();
  if (!/^[a-f0-9]{40,64}$/.test(commit)) throw new Workspace206Error("INVALID_GIT_HEAD", "Repository HEAD is not a complete commit ID");
  const status = checkStatus ? await run(["status", "--porcelain=v1", "-z", "--untracked-files=normal"]) : null;
  return { component: repository.component, directory: repository.directory, branch, commit, statusChecked: checkStatus, clean: status === null ? null : status.length === 0, changes: status === null ? [] : status.split("\0").filter(Boolean) };
}

export function enforceRepositoryStage(states, { stage = "development", requireClean = false } = {}) {
  if (!["development", "release"].includes(stage)) throw new Workspace206Error("INVALID_STAGE", "stage must be development or release");
  if (stage === "release" || requireClean) {
    const dirty = states.filter((state) => !state.clean).map((state) => state.component);
    if (dirty.length) throw new Workspace206Error("DIRTY_REPOSITORIES", "A clean Git worktree is required for this stage; no stash, reset, commit or push is performed", { components: dirty });
  }
  return states;
}
