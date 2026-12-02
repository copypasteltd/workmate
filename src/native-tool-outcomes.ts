import { createHash } from "node:crypto";

/** 206: metadata only. The main-process LocalVault journal supplies authenticated
 * encryption and atomic replacement; this module never writes plaintext files. */
export const nativeOutcomeProtocol = 1 as const;
export const nativeOutcomeLimit = 1024;
export const nativeRepairField = "_workmate_repair_of";
type Mode = "read-only" | "workspace-write" | "full-access";
export interface NativeOutcomeOwner {
  actorId: string; epoch: string; tenantId: string; projectId: string;
  rootSessionId: string; workspaceHash: string;
}
export interface NativeOutcomeBinding {
  sessionId: string; taskId: string; threadId: string; turnId: string; callId: string;
  grantId: string; grantRevision: number; permissionMode: Mode;
}
export type NativeOutcomeKind = "browser" | "program" | "company" | "command" | "file";
export interface NativeOutcomeEvidence {
  state: "succeeded" | "failed" | "unknown";
  effect: "performed" | "not_performed" | "unknown";
  code: string;
  repairable: boolean;
  partial: boolean;
  receiptId?: string;
  receiptKey?: string;
  exitCode?: number;
  resultHash?: string;
  outputBytes?: number;
}
export interface NativeOutcomeEntry extends Omit<NativeOutcomeEvidence, "state"> {
  ref: string; binding: NativeOutcomeBinding; kind: NativeOutcomeKind; tool: string;
  inputHash: string; state: "pending" | NativeOutcomeEvidence["state"];
  repairOf?: string; resolvedBy?: string;
}
export interface NativeOutcomeLedger {
  schema: 1; revision: number; owner: NativeOutcomeOwner;
  entries: NativeOutcomeEntry[];
  /** Unattributable/legacy/overflow observations are not invented call records. */
  coverage: { taskId: string | null; turnId: string | null; code: string }[];
  storageFault: boolean;
}
export type NativeOutcomeChange =
  | { type: "begin"; binding: NativeOutcomeBinding; kind: NativeOutcomeKind; tool: string; inputHash: string; repairOf?: string }
  | { type: "finish"; ref: string; evidence: NativeOutcomeEvidence }
  | { type: "seal"; taskId: string; turnId?: string }
  | { type: "coverage"; taskId: string | null; turnId: string | null; code: string };
export interface NativeOutcomePort {
  read(): Promise<NativeOutcomeLedger>;
  change(change: NativeOutcomeChange): Promise<NativeOutcomeLedger>;
}
export class NativeOutcomeError extends Error {
  constructor(public readonly code: string) { super(code); }
}
const id = (value: unknown): value is string => typeof value === "string" && /^[A-Za-z0-9_.:-]{1,200}$/.test(value);
const sha = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const code = (value: unknown): value is string => typeof value === "string" && /^[A-Z][A-Z0-9_]{2,79}$/.test(value);
const modes = new Set(["read-only", "workspace-write", "full-access"]);
const kinds = new Set(["browser", "program", "company", "command", "file"]);
export const nativeHash = (text: string) => createHash("sha256").update(text).digest("hex");
const exactKeys = (value: any, keys: string[]) => value && typeof value === "object" && !Array.isArray(value)
  && Object.keys(value).every(key => keys.includes(key));
const ownerKeys = ["actorId", "epoch", "tenantId", "projectId", "rootSessionId", "workspaceHash"];
const bindingKeys = ["sessionId", "taskId", "threadId", "turnId", "callId", "grantId", "grantRevision", "permissionMode"];
const evidenceKeys = ["state", "effect", "code", "repairable", "partial", "receiptId", "receiptKey", "exitCode", "resultHash", "outputBytes"];
function validBinding(b: any): b is NativeOutcomeBinding {
  return exactKeys(b, bindingKeys) && bindingKeys.slice(0, 6).every(key => id(b[key]))
    && Number.isSafeInteger(b.grantRevision) && b.grantRevision > 0 && modes.has(b.permissionMode);
}
function validEvidence(e: any, pending = false) {
  return ["succeeded", "failed", "unknown", ...(pending ? ["pending"] : [])].includes(e.state)
    && ["performed", "not_performed", "unknown"].includes(e.effect) && code(e.code)
    && typeof e.partial === "boolean" && typeof e.repairable === "boolean"
    && (!e.repairable || e.state === "failed" && e.effect === "not_performed" && !e.partial)
    && (e.state !== "succeeded" || e.effect === "performed" && !e.repairable)
    && (e.state !== "pending" || e.effect === "unknown" && !e.repairable)
    && (e.receiptId === undefined || id(e.receiptId)) && (e.receiptKey === undefined || sha(e.receiptKey))
    && (e.resultHash === undefined || sha(e.resultHash))
    && (e.exitCode === undefined || Number.isSafeInteger(e.exitCode))
    && (e.outputBytes === undefined || Number.isSafeInteger(e.outputBytes) && e.outputBytes >= 0 && e.outputBytes <= 16_000_000);
}
export function newNativeOutcomeLedger(owner: NativeOutcomeOwner): NativeOutcomeLedger {
  const ledger: NativeOutcomeLedger = { schema: 1, revision: 0, owner: structuredClone(owner), entries: [], coverage: [], storageFault: false };
  return validateNativeOutcomeLedger(ledger, owner);
}
/** Strict loading: no dropped rows, coercion, silent reset, or repaired corruption. */
export function validateNativeOutcomeLedger(value: unknown, owner: NativeOutcomeOwner): NativeOutcomeLedger {
  const v = value as NativeOutcomeLedger;
  if (!exactKeys(v, ["schema", "revision", "owner", "entries", "coverage", "storageFault"]) || v.schema !== 1
    || !Number.isSafeInteger(v.revision) || v.revision < 0 || typeof v.storageFault !== "boolean"
    || !exactKeys(v.owner, ownerKeys) || !ownerKeys.slice(0, 5).every(key => id((v.owner as any)[key]))
    || !sha(v.owner.workspaceHash) || ownerKeys.some(key => (v.owner as any)[key] !== (owner as any)[key])
    || !Array.isArray(v.entries) || v.entries.length > nativeOutcomeLimit
    || !Array.isArray(v.coverage) || v.coverage.length > 64 || Buffer.byteLength(JSON.stringify(v)) > 2_000_000)
    throw new NativeOutcomeError("LOCAL_OUTCOME_STATE_INVALID");
  const refs = new Map<string, NativeOutcomeEntry>(), calls = new Set<string>();
  for (const e of v.entries) {
    if (!exactKeys(e, ["ref", "binding", "kind", "tool", "inputHash", "repairOf", "resolvedBy", ...evidenceKeys])
      || !validBinding(e.binding) || !kinds.has(e.kind) || !id(e.tool) || !sha(e.inputHash)
      || e.ref !== nativeOutcomeRef(v.owner, e.binding, e.kind) || refs.has(e.ref) || !validEvidence(e, true)
      || e.repairOf !== undefined && !sha(e.repairOf) || e.resolvedBy !== undefined && !sha(e.resolvedBy))
      throw new NativeOutcomeError("LOCAL_OUTCOME_STATE_INVALID");
    const key = JSON.stringify([e.binding.taskId, e.binding.sessionId, e.binding.callId, e.kind]);
    if (calls.has(key)) throw new NativeOutcomeError("LOCAL_OUTCOME_STATE_INVALID");
    calls.add(key); refs.set(e.ref, e);
  }
  for (const e of v.entries) {
    if (e.repairOf) {
      if (v.entries.filter(next => next.repairOf === e.repairOf).length !== 1) throw new NativeOutcomeError("LOCAL_OUTCOME_STATE_INVALID");
      const original = refs.get(e.repairOf);
      if (!original || v.entries.indexOf(original) >= v.entries.indexOf(e) || !canRepair(original, e) || e.resolvedBy === e.ref)
        throw new NativeOutcomeError("LOCAL_OUTCOME_STATE_INVALID");
    }
    if (e.resolvedBy) {
      const repair = refs.get(e.resolvedBy);
      if (!repair || repair.repairOf !== e.ref || repair.state !== "succeeded" || !canRepair(e, repair))
        throw new NativeOutcomeError("LOCAL_OUTCOME_STATE_INVALID");
    }
  }
  for (const c of v.coverage) if (!exactKeys(c, ["taskId", "turnId", "code"]) || !code(c.code)
    || c.taskId !== null && !id(c.taskId) || c.turnId !== null && !id(c.turnId)) throw new NativeOutcomeError("LOCAL_OUTCOME_STATE_INVALID");
  return v;
}
export function nativeOutcomeRef(owner: NativeOutcomeOwner, b: NativeOutcomeBinding, kind: NativeOutcomeKind) {
  return nativeHash(JSON.stringify([owner.actorId, owner.epoch, owner.tenantId, owner.projectId, owner.rootSessionId,
    owner.workspaceHash, b.sessionId, b.taskId, b.threadId, b.turnId, b.callId, b.grantId, b.grantRevision, b.permissionMode, kind]));
}
function canRepair(original: NativeOutcomeEntry, next: Pick<NativeOutcomeEntry, "binding" | "kind" | "tool">) {
  return original.state === "failed" && original.effect === "not_performed" && original.repairable && !original.partial
    && original.kind === next.kind && original.tool === next.tool
    && ["sessionId", "taskId", "grantId", "grantRevision", "permissionMode"].every(key =>
      (original.binding as any)[key] === (next.binding as any)[key]);
}
export function nativeOutcomePending(ledger: NativeOutcomeLedger) {
  // A correction may itself fail before effects. Only a successful descendant
  // closes that one unbranched not-performed chain; historical states stay intact.
  const closed = new Set(ledger.entries.filter(e => e.state === "succeeded").map(e => e.ref));
  for (const e of [...ledger.entries].reverse()) if (e.repairOf && closed.has(e.ref)) closed.add(e.repairOf);
  return ledger.entries.filter(e => e.state !== "succeeded" && !closed.has(e.ref));
}
/** The one active parent workflow_run is retained while its child runs. */
export interface NativeWorkflowParentOutcome { ref: string; binding: NativeOutcomeBinding }
export function nativeWorkflowRepairPending(ledger: NativeOutcomeLedger, parent: NativeWorkflowParentOutcome): NativeOutcomeEntry[] | null {
  if (!parent || !sha(parent.ref) || !validBinding(parent.binding)
    || parent.binding.sessionId !== ledger.owner.rootSessionId
    || parent.ref !== nativeOutcomeRef(ledger.owner, parent.binding, "company")) return null;
  const pending = nativeOutcomePending(ledger), entry = pending.find(e => e.ref === parent.ref);
  if (!entry || entry.kind !== "company" || entry.tool !== "workflow_run" || entry.state !== "pending"
    || entry.effect !== "unknown" || entry.partial || entry.repairable || entry.repairOf || entry.resolvedBy
    || entry.code !== "LOCAL_OUTCOME_PENDING"
    || Object.keys(parent.binding).some(key => (entry.binding as any)[key] !== (parent.binding as any)[key])) return null;
  return pending.filter(e => e.ref !== parent.ref);
}
export function nativeWorkflowOutcomeGate(ledger: NativeOutcomeLedger, parent: NativeWorkflowParentOutcome): "completed" | "failed" | "unknown" {
  const pending = nativeWorkflowRepairPending(ledger, parent);
  if (!pending || ledger.storageFault || ledger.coverage.length || pending.some(e => e.state === "pending" || e.state === "unknown")) return "unknown";
  return pending.length ? "failed" : "completed";
}
export function nativeOutcomeGate(ledger: NativeOutcomeLedger, taskId?: string): "completed" | "failed" | "unknown" {
  // A failed item in this session remains pending even across independent turns.
  // A new, separately authorized session is the explicit independent-work path.
  const pending = nativeOutcomePending(ledger);
  if (ledger.storageFault || ledger.coverage.length > 0
    || pending.some(e => e.state === "pending" || e.state === "unknown")) return "unknown";
  return pending.length ? "failed" : "completed";
}
export function applyNativeOutcomeChange(current: NativeOutcomeLedger, change: NativeOutcomeChange): NativeOutcomeLedger {
  validateNativeOutcomeLedger(current, current.owner);
  if (current.storageFault) throw new NativeOutcomeError("LOCAL_OUTCOME_STORAGE_FAILED");
  const next = structuredClone(current);
  if (change.type === "coverage") {
    if (!next.coverage.some(c => c.taskId === change.taskId && c.turnId === change.turnId && c.code === change.code)) {
      if (next.coverage.length === 64) next.storageFault = true;
      else next.coverage.push({ taskId: change.taskId, turnId: change.turnId, code: change.code });
    }
  } else if (change.type === "begin") {
    if (!validBinding(change.binding) || !kinds.has(change.kind) || !id(change.tool) || !sha(change.inputHash))
      throw new NativeOutcomeError("LOCAL_OUTCOME_BINDING_INVALID");
    const ref = nativeOutcomeRef(current.owner, change.binding, change.kind);
    const previous = next.entries.find(e => e.binding.taskId === change.binding.taskId && e.binding.sessionId === change.binding.sessionId
      && e.binding.callId === change.binding.callId && e.kind === change.kind);
    if (previous) {
      if (previous.ref !== ref || previous.inputHash !== change.inputHash || previous.tool !== change.tool || previous.repairOf !== change.repairOf)
        throw new NativeOutcomeError("LOCAL_OUTCOME_CALL_CONFLICT");
      return next;
    }
    if (next.entries.length >= nativeOutcomeLimit) throw new NativeOutcomeError("LOCAL_OUTCOME_HISTORY_LIMIT");
    const e: NativeOutcomeEntry = { ref, binding: structuredClone(change.binding), kind: change.kind, tool: change.tool, inputHash: change.inputHash,
      state: "pending", effect: "unknown", code: "LOCAL_OUTCOME_PENDING", repairable: false, partial: false,
      ...(change.repairOf ? { repairOf: change.repairOf } : {}) };
    if (change.repairOf) {
      const original = next.entries.find(e => e.ref === change.repairOf);
      if (!original || original.resolvedBy || !canRepair(original, e)
        || next.entries.some(e => e.repairOf === original.ref))
        throw new NativeOutcomeError("LOCAL_OUTCOME_REPAIR_NOT_ALLOWED");
    }
    next.entries.push(e);
  } else if (change.type === "finish") {
    const e = next.entries.find(e => e.ref === change.ref);
    if (!e || !exactKeys(change.evidence, evidenceKeys) || !validEvidence(change.evidence))
      throw new NativeOutcomeError("LOCAL_OUTCOME_RECEIPT_INVALID");
    if (!["pending", "unknown"].includes(e.state)) {
      if (e.state !== change.evidence.state || e.effect !== change.evidence.effect || e.code !== change.evidence.code
        || e.resultHash !== change.evidence.resultHash) throw new NativeOutcomeError("LOCAL_OUTCOME_RECEIPT_CONFLICT");
      return next;
    }
    Object.assign(e, change.evidence);
    if (e.state === "succeeded" && e.repairOf) next.entries.find(original => original.ref === e.repairOf)!.resolvedBy = e.ref;
  } else if (change.type === "seal") {
    for (const e of next.entries) if (e.state === "pending" && e.binding.taskId === change.taskId && (!change.turnId || e.binding.turnId === change.turnId))
      Object.assign(e, { state: "unknown", effect: "unknown", code: "LOCAL_OUTCOME_RECEIPT_MISSING", repairable: false });
  } else throw new NativeOutcomeError("LOCAL_OUTCOME_CHANGE_INVALID");
  next.revision++;
  return validateNativeOutcomeLedger(next, current.owner);
}
/** Application restart never means a pending OS action did not execute. */
export function restoreNativeOutcomeLedger(ledger: NativeOutcomeLedger): NativeOutcomeLedger {
  let result = validateNativeOutcomeLedger(structuredClone(ledger), ledger.owner);
  if (result.storageFault) {
    for (const e of result.entries) if (e.state === "pending") Object.assign(e, { state: "unknown", effect: "unknown", code: "LOCAL_OUTCOME_RECEIPT_MISSING", repairable: false });
    return validateNativeOutcomeLedger(result, result.owner);
  }
  for (const task of new Set(result.entries.filter(e => e.state === "pending").map(e => e.binding.taskId)))
    result = applyNativeOutcomeChange(result, { type: "seal", taskId: task });
  return result;
}
/** Stable argument digest, without retaining args/commands/URLs/file diffs. */
export function nativeInputHash(value: unknown): string {
  let nodes = 0, bytes = 0;
  const visit = (v: any, depth: number): string => {
    if (++nodes > 20000 || depth > 32) throw new NativeOutcomeError("LOCAL_OUTCOME_INPUT_LIMIT");
    if (typeof v === "string") { bytes += Buffer.byteLength(v); if (bytes > 2_000_000) throw new NativeOutcomeError("LOCAL_OUTCOME_INPUT_LIMIT"); return JSON.stringify(v); }
    if (v === null || typeof v === "boolean" || typeof v === "number" && Number.isFinite(v)) return JSON.stringify(v);
    if (Array.isArray(v)) return "[" + v.map(i => visit(i, depth + 1)).join(",") + "]";
    if (!v || typeof v !== "object" || Object.getPrototypeOf(v) !== Object.prototype) throw new NativeOutcomeError("LOCAL_OUTCOME_INPUT_INVALID");
    return "{" + Object.keys(v).sort().map(key => visit(key, depth + 1) + ":" + visit(v[key], depth + 1)).join(",") + "}";
  };
  return nativeHash(visit(value, 0));
}
export function nativeRepairDefinition<T extends { inputSchema: Record<string, any>; description: string }>(tool: T): T {
  // Only the main process registers this metadata. It is stripped before any
  // existing browser/program/company handler sees the original arguments.
  if (tool.inputSchema.properties && Object.hasOwn(tool.inputSchema.properties, nativeRepairField))
    throw new NativeOutcomeError("LOCAL_OUTCOME_RESERVED_FIELD_CONFLICT");
  return { ...tool, description: tool.description + " A confirmed not-performed correctable failure can be corrected only with " + nativeRepairField
    + " set to its exact outcome_ref. Never use it for unknown or partially performed work. It grants no permission or budget.",
    inputSchema: { ...tool.inputSchema, properties: { ...tool.inputSchema.properties, [nativeRepairField]: { type: "string" } } } };
}
export function splitNativeRepair(argumentsValue: unknown): { arguments: Record<string, unknown>; repairOf?: string } {
  if (!argumentsValue || typeof argumentsValue !== "object" || Array.isArray(argumentsValue)) throw new NativeOutcomeError("LOCAL_OUTCOME_INPUT_INVALID");
  const args = { ...argumentsValue } as Record<string, unknown>, repairOf = args[nativeRepairField];
  delete args[nativeRepairField];
  if (repairOf !== undefined && !sha(repairOf)) throw new NativeOutcomeError("LOCAL_OUTCOME_REPAIR_NOT_ALLOWED");
  return { arguments: args, ...(repairOf ? { repairOf: repairOf as string } : {}) };
}
