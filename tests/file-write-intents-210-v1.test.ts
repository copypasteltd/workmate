import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile, readdir, unlink, rm } from "node:fs/promises";
import { LocalFiles, atomicFile, type Journal, type FileCommand } from "../src/files.js";
import { fileWriteIntentLimit, fileWriteIntentByteLimit, hashWriteValue, writeRootHash, ensureWriteIntents, validWriteIntent } from "../src/file-write-intents.js";

const base = fileURLToPath(new URL("../../.data/file-write-intents210/", import.meta.url));
async function fixture() {
  await mkdir(base, { recursive: true });
  const home = await mkdtemp(path.join(base, randomUUID() + "-")), root = path.join(home, "selected"), store = path.join(home, "journal.json");
  await mkdir(root); await writeFile(store, JSON.stringify({ grants: [], completed: {} }));
  const load = async () => JSON.parse(await readFile(store, "utf8")) as Journal;
  const persist = async (journal: Journal) => atomicFile(store, Buffer.from(JSON.stringify(journal)));
  const instance = (save = persist, read = load) => new LocalFiles(read, save);
  const files = instance(), grant = await files.grant(root, true);
  const command: FileCommand = { operation: "file.write", grant_id: grant.id, path: "output.txt", content: "PRIVATE CONTENT 210", request_id: randomUUID() };
  return { home, root, store, files, grant, command, load, persist, instance, async close() { await rm(home, { recursive: true, force: true }); } };
}

test("M210 intent schema is bounded metadata with canonical-object/grant/command proof", async () => {
  const f = await fixture();
  try {
    const result = await f.files.execute(f.command);
    const journal = await f.load(), intent = journal.writeIntents![f.command.request_id];
    assert.equal(journal.fileWritesVersion, 1); assert.equal(validWriteIntent(intent, f.command.request_id), true);
    assert.equal(intent.state, "succeeded"); assert.equal(intent.digest, hashWriteValue(f.command));
    assert.equal(intent.grantId, f.grant.id); assert.equal(intent.rootHash, writeRootHash(journal.grants[0].root_identity!));
    assert.deepEqual(intent.result, result); assert.equal(Object.keys(intent).sort().join(","), "digest,grantId,protocol,requestId,result,rootHash,state");
    const metadata = JSON.stringify(journal.writeIntents);
    for (const privateValue of [f.command.content!, f.root, f.home]) assert.equal(metadata.includes(privateValue), false);
    assert.equal(metadata.includes("base64"), false); assert.equal(metadata.includes("content"), false);
    assert.deepEqual(await f.instance().execute(f.command), result);
    await assert.rejects(f.instance().execute({ ...f.command, content: "changed" }), /different input/);
    const nextGrant = await f.files.grant(f.root, true);
    await assert.rejects(f.instance().execute({ ...f.command, grant_id: nextGrant.id }), /different input/);
  } finally { await f.close(); }
});

test("M210 prepare-save failure and unproved readback cause zero file effects", async () => {
  for (const mode of ["throw", "drop", "changed-proof"] as const) {
    const f = await fixture();
    try {
      const files = f.instance(async journal => {
        if (mode === "throw") throw new Error("prepare store failure");
        if (mode === "drop") return;
        journal.writeIntents![f.command.request_id].rootHash = "0".repeat(64); await f.persist(journal);
      });
      await assert.rejects(files.execute(f.command), /intent persistence failed/);
      assert.deepEqual(await readdir(f.root), []);
      if (mode !== "drop" && mode !== "throw") await assert.rejects(f.instance().execute(f.command), /different input/);
      await assert.rejects(files.execute(f.command), /write outcome unknown/);
    } finally { await f.close(); }
  }
});

for (const fault of ["before-result-save", "after-result-save"] as const) {
  test(`M210 ${fault}: effect then all result/unknown saves fail; fresh instance never returns old success or redoes IO`, async () => {
    const f = await fixture(); let effectsBoundary = false;
    try {
      const files = f.instance(async journal => {
        const receipt = journal.completed[f.command.request_id];
        if (effectsBoundary) throw new Error("all later saves unavailable");
        if (receipt && receipt.outcome !== "unknown") {
          effectsBoundary = true; if (fault === "after-result-save") await f.persist(journal);
          throw new Error("result save failure");
        }
        await f.persist(journal);
      });
      await assert.rejects(files.execute(f.command), /write outcome unknown/);
      assert.equal(await readFile(path.join(f.root, f.command.path), "utf8"), f.command.content);
      assert.equal((await f.load()).writeIntents![f.command.request_id].state, "prepared");
      await unlink(path.join(f.root, f.command.path));
      await assert.rejects(f.instance().execute(f.command), /write outcome unknown/);
      assert.deepEqual(await readdir(f.root), []);
    } finally { await f.close(); }
  });
}

test("M210 final commit ACK loss is accepted only after exact succeeded proof readback", async () => {
  const f = await fixture();
  try {
    const files = f.instance(async journal => { await f.persist(journal); if (journal.writeIntents?.[f.command.request_id]?.state === "succeeded") throw new Error("ACK lost after commit"); });
    const result = await files.execute(f.command);
    assert.equal((await f.load()).writeIntents![f.command.request_id].state, "succeeded");
    await unlink(path.join(f.root, f.command.path));
    assert.deepEqual(await f.instance().execute(f.command), result); assert.deepEqual(await readdir(f.root), []);
  } finally { await f.close(); }
});

for (const boundary of ["after-prepare", "after-file-write"] as const) {
  test(`M210 real child exits ${boundary}; fresh LocalFiles rejects prepared ID`, async () => {
    const f = await fixture();
    try {
      const commandPath = path.join(f.home, "command.json"); await writeFile(commandPath, JSON.stringify(f.command));
      const childFile = fileURLToPath(new URL("./fixtures/file-write-intents-210-v1-child.ts", import.meta.url));
      const code = await new Promise<number | null>((resolve, reject) => {
        const child = spawn(process.execPath, ["--import", "tsx", childFile, f.store, commandPath, boundary], { cwd: fileURLToPath(new URL("../", import.meta.url)), stdio: ["ignore", "pipe", "pipe"] });
        let stderr = ""; child.stderr.on("data", chunk => { stderr += String(chunk); }); child.on("error", reject);
        child.on("exit", (value, signal) => { if (signal || value === 1) reject(new Error(`child failed ${value}/${signal}: ${stderr}`)); else resolve(value); });
      });
      assert.equal(code, boundary === "after-prepare" ? 70 : 71);
      assert.equal((await f.load()).writeIntents![f.command.request_id].state, "prepared");
      if (boundary === "after-file-write") { assert.equal(await readFile(path.join(f.root, f.command.path), "utf8"), f.command.content); await unlink(path.join(f.root, f.command.path)); }
      else assert.deepEqual(await readdir(f.root), []);
      await assert.rejects(f.instance().execute(f.command), /write outcome unknown/); assert.deepEqual(await readdir(f.root), []);
    } finally { await f.close(); }
  });
}

test("M210 revokeAll/signout retains intent tombstones, clears grants and read plaintext, regrant cannot release old ID", async () => {
  const f = await fixture();
  try {
    await writeFile(path.join(f.root, "read.txt"), "PRIVATE READ BODY");
    await f.files.execute({ ...f.command, operation: "file.read", path: "read.txt", content: undefined, request_id: randomUUID() });
    await f.files.execute(f.command); const oldIntent = (await f.load()).writeIntents![f.command.request_id];
    await f.files.revokeAll(); const journal = await f.load();
    assert.deepEqual(journal.grants, []); assert.deepEqual(journal.completed, {});
    assert.deepEqual(journal.writeIntents![f.command.request_id], oldIntent);
    assert.equal(JSON.stringify(journal).includes("PRIVATE READ BODY"), false); assert.equal(JSON.stringify(journal).includes(Buffer.from("PRIVATE READ BODY").toString("base64")), false);
    await assert.rejects(f.instance().execute(f.command), /revoked or denied/);
    const newGrant = await f.files.grant(f.root, true); await unlink(path.join(f.root, f.command.path));
    await assert.rejects(f.instance().execute({ ...f.command, grant_id: newGrant.id }), /different input/);
    assert.equal((await readdir(f.root)).includes(f.command.path), false);
  } finally { await f.close(); }
});

test("M210 EEXIST records known not_performed and never replays that identifier", async () => {
  const f = await fixture();
  try {
    await writeFile(path.join(f.root, f.command.path), "existing");
    await assert.rejects(f.files.execute(f.command), /not performed/);
    assert.equal((await f.load()).writeIntents![f.command.request_id].state, "not_performed");
    await unlink(path.join(f.root, f.command.path));
    await assert.rejects(f.instance().execute(f.command), /not performed/); assert.deepEqual(await readdir(f.root), []);
  } finally { await f.close(); }
});

test("M210 old journal migrates empty, legacy success stays receipt, historic unknown is never upgraded", async () => {
  const f = await fixture();
  try {
    const journal = await f.load(), legacy = { ...f.command, request_id: randomUUID() }, uncertain = { ...f.command, request_id: randomUUID() };
    const result = { name: "old.txt", bytes: 3, created: true };
    journal.completed[legacy.request_id] = { digest: hashWriteValue(legacy), result };
    journal.completed[uncertain.request_id] = { digest: hashWriteValue(uncertain), result: null, outcome: "unknown" };
    await f.persist(journal);
    assert.deepEqual(await f.instance().execute(legacy), result);
    assert.equal((await f.load()).fileWritesVersion, undefined); assert.equal((await f.load()).writeIntents, undefined);
    await assert.rejects(f.instance().execute(uncertain), /write outcome unknown/);
    await f.files.execute(f.command); const migrated = await f.load();
    assert.equal(migrated.fileWritesVersion, 1); assert.deepEqual(Object.keys(migrated.writeIntents!), [f.command.request_id]);
    assert.equal(migrated.completed[uncertain.request_id].outcome, "unknown"); assert.deepEqual(await readdir(f.root), [f.command.path]);
  } finally { await f.close(); }
});

test("M210 legacy successful write receipt becomes metadata-only revokeAll tombstone, never a historical intent", async () => {
  const f = await fixture();
  try {
    const legacy = { ...f.command, request_id: randomUUID() }, readId = randomUUID(), listId = randomUUID();
    const journal = await f.load();
    journal.completed[legacy.request_id] = { digest: hashWriteValue(legacy), result: { name: "old-output.txt", bytes: 3, created: true } };
    journal.completed[readId] = { digest: "legacy-read", result: { name: "secret.txt", bytes: 20, base64: Buffer.from("LEGACY READ PLAINTEXT").toString("base64") } };
    journal.completed[listId] = { digest: "legacy-list", result: { items: [{ name: "PRIVATE LIST NAME", type: "file" }] } };
    await f.persist(journal);
    await f.files.revokeAll();
    const revoked = await f.load();
    assert.deepEqual(revoked.grants, []); assert.deepEqual(revoked.writeIntents, {});
    assert.deepEqual(revoked.completed, { [legacy.request_id]: { digest: hashWriteValue(legacy), result: null, outcome: "unknown" } });
    const metadata = JSON.stringify(revoked);
    for (const plaintext of ["old-output.txt", "secret.txt", "LEGACY READ PLAINTEXT", Buffer.from("LEGACY READ PLAINTEXT").toString("base64"), "PRIVATE LIST NAME"])
      assert.equal(metadata.includes(plaintext), false);
    await assert.rejects(f.instance().execute(legacy), /revoked or denied/);
    const nextGrant = await f.files.grant(f.root, true);
    await assert.rejects(f.instance().execute({ ...legacy, grant_id: nextGrant.id }), /different input/);
    assert.deepEqual(await readdir(f.root), []); assert.deepEqual((await f.load()).writeIntents, {});
  } finally { await f.close(); }
});

test("M210 prepared/unknown/succeeded metadata cannot be count-pruned, and full table fails closed", async () => {
  const f = await fixture();
  try {
    await f.files.execute(f.command); const journal = await f.load(), template = journal.writeIntents![f.command.request_id];
    for (let i = 1; i < fileWriteIntentLimit; i++) { const requestId = `bounded-intent-${String(i).padStart(10, "0")}`; journal.writeIntents![requestId] = { ...template, requestId, state: i % 2 ? "prepared" : "unknown", result: undefined }; }
    await f.persist(journal);
    const c = { ...f.command, path: "blocked.txt", request_id: randomUUID() };
    await assert.rejects(f.instance().execute(c), /uncertainty limit/);
    assert.equal(Object.keys((await f.load()).writeIntents!).length, fileWriteIntentLimit); assert.equal((await readdir(f.root)).includes("blocked.txt"), false);
    for (let i = 0; i < 2001; i++) journal.completed[`read-receipt-${i}`] = { digest: "old", result: { name: "x", base64: "Z".repeat(9000) } };
    await f.persist(journal);
    await f.instance().execute({ ...c, operation: "file.list", path: "." });
    const after = await f.load(); assert.equal(Object.keys(after.writeIntents!).length, fileWriteIntentLimit);
    assert.ok(Buffer.byteLength(JSON.stringify(after.completed)) <= 16_000_000);
  } finally { await f.close(); }
});

test("M210 metadata byte capacity is independently failclosed without deleting prepared fences", () => {
  const journal: Journal = { grants: [], completed: {}, fileWritesVersion: 1, writeIntents: {} };
  const name = "n".repeat(1000), rootHash = "a".repeat(64);
  for (let i = 0; i < 1600; i++) { const requestId = `byte-intent-${String(i).padStart(88, "0")}`; journal.writeIntents![requestId] = { protocol: 1, requestId, digest: rootHash, grantId: "g".repeat(100), rootHash, state: "prepared", result: { name, bytes: 1, created: true } }; }
  assert.ok(Buffer.byteLength(JSON.stringify(journal.writeIntents)) > fileWriteIntentByteLimit);
  assert.throws(() => ensureWriteIntents(journal), /capacity exceeded/); assert.equal(Object.keys(journal.writeIntents!).length, 1600);
});

test("M210 malformed JSON scalars, arrays and objects cannot coerce intent proof/state/result", async () => {
  const bad = JSON.parse(await readFile(new URL("./fixtures/file-write-intents-210-v1-bad-values.json", import.meta.url), "utf8")) as { badByField: Record<string, unknown[]>; badBytes: unknown[] };
  const requestId = "valid-request-id-0001", valid = { protocol: 1, requestId, digest: "a".repeat(64), grantId: "grant-id-00000001", rootHash: "b".repeat(64), state: "succeeded", result: { name: "ok.txt", bytes: 1, created: true } };
  assert.equal(validWriteIntent(valid, requestId), true);
  for (const [field, values] of Object.entries(bad.badByField)) for (const value of values) {
    const malformed = JSON.parse(JSON.stringify({ ...valid, [field]: value }));
    assert.equal(validWriteIntent(malformed, requestId), false, field + ":" + JSON.stringify(value));
  }
  for (const bytes of bad.badBytes) assert.equal(validWriteIntent({ ...valid, result: { ...valid.result, bytes } }, requestId), false);
  assert.equal(validWriteIntent(Object.assign(Object.create({ inherited: true }), valid), requestId), false);
  assert.equal(validWriteIntent({ ...valid, result: Object.assign(Object.create({ inherited: true }), valid.result) }, requestId), false);
  assert.equal(validWriteIntent({ ...valid, state: "prepared", result: valid.result }, requestId), true);
  assert.equal(validWriteIntent({ ...valid, state: "prepared", result: { content: "private" } }, requestId), false);
  for (const fileWritesVersion of [null, "1", [1], {}, 2]) assert.throws(() => ensureWriteIntents({ fileWritesVersion, writeIntents: {} } as never), /Invalid/);
});

test("M210 machine mapping preserves all fourteen M209 cases and every assertion body", async () => {
  const original = await readFile(new URL("./file-grant-root-209-v1.test.ts", import.meta.url), "utf8");
  const current = await readFile(new URL("./file-grant-root-210-v1.test.ts", import.meta.url), "utf8");
  const mapping = JSON.parse(await readFile(new URL("./fixtures/file-grant-root-210-v1-mapping.json", import.meta.url), "utf8")) as { originalSha256: string; expandedCaseCount: number; patches: { old: string; new: string }[] };
  assert.equal(createHash("sha256").update(original).digest("hex"), mapping.originalSha256); assert.equal(mapping.expandedCaseCount, 14);
  let transformed = original; for (const patch of mapping.patches) { assert.equal(transformed.split(patch.old).length, 2); transformed = transformed.replace(patch.old, patch.new); }
  assert.equal(current, transformed);
  assert.deepEqual(current.split("\n").filter(line => line.includes("assert.")), original.split("\n").filter(line => line.includes("assert.")));
});
