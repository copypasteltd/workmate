import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { EventEmitter } from "node:events";
import { mkdir, mkdtemp, writeFile, readFile, stat, rm } from "node:fs/promises";
import { createRunControl, runOwnedProcess } from "../scripts/native-workspace-206-process-v1.mjs";
import { runStep, allocateRun, isolatedEnvironment, executePlan, createPlan, parseArguments } from "../scripts/native-workspace-206-v1.mjs";

const delivery = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
async function fixture(t) {
  const base = path.join(delivery, ".data", "native-process-206-tests");
  await mkdir(base, { recursive: true });
  const root = await mkdtemp(path.join(base, "case-"));
  const run = await allocateRun(root);
  const script = path.join(root, "inert-child.mjs");
  await writeFile(script, 'const mode=process.argv[2];process.stdout.write("ready\\n");if(mode==="zero")setTimeout(()=>process.exitCode=0,100);else if(mode==="flood"){const timer=setInterval(()=>process.stdout.write("x".repeat(65536)),1);}else setInterval(()=>{},1000);\n');
  const beforeRemove = [];
  t.after(async () => {
    for (const cleanup of beforeRemove) await cleanup(); // Owned processes release cwd before this unique fixture is removed.
    await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  });
  return { root, run, script, env: isolatedEnvironment(run.directory, process.execPath), beforeRemove: (cleanup) => beforeRemove.push(cleanup) };
}
const quick = { cleanupTimeoutMs: 100, closeTimeoutMs: 1000 };
function step(f, id = "001-inert", mode = "hang") { return { id, executable: process.execPath, args: [f.script, mode], cwd: f.root, timeoutMs: 1000 }; }
function plan(f, steps) { return { root: f.root, runDirectory: f.run.directory, mode: "execute", options: { execute: true, node: process.execPath, git: "git" }, blockers: [], bindings: [], steps }; }

test("206 deadline with failed tree-killer falls back to real child kill and preserves unknown receipt", async (t) => {
  const f = await fixture(t);
  let attempts = 0;
  const started = Date.now();
  const receipt = await runStep(step(f), f.env, f.run.directory, { processLimits: quick, processDependencies: { terminateTree: async () => { attempts += 1; throw Object.assign(new Error("owned killer denied"), { code: "EACCES" }); } } });
  assert.ok(Date.now() - started < 10000);
  assert.equal(attempts, 1);
  assert.equal(receipt.status, "unknown");
  assert.equal(receipt.timedOut, true);
  assert.equal(receipt.closeObserved, true);
  assert.equal(receipt.cleanupState, "unknown");
  assert.equal(receipt.cleanupError, "EACCES");
  assert.equal(JSON.parse(await readFile(path.join(f.run.directory, "logs", receipt.id + ".receipt.json"), "utf8")).status, "unknown");
});

test("206 hanging killer and failed fallback converge without a false child-close claim", async (t) => {
  const f = await fixture(t);
  let child;
  let closed = false;
  f.beforeRemove(async () => {
    if (!child || closed) return;
    await new Promise((resolve, reject) => {
      const deadline = setTimeout(() => reject(new Error("owned fixture child did not close after cleanup kill")), 5000);
      child.once("close", () => { clearTimeout(deadline); resolve(); });
      child.once("error", (error) => { clearTimeout(deadline); reject(error); });
      try { child.kill("SIGKILL"); } catch (error) { clearTimeout(deadline); reject(error); }
    });
  });
  const started = Date.now();
  const result = await runOwnedProcess(process.execPath, [f.script, "hang"], { cwd: f.root, env: f.env, timeoutMs: 200, cleanupTimeoutMs: 50, closeTimeoutMs: 100 }, { onSpawn: (owned) => { child = owned; owned.once("close", () => closed = true); }, terminateTree: () => new Promise(() => {}), killChild: () => false });
  assert.ok(Date.now() - started < 5000);
  assert.equal(result.closeObserved, false);
  assert.equal(result.cleanupState, "unknown");
  assert.equal(result.cleanupError, "TREE_CLEANUP_TIMEOUT");
  assert.equal(result.stopReason, "STEP_TIMEOUT");
});

test("206 unknown cleanup stops the run and never starts a following step", async (t) => {
  const f = await fixture(t);
  const second = step(f, "002-must-not-run", "zero");
  const result = await executePlan(plan(f, [step(f), second]), { recheck: async () => [], stepOptions: { processLimits: quick, processDependencies: { terminateTree: async () => ({ state: "unknown", error: "KILL_FAILED" }) } } });
  assert.equal(result.status, "unknown");
  assert.deepEqual(result.notRun, [second.id]);
  await assert.rejects(stat(path.join(f.run.directory, "logs", second.id + ".log")), { code: "ENOENT" });
});

test("206 signal followed by a real child exit0 remains interrupted and cannot continue", async (t) => {
  const f = await fixture(t), signals = new EventEmitter();
  const control = createRunControl({ signals });
  t.after(() => control.dispose());
  const second = step(f, "002-must-not-run", "zero");
  let cleanupCalls = 0;
  const result = await executePlan(plan(f, [step(f, "001-zero-on-cancel", "zero"), second]), {
    control, recheck: async () => [],
    stepOptions: { processLimits: { cleanupTimeoutMs: 2000, closeTimeoutMs: 1000 }, processDependencies: {
      onSpawn: (child) => child.stdout.once("data", () => { signals.emit("SIGTERM"); signals.emit("SIGINT"); }),
      terminateTree: (child) => { cleanupCalls += 1; return new Promise((resolve) => child.once("close", () => resolve({ state: "confirmed", error: null }))); },
    } },
  });
  assert.equal(result.status, "interrupted");
  assert.equal(result.stopReason, "SIGTERM");
  assert.equal(result.completed[0].exitCode, 0);
  assert.equal(result.completed[0].status, "interrupted");
  assert.equal(cleanupCalls, 1);
  assert.deepEqual(result.notRun, [second.id]);
});

test("206 cancellation between steps is sticky, and preflight cancellation dispatches nothing", async (t) => {
  const f = await fixture(t), control = createRunControl({ installSignals: false });
  const second = step(f, "002-must-not-run", "zero");
  const result = await executePlan(plan(f, [step(f, "001-zero", "zero"), second]), { control, recheck: async () => [], afterStep: () => control.cancel("SIGINT") });
  assert.equal(result.status, "interrupted");
  assert.deepEqual(result.notRun, [second.id]);
  await assert.rejects(createPlan(parseArguments(["--root", f.root]), { runDirectory: f.run.directory, control }), (error) => error.code === "RUN_INTERRUPTED");
});

test("206 flood is capped, LOG_LIMIT terminates once and writes bounded failure evidence", async (t) => {
  const f = await fixture(t);
  let calls = 0;
  const receipt = await runStep(step(f, "001-log-limit", "flood"), f.env, f.run.directory, { maxLogBytes: 8192, processLimits: quick, processDependencies: { terminateTree: async () => { calls += 1; return { state: "confirmed", error: null }; } } });
  assert.equal(receipt.status, "failed");
  assert.equal(receipt.stopReason, "LOG_LIMIT");
  assert.equal(calls, 1);
  assert.ok(receipt.logBytes <= 8192);
  assert.ok((await stat(receipt.log)).size <= 8192);
  assert.match(receipt.logSha256, /^[a-f0-9]{64}$/);
});
