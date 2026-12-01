/** Bounded lifecycle for one explicitly spawned, owned native-validation child. */
import path from "node:path";
import { spawn } from "node:child_process";

export function createRunControl({ signals = process, installSignals = true } = {}) {
  const controller = new AbortController();
  const cancel = (reason = "CANCELLED") => { if (!controller.signal.aborted) controller.abort(reason); };
  const interrupt = () => cancel("SIGINT"), terminate = () => cancel("SIGTERM");
  if (installSignals) { signals.on("SIGINT", interrupt); signals.on("SIGTERM", terminate); }
  return {
    signal: controller.signal, cancel,
    get cancelled() { return controller.signal.aborted; },
    get stopReason() { return controller.signal.aborted ? String(controller.signal.reason) : null; },
    throwIfCancelled() { if (controller.signal.aborted) { const error = new Error("Native validation interrupted; no further steps are authorized"); error.code = "RUN_INTERRUPTED"; error.details = { stopReason: String(controller.signal.reason) }; throw error; } },
    dispose() { if (installSignals) { signals.removeListener("SIGINT", interrupt); signals.removeListener("SIGTERM", terminate); } },
  };
}

/** Never kill by image name. Only this active child's PID/group and the owned killer. */
async function terminateOwnedTree(child, { env, cleanupTimeoutMs }) {
  if (!child.pid) return { state: "not-started", error: null };
  if (process.platform !== "win32") {
    try { process.kill(-child.pid, "SIGKILL"); return { state: "confirmed", error: null }; }
    catch (error) { return { state: error.code === "ESRCH" ? "confirmed" : "unknown", error: error.code === "ESRCH" ? null : error.code }; }
  }
  const system = Object.entries(env ?? {}).find(([key]) => key.toLowerCase() === "systemroot")?.[1] ?? "C:\\Windows";
  return new Promise((resolve) => {
    let settled = false;
    const killer = spawn(path.join(system, "System32/taskkill.exe"), ["/PID", String(child.pid), "/T", "/F"], { env, shell: false, windowsHide: true, stdio: "ignore" });
    const finish = (state, error) => { if (settled) return; settled = true; clearTimeout(timer); resolve({ state, error }); };
    const timer = setTimeout(() => {
      try { killer.kill("SIGKILL"); } catch {}
      killer.unref();
      finish("unknown", "TREE_CLEANUP_TIMEOUT");
    }, cleanupTimeoutMs);
    killer.once("error", (error) => finish("unknown", error.code ?? "TREE_CLEANUP_FAILED"));
    killer.once("close", (code) => finish(code === 0 ? "confirmed" : "unknown", code === 0 ? null : "TREE_CLEANUP_UNCONFIRMED"));
  });
}

/**
 * Result success requires a real close, no cancellation/timeout/output limit and
 * no unknown cleanup. Unknown closure detaches only owned handles and stops the
 * caller; it is never proof that remaining descendants stopped.
 * Test dependencies exercise kill failure against real inert child fixtures.
 */
export async function runOwnedProcess(executable, args, {
  cwd, env, timeoutMs = 120000, control, maxOutputBytes = 32 * 1024 * 1024,
  outputLimitCode = "OUTPUT_LIMIT", collect = false, onOutput = () => {},
  cleanupTimeoutMs = 10000, closeTimeoutMs = 5000,
} = {}, dependencies = {}) {
  for (const [name, value] of Object.entries({ timeoutMs, maxOutputBytes, cleanupTimeoutMs, closeTimeoutMs })) if (!Number.isSafeInteger(value) || value < 1) throw new Error("Invalid owned-child limit: " + name);
  const terminateTree = dependencies.terminateTree ?? terminateOwnedTree;
  const killChild = dependencies.killChild ?? ((child) => child.kill("SIGKILL"));
  if (control?.cancelled) return { exitCode: null, signal: null, spawnError: null, cancelled: true, stopReason: control.stopReason, timedOut: false, outputBytes: 0, retainedBytes: 0, closeObserved: true, cleanupState: "not-started", cleanupError: null, stdout: "", stderr: "" };
  return new Promise((resolve) => {
    let child, settled = false, stopping = false, cleanupDone = true, exited = false, closed = false;
    let exitCode = null, exitSignal = null, spawnError = null, stopReason = null, timedOut = false;
    let cleanupState = "not-required", cleanupError = null, outputBytes = 0, retainedBytes = 0;
    let timeout, closeTimer, cleanupTimer;
    const stdout = [], stderr = [];
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout); clearTimeout(closeTimer); clearTimeout(cleanupTimer);
      control?.signal.removeEventListener("abort", abort);
      if (!closed) {
        cleanupState = "unknown"; cleanupError ??= "CHILD_CLOSE_UNCONFIRMED";
        child?.stdout?.destroy(); child?.stderr?.destroy(); child?.stdin?.destroy(); child?.unref();
      }
      resolve({ exitCode, signal: exitSignal, spawnError, cancelled: Boolean(control?.cancelled), stopReason: control?.stopReason ?? stopReason, timedOut, outputBytes, retainedBytes, closeObserved: closed, cleanupState, cleanupError, stdout: collect ? Buffer.concat(stdout).toString("utf8") : "", stderr: collect ? Buffer.concat(stderr).toString("utf8") : "" });
    };
    const boundClose = () => {
      if (closeTimer || settled) return;
      closeTimer = setTimeout(() => { stopReason ??= "CHILD_CLOSE_TIMEOUT"; cleanupState = "unknown"; cleanupError ??= "CHILD_CLOSE_UNCONFIRMED"; finish(); }, closeTimeoutMs);
    };
    const fallback = () => {
      if (!closed && !exited) { try { if (!killChild(child)) cleanupError ??= "CHILD_KILL_UNCONFIRMED"; } catch (error) { cleanupError ??= error.code ?? "CHILD_KILL_FAILED"; } }
      boundClose();
      if (closed) finish();
    };
    const stop = (reason) => {
      stopReason ??= reason;
      if (stopping || settled) return;
      stopping = true;
      clearTimeout(timeout);
      if (closed || exited || !child?.pid) { cleanupDone = true; boundClose(); if (closed) finish(); return; }
      cleanupDone = false; cleanupState = "pending";
      let cleanupSettled = false;
      const afterCleanup = (result) => {
        if (cleanupSettled || settled) return;
        cleanupSettled = true; cleanupDone = true; clearTimeout(cleanupTimer);
        cleanupState = result?.state === "confirmed" ? "confirmed" : "unknown";
        cleanupError ??= result?.error ?? (cleanupState === "unknown" ? "TREE_CLEANUP_UNCONFIRMED" : null);
        fallback();
      };
      cleanupTimer = setTimeout(() => afterCleanup({ state: "unknown", error: "TREE_CLEANUP_TIMEOUT" }), cleanupTimeoutMs);
      Promise.resolve().then(() => terminateTree(child, { env, cleanupTimeoutMs })).then(afterCleanup, (error) => afterCleanup({ state: "unknown", error: error.code ?? "TREE_CLEANUP_FAILED" }));
    };
    const abort = () => stop(control.stopReason ?? "CANCELLED");
    const consume = (channel, bytes) => {
      if (settled || stopping) return;
      outputBytes += bytes.length;
      const remaining = maxOutputBytes - retainedBytes;
      const kept = bytes.subarray(0, Math.max(0, remaining));
      if (kept.length) {
        retainedBytes += kept.length;
        if (collect) (channel === "stdout" ? stdout : stderr).push(kept);
        try { onOutput(channel, kept); } catch (error) { stop(error.code ?? "LOG_WRITE_FAILED"); }
      }
      if (bytes.length > remaining) stop(outputLimitCode);
    };
    try {
      child = spawn(executable, args, { cwd, env, shell: false, detached: process.platform !== "win32", windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
      dependencies.onSpawn?.(child);
      timeout = setTimeout(() => { timedOut = true; stop("STEP_TIMEOUT"); }, timeoutMs);
      control?.signal.addEventListener("abort", abort, { once: true });
      if (control?.cancelled) abort();
      child.stdout.on("data", (bytes) => consume("stdout", bytes));
      child.stderr.on("data", (bytes) => consume("stderr", bytes));
      child.once("error", (error) => { spawnError = error.code ?? "SPAWN_FAILED"; });
      child.once("exit", (code, signal) => { exited = true; exitCode = code; exitSignal = signal; if (!stopping || cleanupDone) boundClose(); });
      child.once("close", (code, signal) => { closed = true; exitCode = code; exitSignal = signal; clearTimeout(timeout); if (cleanupDone) finish(); });
    } catch (error) { spawnError = error.code ?? "SPAWN_FAILED"; if (child?.pid) stop("SPAWN_FAILED"); else { closed = true; finish(); } }
  });
}
