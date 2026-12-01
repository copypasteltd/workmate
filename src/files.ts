import path from "node:path";
import { constants } from "node:fs";
import {
  open,
  realpath,
  lstat,
  readdir,
  readFile,
  rename,
  mkdir,
} from "node:fs/promises";
import { randomUUID, createHash } from "node:crypto";
import { assertRootIdentity, captureRootIdentity, captureRootIdentitySync, type FileGrantRootIdentity } from "./file-grant-root.js";
import { ensureWriteIntents, insertWriteIntent, matchingWriteIntent, validWriteResult, writeRootHash, fileWriteUnknownMessage, type FileWriteIntent, type FileWriteJournal } from "./file-write-intents.js";

export interface Grant {
  id: string;
  root: string;
  root_identity?: FileGrantRootIdentity;
  label: string;
  operations: FileCommand["operation"][];
  expires_at: string;
}
export interface FileCommand {
  operation: "file.list" | "file.read" | "file.write";
  grant_id: string;
  path: string;
  content?: string;
  request_id: string;
  expires_at?: string;
}
export interface Journal extends FileWriteJournal {
  grants: Grant[];
  completed: Record<string, { digest: string; result: unknown; outcome?: "unknown" }>;
}
const digest = (value: unknown) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const publicGrant = ({ root, root_identity, ...g }: Grant) => g;
// Preserve synchronous issuance callers; loaded legacy grants are never repinned.
export function newGrant(root: string, write = false, rootIdentity?: FileGrantRootIdentity): Grant {
  const identity = rootIdentity ?? captureRootIdentitySync(root);
  root = identity.canonical;
  return {
    id: randomUUID(),
    root,
    root_identity: { ...identity },
    label: path.basename(root),
    operations: write
      ? ["file.list", "file.read", "file.write"]
      : ["file.list", "file.read"],
    expires_at: new Date(Date.now() + 3600000).toISOString(),
  };
}
export async function resolveInGrant(
  root: string,
  relative: string,
  create = false,
) {
  if (
    typeof relative !== "string" ||
    relative.length > 1000 ||
    relative.includes("\0") ||
    relative.includes(":") ||
    path.isAbsolute(relative) ||
    relative.startsWith("\\") ||
    relative.split(/[\\/]/).some((p) => p === "..") ||
    (relative !== "." &&
      relative
        .split(/[\\/]/)
        .some(
          (p) =>
            /[. ]$/.test(p) ||
            /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(p),
        ))
  )
    throw new Error("Unsafe relative path");
  const canonical = await realpath(root);
  const target = path.resolve(canonical, relative || ".");
  const within = (p: string) => {
    const r = path.relative(canonical, p);
    return !r.startsWith("..") && !path.isAbsolute(r);
  };
  if (!within(target)) throw new Error("Path leaves the selected folder");
  // Refuse every reparse/symbolic link below the grant, including junctions.
  let cursor = canonical;
  const parts = path
    .relative(canonical, target)
    .split(path.sep)
    .filter(Boolean);
  for (let i = 0; i < parts.length; i++) {
    cursor = path.join(cursor, parts[i]);
    try {
      const s = await lstat(cursor);
      if (s.isSymbolicLink()) throw new Error("Links are not allowed");
    } catch (e: any) {
      if (e.code === "ENOENT" && create && i === parts.length - 1) break;
      throw e;
    }
  }
  const check = await realpath(create ? path.dirname(target) : target);
  if (!within(check))
    throw new Error("Resolved path leaves the selected folder");
  return target;
}
export class LocalFiles {
  private pending = Promise.resolve();
  // Persisted prepared fences survive process termination and take precedence
  // over stage-two completed receipts until the explicit succeeded commit.
  private uncertainWrites = new Map<string, string>();
  private writesFaulted = false;
  constructor(
    private load: () => Promise<Journal>,
    private save: (j: Journal) => Promise<void>,
    private exclusive?: <T>(fn: () => Promise<T>) => Promise<T>,
  ) {}
  async serial<T>(fn: () => Promise<T>): Promise<T> {
    const before = this.pending;
    let done!: () => void;
    this.pending = new Promise((r) => (done = r));
    await before;
    try {
      return this.exclusive ? await this.exclusive(fn) : await fn();
    } finally {
      done();
    }
  }
  async grants() {
    const active = [];
    for (const g of (await this.load()).grants) {
      if (Date.parse(g.expires_at) <= Date.now() || !Number.isFinite(Date.parse(g.expires_at))) continue;
      try { await assertRootIdentity(g.root, g.root_identity); } catch { continue; }
      active.push(publicGrant(g));
    }
    // Legacy or changed roots require explicit reselection, never silent repinning.
    return active;
  }
  async grant(root: string, write = false) {
    return this.serial(async () => {
      const j = await this.load();
      j.grants = j.grants.filter((g) => Date.parse(g.expires_at) > Date.now());
      if (j.grants.length >= 20)
        throw new Error("Revoke an existing folder first");
      const identity = await captureRootIdentity(root);
      const g = newGrant(identity.canonical, write, identity);
      j.grants.push(g);
      await this.save(j);
      return publicGrant(g);
    });
  }
  async revoke(id: string) {
    return this.serial(async () => {
      const j = await this.load();
      j.grants = j.grants.filter((g) => g.id !== id);
      await this.save(j);
    });
  }
  async revokeAll() {
    return this.serial(async () => {
      const j = await this.load();
      ensureWriteIntents(j);
      j.grants = [];
      // Clear plaintext read/list payloads, not metadata that fences uncertain IDs.
      j.completed = Object.fromEntries(Object.entries(j.completed).filter(([id, entry]) => entry.outcome === "unknown"
        || (!Object.prototype.hasOwnProperty.call(j.writeIntents!, id) && validWriteResult(entry.result)))
        .map(([id, entry]) => [id, { digest: entry.digest, result: null, outcome: "unknown" as const }]));
      await this.save(j);
    });
  }
  async execute(command: FileCommand) {
    return this.serial(async () => {
      if (!/^[\w-]{16,100}$/.test(command.request_id)) throw new Error("Invalid request identifier");
      const checkExpiry = () => {
        if (command.expires_at && (!Number.isFinite(Date.parse(command.expires_at)) || Date.parse(command.expires_at) <= Date.now()))
          throw new Error("Command expired");
      };
      checkExpiry();
      let j = await this.load();
      const g = j.grants.find(g => g.id === command.grant_id && Date.parse(g.expires_at) > Date.now());
      if (!g || !g.operations.includes(command.operation)) throw new Error("Folder permission expired, revoked or denied");
      const d = digest(command);
      const uncertainDigest = this.uncertainWrites.get(command.request_id);
      if (uncertainDigest !== undefined) throw new Error(uncertainDigest === d ? fileWriteUnknownMessage
        : "Folder write outcome unknown; request identifier reused with different input");
      await assertRootIdentity(g.root, g.root_identity);
      const intents = ensureWriteIntents(j);
      const expected: FileWriteIntent = { protocol: 1, requestId: command.request_id, digest: d,
        grantId: g.id, rootHash: writeRootHash(g.root_identity!), state: "prepared" };
      const intent = Object.prototype.hasOwnProperty.call(intents, command.request_id) ? intents[command.request_id] : undefined;
      // A write-ahead fence takes precedence over any completed success. This also
      // rejects changed operation/input/grant for the same ID after reselection.
      if (intent) {
        if (!matchingWriteIntent(intent, expected)) throw new Error("Folder write outcome unknown; request identifier reused with different input");
        if (intent.state === "succeeded" && validWriteResult(intent.result)) return { ...intent.result };
        // A stage-two completed success is not the final commit and cannot
        // upgrade prepared/unknown after an interrupted save or root failure.
        if (intent.state === "not_performed") throw new Error("Folder write was not performed; use a new request identifier");
        throw new Error(fileWriteUnknownMessage);
      }
      const previous = j.completed[command.request_id];
      if (previous) {
        if (previous.digest !== d) throw new Error("Request identifier reused with different input");
        if (previous.outcome === "unknown") throw new Error(fileWriteUnknownMessage);
        // Existing legacy receipts remain legacy; do not invent historical intents.
        return previous.result;
      }
      if (command.operation === "file.write" && this.writesFaulted)
        throw new Error("Folder write outcome unknown; journal persistence fault blocks new writes");
      const uncertainIds = new Set([...this.uncertainWrites.keys(), ...Object.keys(intents)]);
      for (const [id, entry] of Object.entries(j.completed)) if (entry.outcome === "unknown") uncertainIds.add(id);
      if (command.operation === "file.write" && uncertainIds.size >= 2000)
        throw new Error("Folder write uncertainty limit reached; inspect previous writes before continuing");
      let writeMayHaveEffects = false, prepared = false;
      const unknownWrite = async (message: string): Promise<never> => {
        // Set the process fence before any await. Failed unknown saves cannot undo
        // the prepared record already ACKed/read back before the filesystem open.
        this.uncertainWrites.set(command.request_id, d);
        if (prepared) j.writeIntents![command.request_id] = { ...expected, state: "unknown" };
        j.completed[command.request_id] = { digest: d, result: null, outcome: "unknown" };
        const alreadyFaulted = this.writesFaulted;
        this.writesFaulted = true;
        try { await this.save(j); this.writesFaulted = alreadyFaulted; } catch { /* prepared persists; fault latch stays set */ }
        throw new Error(message);
      };
      const checkRoot = async () => {
        try { await assertRootIdentity(g.root, g.root_identity); } catch (error) {
          if (writeMayHaveEffects) await unknownWrite("Folder changed; write outcome unknown; inspect the folder before retrying");
          // Before open, leave prepared in place: no automatic retry on this ID.
          if (!prepared && j.completed[command.request_id]) { delete j.completed[command.request_id]; await this.save(j); }
          throw error;
        }
      };
      let result: unknown;
      try {
        let target = await resolveInGrant(g.root, command.path, command.operation === "file.write");
        if (command.operation === "file.list") {
          const entries = await readdir(target, { withFileTypes: true });
          result = { items: entries.filter(e => !e.isSymbolicLink()).slice(0, 500)
            .map(e => ({ name: e.name, type: e.isDirectory() ? "directory" : "file" })), truncated: entries.length > 500 };
        } else if (command.operation === "file.read") {
          const f = await open(target, constants.O_RDONLY | constants.O_NOFOLLOW);
          try {
            const stat = await f.stat();
            if (!stat.isFile() || stat.size > 5_000_000) throw new Error("Choose a regular file smaller than 5 MB");
            const bytes = await f.readFile();
            result = { name: path.basename(target), base64: bytes.toString("base64"), bytes: bytes.length,
              sha256: createHash("sha256").update(bytes).digest("hex") };
          } finally { await f.close(); }
        } else if (command.operation === "file.write") {
          if (typeof command.content !== "string" || Buffer.byteLength(command.content) > 2_000_000)
            throw new Error("Text output must be smaller than 2 MB");
          insertWriteIntent(j, expected, { name: path.basename(target), created: true, bytes: Buffer.byteLength(command.content) });
          // No filesystem open/create until the encrypted store acknowledges the
          // intent AND a fresh load under the same exclusive lock proves it exists.
          try {
            await this.save(j);
            const saved = await this.load();
            const readback = ensureWriteIntents(saved)[command.request_id];
            if (!readback || readback.state !== "prepared" || !matchingWriteIntent(readback, expected))
              throw new Error("Write intent readback mismatch");
            j = saved; prepared = true;
          } catch {
            this.uncertainWrites.set(command.request_id, d); this.writesFaulted = true;
            throw new Error("Folder write intent persistence failed; no file was created");
          }
          checkExpiry();
          const current = j.grants.find(value => value.id === g.id && Date.parse(value.expires_at) > Date.now());
          if (!current || !current.operations.includes("file.write") || current.root !== g.root
            || !current.root_identity || writeRootHash(current.root_identity) !== expected.rootHash)
            throw new Error("Folder permission expired, revoked or denied");
          await checkRoot();
          // Re-resolve children after persistence awaits, retaining link/ADS/path checks.
          target = await resolveInGrant(g.root, command.path, true);
          await checkRoot();
          let f;
          try { f = await open(target, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW, 0o600); }
          catch (error) {
            if ((error as NodeJS.ErrnoException).code === "EEXIST") {
              j.writeIntents![command.request_id] = { ...expected, state: "not_performed" };
              try { await this.save(j); } catch { /* original prepared fence remains */ }
              throw new Error("File already exists; write was not performed");
            }
            throw error;
          }
          writeMayHaveEffects = true;
          try { await f.writeFile(command.content); await f.sync(); } finally { await f.close(); }
          result = { name: path.basename(target), created: true, bytes: Buffer.byteLength(command.content) };
        } else throw new Error("Unsupported local operation");
      } catch (error) {
        await checkRoot();
        if (writeMayHaveEffects) await unknownWrite("Folder write outcome unknown; filesystem operation failed; inspect the folder before retrying");
        throw error;
      }
      await checkRoot();
      j.completed[command.request_id] = { digest: d, result };
      const ids = Object.keys(j.completed);
      const removable = ids.filter(id => j.completed[id].outcome !== "unknown");
      for (const id of removable.slice(0, Math.max(0, ids.length - 2000))) delete j.completed[id];
      for (const id of Object.keys(j.completed)) {
        if (Buffer.byteLength(JSON.stringify(j.completed)) <= 16_000_000) break;
        if (j.completed[id].outcome !== "unknown") delete j.completed[id];
      }
      try {
        await this.save(j);
        if (prepared) {
          const saved = await this.load();
          const readback = ensureWriteIntents(saved)[command.request_id], receipt = saved.completed[command.request_id];
          if (!readback || readback.state !== "prepared" || !matchingWriteIntent(readback, expected)
            || !receipt || receipt.digest !== d || receipt.outcome === "unknown" || !validWriteResult(receipt.result)
            || digest(receipt.result) !== digest(result)) throw new Error("Write receipt readback mismatch");
          j = saved;
        }
      } catch (error) {
        if (writeMayHaveEffects) await unknownWrite("Folder write outcome unknown; journal persistence failed; inspect the folder before retrying");
        throw error;
      }
      await checkRoot();
      if (prepared && validWriteResult(result)) {
        const succeeded: FileWriteIntent = { ...expected, state: "succeeded", result: { ...result } };
        j.writeIntents![command.request_id] = succeeded;
        const committed = async (): Promise<boolean> => {
          const saved = await this.load();
          const proof = ensureWriteIntents(saved)[command.request_id];
          return !!proof && proof.state === "succeeded" && matchingWriteIntent(proof, succeeded)
            && validWriteResult(proof.result) && digest(proof.result) === digest(succeeded.result);
        };
        // This is the final linearization point. Do not recursively root-check
        // after commit: every future receipt read rechecks current grant/root.
        // An ACK loss is accepted ONLY when readonly readback proves exact commit.
        try { await this.save(j); } catch {
          try { if (await committed()) return result; } catch { /* cannot prove commit */ }
          await unknownWrite("Folder write outcome unknown; final commit could not be confirmed; inspect the folder before retrying");
        }
        try {
          if (await committed()) return result;
        } catch { /* prepared or unavailable readback must never cause replay */ }
        await unknownWrite("Folder write outcome unknown; final commit could not be confirmed; inspect the folder before retrying");
      }
      return result;
    });
  }
}
export async function atomicFile(filename: string, bytes: Buffer) {
  await mkdir(path.dirname(filename), { recursive: true });
  const temp = filename + "." + randomUUID() + ".tmp";
  await (
    await import("node:fs/promises")
  ).writeFile(temp, bytes, { mode: 0o600 });
  await rename(temp, filename);
}
