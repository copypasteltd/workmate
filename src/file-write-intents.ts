import { createHash } from "node:crypto";
import type { FileGrantRootIdentity } from "./file-grant-root.js";

/** Private, metadata-only write-ahead fence. Never contains content or a local path.
 * Save ACK + readback is a process-restart boundary, NOT a power-loss/fsync claim. */
export interface FileWriteResult { name: string; bytes: number; created: true }
export interface FileWriteIntent {
  protocol: 1;
  requestId: string;
  digest: string;
  grantId: string;
  rootHash: string;
  state: "prepared" | "succeeded" | "not_performed" | "unknown";
  result?: FileWriteResult;
}
export interface FileWriteJournal {
  fileWritesVersion?: 1;
  writeIntents?: Record<string, FileWriteIntent>;
}
export const fileWriteIntentLimit = 2000;
export const fileWriteIntentByteLimit = 2_000_000;
export const fileWriteUnknownMessage = "Folder write outcome unknown; inspect the folder before retrying";
export const hashWriteValue = (value: unknown): string =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");

/** Fixed-key object serialization binds the canonical path AND native identity. */
export function writeRootHash(pin: FileGrantRootIdentity): string {
  return hashWriteValue({ protocol: pin.protocol, canonical: pin.canonical, dev: pin.dev, ino: pin.ino });
}
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    && (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const own = (value: object, key: string) => Object.prototype.hasOwnProperty.call(value, key);
const hash = (value: unknown) => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const request = (value: unknown) => typeof value === "string" && /^[\w-]{16,100}$/.test(value);
export function validWriteResult(value: unknown): value is FileWriteResult {
  return record(value) && Object.keys(value).every(key => ["name", "bytes", "created"].includes(key))
    && typeof value.name === "string" && value.name.length > 0 && value.name.length <= 1000
    && !/[\\/\0:]/.test(value.name) && value.created === true
    && typeof value.bytes === "number" && Number.isSafeInteger(value.bytes) && value.bytes >= 0 && value.bytes <= 2_000_000;
}
export function validWriteIntent(value: unknown, id: string): value is FileWriteIntent {
  return record(value) && Object.keys(value).every(key =>
    ["protocol", "requestId", "digest", "grantId", "rootHash", "state", "result"].includes(key))
    && value.protocol === 1 && request(value.requestId) && value.requestId === id
    && hash(value.digest) && typeof value.grantId === "string" && /^[\w-]{1,100}$/.test(value.grantId)
    && hash(value.rootHash) && typeof value.state === "string"
    && ["prepared", "succeeded", "not_performed", "unknown"].includes(value.state)
    && (!own(value, "result") || validWriteResult(value.result))
    && (value.state !== "succeeded" || validWriteResult(value.result));
}
/** Legacy journals migrate with an EMPTY fence set; no historic writes are invented. */
export function ensureWriteIntents(journal: FileWriteJournal): Record<string, FileWriteIntent> {
  if (journal.fileWritesVersion === undefined && journal.writeIntents === undefined) {
    journal.fileWritesVersion = 1; journal.writeIntents = {};
  }
  if (journal.fileWritesVersion !== 1 || !record(journal.writeIntents))
    throw new Error("Invalid folder write intent journal");
  const entries = Object.entries(journal.writeIntents);
  if (entries.length > fileWriteIntentLimit || Buffer.byteLength(JSON.stringify(journal.writeIntents)) > fileWriteIntentByteLimit
    || entries.some(([id, intent]) => !validWriteIntent(intent, id)))
    throw new Error("Invalid folder write intent journal or capacity exceeded");
  return journal.writeIntents;
}
export function matchingWriteIntent(intent: FileWriteIntent, expected: FileWriteIntent): boolean {
  return intent.protocol === 1 && intent.requestId === expected.requestId && intent.digest === expected.digest
    && intent.grantId === expected.grantId && intent.rootHash === expected.rootHash;
}
/** Never prune a prepared/unknown fence (or a receipt that could re-enable an old ID). */
export function insertWriteIntent(journal: FileWriteJournal, intent: FileWriteIntent, reserveResult?: FileWriteResult): void {
  const intents = ensureWriteIntents(journal);
  if (own(intents, intent.requestId)) throw new Error("Request identifier already has a write intent");
  if (Object.keys(intents).length >= fileWriteIntentLimit)
    throw new Error("Folder write uncertainty limit reached; inspect previous writes before continuing");
  const next = { ...intents, [intent.requestId]: { ...intent } };
  const reserved = reserveResult ? { ...next, [intent.requestId]: { ...intent, result: reserveResult } } : next;
  if (Buffer.byteLength(JSON.stringify(reserved)) > fileWriteIntentByteLimit)
    throw new Error("Folder write intent metadata capacity reached");
  journal.writeIntents = next;
}
