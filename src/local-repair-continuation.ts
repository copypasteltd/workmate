import { randomUUID } from "node:crypto";
import { parseRepairTeamSource, sameRepairTeamSource, canonicalTeam, type DedicatedLocalTeamRepairSource, type DedicatedLocalTeamRepairExpected } from "./local-team.js";
import type { LocalAgentRuntime } from "./local-agent.js";
import type { LocalNativeSeal, LocalPermissionGrant, LocalTurnResult, LocalRepairContinuation } from "./local-codex.js";
import { nativeHash, nativeOutcomePending, nativeWorkflowRepairPending, validateNativeOutcomeLedger, type NativeOutcomeLedger, type NativeOutcomeOwner, type NativeOutcomeKind, type NativeWorkflowParentOutcome } from "./native-tool-outcomes.js";

export const localRepairProtocol = "desktop-repair-continuation-v1" as const;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const sha = /^[a-f0-9]{64}$/;
const atom = /^[A-Za-z0-9_.:-]{1,200}$/;
export interface LocalRepairFailure {
  ref: string; tool: string; kind: NativeOutcomeKind; code: string;
  state: "failed"; effect: "not_performed"; repairable: true; partial: false;
}
export interface LocalRepairGrant { id: string; revision: number; mode: LocalPermissionGrant["mode"] }
export interface LocalWorkflowRepairSource {
  run_id: string; root_task_id: string; cursor: number; run_revision: number;
  definition_sha256: string; input_hash: string | null; source_sha256: string;
}
export type LocalWorkflowRepairExpected = Omit<LocalWorkflowRepairSource, "source_sha256">;
export interface LocalRepairPublic {
  protocol: typeof localRepairProtocol; id: string; state: "waiting" | "preparing" | "turn_admitted" | "closed";
  revision: number; task_id: string; thread_id: string; turn_id: string; ledger_sha256: string;
  failures: LocalRepairFailure[]; grant: LocalRepairGrant; deadline_at: string; remaining_budget_micros: string;
  /** Absent only on legacy startup1 checkpoints. New server responses always identify their source. */
  source_startup_attempt?: 1 | 2; source_startup_recovery_sha256?: string | null;
  workflow_source?: LocalWorkflowRepairSource | null;
  team_source?: DedicatedLocalTeamRepairSource | null;
}
export interface LocalRepairCandidate {
  seal: LocalNativeSeal; grant: LocalRepairGrant; failures: LocalRepairFailure[]; refsHash: string;
}
/** No credentials or provider output. All network identities are committed before use. */
export interface LocalRepairJournal extends LocalRepairCandidate {
  protocol: typeof localRepairProtocol; checkpointKey: string; admitKey: string; turnAdmitKey: string;
  contractSha256: string; contractSnapshot: string; deadlineAt: number; originalBudget: number;
  /** Missing only in journals captured before source startup binding was introduced (startup1). */
  sourceStartupAttempt?: 1 | 2;
  workflowSource?: LocalWorkflowRepairSource;
  teamExpected?: DedicatedLocalTeamRepairExpected;
  teamSource?: DedicatedLocalTeamRepairSource;
  sourceFencingToken: string; checkpoint?: LocalRepairPublic; correction?: string;
  admittedRevision?: number; rotatedFencingToken?: string; continuationKey?: string;
  admissionRequested?: boolean; launchConsumed?: boolean; turnConsumed?: boolean; recovered?: boolean;
}
export class LocalRepairError extends Error {
  constructor(public readonly code: string) { super(code); }
}
export const repairGrant = (grant: LocalPermissionGrant): LocalRepairGrant => ({ id: grant.id, revision: grant.revision, mode: grant.mode });
export const sameRepairGrant = (a: LocalRepairGrant, b: LocalRepairGrant) => !!a && !!b && !Array.isArray(a) && !Array.isArray(b) && a.id === b.id && a.revision === b.revision && a.mode === b.mode;
export function repairRefsHash(failures: LocalRepairFailure[]): string {
  if (!Array.isArray(failures) || failures.length < 1 || failures.length > 1024) throw new LocalRepairError("LOCAL_REPAIR_RECEIPT_INVALID");
  const refs = new Set<string>();
  const normalized = failures.map(e => {
    if (!e || typeof e !== "object" || Array.isArray(e) || Object.keys(e).length !== 8
      || Object.keys(e).some(key => !["ref","tool","kind","code","state","effect","repairable","partial"].includes(key))
      || typeof e.ref !== "string" || !sha.test(e.ref) || refs.has(e.ref) || typeof e.tool !== "string" || !atom.test(e.tool)
      || !["browser","program","company","command","file"].includes(e.kind) || typeof e.code !== "string" || !/^[A-Z][A-Z0-9_]{2,79}$/.test(e.code)
      || e.state !== "failed" || e.effect !== "not_performed" || e.repairable !== true || e.partial !== false)
      throw new LocalRepairError("LOCAL_REPAIR_RECEIPT_INVALID");
    refs.add(e.ref);
    return { ref: e.ref, tool: e.tool, kind: e.kind, code: e.code, state: e.state, effect: e.effect, repairable: e.repairable, partial: e.partial };
  }).sort((a,b) => a.ref.localeCompare(b.ref));
  return nativeHash(JSON.stringify(normalized));
}
/** Intentionally pure: ready/status text, test factories and old checkpoints confer no authority. */
export interface LocalRepairCandidateInput {
  protocol: unknown; taskId: string; sessionId: string; contractSha256: string; owner: NativeOutcomeOwner;
  grant: LocalPermissionGrant; ledger: NativeOutcomeLedger; result: LocalTurnResult; stopped: boolean;
}
export function localRepairCandidate(input: LocalRepairCandidateInput & { standalone: boolean }): LocalRepairCandidate | null {
  return input.standalone ? projectLocalRepairCandidate(input) : null;
}
/** Shared projection; the workflow entry point supplies an exact trusted parent. */
export function projectLocalRepairCandidate(input: LocalRepairCandidateInput, parent?: NativeWorkflowParentOutcome): LocalRepairCandidate | null {
  const { result, grant } = input, seal = result.nativeSeal;
  if (input.stopped || input.protocol !== localRepairProtocol || result.nativeStatus !== "completed"
    || result.outcomeCoverage !== "durable" || !seal || seal.protocol !== 1 || !sha.test(input.contractSha256)
    || seal.taskId !== input.taskId || seal.sessionId !== input.sessionId || seal.threadId !== result.threadId
    || seal.turnId !== result.turnId || seal.contractSha256 !== input.contractSha256 || !sha.test(seal.ledgerSha256)
    || !atom.test(seal.threadId) || !atom.test(seal.turnId) || grant.expiresAt <= Date.now()) return null;
  let ledger: NativeOutcomeLedger;
  try { ledger = validateNativeOutcomeLedger(input.ledger, input.owner); } catch { return null; }
  if (ledger.storageFault || ledger.coverage.length || nativeHash(JSON.stringify(ledger)) !== seal.ledgerSha256) return null;
  const pending = parent ? nativeWorkflowRepairPending(ledger, parent) : nativeOutcomePending(ledger);
  if (!pending || !pending.length || pending.some(e => e.state !== "failed" || e.effect !== "not_performed" || !e.repairable || e.partial
    || e.binding.taskId !== input.taskId || e.binding.sessionId !== input.sessionId || e.binding.threadId !== seal.threadId || e.binding.turnId !== seal.turnId
    || e.binding.grantId !== grant.id || e.binding.grantRevision !== grant.revision || e.binding.permissionMode !== grant.mode)) return null;
  const failures = pending.map<LocalRepairFailure>(e => ({ ref: e.ref, tool: e.tool, kind: e.kind, code: e.code,
    state: "failed", effect: "not_performed", repairable: true, partial: false })).sort((a,b) => a.ref.localeCompare(b.ref));
  return { seal: structuredClone(seal), grant: repairGrant(grant), failures, refsHash: repairRefsHash(failures) };
}
/** Snapshot excludes credential/startup/lease. These are the original frozen runtime inputs, not a new prompt. */
export function repairContractSnapshot(receipt: any): string {
  return JSON.stringify([receipt.runtime, receipt.inference_path, receipt.model, receipt.effort, receipt.role_instructions,
    receipt.prompt, receipt.skills, receipt.company_tools ?? [], receipt.project_configuration ?? null, receipt.observation_protocol ?? null]);
}
export function sameRepairWorkflowSource(a: LocalWorkflowRepairSource | null, b: LocalWorkflowRepairSource | null): boolean {
  return a === null || b === null ? a === b : a.run_id === b.run_id && a.root_task_id === b.root_task_id
    && a.cursor === b.cursor && a.run_revision === b.run_revision && a.definition_sha256 === b.definition_sha256
    && a.input_hash === b.input_hash && a.source_sha256 === b.source_sha256;
}
/** A client expectation checks public coordinates; only the first server receipt supplies source proof. */
export function parseRepairWorkflowSource(value: unknown, expected?: LocalWorkflowRepairExpected | LocalWorkflowRepairSource): LocalWorkflowRepairSource | null {
  if (!expected) {
    if (value !== undefined && value !== null) throw new LocalRepairError("LOCAL_REPAIR_RECEIPT_INVALID");
    return null;
  }
  const v = value as LocalWorkflowRepairSource;
  const keys = ["run_id", "root_task_id", "cursor", "run_revision", "definition_sha256", "input_hash", "source_sha256"];
  if (!v || typeof v !== "object" || Array.isArray(v) || Object.keys(v).length !== keys.length || Object.keys(v).some(k => !keys.includes(k))
    || !uuid.test(v.run_id) || !uuid.test(v.root_task_id) || !Number.isSafeInteger(v.cursor) || v.cursor < 0
    || !Number.isSafeInteger(v.run_revision) || v.run_revision < 1 || !sha.test(v.definition_sha256)
    || v.input_hash !== null && (typeof v.input_hash !== "string" || !sha.test(v.input_hash)) || typeof v.source_sha256 !== "string" || !sha.test(v.source_sha256)
    || v.run_id !== expected.run_id || v.root_task_id !== expected.root_task_id || v.cursor !== expected.cursor
    || v.run_revision !== expected.run_revision || v.definition_sha256 !== expected.definition_sha256 || v.input_hash !== expected.input_hash
    || "source_sha256" in expected && v.source_sha256 !== expected.source_sha256) throw new LocalRepairError("LOCAL_REPAIR_RECEIPT_INVALID");
  return { run_id: v.run_id, root_task_id: v.root_task_id, cursor: v.cursor, run_revision: v.run_revision,
    definition_sha256: v.definition_sha256, input_hash: v.input_hash, source_sha256: v.source_sha256 };
}
/** Closed advances the prior server revision once; it is never continuation authority. */
export function repairPublicStateRevision(state: unknown, revision: unknown): boolean {
  if (!Number.isSafeInteger(revision)) return false;
  if (state === "closed") return (revision as number) >= 1 && (revision as number) <= 4;
  return state === "waiting" && revision === 1 || state === "preparing" && revision === 2 || state === "turn_admitted" && revision === 3;
}
export function parseRepairPublic(raw: unknown, saved: LocalRepairJournal, taskId: string, workflowExpected?: LocalWorkflowRepairExpected): LocalRepairPublic {
  const value = raw as LocalRepairPublic;
  const expected = workflowExpected ?? saved.workflowSource ?? saved.checkpoint?.workflow_source;
  const workflowSource = parseRepairWorkflowSource(value?.workflow_source, expected ?? undefined);
  const teamSource = parseRepairTeamSource(value?.team_source, saved.teamSource ?? saved.teamExpected);
  if (teamSource && (workflowSource || saved.sourceStartupAttempt !== 1 || saved.workflowSource !== undefined || value?.source_startup_attempt !== 1)
    || saved.checkpoint && !sameRepairTeamSource(teamSource, saved.checkpoint.team_source ?? null))
    throw new LocalRepairError("LOCAL_REPAIR_RECEIPT_INVALID");
  if (saved.checkpoint && !sameRepairWorkflowSource(workflowSource, saved.checkpoint.workflow_source ?? null))
    throw new LocalRepairError("LOCAL_REPAIR_RECEIPT_INVALID");
  // Only an old journal may default to startup1. A recovered startup never falls back.
  const sourceAttempt = saved.sourceStartupAttempt === undefined ? 1 : saved.sourceStartupAttempt;
  const attempt = value?.source_startup_attempt === undefined && saved.sourceStartupAttempt === undefined ? 1 : value?.source_startup_attempt;
  const sourceHash = value?.source_startup_recovery_sha256;
  const previous = saved.checkpoint;
  if (![1, 2].includes(sourceAttempt) || attempt !== sourceAttempt
    || (sourceAttempt === 2 ? typeof sourceHash !== "string" || !sha.test(sourceHash) : sourceHash !== undefined && sourceHash !== null)
    || previous && ((previous.source_startup_attempt === undefined && saved.sourceStartupAttempt === undefined ? 1 : previous.source_startup_attempt) !== sourceAttempt
      || (sourceAttempt === 2 ? previous.source_startup_recovery_sha256 !== sourceHash
        : previous.source_startup_recovery_sha256 !== undefined && previous.source_startup_recovery_sha256 !== null)))
    throw new LocalRepairError("LOCAL_REPAIR_RECEIPT_INVALID");
  if (!value || typeof value !== "object" || Array.isArray(value) || value.protocol !== localRepairProtocol || typeof value.id !== "string" || !uuid.test(value.id) || value.task_id !== taskId
    || !repairPublicStateRevision(value.state, value.revision)
    || saved.checkpoint && (!repairPublicStateRevision(saved.checkpoint.state, saved.checkpoint.revision)
      || value.revision < saved.checkpoint.revision
      || saved.checkpoint.state === "closed" && (value.state !== "closed" || value.revision !== saved.checkpoint.revision)
      || saved.checkpoint.state !== "closed" && value.state === "closed" && value.revision <= saved.checkpoint.revision)
    || value.thread_id !== saved.seal.threadId || value.turn_id !== saved.seal.turnId || value.ledger_sha256 !== saved.seal.ledgerSha256
    || !value.grant || !sameRepairGrant(value.grant, saved.grant) || !Array.isArray(value.failures)
    || value.failures.length !== saved.failures.length || value.failures.some((e: LocalRepairFailure) => !e || typeof e !== "object" || Array.isArray(e)
      || Object.keys(e).some(key => !["ref","tool","kind","code","state","effect","repairable","partial"].includes(key))
      || typeof e.ref !== "string" || !sha.test(e.ref) || typeof e.tool !== "string" || !atom.test(e.tool)
      || !["browser","program","company","command","file"].includes(e.kind) || typeof e.code !== "string" || !/^[A-Z][A-Z0-9_]{2,79}$/.test(e.code)
      || e.state !== "failed" || e.effect !== "not_performed" || e.repairable !== true || e.partial !== false)
    || repairRefsHash(value.failures.map((e: LocalRepairFailure) => ({ ref: e.ref, tool: e.tool, kind: e.kind, code: e.code, state: e.state, effect: e.effect, repairable: e.repairable, partial: e.partial })).sort((a: LocalRepairFailure,b: LocalRepairFailure) => a.ref.localeCompare(b.ref))) !== saved.refsHash
    || typeof value.remaining_budget_micros !== "string" || !/^(0|[1-9]\d{0,10})$/.test(value.remaining_budget_micros)
    || BigInt(value.remaining_budget_micros) > BigInt(saved.originalBudget)
    || typeof value.deadline_at !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00:00)$/.test(value.deadline_at)
    || Date.parse(value.deadline_at) !== saved.deadlineAt || saved.checkpoint && value.id !== saved.checkpoint.id)
    throw new LocalRepairError("LOCAL_REPAIR_RECEIPT_INVALID");
  // Never copy arbitrary server fields or a credential into the journal/public view.
  return { protocol: localRepairProtocol, id: value.id, state: value.state, revision: value.revision, task_id: taskId,
    thread_id: value.thread_id, turn_id: value.turn_id, ledger_sha256: value.ledger_sha256,
    failures: structuredClone(saved.failures), grant: { ...saved.grant }, deadline_at: value.deadline_at,
    remaining_budget_micros: value.remaining_budget_micros, source_startup_attempt: sourceAttempt,
    source_startup_recovery_sha256: sourceAttempt === 2 ? sourceHash : null, workflow_source: workflowSource,
    ...(teamSource ? { team_source: teamSource } : {}) };
}
export function assertRepairJournal(saved: LocalRepairJournal, taskId: string, owner: NativeOutcomeOwner, ledger: NativeOutcomeLedger, workflow?: { sessionId: string; parentOutcome: NativeWorkflowParentOutcome }, teamExpected?: DedicatedLocalTeamRepairExpected) {
  if (teamExpected ? !saved || workflow || saved.sourceStartupAttempt !== 1 || saved.workflowSource !== undefined
    || !saved.teamExpected || canonicalTeam(saved.teamExpected) !== canonicalTeam(teamExpected)
    || saved.checkpoint && !saved.teamSource
    : saved?.teamExpected !== undefined || saved?.teamSource !== undefined || saved?.checkpoint?.team_source != null)
    throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
  if (teamExpected && saved.teamSource) parseRepairTeamSource(saved.teamSource, teamExpected);
  if (!saved || typeof saved !== "object" || Array.isArray(saved) || !saved.seal || !saved.grant
    || saved.protocol !== localRepairProtocol || ![saved.checkpointKey,saved.admitKey,saved.turnAdmitKey].every(key => typeof key === "string" && uuid.test(key))
    || saved.sourceStartupAttempt !== undefined && saved.sourceStartupAttempt !== 1 && saved.sourceStartupAttempt !== 2
    || !uuid.test(saved.sourceFencingToken) || !sha.test(saved.contractSha256) || saved.contractSha256 !== saved.seal.contractSha256
    || !Number.isSafeInteger(saved.deadlineAt) || !Number.isSafeInteger(saved.originalBudget) || saved.originalBudget < 10000
    || typeof saved.contractSnapshot !== "string" || !saved.contractSnapshot || saved.contractSnapshot.length > 4_000_000
    || !Array.isArray(saved.failures) || repairRefsHash(saved.failures) !== saved.refsHash || saved.seal.taskId !== taskId
    || saved.seal.sessionId !== (workflow?.sessionId ?? owner.rootSessionId)
    || !workflow && saved.workflowSource !== undefined) throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
  validateNativeOutcomeLedger(ledger, owner);
  if (workflow && (workflow.sessionId === owner.rootSessionId || saved.checkpoint && !saved.workflowSource
    || saved.sourceStartupAttempt !== 1 && saved.sourceStartupAttempt !== 2
    || !saved.recovered && !nativeWorkflowRepairPending(ledger, workflow.parentOutcome))) throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
  if (saved.checkpoint) parseRepairPublic(saved.checkpoint, saved, taskId);
  if (saved.correction !== undefined && (typeof saved.correction !== "string" || !saved.correction.trim() || saved.correction.length > 8000)) throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
}
export function repairPrompt(correction: string, saved: LocalRepairJournal): string {
  return "Corrective request (same original task; do not repeat the original customer request):\n" + correction
    + "\n\nOnly these exact confirmed not-performed outcomes may be corrected. Use _workmate_repair_of set to the exact ref on the matching tool call. Do not replay unknown/partial work; unrelated success never resolves a failure. No new budget or permission is granted.\n"
    + JSON.stringify(saved.failures.map(({ ref, tool, kind, code }) => ({ ref, tool, kind, code })));
}
interface RepairTurnHooks {
  saved: LocalRepairJournal; taskId: string; fields: Record<string, unknown>;
  persist(): Promise<void>; active(): Promise<void>;
  request(suffix: string, body: unknown, key: string): Promise<{ status: number; body: any }>;
}
/** Separate from startup: original startup attempt/turn key are never changed. */
export class LocalRepairTurnCoordinator {
  constructor(private readonly hooks: RepairTurnHooks) {}
  accept(receipt: any): any {
    const s = this.hooks.saved, r = parseRepairPublic(receipt?.repair, s, this.hooks.taskId), startup = receipt?.startup;
    if (r.state !== "preparing" || receipt.task_id !== this.hooks.taskId || receipt.state !== "running" || receipt.status !== "running"
      || receipt.cancel_requested || receipt.repair_protocol !== localRepairProtocol
      || startup?.attempt !== (s.sourceStartupAttempt ?? 1)
      || startup?.contract_sha256 !== s.contractSha256 || !uuid.test(startup?.fencing_token ?? "")
      || startup.fencing_token === s.sourceFencingToken || Date.parse(startup.deadline_at) !== s.deadlineAt
      || Date.parse(receipt?.credential?.expires_at) !== s.deadlineAt || typeof receipt?.credential?.token !== "string"
      || !uuid.test(receipt?.repair?.continuation_key ?? "") || repairContractSnapshot(receipt) !== s.contractSnapshot)
      throw new LocalRepairError("LOCAL_REPAIR_ADMISSION_INVALID");
    s.checkpoint = r; s.admittedRevision = r.revision; s.rotatedFencingToken = startup.fencing_token;
    s.continuationKey = receipt.repair.continuation_key;
    return receipt;
  }
  binding(): LocalRepairContinuation {
    const s = this.hooks.saved;
    if (!s.checkpoint || !s.continuationKey || !repairPublicStateRevision(s.checkpoint.state, s.checkpoint.revision)
      || !["preparing", "turn_admitted"].includes(s.checkpoint.state)) throw new LocalRepairError("LOCAL_REPAIR_ADMISSION_INVALID");
    return { protocol: localRepairProtocol, id: s.checkpoint.id, taskId: this.hooks.taskId, sourceThreadId: s.seal.threadId,
      sourceTurnId: s.seal.turnId, ledgerSha256: s.seal.ledgerSha256, contractSha256: s.contractSha256 };
  }
  async start(receipt: any, factory: () => { runtime: LocalAgentRuntime; closeResources(): Promise<void> }) {
    await this.hooks.active();
    const s = this.hooks.saved;
    if (s.checkpoint?.state !== "preparing" || s.checkpoint.revision !== 2
      || parseRepairPublic(receipt?.repair, s, this.hooks.taskId).state !== "preparing"
      || s.launchConsumed || s.recovered || !s.rotatedFencingToken || s.deadlineAt <= Date.now())
      throw new LocalRepairError("LOCAL_REPAIR_RECONCILIATION_REQUIRED");
    s.launchConsumed = true; await this.hooks.persist(); await this.hooks.active();
    if (s.checkpoint?.state !== "preparing" || s.checkpoint.revision !== 2) throw new LocalRepairError("LOCAL_REPAIR_RECONCILIATION_REQUIRED");
    const owned = factory();
    await owned.runtime.start({ token: receipt.credential.token, expiresAt: Date.parse(receipt.credential.expires_at) });
    await this.hooks.active(); return owned;
  }
  async admitTurn() {
    const s = this.hooks.saved;
    await this.hooks.active();
    if (!s.launchConsumed || s.turnConsumed || s.admittedRevision !== 2 || s.checkpoint?.state !== "preparing"
      || s.checkpoint.revision !== 2 || !s.rotatedFencingToken)
      throw new LocalRepairError("LOCAL_REPAIR_RECONCILIATION_REQUIRED");
    // Persist the consumed turn BEFORE the only request. Lost ACK never calls runtime.turn.
    s.turnConsumed = true; await this.hooks.persist(); await this.hooks.active();
    if (s.checkpoint?.state !== "preparing" || s.checkpoint.revision !== 2) throw new LocalRepairError("LOCAL_REPAIR_RECONCILIATION_REQUIRED");
    const result = await this.hooks.request("/repair-turn-admission", { protocol: localRepairProtocol, ...this.hooks.fields,
      checkpoint_id: s.checkpoint.id, expected_revision: s.admittedRevision,
      startup_fencing_token: s.rotatedFencingToken, contract_sha256: s.contractSha256 }, s.turnAdmitKey);
    if (result.status !== 200 || result.body?.admitted !== true || result.body?.task_id !== this.hooks.taskId
      || result.body?.startup_fencing_token !== s.rotatedFencingToken)
      throw new LocalRepairError("LOCAL_REPAIR_TURN_UNCONFIRMED");
    const repair = parseRepairPublic(result.body.repair, s, this.hooks.taskId);
    if (repair.state !== "turn_admitted") throw new LocalRepairError("LOCAL_REPAIR_TURN_UNCONFIRMED");
    s.checkpoint = repair; await this.hooks.persist(); await this.hooks.active();
  }
}
export const newRepairKeys = () => ({ checkpointKey: randomUUID(), admitKey: randomUUID(), turnAdmitKey: randomUUID() });
