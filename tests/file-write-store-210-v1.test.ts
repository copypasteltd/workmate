import { test } from "node:test";
import assert from "node:assert/strict";
import { fork, type ChildProcess } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readFile, writeFile, mkdir, mkdtemp, rm, readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripTypeScriptTypes } from "node:module";
import { type FileCommand } from "../src/files.js";
import { LocalVault } from "../src/vault.js";
import { exclusive as withStoreLock } from "../src/lock.js";
import { EncryptedFolders, type Fault, type StoredJournal } from "./file-write-store-210-fixture.js";

// Native Windows Node + real CurrentUser DPAPI/AES. Explicitly not Electron UI,
// Chrome framing/auth, power-loss durability, or an adversarial same-user lock test.
// Runtime transpilation emits into our owned UUID root, not dist or old tests.
const desktop = path.resolve(fileURLToPath(new URL("../", import.meta.url)));
const base = path.join(desktop, ".data", "file-write-store210");
const timeout = 60_000;
type Reply = { type: string; pid?: number; ok?: boolean; data?: unknown; error?: string };
type Exit = { code: number | null; signal: NodeJS.Signals | null };

async function compileWorker(home: string): Promise<string> {
  const out = path.join(home, "compiled"), seen = new Set<string>();
  async function compile(sourceFile: string): Promise<string> {
    assert.ok(sourceFile.startsWith(desktop + path.sep), "only compile selected desktop source");
    const relative = path.relative(desktop, sourceFile).replace(/\.[cm]?ts$/, ".mjs");
    const emitted = path.join(out, relative);
    if (seen.has(sourceFile)) return emitted;
    seen.add(sourceFile);
    const text = await readFile(sourceFile, "utf8");
    const output = stripTypeScriptTypes(text, { mode: "transform", sourceUrl: sourceFile });
    // This deliberately handles only literal ES imports in the selected production
    // dependency graph, after stripping type-only imports. Never load third-party
    // packages, execute source during compilation, or replace production behavior.
    const imports = new Set<string>();
    const literalImports = /(^[ \t]*(?:import|export)[ \t]+(?:[^;"']*?\bfrom[ \t]*)?|\bimport\s*\(\s*)(["'])([^"'\r\n]+)\2/gm;
    const rewritten = output.replace(literalImports,
      (all, prefix: string, quote: string, specifier: string) => {
        if (!specifier.startsWith(".")) return all;
        assert.match(specifier, /^\.{1,2}\/[-\w./]+\.[cm]?js$/, "bounded literal production import");
        imports.add(specifier);
        return prefix + quote + specifier.replace(/\.[cm]?js$/, ".mjs") + quote;
      });
    for (const specifier of imports) {
      const dependency = path.resolve(path.dirname(sourceFile), specifier.replace(/\.js$/, ".ts").replace(/\.cjs$/, ".cts").replace(/\.mjs$/, ".mts"));
      await compile(dependency);
    }
    await mkdir(path.dirname(emitted), { recursive: true });
    await writeFile(emitted, rewritten);
    return emitted;
  }
  return compile(path.join(desktop, "tests", "file-write-store-210-fixture.ts"));
}
class OwnedChild {
  readonly child: ChildProcess;
  readonly exited: Promise<Exit>;
  readonly messages: Reply[] = [];
  private wake = new Set<() => void>();
  private end?: Exit;
  private failure?: Error;
  private output = "";
  constructor(worker: string, root: string, home: string) {
    this.child = fork(worker, ["--r210-worker", root], { execPath: process.execPath, execArgv: [],
      cwd: home, windowsHide: true, silent: true,
      env: { ...process.env, NODE_OPTIONS: "", ELECTRON_RUN_AS_NODE: "1", COPYPASTE_USER_DATA: root,
        HOME: path.join(home, "home"), USERPROFILE: path.join(home, "home"),
        APPDATA: path.join(home, "appdata"), LOCALAPPDATA: path.join(home, "localappdata"),
        TEMP: path.join(home, "temp"), TMP: path.join(home, "temp") } });
    this.child.stdout?.on("data", chunk => { this.output = (this.output + chunk).slice(-8192); });
    this.child.stderr?.on("data", chunk => { this.output = (this.output + chunk).slice(-8192); });
    this.child.on("message", message => { this.messages.push(message as Reply); this.notify(); });
    this.child.on("error", error => { this.failure = error; this.notify(); });
    this.exited = new Promise(resolve => this.child.once("close", (code, signal) => {
      this.end = { code, signal }; this.notify(); resolve(this.end);
    }));
  }
  private notify() { for (const wake of this.wake) wake(); }
  async send(value: object): Promise<void> {
    await new Promise<void>((resolve, reject) => this.child.send(value, error => error ? reject(error) : resolve()));
  }
  async message(type: string): Promise<Reply> {
    const deadline = Date.now() + 30_000;
    while (true) {
      const found = this.messages.find(message => message.type === type);
      if (found) return found;
      const fatal = this.messages.find(message => message.type === "fatal");
      if (fatal) throw new Error("R210 worker failed: " + fatal.error);
      if (this.failure) throw this.failure;
      if (this.end) throw new Error("R210 worker exited before " + type + ": " + JSON.stringify(this.end) + " " + this.output);
      const left = deadline - Date.now();
      if (left <= 0) throw new Error("R210 worker message timed out: " + type + " " + this.output);
      await new Promise<void>((resolve, reject) => {
        const wake = () => { clearTimeout(timer); this.wake.delete(wake); resolve(); };
        const timer = setTimeout(() => { this.wake.delete(wake); reject(new Error("R210 worker message timed out: " + type)); }, left);
        this.wake.add(wake);
      });
    }
  }
  async drain(): Promise<Exit> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try { return await Promise.race([this.exited, new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => reject(new Error("R210 owned Node child did not drain")), 10_000);
    })]); } finally { if (timer) clearTimeout(timer); }
  }
  async stop(): Promise<void> {
    if (!this.end) this.child.kill("SIGKILL"); // Exact ChildProcess handle, never a global PID sweep.
    await this.drain(); // close means all stdio/IPC have drained, not merely exit.
  }
}
async function fixture() {
  assert.equal(process.platform, "win32", "real LocalVault requires native Windows, not a mock or skip");
  await mkdir(base, { recursive: true });
  const home = await mkdtemp(path.join(base, "r210-" + randomUUID() + "-"));
  const root = path.join(home, "profile"), selected = path.join(home, "已选目录 space"), children = new Set<OwnedChild>();
  const isolated = { COPYPASTE_USER_DATA: root, HOME: path.join(home, "home"), USERPROFILE: path.join(home, "home"),
    APPDATA: path.join(home, "appdata"), LOCALAPPDATA: path.join(home, "localappdata"), TEMP: path.join(home, "temp"), TMP: path.join(home, "temp") };
  const prior = Object.keys(isolated).map(key => [key, process.env[key]] as const);
  Object.assign(process.env, isolated);
  const restoreEnvironment = () => { for (const [key, value] of prior) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  } };
  const store = new EncryptedFolders(root), files = store.files();
  let worker: string, grant: Awaited<ReturnType<typeof files.grant>>;
  try {
    await Promise.all([root, selected, "home", "temp", "appdata", "localappdata"].map(p => mkdir(path.isAbsolute(p) ? p : path.join(home, p), { recursive: true })));
    worker = await compileWorker(home);
    grant = await files.grant(selected, true);
  } catch (error) {
    try { assert.equal(path.dirname(home), base); await rm(home, { recursive: true, force: true }); }
    finally { restoreEnvironment(); }
    throw error;
  }
  function command(content = "private body · 香港 · " + randomUUID()): FileCommand {
    return { operation: "file.write", grant_id: grant.id, path: "唯一输出-" + randomUUID() + ".txt", content, request_id: randomUUID() };
  }
  async function child(command?: FileCommand, fault?: Fault): Promise<OwnedChild> {
    assert.ok([...children].filter(c => !c.child.killed && c.child.exitCode === null).length < 2, "at most two owned workers live");
    const owned = new OwnedChild(worker, root, home); children.add(owned);
    await owned.send(command ? { action: "execute", command, fault } : { action: "hold-lock" });
    await owned.message(command ? "ready" : "held");
    return owned;
  }
  async function execute(command: FileCommand, fault?: Fault): Promise<Reply> {
    const owned = await child(command, fault); await owned.send({ go: true });
    const reply = await owned.message("result"), exit = await owned.drain();
    assert.equal(exit.code, fault ? 73 : 0); return reply;
  }
  async function close() {
    try {
      const failures = await Promise.allSettled([...children].map(child => child.stop()));
      const failed = failures.find(result => result.status === "rejected");
      if (failed?.status === "rejected") throw failed.reason; // Keep root if process cleanup is not confirmed.
      assert.equal(path.dirname(home), base); assert.ok(path.basename(home).startsWith("r210-"));
      await rm(home, { recursive: true, force: true });
    } finally { restoreEnvironment(); }
  }
  return { home, root, selected, store, files, grant, command, child, execute, close };
}
function requireSuccess(reply: Reply) { assert.equal(reply.ok, true, reply.error); return reply.data; }
function requireUnknown(reply: Reply) { assert.equal(reply.ok, false); assert.match(reply.error ?? "", /outcome unknown/i); }
async function absent(filename: string) { await assert.rejects(stat(filename), { code: "ENOENT" }); }
async function snapshot(filename: string) {
  const [bytes, info] = await Promise.all([readFile(filename), stat(filename, { bigint: true })]);
  return { sha256: createHash("sha256").update(bytes).digest("hex"), bytes: info.size, mtimeNs: info.mtimeNs, ino: info.ino };
}

// 1. Across LocalVault instances and a fresh native Node process. The decrypted
// journal necessarily contains the private grant root; only intent metadata is path-free.
test("M210 real AES store is private, authenticated, and committed receipts survive fresh instances", { timeout }, async () => {
  const f = await fixture();
  try {
    const c = f.command(), expected = requireSuccess({ type: "result", ok: true, data: await f.files.execute(c) });
    const before = await snapshot(path.join(f.selected, c.path));
    const encrypted = await readFile(f.store.filename);
    assert.equal(encrypted.subarray(0, 8).toString(), "CPVAULT1");
    for (const secret of [c.content!, c.path, f.selected, c.request_id]) assert.equal(encrypted.includes(Buffer.from(secret)), false);
    const plaintext = await new LocalVault(f.root).decrypt(encrypted), journal = JSON.parse(plaintext) as StoredJournal;
    assert.equal(plaintext.includes(c.content!), false); assert.equal(journal.fileWritesVersion, 1);
    const intent = journal.writeIntents![c.request_id];
    assert.deepEqual(Object.keys(intent).sort(), ["digest", "grantId", "protocol", "requestId", "result", "rootHash", "state"].sort());
    assert.equal(intent.state, "succeeded"); assert.equal(intent.requestId, c.request_id); assert.equal(intent.grantId, c.grant_id);
    assert.match(intent.rootHash, /^[a-f0-9]{64}$/); assert.equal(intent.digest, createHash("sha256").update(JSON.stringify(c)).digest("hex"));
    assert.equal(JSON.stringify(intent).includes(f.selected), false); assert.equal(JSON.stringify(intent).includes(c.content!), false);
    assert.deepEqual(await new EncryptedFolders(f.root).files().execute(c), expected);
    assert.deepEqual(requireSuccess(await f.execute(c)), expected);
    assert.deepEqual(await snapshot(path.join(f.selected, c.path)), before);
    const altered = Buffer.from(encrypted); altered[altered.length - 1] ^= 1;
    await assert.rejects(new LocalVault(f.root).decrypt(altered));
    // A committed receipt is not a promise to recreate an externally deleted file.
    await unlink(path.join(f.selected, c.path));
    assert.deepEqual(requireSuccess(await f.execute(c)), expected); await absent(path.join(f.selected, c.path));
  } finally { await f.close(); }
});

test("M210 two native processes with same grant/ID/digest have one file effect and one committed receipt", { timeout }, async () => {
  const f = await fixture();
  try {
    const c = f.command(), a = await f.child(c), b = await f.child(c);
    await Promise.all([a.send({ go: true }), b.send({ go: true })]);
    const [ra, rb] = await Promise.all([a.message("result"), b.message("result")]);
    assert.deepEqual(requireSuccess(ra), requireSuccess(rb));
    assert.deepEqual((await Promise.all([a.drain(), b.drain()])).map(exit => exit.code), [0, 0]);
    assert.equal(await readFile(path.join(f.selected, c.path), "utf8"), c.content);
    assert.deepEqual(await readdir(f.selected), [c.path]);
    const before = await snapshot(path.join(f.selected, c.path));
    assert.deepEqual(requireSuccess(await f.execute(c)), ra.data);
    assert.deepEqual(await snapshot(path.join(f.selected, c.path)), before);
    const journal = await f.store.load(); assert.equal(Object.keys(journal.writeIntents!).length, 1);
    assert.equal(journal.writeIntents![c.request_id].state, "succeeded");
  } finally { await f.close(); }
});

test("M210 two native processes with same ID and different digests reject exactly one without a second effect", { timeout }, async () => {
  const f = await fixture();
  try {
    const c = f.command(), changed = { ...c, content: "different secret " + randomUUID() };
    const a = await f.child(c), b = await f.child(changed);
    await Promise.all([a.send({ go: true }), b.send({ go: true })]);
    const replies = await Promise.all([a.message("result"), b.message("result")]);
    assert.equal(replies.filter(reply => reply.ok).length, 1);
    const rejected = replies.find(reply => !reply.ok)!; assert.match(rejected.error ?? "", /reused|different input/i);
    await Promise.all([a.drain(), b.drain()]);
    const winner = replies[0].ok ? c : changed;
    assert.equal(await readFile(path.join(f.selected, c.path), "utf8"), winner.content);
    assert.deepEqual(await readdir(f.selected), [c.path]);
    assert.equal((await f.store.load()).writeIntents![c.request_id].digest, createHash("sha256").update(JSON.stringify(winner)).digest("hex"));
  } finally { await f.close(); }
});

test("M210 forced child exit after durable prepared fence never automatically executes on restart, even with target absent", { timeout }, async () => {
  const f = await fixture();
  try {
    const c = f.command(), owned = await f.child(c, "prepared-hold");
    await owned.send({ go: true }); await owned.message("prepared");
    assert.equal((await f.store.load()).writeIntents![c.request_id].state, "prepared");
    await absent(path.join(f.selected, c.path));
    await owned.stop();
    requireUnknown(await f.execute(c)); await absent(path.join(f.selected, c.path));
    requireUnknown(await f.execute(c)); await absent(path.join(f.selected, c.path));
    assert.equal((await f.store.load()).writeIntents![c.request_id].state, "prepared");
    // The old owner is confirmed dead before allowing the production lock to recover.
    await absent(path.join(f.root, "folders.lock"));
  } finally { await f.close(); }
});

for (const fault of ["final-before-save", "final-after-save"] as const) {
  test("M210 effects then " + fault + " and process exit retain restart fence, never an old cached success", { timeout }, async () => {
    const f = await fixture();
    try {
      const c = f.command(); requireUnknown(await f.execute(c, fault));
      assert.equal(await readFile(path.join(f.selected, c.path), "utf8"), c.content);
      const before = await snapshot(path.join(f.selected, c.path)), journal = await f.store.load();
      assert.equal(journal.writeIntents![c.request_id].state, "prepared");
      if (fault === "final-after-save") assert.equal((journal.completed[c.request_id].result as { created: boolean }).created, true);
      else assert.equal(journal.completed[c.request_id], undefined);
      requireUnknown(await f.execute(c)); assert.deepEqual(await snapshot(path.join(f.selected, c.path)), before);
      await unlink(path.join(f.selected, c.path));
      requireUnknown(await f.execute(c)); await absent(path.join(f.selected, c.path));
    } finally { await f.close(); }
  });
}

test("M210 revoke and signout revokeAll clear grants/cache but retain metadata fences and forbid ID reuse", { timeout }, async () => {
  const f = await fixture();
  try {
    const c = f.command(); requireSuccess(await f.execute(c));
    const committed = (await f.store.load()).writeIntents![c.request_id];
    await new EncryptedFolders(f.root).files().revoke(f.grant.id);
    assert.deepEqual((await f.store.load()).writeIntents![c.request_id], committed);
    assert.equal((await f.execute(c)).ok, false);
    const prepared = f.command(), newGrant = await f.files.grant(f.selected, true); prepared.grant_id = newGrant.id;
    const owned = await f.child(prepared, "prepared-hold"); await owned.send({ go: true }); await owned.message("prepared"); await owned.stop();
    const before = (await f.store.load()).writeIntents;
    await new EncryptedFolders(f.root).files().revokeAll(); // Actual main auth.changed signout cleanup contract.
    const cleared = await f.store.load(); assert.deepEqual(cleared.grants, []); assert.deepEqual(cleared.completed, {});
    assert.deepEqual(cleared.writeIntents, before);
    const reselected = await f.files.grant(f.selected, true);
    for (const old of [c, prepared]) {
      const reply = await f.execute({ ...old, grant_id: reselected.id });
      assert.equal(reply.ok, false); assert.match(reply.error ?? "", /reused|different input|outcome unknown/i);
    }
    await absent(path.join(f.selected, prepared.path));
    assert.equal(Object.keys((await f.store.load()).writeIntents!).length, 2);
  } finally { await f.close(); }
});

test("M210 original store lock recovers a confirmed-dead holder but bounds and preserves unrelated live or ownerless locks", { timeout }, async () => {
  const f = await fixture();
  try {
    const holder = await f.child(); await holder.stop();
    let entered = false;
    await withStoreLock(f.root, async () => { entered = true; }); assert.equal(entered, true);
    const lock = path.join(f.root, "folders.lock"); await mkdir(lock);
    await writeFile(path.join(lock, "owner"), String(process.pid));
    await writeFile(path.join(lock, "unrelated-identity"), randomUUID());
    const marker = await readFile(path.join(lock, "unrelated-identity"), "utf8");
    let calls = 0, start = Date.now();
    await assert.rejects(withStoreLock(f.root, async () => { calls++; }), /still running|lock|quarantin/i);
    assert.ok(Date.now() - start < 15_000, "live owner lock rejection must be bounded");
    assert.equal(calls, 0); assert.equal(await readFile(path.join(lock, "owner"), "utf8"), String(process.pid));
    assert.equal(await readFile(path.join(lock, "unrelated-identity"), "utf8"), marker);
    await unlink(path.join(lock, "owner")); start = Date.now();
    await assert.rejects(withStoreLock(f.root, async () => { calls++; }), /still running|lock|quarantin/i);
    assert.ok(Date.now() - start < 15_000, "ownerless lock rejection must be bounded");
    assert.equal(calls, 0); assert.equal(await readFile(path.join(lock, "unrelated-identity"), "utf8"), marker);
    // No stale PID was fabricated and no unrelated path was unlinked by tests.
  } finally { await f.close(); }
});
