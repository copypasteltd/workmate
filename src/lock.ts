import { randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, rmdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { performance } from "node:perf_hooks";

type Owner = { protocol: 1; pid: number; token: string };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const ATTEMPTS = 100, RETRY_MS = 50, WAIT_MS = 5000;
const busy = () => new Error("Another local file operation is still running");
async function pause(deadline: number) {
  const remaining = deadline - performance.now();
  if (remaining > 0) await new Promise<void>(resolve => setTimeout(resolve, Math.min(RETRY_MS, remaining)));
}
const code = (error: unknown) => (error as NodeJS.ErrnoException)?.code;

function parseOwner(text: string): Owner | { pid: number } | undefined {
  if (/^[1-9][0-9]*$/.test(text.trim())) {
    const pid = Number(text.trim());
    return Number.isSafeInteger(pid) && pid <= 0x7fffffff ? { pid } : undefined;
  }
  try {
    const owner: unknown = JSON.parse(text);
    if (!owner || typeof owner !== "object") return;
    const value = owner as Partial<Owner>;
    if (value.protocol === 1 && Number.isSafeInteger(value.pid) && value.pid! > 0 &&
        value.pid! <= 0x7fffffff && typeof value.token === "string" && UUID.test(value.token))
      return { protocol: 1, pid: value.pid!, token: value.token };
  } catch { /* Unknown/partial owners fail closed. */ }
}

// Cooperative, same-user metadata protocol; not a defense against malicious
// same-user filesystem changes. Only the mkdir guard is the arbitration point:
// token-then-rm alone would not make stale reclamation atomic. A crashed guard
// holder (including an ownerless guard) requires manually confirmed recovery.
export async function exclusive<T>(root: string, fn: () => Promise<T>): Promise<T> {
  const acquireDeadline = performance.now() + WAIT_MS;
  await mkdir(path.resolve(root), { recursive: true });
  const parent = await realpath(path.resolve(root));
  const identity = await lstat(parent);
  const lock = path.join(parent, "folders.lock"), guard = path.join(parent, "folders.lock.guard");
  const owner: Owner = { protocol: 1, pid: process.pid, token: randomUUID() };

  async function validate(directory: string) {
    if ((directory !== lock && directory !== guard) || path.dirname(directory) !== parent)
      throw new Error("Invalid lock path");
    const current = await lstat(parent);
    if (!current.isDirectory() || current.isSymbolicLink() || current.dev !== identity.dev ||
        current.ino !== identity.ino || await realpath(parent) !== parent)
      throw new Error("Invalid lock parent");
  }

  async function readOwner(directory: string) {
    await validate(directory);
    try {
      const directoryStat = await lstat(directory);
      if (!directoryStat.isDirectory() || directoryStat.isSymbolicLink()) return;
      const file = path.join(directory, "owner"), fileStat = await lstat(file);
      if (!fileStat.isFile() || fileStat.isSymbolicLink() || fileStat.size > 1024) return;
      return parseOwner(await readFile(file, "utf8"));
    } catch (error) {
      if (["ENOENT", "ENOTDIR", "EACCES", "EPERM"].includes(code(error) ?? "")) return;
      throw error;
    }
  }

  async function removeOwned(directory: string, expected: Owner | { pid: number }) {
    const current = await readOwner(directory);
    if (!current || current.pid !== expected.pid ||
        ("token" in expected ? !("token" in current) || current.token !== expected.token : "token" in current))
      return false;
    // Do not recursively delete unexpected contents, even in a known lock dir.
    const entries = await readdir(directory);
    if (entries.length !== 1 || entries[0] !== "owner") return false;
    await validate(directory);
    await unlink(path.join(directory, "owner"));
    await rmdir(directory);
    return true;
  }

  async function tryGuard(deadline: number): Promise<Owner | undefined> {
    await validate(guard);
    if (performance.now() >= deadline) return;
    try { await mkdir(guard); }
    catch (error) { if (code(error) === "EEXIST") return; throw error; }
    const gate: Owner = { protocol: 1, pid: process.pid, token: randomUUID() };
    // Failure/crash during initialization deliberately leaves a closed guard.
    await writeFile(path.join(guard, "owner"), JSON.stringify(gate), { flag: "wx", mode: 0o600 });
    return gate;
  }

  async function tryAcquire() {
    await validate(lock);
    try { await mkdir(lock); }
    catch (error) {
      if (code(error) !== "EEXIST") throw error;
      const previous = await readOwner(lock);
      if (!previous) return false;
      try { process.kill(previous.pid, 0); return false; }
      catch (error) { if (code(error) !== "ESRCH") return false; }
      // Read, ESRCH decision, remove and replacement all occur under this guard.
      if (!await removeOwned(lock, previous)) return false;
      await mkdir(lock);
    }
    await writeFile(path.join(lock, "owner"), JSON.stringify(owner), { flag: "wx", mode: 0o600 });
    return true;
  }

  let held = false;
  for (let attempt = 0; attempt < ATTEMPTS && performance.now() < acquireDeadline; attempt++) {
    const gate = await tryGuard(acquireDeadline);
    if (gate) {
      try { if (performance.now() < acquireDeadline) held = await tryAcquire(); }
      finally {
        if (!await removeOwned(guard, gate)) throw new Error("Local file operation guard ownership changed; manual recovery required");
      }
      if (held) break;
    }
    // Include filesystem work in the wait budget; never add a full sleep after
    // it expires. An already-held guard must still finish safe metadata cleanup.
    if (performance.now() >= acquireDeadline) break;
    await pause(acquireDeadline);
  }
  if (!held) throw busy();
  try {
    return await fn(); // The long-running callback never holds the metadata guard.
  } finally {
    const releaseDeadline = performance.now() + WAIT_MS;
    let released = false;
    for (let attempt = 0; attempt < ATTEMPTS && performance.now() < releaseDeadline; attempt++) {
      const gate = await tryGuard(releaseDeadline);
      if (gate) {
        try { await removeOwned(lock, owner); released = true; }
        finally {
          if (!await removeOwned(guard, gate)) throw new Error("Local file operation guard ownership changed; manual recovery required");
        }
        break;
      }
      if (performance.now() >= releaseDeadline) break;
      await pause(releaseDeadline);
    }
    if (!released) throw busy();
  }
}
