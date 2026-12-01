import assert from "node:assert/strict";
import { fork, type ChildProcess } from "node:child_process";
import { randomUUID } from "node:crypto";
import { existsSync, writeFileSync } from "node:fs";
import { mkdir, rm, rmdir } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { exclusive } from "../src/lock.js";

export type LockMessage210 = { type: string; pid?: number; error?: string; elapsed?: number };
export type LockChild210 = {
  process: ChildProcess; messages: LockMessage210[];
  wait(type: string, timeout?: number): Promise<LockMessage210>;
  send(type: string): void; closed: Promise<void>; output(): string;
};
const loader = pathToFileURL(createRequire(import.meta.url).resolve("tsx")).href;
const owner210 = (pid: number) => ({ protocol: 1, pid, token: randomUUID() });
export { owner210 };

export async function lockFixture210() {
  const root = path.join(os.tmpdir(), `store-lock-210-${randomUUID()}`);
  await mkdir(root);
  const children: LockChild210[] = [];
  function child(mode = "hold", deadPid = 0): LockChild210 {
    const id = randomUUID();
    const process = fork(fileURLToPath(import.meta.url), ["--lock-child-210", root, id, mode, String(deadPid)], {
      execArgv: ["--import", loader], stdio: ["ignore", "pipe", "pipe", "ipc"], cwd: root,
    });
    let output = "", closed = false;
    const messages: LockMessage210[] = [];
    const pending = new Set<() => void>();
    process.stdout?.on("data", data => { output += String(data); });
    process.stderr?.on("data", data => { output += String(data); });
    process.on("message", message => { messages.push(message as LockMessage210); for (const wake of pending) wake(); });
    process.on("error", error => { output += String(error); });
    const done = new Promise<void>(resolve => process.once("close", () => { closed = true; for (const wake of pending) wake(); resolve(); }));
    const handle: LockChild210 = {
      process, messages, closed: done, output: () => output,
      send(type) { assert.equal(process.connected, true, output); process.send({ type }); },
      wait(type, timeout = 12000) {
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => { pending.delete(wake); reject(new Error(`Timed out waiting for ${type}: ${JSON.stringify(messages)} ${output}`)); }, timeout);
          const wake = () => {
            const message = messages.find(item => item.type === type);
            if (message) { clearTimeout(timer); pending.delete(wake); resolve(message); }
            else if (closed) { clearTimeout(timer); pending.delete(wake); reject(new Error(`Child closed before ${type}: ${JSON.stringify(messages)} ${output}`)); }
          };
          pending.add(wake); wake();
        });
      },
    };
    children.push(handle); return handle;
  }
  return { root, child,
    lock: path.join(root, "folders.lock"), guard: path.join(root, "folders.lock.guard"),
    probeRelease: (pid: number) => path.join(root, `${pid}.probe-release`),
    async deadPid() {
      const process = child("dead"); await process.wait("ready");
      const pid = process.process.pid!; process.send("exit"); await process.closed;
      assert.equal(process.process.exitCode, 0, process.output());
      assert.throws(() => globalThis.process.kill(pid, 0), (error: any) => error.code === "ESRCH");
      return pid;
    },
    async clean() {
      // Never signal a discovered PID or a process name. Only these exact owned
      // ChildProcess handles may be stopped; drain them before removing the root.
      for (const process of children) {
        if (process.process.exitCode === null && process.process.signalCode === null) process.process.kill("SIGKILL");
      }
      await Promise.all(children.map(process => process.closed));
      await rm(root, { recursive: true, force: true });
    },
  };
}

async function runChild210() {
  const [, , , root, id, mode, deadText] = process.argv;
  const deadPid = Number(deadText), began = Date.now();
  const send = (message: LockMessage210) => process.send?.(message);
  const wait = (type: string) => new Promise<void>((resolve, reject) => {
    const timeout = setTimeout(() => { process.off("message", receive); reject(new Error(`Missing ${type}`)); }, 20000);
    const receive = (message: any) => { if (message?.type === type) { clearTimeout(timeout); process.off("message", receive); resolve(); } };
    process.on("message", receive);
  });
  const start = wait(mode === "dead" ? "exit" : "start");
  send({ type: "ready", pid: process.pid });
  await start;
  if (mode === "dead") return;
  if (mode === "pause-stale" || mode === "eperm" || mode === "replace-guard") {
    const kill = process.kill.bind(process);
    process.kill = ((pid: number, signal: number | NodeJS.Signals = "SIGTERM") => {
      if (pid === deadPid && signal === 0) {
        if (mode === "eperm") throw Object.assign(new Error("fixture EPERM"), { code: "EPERM" });
        if (mode === "replace-guard") {
          writeFileSync(path.join(root, "folders.lock.guard", "owner"), JSON.stringify(owner210(process.pid)));
          throw Object.assign(new Error("fixture EPERM"), { code: "EPERM" });
        }
        writeFileSync(path.join(root, `${process.pid}.probe`), id);
        send({ type: "probe", pid: process.pid });
        const deadline = Date.now() + 10000;
        while (!existsSync(path.join(root, `${process.pid}.probe-release`))) {
          if (Date.now() >= deadline) throw new Error("Stale probe gate timeout");
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10);
        }
      }
      return kill(pid, signal);
    }) as typeof process.kill;
  }
  send({ type: "started", pid: process.pid });
  const released = wait("release");
  // Prevent an unhandled rejection if an acquire failure means no callback.
  void released.catch(() => {});
  try {
    await exclusive(root, async () => {
      const sentinel = path.join(root, "callback-sentinel");
      await mkdir(sentinel); // Real cross-process re-entry sentinel; no mocks.
      send({ type: "entered", pid: process.pid });
      try { await released; } finally { await rmdir(sentinel); }
    });
    send({ type: "done", elapsed: Date.now() - began });
  } catch (error) { send({ type: "failure", error: String(error), elapsed: Date.now() - began }); }
}

if (process.argv[2] === "--lock-child-210") {
  runChild210().then(() => {
    process.send?.({ type: "finished" }, () => { process.disconnect?.(); process.exit(0); });
  }, error => {
    process.send?.({ type: "fixture-error", error: String(error) }, () => process.exit(1));
  });
}
