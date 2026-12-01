import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { lockFixture210, owner210, type LockChild210 } from "./store-lock-210-fixture.js";

// Real Node children + real filesystem protocol, not native/electron E2E.
// The pause-stale/EPERM hooks affect only a child's signal-0 observation.
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
const absent = (file: string) => assert.rejects(stat(file), (error: any) => error.code === "ENOENT");
async function start(child: LockChild210) { await child.wait("ready"); child.send("start"); await child.wait("started"); }
async function done(child: LockChild210) {
  child.send("release"); await child.wait("done"); await child.closed;
  assert.equal(child.process.exitCode, 0, child.output());
  assert.equal(child.messages.some(item => item.type === "failure" || item.type === "fixture-error"), false, child.output());
}
function notEntered(child: LockChild210) {
  assert.equal(child.messages.some(item => item.type === "entered" || item.type === "failure"), false, JSON.stringify(child.messages));
}

test("210 two real Node callbacks cannot re-enter the sentinel and the long callback holds no guard", { timeout: 25000 }, async () => {
  const f = await lockFixture210();
  try {
    const first = f.child(), second = f.child();
    await start(first); await first.wait("entered");
    await absent(f.guard);
    const owner = JSON.parse(await readFile(path.join(f.lock, "owner"), "utf8"));
    assert.equal(owner.protocol, 1); assert.equal(owner.pid, first.process.pid);
    assert.match(owner.token, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    await start(second); await delay(200); notEntered(second);
    assert.deepEqual(JSON.parse(await readFile(path.join(f.lock, "owner"), "utf8")), owner);
    await done(first); await second.wait("entered");
    assert.equal(JSON.parse(await readFile(path.join(f.lock, "owner"), "utf8")).pid, second.process.pid);
    await done(second); await absent(f.lock); await absent(f.guard); await absent(path.join(f.root, "callback-sentinel"));
  } finally { await f.clean(); }
});

test("210 two stale recoverers serialize their dead-owner decision; delayed peer waits until release", { timeout: 25000 }, async () => {
  const f = await lockFixture210();
  try {
    const pid = await f.deadPid(), stale = owner210(pid);
    await mkdir(f.lock); await writeFile(path.join(f.lock, "owner"), JSON.stringify(stale));
    const first = f.child("pause-stale", pid), second = f.child("pause-stale", pid);
    await start(first); await first.wait("probe");
    assert.equal(JSON.parse(await readFile(path.join(f.guard, "owner"), "utf8")).pid, first.process.pid);
    await start(second); await delay(200); notEntered(second);
    assert.equal(second.messages.some(item => item.type === "probe"), false, "peer cannot inspect stale owner outside metadata guard");
    assert.deepEqual(JSON.parse(await readFile(path.join(f.lock, "owner"), "utf8")), stale);
    await writeFile(f.probeRelease(first.process.pid!), randomUUID());
    await first.wait("entered"); await delay(200); notEntered(second);
    const replacement = JSON.parse(await readFile(path.join(f.lock, "owner"), "utf8"));
    assert.equal(replacement.pid, first.process.pid); assert.notEqual(replacement.token, stale.token);
    await done(first); await second.wait("entered");
    assert.equal(second.messages.some(item => item.type === "probe"), false);
    await done(second); await absent(f.lock); await absent(f.guard);
  } finally { await f.clean(); }
});

test("210 release preserves a replacement ordinary owner token instead of deleting the new lock", { timeout: 20000 }, async () => {
  const f = await lockFixture210();
  try {
    const child = f.child(); await start(child); await child.wait("entered");
    const previous = JSON.parse(await readFile(path.join(f.lock, "owner"), "utf8"));
    const replacement = owner210(child.process.pid!);
    assert.notEqual(replacement.token, previous.token);
    await writeFile(path.join(f.lock, "owner"), JSON.stringify(replacement));
    await done(child);
    assert.deepEqual(JSON.parse(await readFile(path.join(f.lock, "owner"), "utf8")), replacement);
    await absent(f.guard);
  } finally { await f.clean(); }
});

for (const kind of ["live", "ownerless", "EPERM"] as const) test(`210 ${kind} ordinary lock is preserved and acquire rejects within its retry bound`, { timeout: 20000 }, async () => {
  const f = await lockFixture210();
  try {
    const pid = kind === "EPERM" ? await f.deadPid() : process.pid;
    const original = JSON.stringify(owner210(pid));
    await mkdir(f.lock);
    if (kind !== "ownerless") await writeFile(path.join(f.lock, "owner"), original);
    const child = f.child(kind === "EPERM" ? "eperm" : "hold", pid);
    await start(child); const failure = await child.wait("failure"); await child.closed;
    assert.match(failure.error!, /Another local file operation is still running/);
    assert.ok(failure.elapsed! >= 4500 && failure.elapsed! < 12000, String(failure.elapsed));
    assert.equal(child.messages.some(item => item.type === "entered"), false);
    assert.equal(child.process.exitCode, 0, child.output());
    if (kind === "ownerless") assert.deepEqual(await readdir(f.lock), []);
    else assert.equal(await readFile(path.join(f.lock, "owner"), "utf8"), original);
    await absent(f.guard);
  } finally { await f.clean(); }
});

for (const kind of ["dead", "ownerless"] as const) test(`210 abandoned ${kind} guard is never auto-reclaimed even with an ESRCH ordinary owner`, { timeout: 20000 }, async () => {
  const f = await lockFixture210();
  try {
    const pid = await f.deadPid(), owner = JSON.stringify(owner210(pid));
    await mkdir(f.guard); if (kind === "dead") await writeFile(path.join(f.guard, "owner"), owner);
    await mkdir(f.lock); await writeFile(path.join(f.lock, "owner"), owner);
    const child = f.child(); await start(child);
    const failure = await child.wait("failure"); await child.closed;
    assert.match(failure.error!, /Another local file operation is still running/);
    assert.ok(failure.elapsed! < 12000, String(failure.elapsed));
    assert.equal(child.messages.some(item => item.type === "entered"), false);
    assert.equal(await readFile(path.join(f.lock, "owner"), "utf8"), owner);
    if (kind === "dead") assert.equal(await readFile(path.join(f.guard, "owner"), "utf8"), owner);
    else assert.deepEqual(await readdir(f.guard), []);
  } finally { await f.clean(); }
});

test("210 guard release checks its own token and cannot delete a replacement guard owner", { timeout: 20000 }, async () => {
  const f = await lockFixture210();
  try {
    const pid = await f.deadPid(); await mkdir(f.lock);
    const original = JSON.stringify(owner210(pid)); await writeFile(path.join(f.lock, "owner"), original);
    const child = f.child("replace-guard", pid); await start(child);
    const failure = await child.wait("failure"); await child.closed;
    assert.match(failure.error!, /guard ownership changed; manual recovery required/);
    assert.equal(child.messages.some(item => item.type === "entered"), false);
    assert.equal(JSON.parse(await readFile(path.join(f.guard, "owner"), "utf8")).pid, child.process.pid);
    assert.equal(await readFile(path.join(f.lock, "owner"), "utf8"), original);
  } finally { await f.clean(); }
});

test("210 legacy numeric dead PID recovers under guard without deleting unrelated siblings", { timeout: 20000 }, async () => {
  const f = await lockFixture210();
  try {
    const pid = await f.deadPid(), unrelated = path.join(f.root, `unrelated-${randomUUID()}`);
    await mkdir(f.lock); await writeFile(path.join(f.lock, "owner"), String(pid));
    await mkdir(unrelated); await writeFile(path.join(unrelated, "keep"), "not lock metadata");
    const sibling = path.join(f.root, "folders.lock.unrelated"); await mkdir(sibling);
    await writeFile(path.join(sibling, "owner"), String(pid));
    const child = f.child(); await start(child); await child.wait("entered");
    const recovered = JSON.parse(await readFile(path.join(f.lock, "owner"), "utf8"));
    assert.equal(recovered.protocol, 1); assert.equal(recovered.pid, child.process.pid);
    await done(child); await absent(f.lock); await absent(f.guard);
    assert.equal(await readFile(path.join(unrelated, "keep"), "utf8"), "not lock metadata");
    assert.equal(await readFile(path.join(sibling, "owner"), "utf8"), String(pid));
  } finally { await f.clean(); }
});

test("210 even a dead ordinary owner cannot cause recursive deletion of unrelated lock contents", { timeout: 20000 }, async () => {
  const f = await lockFixture210();
  try {
    const pid = await f.deadPid(), owner = JSON.stringify(owner210(pid));
    await mkdir(f.lock); await writeFile(path.join(f.lock, "owner"), owner);
    const marker = path.join(f.lock, randomUUID()); await writeFile(marker, "preserve");
    const child = f.child(); await start(child); const failure = await child.wait("failure"); await child.closed;
    assert.match(failure.error!, /Another local file operation is still running/);
    assert.equal(await readFile(marker, "utf8"), "preserve");
    assert.equal(await readFile(path.join(f.lock, "owner"), "utf8"), owner);
    await absent(f.guard);
  } finally { await f.clean(); }
});
