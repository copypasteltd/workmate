import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { mkdir, mkdtemp, writeFile, readFile, readdir, rename, symlink, unlink, rm, lstat, realpath } from "node:fs/promises";
import { LocalFiles, newGrant, publicGrant, type FileCommand, type Journal } from "../src/files.js";
import { captureRootIdentity, rootReselectMessage } from "../src/file-grant-root.js";

// Native filesystem only. Junction creation errors are test failures, never skips.
// All fixtures are owned UUID directories under the repository, not OS tmp.
const fixtureBase = fileURLToPath(new URL("../../.data/file-grant-root210/", import.meta.url));
async function fixture() {
  await mkdir(fixtureBase, { recursive: true });
  const home = await mkdtemp(path.join(fixtureBase, randomUUID() + "-"));
  const root = path.join(home, "selected"), other = path.join(home, "unselected"), held = path.join(home, "original-held");
  await mkdir(root); await mkdir(other);
  await writeFile(path.join(root, "shared.txt"), "selected bytes");
  await writeFile(path.join(other, "shared.txt"), "UNSELECTED SECRET");
  await writeFile(path.join(other, "private-only.txt"), "UNSELECTED LIST ITEM");
  let journal: Journal = { grants: [], completed: {} };
  let afterSave: undefined | (() => Promise<void>);
  const files = new LocalFiles(async () => structuredClone(journal), async next => {
    journal = structuredClone(next);
    // Write-ahead saves precede I/O. Fire only at a saved completed-success boundary.
    const completedSuccess = Object.values(next.completed).some(entry => entry.outcome !== "unknown");
    if (completedSuccess && afterSave) { const hook = afterSave; afterSave = undefined; await hook(); }
  });
  return { home, root, other, held, files,
    get journal() { return journal; },
    armSave(hook: () => Promise<void>) { afterSave = hook; },
    async close() { await rm(home, { recursive: true, force: true }); },
  };
}
async function directoryLink(target: string, link: string) {
  await symlink(target, link, process.platform === "win32" ? "junction" : "dir");
}
function command(grant: { id: string }, operation: FileCommand["operation"], name?: string): FileCommand {
  return { operation, grant_id: grant.id, path: name ?? (operation === "file.list" ? "." : "shared.txt"),
    request_id: randomUUID(), ...(operation === "file.write" ? { content: "created bytes" } : {}) };
}
async function deniedRoot(run: Promise<unknown>, localPaths: string[]) {
  await assert.rejects(run, (error: unknown) => {
    assert.ok(error instanceof Error); assert.equal(error.message, rootReselectMessage);
    for (const localPath of localPaths) assert.ok(!error.message.includes(localPath));
    return true;
  });
}

test("M209 root pin is private, versioned, stable and preserves synchronous issuance", async () => {
  const f = await fixture();
  try {
    const g = await f.files.grant(f.root, true);
    const stored = f.journal.grants[0], pin = stored.root_identity!;
    const stat = await lstat(f.root, { bigint: true });
    assert.equal(pin.protocol, 1); assert.equal(pin.canonical, await realpath(f.root));
    assert.equal(pin.dev, String(stat.dev)); assert.equal(pin.ino, String(stat.ino)); assert.ok(stat.ino > 0n);
    for (const exposed of [g, publicGrant(stored), ...(await f.files.grants())]) {
      assert.equal("root" in exposed, false); assert.equal("root_identity" in exposed, false);
      assert.ok(!JSON.stringify(exposed).includes(f.home));
      assert.equal(exposed.label, path.basename(f.root));
    }
    const issued = newGrant(f.root);
    assert.equal(typeof issued.id, "string"); assert.deepEqual(issued.root_identity, pin);
    assert.equal("then" in issued, false);
  } finally { await f.close(); }
});

for (const replacement of ["junction", "ordinary-directory"] as const) {
  test(`M209 ${replacement} root replacement rejects fresh and cached read/list/write without touching unselected S`, async () => {
    const f = await fixture();
    try {
      const g = await f.files.grant(f.root, true);
      const cached = [command(g, "file.read"), command(g, "file.list"), command(g, "file.write", "created-on-original.txt")];
      for (const c of cached) await f.files.execute(c);
      const beforeOther = (await readdir(f.other)).sort();
      await rename(f.root, f.held);
      if (replacement === "junction") await directoryLink(f.other, f.root);
      else { await mkdir(f.root); await writeFile(path.join(f.root, "shared.txt"), "replacement bytes"); }
      for (const c of [...cached, command(g, "file.read"), command(g, "file.list"), command(g, "file.write", "blocked-new.txt")])
        await deniedRoot(f.files.execute(c), [f.root, f.other]);
      assert.deepEqual(await f.files.grants(), []);
      assert.deepEqual((await readdir(f.other)).sort(), beforeOther);
      assert.equal(await readFile(path.join(f.other, "shared.txt"), "utf8"), "UNSELECTED SECRET");
      assert.equal(await readFile(path.join(f.held, "created-on-original.txt"), "utf8"), "created bytes");
      if (replacement === "ordinary-directory") assert.deepEqual(await readdir(f.root), ["shared.txt"]);
    } finally { await f.close(); }
  });
}

test("M209 initial alias is canonicalized once; retargeting only the alias preserves the selected root", async () => {
  const f = await fixture();
  try {
    const alias = path.join(f.home, "picker-alias");
    await directoryLink(f.root, alias);
    const g = await f.files.grant(alias, true);
    assert.equal(f.journal.grants[0].root, await realpath(f.root));
    await unlink(alias); await directoryLink(f.other, alias);
    const result = await f.files.execute(command(g, "file.read")) as { base64: string };
    assert.equal(Buffer.from(result.base64, "base64").toString(), "selected bytes");
    await f.files.execute(command(g, "file.write", "only-selected.txt"));
    assert.equal(await readFile(path.join(f.root, "only-selected.txt"), "utf8"), "created bytes");
    assert.equal((await readdir(f.other)).includes("only-selected.txt"), false);
    assert.equal((await f.files.grants()).length, 1);
  } finally { await f.close(); }
});

test("M209 ordinary file updates preserve authority; restoring the exact original root object restores validity", async () => {
  const f = await fixture();
  try {
    const g = await f.files.grant(f.root);
    await writeFile(path.join(f.root, "shared.txt"), "updated selected bytes");
    const c = command(g, "file.read");
    const result = await f.files.execute(c) as { base64: string };
    assert.equal(Buffer.from(result.base64, "base64").toString(), "updated selected bytes");
    await rename(f.root, f.held); await mkdir(f.root);
    await deniedRoot(f.files.execute(c), [f.root]);
    await rm(f.root, { recursive: true }); await rename(f.held, f.root);
    assert.deepEqual(await f.files.execute(c), result);
    assert.equal((await f.files.grants()).length, 1);
  } finally { await f.close(); }
});

test("M209 legacy missing pins and malformed/mismatched private identities fail closed without upgrade", async () => {
  const f = await fixture();
  try {
    const g = await f.files.grant(f.root);
    const original = structuredClone(f.journal.grants[0]);
    const pin = original.root_identity!;
    const invalid = [undefined, { ...pin, protocol: 2 }, { ...pin, canonical: f.other },
      { ...pin, ino: "0" }, { ...pin, ino: "01" }, { ...pin, ino: String(BigInt(pin.ino) + 1n) },
      { ...pin, dev: String(BigInt(pin.dev) + 1n) }];
    for (const value of invalid) {
      f.journal.grants[0] = { ...original, root_identity: value as typeof pin };
      const before = structuredClone(f.journal.grants[0]);
      await deniedRoot(f.files.execute(command(g, "file.read")), [f.root, f.other]);
      assert.deepEqual(await f.files.grants(), []);
      assert.deepEqual(f.journal.grants[0], before);
    }
    const legacy = newGrant(f.root); delete legacy.root_identity;
    f.journal.grants = [legacy];
    await deniedRoot(f.files.execute(command(f.journal.grants[0], "file.list")), [f.root]);
  } finally { await f.close(); }
});

test("M209 expiry, revoke, child junctions, traversal, ADS and create-only remain enforced", async () => {
  const f = await fixture();
  try {
    const g = await f.files.grant(f.root, true);
    await directoryLink(f.other, path.join(f.root, "child-link"));
    for (const name of ["child-link/shared.txt", "shared.txt:secret", "../unselected/shared.txt", f.other])
      await assert.rejects(f.files.execute(command(g, "file.read", name)));
    const c = command(g, "file.write", "create-only.txt");
    assert.deepEqual(await f.files.execute(c), await f.files.execute(c));
    await assert.rejects(f.files.execute({ ...c, request_id: randomUUID(), content: "overwrite" }));
    assert.equal(await readFile(path.join(f.root, "create-only.txt"), "utf8"), "created bytes");
    const read = command(g, "file.read"); await f.files.execute(read);
    await assert.rejects(f.files.execute({ ...read, expires_at: new Date(0).toISOString() }), /expired/);
    f.journal.grants[0].expires_at = new Date(0).toISOString();
    await assert.rejects(f.files.execute(read), /expired, revoked or denied/);
    const revoked = await f.files.grant(f.root); const cached = command(revoked, "file.read");
    await f.files.execute(cached); await f.files.revoke(revoked.id);
    await assert.rejects(f.files.execute(cached), /expired, revoked or denied/);
    const all = await f.files.grant(f.root); await f.files.revokeAll();
    await assert.rejects(f.files.execute(command(all, "file.list")), /expired, revoked or denied/);
    assert.deepEqual(f.journal.completed, {});
  } finally { await f.close(); }
});

for (const operation of ["file.read", "file.list", "file.write"] as const) {
  test(`M209 late root replacement after actual ${operation} never returns/caches success`, async () => {
    const f = await fixture();
    try {
      const g = await f.files.grant(f.root, true);
      const c = command(g, operation, operation === "file.write" ? "possible-effect.txt" : undefined);
      // Deterministic native replacement after actual I/O, at journal persistence.
      f.armSave(async () => { await rename(f.root, f.held); await directoryLink(f.other, f.root); });
      await assert.rejects(f.files.execute(c), operation === "file.write" ? /write outcome unknown/ : new RegExp(rootReselectMessage));
      assert.equal((await readdir(f.other)).includes("possible-effect.txt"), false);
      if (operation === "file.write") {
        assert.equal(f.journal.completed[c.request_id]?.outcome, "unknown");
        assert.equal(f.journal.completed[c.request_id]?.result, null);
        assert.equal(await readFile(path.join(f.held, "possible-effect.txt"), "utf8"), "created bytes");
      } else assert.equal(f.journal.completed[c.request_id], undefined);
      await unlink(f.root); await rename(f.held, f.root);
      if (operation === "file.write") {
        await assert.rejects(f.files.execute(c), /write outcome unknown/);
        await assert.rejects(f.files.execute({ ...c, request_id: randomUUID() }));
      } else await f.files.execute(c);
    } finally { await f.close(); }
  });
}

test("M209 unknown write outcomes survive cache pruning and bound new writes failclosed", async () => {
  const f = await fixture();
  try {
    const g = await f.files.grant(f.root, true);
    for (let i = 0; i < 2000; i++)
      f.journal.completed[`uncertain-request-${i}`] = { digest: "uncertain", result: null, outcome: "unknown" };
    await f.files.execute(command(g, "file.read"));
    assert.equal(Object.keys(f.journal.completed).length, 2000);
    assert.equal(Object.values(f.journal.completed).every(entry => entry.outcome === "unknown"), true);
    await assert.rejects(f.files.execute(command(g, "file.write", "bound-blocked.txt")), /uncertainty limit/);
    assert.equal((await readdir(f.root)).includes("bound-blocked.txt"), false);
  } finally { await f.close(); }
});

for (const fault of ["late-root-tombstone", "success-and-tombstone"] as const) {
  test(`M209 ${fault} persistence failure fences unknown writes for the instance lifetime`, async () => {
    const f = await fixture();
    let journal: Journal = { grants: [], completed: {} };
    let armed = false;
    const files = new LocalFiles(async () => structuredClone(journal), async next => {
      if (armed && Object.values(next.completed).some(entry => entry.outcome === "unknown"))
        throw new Error("synthetic unknown journal persistence failure");
      if (armed && fault === "success-and-tombstone" && Object.values(next.completed).some(entry => entry.outcome !== "unknown"))
        throw new Error("synthetic success journal persistence failure");
      journal = structuredClone(next);
      if (armed && fault === "late-root-tombstone" && Object.values(next.completed).some(entry => entry.outcome !== "unknown")) {
        await rename(f.root, f.held); await directoryLink(f.other, f.root);
      }
    });
    try {
      const g = await files.grant(f.root, true);
      const c = command(g, "file.write", "possible-effect.txt");
      armed = true;
      await assert.rejects(files.execute(c), /write outcome unknown/);
      armed = false;
      if (fault === "late-root-tombstone") {
        // A stale success remains on disk, but must never be returned in-process.
        assert.equal(journal.completed[c.request_id]?.outcome, undefined);
        assert.equal((journal.completed[c.request_id]?.result as { created: boolean }).created, true);
        await unlink(f.root); await rename(f.held, f.root);
      } else assert.equal(journal.completed[c.request_id], undefined);
      assert.equal(await readFile(path.join(f.root, "possible-effect.txt"), "utf8"), "created bytes");
      await unlink(path.join(f.root, "possible-effect.txt"));
      await assert.rejects(files.execute(c), /write outcome unknown/);
      assert.equal((await readdir(f.root)).includes("possible-effect.txt"), false);
      await assert.rejects(files.execute(command(g, "file.write", "unrelated-new.txt")), /persistence fault blocks new writes/);
      await files.execute(command(g, "file.read"));
      await files.execute(command(g, "file.list"));
      assert.equal((await readdir(f.root)).includes("unrelated-new.txt"), false);
      await files.revokeAll();
      const reselected = await files.grant(f.root, true);
      await assert.rejects(files.execute({ ...c, grant_id: reselected.id }), /write outcome unknown/);
      assert.equal((await readdir(f.root)).includes("possible-effect.txt"), false);
      assert.equal((await readdir(f.other)).includes("possible-effect.txt"), false);
    } finally { await f.close(); }
  });
}

test("M209 invalid grant roots return only path-free reselection errors", async () => {
  const f = await fixture();
  try {
    for (const root of [path.join(f.home, "missing"), path.join(f.root, "shared.txt")]) {
      await deniedRoot(f.files.grant(root), [root, f.home]);
      await deniedRoot(captureRootIdentity(root), [root, f.home]);
    }
    const dangling = path.join(f.home, "dangling");
    await directoryLink(path.join(f.home, "absent-target"), dangling);
    await deniedRoot(f.files.grant(dangling), [dangling, f.home]);
    assert.deepEqual(f.journal.grants, []);
  } finally { await f.close(); }
});
