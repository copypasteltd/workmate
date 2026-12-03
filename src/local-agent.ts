import { randomUUID, createHash } from "node:crypto";
import { ClientFailure, isConnectionFailure } from "./client-failure.js";
import { nativeDeliveryRevision, type NativeDeliveryRevision } from "./delivery-revision.js";
import { parseTeamReview, parseTeamRun, parseTeamAssignments, localTeamTerminal,
  canonicalTeam, parseRepairTeamSource, type LocalTeamState, type LocalTeamAssignment } from "./local-team.js";
import { freezeTeamRepair, assertTeamRepairFreeze, localTeamRepairCandidate, assertTeamRepairJournal, type LocalTeamRepairFreeze } from "./local-team-repair.js";
import { realpath, mkdir } from "node:fs/promises";
import path from "node:path";
import {
  LocalCodexSession,
  LocalCodexError,
  type LocalCodexHooks,
  type LocalSessionBinding,
  type LocalCodexProfile,
  type LocalPermissionGrant,
  type LocalPermissionMode,
  type LocalTurnResult,
} from "./local-codex.js";
import {
  parseLocalInput,
  parseLocalAnswers,
  type LocalInputRequest,
  type LocalInputAnswers,
  type LocalPendingInput,
} from "./local-input.js";
import {
  executeLocalWorkflow,
  type NativeWorkflowChild,
} from "./local-workflow.js";
import {
  BrowserToolError,
  type BrowserOwner,
  type LocalBrowserSession,
} from "./browser-contract.js";
import {
  LocalProgramError,
  type LocalProgramSession,
} from "./program-contract.js";
import { nativeOutcomeProtocol, newNativeOutcomeLedger, validateNativeOutcomeLedger, restoreNativeOutcomeLedger, applyNativeOutcomeChange, nativeOutcomeGate, nativeOutcomePending, NativeOutcomeError,
  nativeWorkflowRepairPending, nativeWorkflowOutcomeGate, type NativeWorkflowParentOutcome,
  type NativeOutcomeLedger, type NativeOutcomeOwner, type NativeOutcomePort, type NativeOutcomeChange } from "./native-tool-outcomes.js";
import {
  LocalStartupCoordinator,
  LocalStartupRecoveryPending,
  type LocalStartupJournal,
} from "./local-startup.js";
import { localRepairProtocol, localRepairCandidate, repairContractSnapshot, parseRepairPublic, assertRepairJournal, repairGrant, sameRepairGrant, repairPrompt, LocalRepairError, LocalRepairTurnCoordinator, newRepairKeys, type LocalRepairJournal } from "./local-repair-continuation.js";

import { localWorkflowRepairCandidate, workflowRepairFreeze, assertWorkflowRepairRun, assertWorkflowRepairJournal, workflowCorrectionRequest, workflowCorrection, type LocalWorkflowRepairFreeze } from "./local-workflow-repair.js";

interface WorkflowStartReceipt {
  runtime: { pinned_version: string; windows_x64_sha256: string }; inference_path: string; model: string; effort: LocalCodexProfile["effort"];
  skills: LocalSessionBinding["skills"]; company_tools?: LocalSessionBinding["companyTools"]; role_instructions: string; prompt: string;
  repair_protocol?: string; startup: { fencing_token: string; contract_sha256: string }; credential: { token: string; expires_at: string };
}
export interface LocalAgentScope {
  tenant: string;
  project: string;
}
interface Operation {
  createKey: string;
  startKey: string;
  finishKey: string;
  cancelKey: string;
  dispatchId?: string;
  prompt: string;
  deliveryRevision?: NativeDeliveryRevision;
  localHandoff?: { id: string; expected_revision: number; definition_hash: string };
  budget: number;
  taskId?: string;
  solution?: {
    versionId: string;
    request: { trial: Record<string, any>; sessions: Record<string, any>[] };
    trialId?: string;
  };
  geo?: { experimentId: string; request: Record<string, any> };
  phase: "accepting" | "starting" | "native_running" | "settling" | "uncertain" | "repair_suspending" | "repair_pending" | "repair_starting";
  stopped?: boolean;
  startup?: LocalStartupJournal;
  repair?: LocalRepairJournal;
  teamRepair?: LocalTeamRepairFreeze;
  workflowRunId?: string;
  workflow?: {
    runId: string;
    cursor: number;
    taskId: string;
    phase: "prepared" | "native_running" | "settling" | "finished" | "repair_suspending" | "repair_pending" | "repair_starting";
    fields?: NativeWorkflowChild["fields"]; parentOutcome?: NativeWorkflowParentOutcome; workflowSource?: LocalWorkflowRepairFreeze; budget?: number;
    repair?: LocalRepairJournal;
    startup?: LocalStartupJournal;
    report?: Operation["report"];
  };
  report?: {
    status: "completed" | "failed" | "interrupted" | "unknown";
    output: string;
    thread_id: string;
    turn_id: string;
    error_code?: string;
  };
}
interface ActiveLocalOperation {
  runtime?: LocalAgentRuntime;
  children: Set<LocalAgentRuntime>;
  browsers: Set<LocalBrowserSession>;
  programs: Set<LocalProgramSession>;
  abort: AbortController;
  done: Promise<void>;
}
interface LocalRecord extends LocalAgentScope {
  id: string;
  actorId: string;
  epoch: string;
  workspace: string;
  workspaceHash: string;
  role: string;
  specialist?: { id: string; version: number; name: string };
  handoff?: { id: string; sourceTaskId: string; sourceTitle: string; definitionHash: string; revision: number; prompt: string; budget: number };
  geo?: { experimentId: string; experimentSha256: string; questionKey: string; runId?: string };
  grant?: LocalPermissionGrant;
  revoked: boolean;
  operation?: Operation;
  lastTask?: any;
  error?: string;
  uncertain?: boolean;
  lastSolution?: { versionId: string; trialId?: string };
  companyToolsVersion?: 1;
  team?: LocalTeamState;
  teamMember?: { rootId: string; runId: string; stepKey: string };
  browserToolsVersion?: 1;
  programToolsVersion?: 1;
  dispatches?: LocalDispatchReceipt[];
  messages: { role: "user" | "assistant"; text: string; status?: string }[];
  events: { kind: string; value: Record<string, unknown> }[];
  nativeOutcomesVersion?: 1;
  nativeOutcomes?: NativeOutcomeLedger;
}
export interface LocalDispatchReceipt {
  id: string;
  digest: string;
  state: "pending" | "succeeded" | "failed" | "uncertain" | "cancelled";
  taskId?: string;
}
export interface LocalAgentJournal {
  /** Schema 1 is read-only migration input; every subsequent write is schema 2. */
  schema: 1 | 2;
  deviceId: string;
  sessions: LocalRecord[];
}
export interface LocalAgentIO {
  read(): Promise<LocalAgentJournal | null>;
  write(journal: LocalAgentJournal): Promise<void>;
  identity(): Promise<{ actorId: string; epoch: string }>;
  /** Current encrypted local login epoch; must not refresh or call a server. */
  localEpoch(): Promise<string | null>;
  request(
    url: string,
    options?: {
      method?: string;
      body?: unknown;
      idempotencyKey?: string;
      tenantId?: string;
      signal?: AbortSignal;
    },
  ): Promise<{ status: number; body: any }>;
  chooseWorkspace(): Promise<string | null>;
  consent(mode: LocalPermissionMode, workspace: string): Promise<boolean>;
  geoConsent?(review: { name: string; model: string; questions: string[]; perQuestionBudgetMicros: string; totalBudgetMicros: string }): Promise<boolean>;
  approval(
    kind: "command" | "file",
    value: Record<string, unknown>,
  ): Promise<"accept" | "decline">;
  changed(): void;
  stateRoot: string;
  companyOrigin: string;
  executable: string;
  runtime: { version: string; sha256: string };
  browser?(
    owner: BrowserOwner,
    authorize: () => Promise<void>,
  ): LocalBrowserSession;
  program?(
    owner: BrowserOwner & { approvalSessionId: string },
    authorize: () => Promise<void>,
  ): LocalProgramSession;
}
export type LocalAgentRuntime = Pick<
  LocalCodexSession,
  "start" | "turn" | "close" | "interrupt" | "revoke"
>;
export type LocalRuntimeFactory = (
  profile: LocalCodexProfile,
  binding: LocalSessionBinding,
  hooks: LocalCodexHooks,
) => LocalAgentRuntime;
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const hash = (s: string) => createHash("sha256").update(s).digest("hex");
const modes = new Set(["read-only", "workspace-write", "full-access"]);
export class LocalAgentError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}
class LocalSolutionRejection extends LocalAgentError {}

/** Trusted main-process coordinator. Neither credentials nor executable paths
 * cross IPC. A network retry never restarts a previously accepted native turn. */
export class LocalAgentController {
  private journal?: LocalAgentJournal;
  private loading?: Promise<LocalAgentJournal>;
  private writeTail: Promise<void> = Promise.resolve();
  private generation = 0;
  private closed = false;
  private outcomeTail: Promise<void> = Promise.resolve();
  private busy = new Set<string>();
  private permissions = new Set<string>();
  private admissions = new Set<string>();
  private repairLeases = new Map<string, { abort: AbortController; timer: ReturnType<typeof setInterval>; run?: Promise<void>; stopped: boolean }>();
  private running = new Map<string, ActiveLocalOperation>();
  private teamRuns = new Map<string, { abort: AbortController; done: Promise<void> }>();
  private teamAdmissions = new Set<string>();
  private handoffAdmissions = new Set<string>();
  // Questions and answers are live process state, never journal entries. A
  // renderer refresh can redisplay a question; an app restart cannot replay it.
  private inputs = new Map<
    string,
    Map<
      string,
      {
        view: LocalPendingInput;
        op: Operation;
        signal: AbortSignal;
        authorize: () => Promise<void>;
        complete: (answers: LocalInputAnswers) => void;
      }
    >
  >();
  private readonly runtimeFactory: LocalRuntimeFactory;
  private readonly requireDurableResults: boolean;
  constructor(
    private readonly io: LocalAgentIO,
    runtimeFactory?: LocalRuntimeFactory,
  ) {
    // Injected factories are test-only protocol doubles. The production factory
    // never accepts an observation-only or missing-coverage completion.
    this.requireDurableResults = runtimeFactory === undefined;
    this.runtimeFactory = runtimeFactory ?? ((p, b, h) => new LocalCodexSession(p, b, h));
  }

  private async state() {
    if (this.journal) return this.journal;
    this.loading ??= (async () => {
      const j = (await this.io.read()) ?? {
        schema: 2 as const,
        deviceId: randomUUID(),
        sessions: [],
      };
      if (
        ![1, 2].includes(j.schema) ||
        !uuid.test(j.deviceId) ||
        !Array.isArray(j.sessions)
      )
        throw new LocalAgentError("LOCAL_STATE_INVALID");
      const beforeRecovery = JSON.stringify(j);
      const legacyJournal = j.schema === 1;
      if (legacyJournal && j.sessions.some(r => r.operation?.repair || r.operation?.workflow?.repair || r.operation?.phase.startsWith("repair_")))
        throw new LocalAgentError("LOCAL_REPAIR_STATE_INVALID");
      j.schema = 2;
      // 205 -> 206 migration does not infer that missing historical calls succeeded.
      // New records carry both marker and ledger: deleting either fails closed.
      for (const r of j.sessions) {
        const owner = this.outcomeOwner(r);
        if (r.nativeOutcomesVersion === undefined && r.nativeOutcomes === undefined) {
          r.nativeOutcomesVersion = nativeOutcomeProtocol;
          r.nativeOutcomes = newNativeOutcomeLedger(owner);
          if (r.events?.length || r.messages?.length || r.lastTask || r.operation?.phase === "native_running")
            r.nativeOutcomes = applyNativeOutcomeChange(r.nativeOutcomes, { type: "coverage", taskId: null, turnId: null, code: "LOCAL_OUTCOME_LEGACY_HISTORY_UNOBSERVED" });
        } else if (r.nativeOutcomesVersion !== nativeOutcomeProtocol || !r.nativeOutcomes)
          throw new LocalAgentError("LOCAL_OUTCOME_STATE_INVALID");
        r.nativeOutcomes = validateNativeOutcomeLedger(r.nativeOutcomes, owner);
        const child = r.operation?.workflow;
        if (child?.repair && child.phase !== "finished") {
          if (!child.fields || !child.parentOutcome || !child.workflowSource || child.runId !== child.workflowSource.run_id
            || child.cursor !== child.workflowSource.cursor || r.operation?.taskId !== child.workflowSource.root_task_id)
            throw new LocalAgentError("LOCAL_REPAIR_STATE_INVALID");
          assertWorkflowRepairJournal(child.repair, child.taskId, child.fields.local_session_id, owner, r.nativeOutcomes, child.parentOutcome, child.workflowSource, child.startup);
          child.repair.recovered = true; child.phase = "settling";
          child.report = { status: "unknown", output: child.report?.output ?? "", thread_id: child.repair.seal.threadId,
            turn_id: child.report?.turn_id ?? child.repair.seal.turnId, error_code: "LOCAL_REPAIR_RECONCILIATION_REQUIRED" };
          r.uncertain = true; r.error = "LOCAL_REPAIR_RECONCILIATION_REQUIRED";
        }
        r.nativeOutcomes = restoreNativeOutcomeLedger(r.nativeOutcomes);
        if (r.operation?.repair) {
          const op = r.operation;
          if (r.team || r.teamMember || op.teamRepair) this.assertTeamRepairRecord(r, op, j.sessions);
          assertRepairJournal(op.repair!, op.taskId!, owner, r.nativeOutcomes, undefined, op.teamRepair?.expected);
          if (op.repair!.originalBudget !== op.budget) throw new LocalAgentError("LOCAL_REPAIR_STATE_INVALID");
          op.repair!.recovered = true;
          if (op.phase === "repair_pending" && !op.repair!.admissionRequested && !op.repair!.launchConsumed && !op.repair!.turnConsumed) r.error = "LOCAL_REPAIR_OWNER_REVIEW_REQUIRED";
          else if (op.phase === "repair_suspending" || op.phase === "repair_starting"
            || op.phase === "repair_pending" && (op.repair!.admissionRequested || op.repair!.launchConsumed || op.repair!.turnConsumed)) {
            op.report = { status: "unknown", output: "", thread_id: op.repair!.seal.threadId, turn_id: op.repair!.seal.turnId, error_code: "LOCAL_REPAIR_RECONCILIATION_REQUIRED" };
            op.phase = "settling"; r.uncertain = true; r.error = "LOCAL_REPAIR_RECONCILIATION_REQUIRED";
          }
        }
      }
      // A saved running phase is evidence of an uncertain local action, not a
      // reason to start it again after an application/process crash.
      for (const r of j.sessions)
        if (r.operation?.phase === "native_running") {
          r.uncertain = true;
          r.operation.report = {
            status: "unknown",
            output: "",
            thread_id: "unknown",
            turn_id: "unknown",
          };
          r.operation.phase = "settling";
          const child = r.operation.workflow;
          if (child && child.phase !== "finished" && !child.report) {
            child.report = { status: "unknown", output: "", thread_id: "unknown", turn_id: "unknown" };
            child.phase = "settling";
          }
          r.error = "LOCAL_EXECUTION_RECONCILIATION_REQUIRED";
        }
      if (JSON.stringify(j) !== beforeRecovery) {
        // Persist recovery before exposing a ready view or admitting company work.
        const write = this.writeTail.then(() => this.io.write(structuredClone(j)));
        this.writeTail = write.catch(() => {});
        try { await write; } catch { throw new LocalAgentError("LOCAL_OUTCOME_STORAGE_FAILED"); }
      }
      return (this.journal = j);
    })();
    return this.loading;
  }
  private async persist() {
    const snapshot = structuredClone(await this.state());
    const write = this.writeTail.then(() => this.io.write(snapshot));
    this.writeTail = write.catch(() => {});
    await write;
    this.io.changed();
  }
  private outcomeOwner(r: LocalRecord): NativeOutcomeOwner {
    return { actorId: r.actorId, epoch: r.epoch, tenantId: r.tenant, projectId: r.project, rootSessionId: r.id, workspaceHash: r.workspaceHash };
  }
  private outcomeLedger(r: LocalRecord) {
    if (r.nativeOutcomesVersion !== nativeOutcomeProtocol || !r.nativeOutcomes) throw new LocalAgentError("LOCAL_OUTCOME_STATE_INVALID");
    return validateNativeOutcomeLedger(r.nativeOutcomes, this.outcomeOwner(r));
  }
  private outcomePort(r: LocalRecord, taskId: string, sessionId: string, generation: number): NativeOutcomePort {
    const owner = this.outcomeOwner(r), grant = { ...this.grant(r) }, operation = r.operation;
    const checkReceipt = async () => {
      // Local-only identity check remains available after a network/lease failure.
      // No renewed tool authority is implied by retaining an original receipt.
      if (await this.io.localEpoch() !== owner.epoch || generation !== this.generation
        || r.actorId !== owner.actorId || r.epoch !== owner.epoch || r.operation !== operation
        || r.tenant !== owner.tenantId || r.project !== owner.projectId || r.workspaceHash !== owner.workspaceHash
        || !(operation?.taskId === taskId || operation?.workflow?.taskId === taskId))
        throw new NativeOutcomeError("LOCAL_OUTCOME_OWNER_CHANGED");
      return this.outcomeLedger(r);
    };
    return {
      read: async () => structuredClone(await checkReceipt()),
      change: async change => {
        let updated!: NativeOutcomeLedger;
        const apply = this.outcomeTail.then(async () => {
          const current = await checkReceipt();
          if (change.type === "begin") {
            const b = change.binding;
            this.grant(r);
            if (this.closed || r.operation?.stopped || r.revoked || b.taskId !== taskId || b.sessionId !== sessionId
              || b.grantId !== grant.id || b.grantRevision !== grant.revision || b.permissionMode !== grant.mode
              || r.grant?.id !== grant.id || r.grant.revision !== grant.revision || r.grant.mode !== grant.mode)
              throw new NativeOutcomeError("LOCAL_OUTCOME_AUTHORITY_CHANGED");
          } else if (change.type === "seal" && change.taskId !== taskId || change.type === "coverage" && change.taskId !== taskId)
            throw new NativeOutcomeError("LOCAL_OUTCOME_TASK_MISMATCH");
          else if (change.type === "finish" && !current.entries.some(e => e.ref === change.ref && e.binding.taskId === taskId && e.binding.sessionId === sessionId))
            throw new NativeOutcomeError("LOCAL_OUTCOME_RECEIPT_SCOPE_INVALID");
          updated = applyNativeOutcomeChange(current, change);
          r.nativeOutcomes = updated;
          try { await this.persist(); }
          catch {
            // Keep the attempted pending/failure row in memory. Any later write
            // retains the fault, and no subsequent effect or success is admitted.
            updated.storageFault = true; r.error = "LOCAL_OUTCOME_STORAGE_FAILED"; r.uncertain = true;
            throw new NativeOutcomeError("LOCAL_OUTCOME_STORAGE_FAILED");
          }
        });
        this.outcomeTail = apply.catch(() => {});
        await apply;
        return structuredClone(updated);
      },
    };
  }
  private gateNativeReport(r: LocalRecord, report: NonNullable<Operation["report"]>, taskId: string) {
    const ledger = this.outcomeLedger(r), child = r.operation?.workflow;
    const gate = child?.taskId === taskId && child.parentOutcome ? nativeWorkflowOutcomeGate(ledger, child.parentOutcome) : nativeOutcomeGate(ledger, taskId);
    if (gate === "unknown") {
      report.status = "unknown"; report.error_code = "LOCAL_NATIVE_OUTCOME_UNKNOWN"; r.uncertain = true;
    } else if (gate === "failed" && report.status === "completed") {
      report.status = "failed"; report.error_code = "LOCAL_NATIVE_OUTCOME_PENDING";
    }
    return report;
  }
  private async identity() {
    const generation = this.generation;
    let actor: { actorId: string; epoch: string };
    try { actor = await this.io.identity(); }
    catch (error) {
      if (error instanceof LocalAgentError) throw error;
      throw new LocalAgentError(error instanceof Error && error.message === "LOCAL_ACCOUNT_CHANGED"
        ? "LOCAL_ACCOUNT_CHANGED" : "LOCAL_COMPANY_API_UNAVAILABLE");
    }
    if (this.closed) throw new LocalAgentError("LOCAL_APP_CLOSED");
    if (
      generation !== this.generation ||
      !uuid.test(actor.actorId) ||
      !actor.epoch
    )
      throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    return actor;
  }
  private async record(id: string) {
    if (!uuid.test(id)) throw new LocalAgentError("LOCAL_SESSION_INVALID");
    const actor = await this.identity(),
      r = (await this.state()).sessions.find(
        (row) =>
          row.id === id &&
          row.actorId === actor.actorId &&
          row.epoch === actor.epoch,
      );
    if (!r) throw new LocalAgentError("LOCAL_SESSION_NOT_FOUND");
    return r;
  }
  private async withdrawalRecord(id: string) {
    if (!uuid.test(id)) throw new LocalAgentError("LOCAL_SESSION_INVALID");
    const generation = this.generation,
      epoch = await this.io.localEpoch(),
      journal = await this.state();
    if (!epoch || generation !== this.generation)
      throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    const r = journal.sessions.find(
      (row) => row.id === id && row.epoch === epoch,
    );
    if (!r) throw new LocalAgentError("LOCAL_SESSION_NOT_FOUND");
    return r;
  }
  private base(r: LocalRecord) {
    return `/v1/tenants/${r.tenant}/projects/${r.project}/desktop-executions`;
  }
  /** Stop waiting for an authority read even if the transport is still
   * refreshing shared credentials. Its late result cannot resume execution. */
  private async live<T>(signal: AbortSignal, work: () => Promise<T>): Promise<T> {
    if (signal.aborted) throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
    let onAbort!: () => void;
    const cancelled = new Promise<never>((_resolve, reject) => {
      onAbort = () => reject(new LocalAgentError("LOCAL_EXECUTION_CANCELLED"));
      signal.addEventListener("abort", onAbort, { once: true });
    });
    try {
      return await Promise.race([cancelled, Promise.resolve().then(() => {
        if (signal.aborted) throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
        return work();
      })]);
    } finally { signal.removeEventListener("abort", onAbort); }
  }
  private async api(
    r: LocalRecord,
    url: string,
    method = "GET",
    body?: unknown,
    key?: string,
    signal?: AbortSignal,
  ) {
    const request = () => this.io.request(url, {
      method,
      body,
      idempotencyKey: key,
      tenantId: r.tenant,
      ...(signal ? { signal } : {}),
    });
    const response = signal ? await this.live(signal, request) : await request();
    if (response.status < 200 || response.status >= 300)
      throw new LocalAgentError(
        response.body?.error?.code ?? "LOCAL_COMPANY_API_UNAVAILABLE",
      );
    return response.body;
  }
  private grant(r: LocalRecord) {
    if (r.teamMember) {
      const root = this.journal?.sessions.find(s => s.id === r.teamMember!.rootId && s.actorId === r.actorId && s.epoch === r.epoch);
      if (!root || root.team?.run?.id !== r.teamMember.runId || root.team.cancelled || root.workspaceHash !== r.workspaceHash
        || root.workspace !== r.workspace || root.revoked || !root.grant || root.grant.id !== r.grant?.id
        || root.grant.revision !== r.grant?.revision) throw new LocalAgentError("LOCAL_TEAM_PERMISSION_WITHDRAWN");
      this.grant(root);
    }
    if (
      r.revoked ||
      !r.grant ||
      r.grant.actorId !== r.actorId ||
      r.grant.expiresAt <= Date.now()
    )
      throw new LocalAgentError("LOCAL_PERMISSION_REQUIRED");
    return r.grant;
  }
  private view(r: LocalRecord) {
    return structuredClone({
      id: r.id,
      tenant: r.tenant,
      project: r.project,
      workspace: r.workspace,
      role: r.role,
      specialist: r.specialist,
      handoff: r.handoff ? { id:r.handoff.id, sourceTaskId:r.handoff.sourceTaskId, sourceTitle:r.handoff.sourceTitle,
        definitionHash:r.handoff.definitionHash, budget:r.handoff.budget } : undefined,
      team: r.team ? { group: r.team.group, runId: r.team.run?.id, phase: r.team.phase, state: r.team.run?.state,
        error: r.team.error, rootId: r.id } : r.teamMember ? { rootId:r.teamMember.rootId, runId:r.teamMember.runId, stepKey:r.teamMember.stepKey } : undefined,
      geo: r.geo,
      revoked: r.revoked,
      permission: r.revoked ? null : (r.grant?.mode ?? null),
      busy: this.busy.has(r.id) || this.teamRuns.has(r.id) || this.teamAdmissions.has(r.id),
      phase: r.operation?.phase ?? "idle",
      error: r.error,
      programToolsVersion: r.programToolsVersion,
      uncertain: !!r.uncertain,
      receiptPending: !!r.operation?.workflow && r.operation.workflow.phase !== "finished",
      nativeOutcomes: { protocol: 1, state: nativeOutcomeGate(this.outcomeLedger(r), r.operation?.taskId),
        pending: nativeOutcomePending(this.outcomeLedger(r)), coverage: this.outcomeLedger(r).coverage,
        storageFault: this.outcomeLedger(r).storageFault },
      repairPending: r.operation?.repair?.checkpoint && r.operation.phase.startsWith("repair_") ? {
        protocol: localRepairProtocol, id: r.operation.repair.checkpoint.id, task_id: r.operation.taskId,
        state: r.operation.repair.checkpoint.state, phase: r.operation.phase, revision: r.operation.repair.checkpoint.revision,
        deadline_at: r.operation.repair.checkpoint.deadline_at, remaining_budget_micros: r.operation.repair.checkpoint.remaining_budget_micros,
        count: r.operation.repair.failures.length, failures: r.operation.repair.failures.map(({ ref, tool, kind, code }) => ({ ref, tool, kind, code })),
      } : undefined,
      task: r.lastTask ? { ...r.lastTask, repair: undefined } : undefined,
      messages: r.messages,
      events: r.events,
      solution: r.operation?.solution
        ? {
            versionId: r.operation.solution.versionId,
            trialId: r.operation.solution.trialId,
          }
        : r.lastSolution,
      inputs: [...(this.inputs.get(r.id)?.values() ?? [])].map(
        (input) => input.view,
      ),
      retryable:
        !!r.operation &&
        ["accepting", "starting", "settling"].includes(r.operation.phase),
    });
  }
  private async assertReceiptOwner(r: LocalRecord, generation: number) {
    const actor = await this.identity();
    if (generation !== this.generation || actor.actorId !== r.actorId || actor.epoch !== r.epoch)
      throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
  }
  /** Periodic renewal uses the local account epoch plus the server's complete
   * authenticated heartbeat checks. Unrelated remote identity reads must not
   * delay a still-live execution's lease. Native tool authorization is unchanged. */
  private async renewDesktopLease(r: LocalRecord, taskURL: string, generation: number, signal: AbortSignal, confirmedLease?: string, repairPending = false) {
    const localOwner = async () => {
      const epoch = await this.io.localEpoch();
      if (this.closed || generation !== this.generation || epoch !== r.epoch)
        throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
      this.grant(r);
    };
    // Renewal has no billable side effect. A single lost connection may be
    // retried inside the last server-confirmed lease; no command/inference or
    // rejected authority is replayed, and an expired lease is never revived.
    const leaseUntil = Date.parse(confirmedLease ??
      (r.lastTask?.task_id === taskURL.split("/").at(-1) ? r.lastTask?.lease_until : ""));
    for (let attempt = 0; ; attempt++) {
      await this.live(signal, localOwner);
      const remaining = Number.isFinite(leaseUntil) ? leaseUntil - Date.now() - 1000 : 8000;
      if (remaining <= 0) throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
      const bounded = AbortSignal.any([signal, AbortSignal.timeout(Math.min(8000, remaining))]);
      try {
        const live = await this.api(r, taskURL + "/heartbeat", "POST", {}, undefined, bounded);
        await this.live(signal, localOwner);
        if (signal.aborted || live.cancel_requested || (repairPending ? live.state !== "repair_pending" || live.status !== "needs_input" : live.state !== "running" || live.status !== "running"))
          throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
        return live;
      } catch (error) {
        await this.live(signal, localOwner);
        const deadlineFailure = error instanceof LocalAgentError && error.code === "LOCAL_EXECUTION_CANCELLED" && bounded.aborted;
        const transportFailure = deadlineFailure || isConnectionFailure(error) ||
          error instanceof ClientFailure && ["CLIENT_CONNECTION_UNAVAILABLE", "CLIENT_RESULT_UNCONFIRMED"].includes(error.code) ||
          error instanceof Error && ["TimeoutError", "AbortError"].includes(error.name);
        if (!transportFailure || attempt !== 0 || !Number.isFinite(leaseUntil) || leaseUntil <= Date.now() + 1000)
          throw deadlineFailure ? new LocalAgentError("LOCAL_COMPANY_API_UNAVAILABLE") : error;
      }
    }
  }
  /** Resend the original saved child result without starting tools or renewing
   * native authority. Local permission withdrawal does not prevent reporting. */
  private async settleWorkflowReport(r: LocalRecord, op: Operation, generation: number) {
    const checkpoint = op.workflow;
    if (!checkpoint || checkpoint.phase === "finished") return;
    if (!checkpoint.report) {
      checkpoint.report = { status: "unknown", output: "", thread_id: "unknown", turn_id: "unknown" };
      checkpoint.phase = "settling";
    }
    this.gateNativeReport(r, checkpoint.report, checkpoint.taskId);
    // Restored uncertain checkpoints must reach disk before a company write.
    await this.persist();
    await this.assertReceiptOwner(r, generation);
    const taskURL = this.base(r) + "/" + checkpoint.taskId;
    if (checkpoint.report.status === "unknown") {
      r.uncertain = true;
      await this.api(r, taskURL + "/cancel", "POST", {}, hash("workflow-cancel:" + checkpoint.taskId));
      await this.assertReceiptOwner(r, generation);
    }
    const result = await this.api(r, taskURL + "/finish", "POST", checkpoint.report, hash("workflow-finish:" + checkpoint.taskId));
    await this.assertReceiptOwner(r, generation);
    if (!result || result.task_id !== checkpoint.taskId ||
      !(result.state === "finished" && ["succeeded", "failed", "cancelled"].includes(result.status) ||
        result.state === "reconciling" && result.status === "reconciling"))
      throw new LocalAgentError("LOCAL_WORKFLOW_RECEIPT_INVALID");
    checkpoint.phase = "finished";
    r.uncertain ||= checkpoint.report.status === "unknown" || result.status === "reconciling";
    await this.persist();
    return result;
  }
  private async waitForInput(
    r: LocalRecord,
    op: Operation,
    raw: LocalInputRequest,
    signal: AbortSignal,
    authorize: () => Promise<void>,
  ) {
    if (r.geo) throw new LocalAgentError("LOCAL_OBSERVATION_INPUT_FORBIDDEN");
    const request = parseLocalInput(raw);
    await authorize();
    if (
      signal.aborted ||
      r.operation !== op ||
      op.stopped ||
      op.phase !== "native_running"
    )
      throw new LocalAgentError("LOCAL_INPUT_CANCELLED");
    const inputs = this.inputs.get(r.id) ?? new Map();
    this.inputs.set(r.id, inputs);
    if (inputs.size >= 4) throw new LocalAgentError("LOCAL_INPUT_LIMIT");
    const requestId = randomUUID();
    return new Promise<LocalInputAnswers>((resolve, reject) => {
      const cleanup = () => {
        signal.removeEventListener("abort", cancelled);
        inputs.delete(requestId);
        if (!inputs.size && this.inputs.get(r.id) === inputs)
          this.inputs.delete(r.id);
        this.io.changed();
      };
      const cancelled = () => {
        cleanup();
        reject(new LocalAgentError("LOCAL_INPUT_CANCELLED"));
      };
      inputs.set(requestId, {
        view: { ...request, requestId, submitting: false },
        op,
        signal,
        authorize,
        complete: (answers: LocalInputAnswers) => {
          cleanup();
          resolve(answers);
        },
      });
      signal.addEventListener("abort", cancelled, { once: true });
      this.io.changed();
      if (signal.aborted) cancelled();
    });
  }
  async answer(id: string, requestId: string, raw: unknown) {
    const r = await this.record(id);
    this.grant(r);
    if (!uuid.test(requestId))
      throw new LocalAgentError("LOCAL_INPUT_NOT_FOUND");
    const input = this.inputs.get(id)?.get(requestId),
      active = this.running.get(id);
    if (
      !input ||
      !active ||
      input.signal.aborted ||
      active.abort.signal.aborted ||
      r.operation !== input.op ||
      input.op.stopped
    )
      throw new LocalAgentError("LOCAL_INPUT_NOT_FOUND");
    if (input.view.submitting)
      throw new LocalAgentError("LOCAL_INPUT_ALREADY_SUBMITTING");
    const answers = parseLocalAnswers(input.view, raw);
    input.view.submitting = true;
    this.io.changed();
    try {
      await input.authorize();
      const current = await this.record(id);
      this.grant(current);
      if (
        current !== r ||
        this.inputs.get(id)?.get(requestId) !== input ||
        this.running.get(id) !== active ||
        input.signal.aborted ||
        active.abort.signal.aborted ||
        r.operation !== input.op ||
        input.op.stopped
      )
        throw new LocalAgentError("LOCAL_INPUT_CANCELLED");
      input.complete(answers);
      return this.view(r);
    } catch (error) {
      input.view.submitting = false;
      this.io.changed();
      throw error;
    }
  }
  async list(scope: LocalAgentScope, observations = false) {
    if (!uuid.test(scope.tenant) || !uuid.test(scope.project))
      throw new LocalAgentError("LOCAL_SCOPE_INVALID");
    const actor = await this.identity();
    const access = await this.io.request(
      `/v1/tenants/${scope.tenant}/projects/${scope.project}/desktop-executions/runtime`,
    );
    if (access.status !== 200)
      throw new LocalAgentError(
        [401, 403, 404].includes(access.status)
          ? "LOCAL_PROJECT_ACCESS_REQUIRED"
          : "LOCAL_COMPANY_API_UNAVAILABLE",
      );
    const current = await this.identity();
    if (actor.actorId !== current.actorId || actor.epoch !== current.epoch)
      throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    const sessions = (await this.state()).sessions.filter(
      (r) =>
        r.actorId === actor.actorId &&
        r.epoch === actor.epoch &&
        r.tenant === scope.tenant &&
        r.project === scope.project,
    );
    return {
      sessions: sessions.filter(r => !!r.geo === observations).map((r) => this.view(r)),
      roles: access.body.role_keys as string[],
    };
  }
  async create(scope: LocalAgentScope, role: string, specialist?: { id: string; version: number }) {
    if (
      !uuid.test(scope.tenant) ||
      !uuid.test(scope.project) ||
      !/^[a-z][a-z0-9-]{0,79}$/.test(role) ||
      (specialist && (!uuid.test(specialist.id) || !Number.isSafeInteger(specialist.version) || specialist.version < 1))
    )
      throw new LocalAgentError("LOCAL_SCOPE_INVALID");
    const actor = await this.identity(),
      generation = this.generation;
    const response = await this.io.request(
      `/v1/tenants/${scope.tenant}/projects/${scope.project}/desktop-executions/runtime`,
    );
    if (response.status !== 200 || !response.body?.role_keys?.includes(role))
      throw new LocalAgentError("DESKTOP_ROLE_NOT_READY");
    if (
      response.body.pinned_version !== this.io.runtime.version ||
      response.body.windows_x64_sha256 !== this.io.runtime.sha256
    )
      throw new LocalAgentError("LOCAL_RUNTIME_UPDATE_REQUIRED");
    let bound: LocalRecord["specialist"];
    if (specialist) {
      const checked = await this.io.request(`/v1/tenants/${scope.tenant}/projects/${scope.project}/desktop-executions/specialists/${specialist.id}?version=${specialist.version}`);
      if (checked.status !== 200 || checked.body?.id !== specialist.id || checked.body.version !== specialist.version || checked.body.role_key !== role ||
          typeof checked.body.name !== "string" || !checked.body.name.trim() || checked.body.name.length > 160)
        throw new LocalAgentError("LOCAL_SPECIALIST_UNAVAILABLE");
      bound = { id: specialist.id, version: specialist.version, name: checked.body.name };
    }
    if (generation !== this.generation || (await this.identity()).epoch !== actor.epoch)
      throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    const workspace = await this.io.chooseWorkspace();
    if (!workspace) return null;
    if (generation !== this.generation)
      throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    const resolved = await realpath(workspace);
    const currentActor = await this.identity();
    if (generation !== this.generation || currentActor.actorId !== actor.actorId || currentActor.epoch !== actor.epoch)
      throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    if (!path.isAbsolute(resolved))
      throw new LocalAgentError("LOCAL_WORKSPACE_INVALID");
    const r: LocalRecord = {
      tenant: scope.tenant,
      project: scope.project,
      id: randomUUID(),
      actorId: actor.actorId,
      epoch: actor.epoch,
      workspace: resolved,
      workspaceHash: hash(
        process.platform === "win32" ? resolved.toLowerCase() : resolved,
      ),
      role,
      ...(bound ? { specialist: bound } : {}),
      revoked: false,
      companyToolsVersion: 1,
      ...(this.io.browser ? { browserToolsVersion: 1 as const } : {}),
      ...(this.io.program ? { programToolsVersion: 1 as const } : {}),
      messages: [],
      events: [],
    };
    r.nativeOutcomesVersion = nativeOutcomeProtocol;
    r.nativeOutcomes = newNativeOutcomeLedger(this.outcomeOwner(r));
    (await this.state()).sessions.push(r);
    await this.persist();
    return this.view(r);
  }
  async prepareHandoff(input: LocalAgentScope & { handoff: string; mode: LocalPermissionMode }) {
    if (!uuid.test(input.tenant) || !uuid.test(input.project) || !uuid.test(input.handoff) || !modes.has(input.mode))
      throw new LocalAgentError("LOCAL_REQUEST_INVALID");
    const admissionKey=input.tenant+":"+input.project+":"+input.handoff;
    if(this.handoffAdmissions.has(admissionKey)) throw new LocalAgentError("LOCAL_OPERATION_PENDING");
    this.handoffAdmissions.add(admissionKey);
    try {
      const actor=await this.identity(), generation=this.generation;
      const response=await this.io.request(`/v1/tenants/${input.tenant}/projects/${input.project}/local-handoffs/${input.handoff}`);
      if(response.status!==200) throw new LocalAgentError(response.body?.error?.code ?? response.body?.code ?? "LOCAL_HANDOFF_CHANGED");
      const h=response.body;
      if(h.id!==input.handoff || !uuid.test(h.source_task_id) || !/^[a-f0-9]{64}$/.test(h.definition_hash)
        || !Number.isSafeInteger(h.revision) || h.revision<1 || typeof h.prompt!=="string" || !h.prompt.trim() || h.prompt.length>30000
        || typeof h.source_title!=="string" || !Number.isSafeInteger(Number(h.budget_micros)) || Number(h.budget_micros)<10000 || Number(h.budget_micros)>1e10)
        throw new LocalAgentError("LOCAL_HANDOFF_CHANGED");
      await this.identity();
      if(generation!==this.generation) throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
      const existing=(await this.state()).sessions.find(r=>r.actorId===actor.actorId&&r.epoch===actor.epoch&&r.tenant===input.tenant&&r.project===input.project&&r.handoff?.id===h.id&&!r.revoked);
      if(existing) return this.view(existing);
      if(h.state!=="waiting") throw new LocalAgentError("LOCAL_HANDOFF_CHANGED");
      const made=await this.create(input,h.role_key);
      if(!made) return null;
      const r=await this.record(made.id);
      r.handoff={id:h.id,sourceTaskId:h.source_task_id,sourceTitle:h.source_title,definitionHash:h.definition_hash,revision:h.revision,prompt:h.prompt,budget:Number(h.budget_micros)};
      await this.persist();
      // Real native consent, separate from the subsequent fee/start action.
      return this.permission(r.id,input.mode);
    } finally { this.handoffAdmissions.delete(admissionKey); }
  }
  async startHandoff(id: string, definitionHash: string) {
    const r=await this.record(id),h=r.handoff;
    if(!h||h.definitionHash!==definitionHash) throw new LocalAgentError("LOCAL_HANDOFF_CHANGED");
    this.grant(r);
    if(this.busy.has(id)||this.handoffAdmissions.has(id)||this.permissions.has(id)||r.operation||r.lastTask||r.uncertain)
      throw new LocalAgentError("LOCAL_OPERATION_PENDING");
    this.handoffAdmissions.add(id);
    try {
      const current=await this.api(r,`/v1/tenants/${r.tenant}/projects/${r.project}/local-handoffs/${h.id}`);
      if(current.state!=="waiting"||current.revision!==h.revision||current.definition_hash!==h.definitionHash
        ||current.prompt!==h.prompt||current.role_key!==r.role||Number(current.budget_micros)!==h.budget)
        throw new LocalAgentError("LOCAL_HANDOFF_CHANGED");
      await this.record(id);this.grant(r);
      if(r.operation||r.lastTask||r.uncertain) throw new LocalAgentError("LOCAL_OPERATION_PENDING");
      r.operation={createKey:randomUUID(),startKey:randomUUID(),finishKey:randomUUID(),cancelKey:randomUUID(),
        prompt:h.prompt,budget:h.budget,phase:"accepting",localHandoff:{id:h.id,expected_revision:h.revision,definition_hash:h.definitionHash}};
      r.messages.push({role:"user",text:h.prompt});r.error=undefined;
      await this.persist();
      return this.execute(r);
    } finally { this.handoffAdmissions.delete(id); }
  }
  async permission(id: string, mode: LocalPermissionMode) {
    if (!modes.has(mode)) throw new LocalAgentError("LOCAL_PERMISSION_INVALID");
    const r = await this.record(id),
      generation = this.generation;
    if (this.admissions.has(id)) throw new LocalAgentError("LOCAL_STOP_BEFORE_PERMISSION_CHANGE");
    if (r.operation?.repair) { await this.stopSingle(id); if (r.operation) throw new LocalAgentError("LOCAL_STOPPED_COMPANY_RECEIPT_PENDING"); }
    if (r.geo) throw new LocalAgentError("LOCAL_OBSERVATION_PERMISSION_FIXED");
    if (r.revoked) throw new LocalAgentError("LOCAL_PERMISSION_REVOKED");
    if (r.team || r.teamMember || this.teamRuns.has(id) || this.teamAdmissions.has(id) || this.busy.has(id) || this.permissions.has(id))
      throw new LocalAgentError("LOCAL_STOP_BEFORE_PERMISSION_CHANGE");
    this.permissions.add(id);
    try {
      if (!(await this.io.consent(mode, r.workspace))) return this.view(r);
      await this.record(id);
      if (r.revoked || generation !== this.generation || this.busy.has(id))
        throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
      r.grant = {
        id: r.grant?.id ?? randomUUID(),
        actorId: r.actorId,
        mode,
        revision: (r.grant?.revision ?? 0) + 1,
        expiresAt: Number.MAX_SAFE_INTEGER,
      };
      await this.persist();
      return this.view(r);
    } finally {
      this.permissions.delete(id);
    }
  }
  async send(id: string, prompt: string, budget: number) {
    if (this.admissions.has(id)) throw new LocalAgentError("LOCAL_OPERATION_PENDING");
    this.admissions.add(id);
    try {
    const r = await this.record(id);
    if (r.operation?.phase.startsWith("repair_")) throw new LocalAgentError("LOCAL_REPAIR_PENDING");
    if (r.handoff) throw new LocalAgentError("LOCAL_HANDOFF_APPROVED_INPUT_REQUIRED");
    if (r.team || r.teamMember) throw new LocalAgentError("LOCAL_TEAM_APPROVED_PLAN_REQUIRED");
    if (r.geo) throw new LocalAgentError("GEO_NEW_RUN_REQUIRED");
    this.grant(r);
    if (
      this.busy.has(id) ||
      this.permissions.has(id) ||
      r.operation ||
      r.uncertain
    )
      throw new LocalAgentError("LOCAL_OPERATION_PENDING");
    if (
      typeof prompt !== "string" ||
      !prompt.trim() ||
      prompt.length > 30000 ||
      !Number.isSafeInteger(budget) ||
      budget < 10000 ||
      budget > 10000000000
    )
      throw new LocalAgentError("LOCAL_REQUEST_INVALID");
    r.operation = {
      createKey: randomUUID(),
      startKey: randomUUID(),
      finishKey: randomUUID(),
      cancelKey: randomUUID(),
      prompt: prompt.trim(),
      budget,
      phase: "accepting",
    };
    r.messages.push({ role: "user", text: prompt.trim() });
    r.error = undefined;
    await this.persist();
    return await this.execute(r);
    } finally { this.admissions.delete(id); }
  }
  async attachmentContext(id:string){
    const r=await this.record(id);this.grant(r);
    if(r.team||r.teamMember||r.handoff||this.busy.has(id)||r.operation||this.permissions.has(id)||r.uncertain)throw new LocalAgentError("LOCAL_OPERATION_PENDING");
    return {actorId:r.actorId,epoch:r.epoch,workspace:r.workspace,permission:r.grant!.mode,revoked:r.revoked,
      grantRevision:r.grant!.revision,expiresAt:r.grant!.expiresAt};
  }
  async retry(id: string) {
    const r = await this.record(id);
    if ((r.team || r.teamMember) && r.operation?.phase !== "settling")
      throw new LocalAgentError("LOCAL_TEAM_RESUME_REQUIRED");
    if (r.operation?.phase !== "settling" && !r.operation?.stopped)
      this.grant(r);
    if (
      this.busy.has(id) ||
      !r.operation ||
      !["accepting", "starting", "settling"].includes(r.operation.phase)
    )
      throw new LocalAgentError("LOCAL_REPLAY_NOT_ALLOWED");
    if (
      r.operation.dispatchId &&
      r.operation.phase !== "settling" &&
      !r.operation.stopped
    )
      throw new LocalAgentError("LOCAL_DISPATCH_RESUME_REQUIRED");
    return this.execute(r);
  }
  /** Native GEO admission is journaled as a whole batch before any network
   * reservation. Each prepared question uses the existing one-turn lifecycle. */
  async prepareGeo(input: LocalAgentScope & { experiment: string; expected_sha256: string; name: string; budget: string }) {
    if (!input || !uuid.test(input.tenant) || !uuid.test(input.project) || !uuid.test(input.experiment) ||
      !/^[a-f0-9]{64}$/.test(input.expected_sha256) || typeof input.name !== "string" || !input.name.trim() || input.name.trim().length > 160 ||
      !/^[1-9]\d{0,10}$/.test(input.budget) || BigInt(input.budget) < 10000n || BigInt(input.budget) > 10000000000n)
      throw new LocalAgentError("LOCAL_REQUEST_INVALID");
    const actor = await this.identity(), generation = this.generation, journal = await this.state();
    if (journal.sessions.some(r => r.actorId === actor.actorId && r.epoch === actor.epoch && r.project === input.project && r.geo?.experimentId === input.experiment && r.operation?.phase === "accepting"))
      throw new LocalAgentError("GEO_LOCAL_RESERVATION_PENDING");
    const base = `/v1/tenants/${input.tenant}/projects/${input.project}/geo/experiments/${input.experiment}`;
    const checked = await this.io.request(base + "/desktop-configuration", { tenantId: input.tenant });
    if (checked.status !== 200) throw new LocalAgentError(checked.body?.error?.code ?? "GEO_CONFIGURATION_UNAVAILABLE");
    const e = checked.body, questions = e?.questions;
    if (e.id !== input.experiment || e.sha256 !== input.expected_sha256 || !Array.isArray(questions) || questions.length < 1 || questions.length > 20 ||
      questions.some(q => typeof q.key !== "string" || typeof q.text !== "string") || new Set(questions.map(q => q.key)).size !== questions.length ||
      e.runtime?.pinned_version !== this.io.runtime.version || e.runtime?.windows_x64_sha256 !== this.io.runtime.sha256 ||
      !/^[a-z][a-z0-9-]{0,79}$/.test(e.role_key) || typeof e.model_alias !== "string" || !Number.isSafeInteger(e.quota?.available) || e.quota.available < questions.length)
      throw new LocalAgentError("GEO_CONFIGURATION_CHANGED");
    const total = (BigInt(input.budget) * BigInt(questions.length)).toString();
    if (!this.io.geoConsent || !await this.io.geoConsent({ name: input.name.trim(), model: e.model_alias,
      questions: questions.map(q => q.text), perQuestionBudgetMicros: input.budget, totalBudgetMicros: total })) return null;
    const current = await this.identity();
    if (generation !== this.generation || current.actorId !== actor.actorId || current.epoch !== actor.epoch)
      throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    const createKey = randomUUID(), records: LocalRecord[] = [];
    for (const q of questions) {
      const id = randomUUID(), workspace = path.join(this.io.stateRoot, "geo-observations", id, "workspace");
      await mkdir(workspace, { recursive: false }).catch(async error => {
        if (error.code !== "ENOENT") throw error;
        await mkdir(path.dirname(workspace), { recursive: true }); await mkdir(workspace);
      });
      const resolved = await realpath(workspace);
      records.push({ id, ...{ tenant: input.tenant, project: input.project }, actorId: actor.actorId, epoch: actor.epoch,
        workspace: resolved, workspaceHash: hash(process.platform === "win32" ? resolved.toLowerCase() : resolved),
        role: e.role_key, revoked: false, geo: { experimentId: input.experiment, experimentSha256: e.sha256, questionKey: q.key },
        grant: { id: randomUUID(), actorId: actor.actorId, mode: "read-only", revision: 1, expiresAt: Number.MAX_SAFE_INTEGER },
        messages: [{ role: "user", text: q.text }], events: [] });
    }
    const request = { name: input.name.trim(), expected_experiment_sha256: input.expected_sha256, per_question_budget_micros: input.budget,
      sessions: records.map(r => ({ question_key: r.geo!.questionKey, device_id: journal.deviceId, local_session_id: r.id,
        workspace_hash: r.workspaceHash, runtime_version: this.io.runtime.version, runtime_sha256: this.io.runtime.sha256 })) };
    for (const r of records) r.operation = { createKey, startKey: randomUUID(), finishKey: randomUUID(), cancelKey: randomUUID(),
      prompt: r.messages[0].text, budget: Number(input.budget), phase: "accepting", geo: { experimentId: input.experiment, request } };
    const beforeWrite = await this.identity();
    if (generation !== this.generation || beforeWrite.actorId !== actor.actorId || beforeWrite.epoch !== actor.epoch) throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    for (const r of records) { r.nativeOutcomesVersion = nativeOutcomeProtocol; r.nativeOutcomes = newNativeOutcomeLedger(this.outcomeOwner(r)); }
    journal.sessions.push(...records); await this.persist();
    try { return await this.admitGeo(records[0]); }
    catch (error) { for (const r of records) r.error = error instanceof LocalAgentError ? error.code : "GEO_LOCAL_RESERVATION_UNKNOWN"; await this.persist(); throw error; }
  }
  private async admitGeo(r: LocalRecord) {
    const op = r.operation!, geo = op.geo!;
    await this.record(r.id); if (!op.stopped) this.grant(r);
    const response = await this.io.request(`/v1/tenants/${r.tenant}/projects/${r.project}/geo/experiments/${geo.experimentId}/desktop-runs`,
      { method: "POST", body: geo.request, tenantId: r.tenant, idempotencyKey: op.createKey });
    if (response.status < 200 || response.status >= 300) {
      if (response.status >= 400 && response.status < 500 && ![408,429].includes(response.status)) {
        for (const row of (await this.state()).sessions) if (row.actorId === r.actorId && row.epoch === r.epoch && row.operation?.createKey === op.createKey && !row.operation.taskId)
          row.operation = undefined;
      }
      throw new LocalAgentError(response.body?.error?.code ?? "GEO_LOCAL_RESERVATION_UNKNOWN");
    }
    await this.record(r.id);
    const receipt = response.body;
    if (!uuid.test(receipt?.id) || receipt.execution_location !== "desktop" || receipt.protocol !== "codex-desktop-geo-v1" ||
      receipt.experiment_id !== geo.experimentId || !Array.isArray(receipt.sessions) || receipt.sessions.length !== geo.request.sessions.length ||
      receipt.total_budget_micros !== (BigInt(geo.request.per_question_budget_micros) * BigInt(receipt.sessions.length)).toString() ||
      new Set(receipt.sessions.map((s: any) => s.task_id)).size !== receipt.sessions.length ||
      receipt.sessions.some((s: any, i: number) => !uuid.test(s.task_id) || !uuid.test(s.sample_id) || s.local_session_id !== geo.request.sessions[i].local_session_id ||
        s.question_key !== geo.request.sessions[i].question_key || s.budget_micros !== geo.request.per_question_budget_micros || s.role_key !== r.role))
      throw new LocalAgentError("GEO_LOCAL_RECEIPT_INVALID");
    for (const local of (await this.state()).sessions) {
      if (local.actorId !== r.actorId || local.epoch !== r.epoch || local.operation?.createKey !== op.createKey || !local.geo) continue;
      const bound = receipt.sessions.find((s: any) => s.local_session_id === local.id);
      if (!bound) throw new LocalAgentError("GEO_LOCAL_RECEIPT_INVALID");
      local.geo.runId = receipt.id; local.operation.taskId = bound.task_id; local.operation.phase = "starting";
      local.lastTask = { task_id: bound.task_id, state: "prepared", status: "queued", execution_location: "desktop", budget_micros: bound.budget_micros };
      local.error = undefined;
    }
    await this.persist(); return { ...receipt, local_sessions: receipt.sessions.map((s: any) => s.local_session_id) };
  }
  /** Reserve the whole reviewed batch in the encrypted native journal before
   * touching the network. Each role remains an ordinary, stoppable local turn.
   * Unknown responses reuse this exact request; they never become generic work. */
  async prepareSolution(input: {
    tenant: string;
    project: string;
    solution: string;
    trial: Record<string, any>;
    sessions: string[];
  }) {
    if (
      !input ||
      !uuid.test(input.solution) ||
      !uuid.test(input.tenant) ||
      !uuid.test(input.project) ||
      !input.trial ||
      input.trial.project_id !== input.project ||
      input.trial.approval !== true ||
      !Array.isArray(input.sessions) ||
      input.sessions.length < 1 ||
      input.sessions.length > 6 ||
      new Set(input.sessions).size !== input.sessions.length ||
      input.sessions.some((id) => !uuid.test(id))
    )
      throw new LocalAgentError("LOCAL_REQUEST_INVALID");
    const records: LocalRecord[] = [],
      generation = this.generation;
    try {
      for (const id of input.sessions) {
        const r = await this.record(id);
        this.grant(r);
        if (
          r.tenant !== input.tenant ||
          r.project !== input.project ||
          this.busy.has(id) ||
          this.permissions.has(id) ||
          r.operation ||
          r.specialist ||
          r.uncertain ||
          r.lastTask ||
          r.messages.length
        )
          throw new LocalAgentError("SOLUTION_LOCAL_SESSION_USED");
        this.permissions.add(id);
        records.push(r);
      }
      const journal = await this.state(),
        createKey = randomUUID();
      const request = {
        trial: structuredClone(input.trial),
        sessions: records.map((r) => ({
          device_id: journal.deviceId,
          local_session_id: r.id,
          workspace_hash: r.workspaceHash,
          runtime_version: this.io.runtime.version,
          runtime_sha256: this.io.runtime.sha256,
          role_key: r.role,
        })),
      };
      if (generation !== this.generation)
        throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
      for (const r of records) {
        this.grant(r);
        r.operation = {
          createKey,
          startKey: randomUUID(),
          finishKey: randomUUID(),
          cancelKey: randomUUID(),
          prompt: "Local method trial",
          budget: 0,
          phase: "accepting",
          solution: { versionId: input.solution, request },
        };
      }
      await this.persist();
      try {
        return await this.admitSolution(records[0]);
      } catch (error) {
        // Only a definitive server rejection releases a local reservation. A
        // transport/500 outcome remains durable and must be reconciled.
        if (error instanceof LocalSolutionRejection) {
          for (const r of records)
            if (r.operation?.createKey === createKey && !r.operation.taskId)
              r.operation = undefined;
          await this.persist();
        }
        throw error;
      }
    } finally {
      for (const r of records) this.permissions.delete(r.id);
      this.io.changed();
    }
  }
  private async admitSolution(r: LocalRecord) {
    const op = r.operation!,
      solution = op.solution!;
    await this.record(r.id);
    if (!op.stopped) this.grant(r);
    const reply = await this.io.request(
      `/v1/solution-versions/${solution.versionId}/desktop-trials`,
      {
        method: "POST",
        tenantId: r.tenant,
        body: solution.request,
        idempotencyKey: op.createKey,
      },
    );
    if (reply.status < 200 || reply.status >= 300) {
      const code = reply.body?.error?.code ?? "LOCAL_COMPANY_API_UNAVAILABLE";
      if (
        reply.status >= 400 &&
        reply.status < 500 &&
        ![408, 429].includes(reply.status)
      )
        throw new LocalSolutionRejection(code);
      throw new LocalAgentError(code);
    }
    await this.record(r.id);
    if (!op.stopped) this.grant(r);
    const tasks = reply.body?.tasks,
      links = reply.body?.local_sessions;
    if (
      reply.body?.execution_location !== "desktop" ||
      !uuid.test(reply.body?.id) ||
      !Array.isArray(tasks) ||
      !Array.isArray(links) ||
      tasks.length !== solution.request.sessions.length ||
      links.length !== tasks.length
    )
      throw new LocalAgentError("SOLUTION_LOCAL_RECEIPT_INVALID");
    for (let position = 0; position < tasks.length; position++) {
      if (
        tasks[position].position !== position ||
        !uuid.test(tasks[position].task_id) ||
        links[position].position !== position ||
        links[position].local_session_id !==
          solution.request.sessions[position].local_session_id ||
        links[position].budget_micros !==
          Math.floor(solution.request.trial.budget_micros / tasks.length) +
            (position === 0
              ? solution.request.trial.budget_micros % tasks.length
              : 0)
      )
        throw new LocalAgentError("SOLUTION_LOCAL_RECEIPT_INVALID");
    }
    for (const local of (await this.state()).sessions) {
      if (
        local.actorId !== r.actorId ||
        local.epoch !== r.epoch ||
        local.operation?.createKey !== op.createKey
      )
        continue;
      const position = solution.request.sessions.findIndex(
        (s) => s.local_session_id === local.id,
      );
      if (position < 0) continue;
      const current = local.operation;
      current.solution!.trialId = reply.body.id;
      local.lastSolution = {
        versionId: solution.versionId,
        trialId: reply.body.id,
      };
      if (!current.taskId) {
        current.taskId = tasks[position].task_id;
        current.phase = "starting";
        local.messages.push({
          role: "user",
          text: String(solution.request.trial.brief),
        });
        local.lastTask = {
          task_id: current.taskId,
          status: "queued",
          execution_location: "desktop",
          budget_micros: links[position].budget_micros,
        };
      }
    }
    await this.persist();
    return reply.body;
  }
  async schedulingOwner(id: string) {
    const r = await this.withdrawalRecord(id);
    return {
      actorId: r.actorId,
      epoch: r.epoch,
      tenant: r.tenant,
      project: r.project,
      workspace: r.workspace,
      permission: r.revoked ? null : (r.grant?.mode ?? null),
      revoked: r.revoked,
      grantRevision: r.grant?.revision,
      expiresAt: r.grant?.expiresAt ?? 0,
    };
  }
  async schedulingContext(id: string) {
    const r = await this.record(id);
    if (r.handoff) throw new LocalAgentError("LOCAL_HANDOFF_APPROVED_INPUT_REQUIRED");
    if (r.team || r.teamMember) throw new LocalAgentError("LOCAL_TEAM_APPROVED_PLAN_REQUIRED");
    await this.api(r, this.base(r) + "/runtime");
    if ((await this.record(id)) !== r)
      throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    return {
      ...(await this.schedulingOwner(id)),
      role: r.role,
      permission: r.revoked ? null : (r.grant?.mode ?? null),
      grantRevision: r.grant?.revision,
      revoked: r.revoked,
      busy: this.busy.has(id),
      pending: !!r.operation,
      uncertain: !!r.uncertain,
    };
  }
  async programOwner(id: string, online = false) {
    const r = await this.withdrawalRecord(id);
    if (online && (r.team || r.teamMember)) {
      await this.record(id); this.grant(r);
      await this.api(r,this.base(r)+"/runtime");
      await this.record(id); this.grant(r);
      return { ...(await this.schedulingOwner(id)),role:r.role,busy:this.busy.has(id),pending:!!r.operation,
        uncertain:!!r.uncertain,programToolsVersion:r.programToolsVersion };
    }
    const owner = online ? await this.schedulingContext(id) : await this.schedulingOwner(id);
    return { ...owner, programToolsVersion: r.programToolsVersion };
  }
  async revise(id: string, requestId: string, prompt: string, budget: number, selection: unknown) {
    return this.dispatch(id, requestId, prompt, budget, undefined, nativeDeliveryRevision(selection));
  }
  /** A durable caller id is committed with the native operation and its terminal
   * receipt. A queue crash between these two journals cannot create a second task. */
  async dispatch(
    id: string,
    dispatchId: string,
    prompt: string,
    budget: number,
    beforeNative?: () => Promise<void>,
    deliveryRevision?: NativeDeliveryRevision,
  ): Promise<LocalDispatchReceipt> {
    if (
      !uuid.test(dispatchId) ||
      typeof prompt !== "string" ||
      !prompt.trim() ||
      prompt.length > 30000 ||
      !Number.isSafeInteger(budget) ||
      budget < 10000 ||
      budget > 10000000000
    )
      throw new LocalAgentError("LOCAL_REQUEST_INVALID");
    const r = await this.record(id),
      digest = hash(JSON.stringify(deliveryRevision ? [prompt.trim(), budget, deliveryRevision] : [prompt.trim(), budget]));
    if (r.handoff) throw new LocalAgentError("LOCAL_HANDOFF_APPROVED_INPUT_REQUIRED");
    if (r.team || r.teamMember) throw new LocalAgentError("LOCAL_TEAM_APPROVED_PLAN_REQUIRED");
    if (r.geo) throw new LocalAgentError("GEO_NEW_RUN_REQUIRED");
    r.dispatches ??= [];
    let receipt = r.dispatches.find((row) => row.id === dispatchId);
    if (receipt) {
      if (receipt.digest !== digest)
        throw new LocalAgentError("LOCAL_DISPATCH_CONFLICT");
      if (receipt.state !== "pending") return structuredClone(receipt);
      if (r.operation?.dispatchId !== dispatchId)
        throw new LocalAgentError("LOCAL_DISPATCH_RECONCILIATION_REQUIRED");
      if (this.busy.has(id)) return structuredClone(receipt);
      if (r.operation.phase !== "settling" && !r.operation.stopped)
        this.grant(r);
    } else {
      if (deliveryRevision && r.lastTask?.task_id !== deliveryRevision.source_task_id)
        throw new LocalAgentError("LOCAL_REVISION_SESSION_CHANGED");
      this.grant(r);
      if (
        this.busy.has(id) ||
        this.permissions.has(id) ||
        r.operation ||
        r.uncertain
      )
        throw new LocalAgentError("LOCAL_OPERATION_PENDING");
      if (r.dispatches.length >= 1000)
        throw new LocalAgentError("LOCAL_DISPATCH_LIMIT");
      receipt = { id: dispatchId, digest, state: "pending" };
      r.dispatches.push(receipt);
      r.operation = {
        dispatchId,
        createKey: randomUUID(),
        startKey: randomUUID(),
        finishKey: randomUUID(),
        cancelKey: randomUUID(),
        prompt: prompt.trim(),
        ...(deliveryRevision ? { deliveryRevision } : {}),
        budget,
        phase: "accepting",
      };
      r.messages.push({ role: "user", text: prompt.trim() });
      r.error = undefined;
    }
    await this.persist();
    if (!this.busy.has(id)) await this.execute(r, beforeNative);
    return structuredClone(receipt);
  }
  private repairTeamRoot(r: LocalRecord, sessions = this.journal?.sessions): LocalRecord {
    const root = r.team ? r : sessions?.find(s => s.id === r.teamMember?.rootId && s.actorId === r.actorId && s.epoch === r.epoch
      && s.tenant === r.tenant && s.project === r.project);
    if (!root?.team?.run || r.team && r.teamMember || r.teamMember && root.team.run.id !== r.teamMember.runId)
      throw new LocalAgentError("LOCAL_TEAM_REPAIR_SOURCE_INVALID");
    return root;
  }
  private teamRepairOwn(r: LocalRecord, op: Operation) {
    return { sessionId: r.id, taskId: op.taskId!, role: r.role, agentId: r.specialist?.id,
      agentVersion: r.specialist?.version, prompt: op.prompt, budget: op.budget };
  }
  private assertTeamRepairRecord(r: LocalRecord, op: Operation, sessions = this.journal?.sessions) {
    if (!op.teamRepair || !(r.team || r.teamMember) || r.geo || r.handoff || op.localHandoff || op.deliveryRevision
      || op.solution || op.geo || op.dispatchId || op.workflow || op.workflowRunId)
      throw new LocalAgentError("LOCAL_TEAM_REPAIR_SOURCE_INVALID");
    const root = this.repairTeamRoot(r, sessions), f = op.teamRepair, e = f.expected, team = root.team!;
    if (f.rootSessionId !== root.id || team.group !== e.group_id || team.run!.id !== e.run_id
      || team.run!.coordinator_task_id !== e.coordinator_task_id || canonicalTeam(team.review) !== canonicalTeam(f.review)
      || canonicalTeam(team.binding) !== canonicalTeam(f.binding) || r.workspace !== root.workspace || r.workspaceHash !== root.workspaceHash
      || (r.teamMember ? e.step_key !== r.teamMember.stepKey || e.step_key === "coordinator"
        || !team.run!.nodes.some(n => n.step_key === e.step_key && n.task_id === e.task_id)
        : e.step_key !== "coordinator" || e.task_id !== team.run!.coordinator_task_id))
      throw new LocalAgentError("LOCAL_TEAM_REPAIR_SOURCE_INVALID");
    if (op.repair) assertTeamRepairJournal(op.repair, f, this.teamRepairOwn(r, op), op.startup);
  }
  private assertRepairTeamLocal(r: LocalRecord, op: Operation) {
    this.assertTeamRepairRecord(r, op);
    if (op.stopped || r.uncertain) throw new LocalAgentError("LOCAL_TEAM_REPAIR_SOURCE_INVALID");
    const root = this.repairTeamRoot(r);
    assertTeamRepairFreeze(root.team!, op.teamRepair!, this.teamRepairOwn(r, op), repairGrant(this.grant(r)));
    if (op.repair) assertRepairJournal(op.repair, op.taskId!, this.outcomeOwner(r), this.outcomeLedger(r), undefined, op.teamRepair!.expected);
  }
  private async repairTeamPreflight(r: LocalRecord, op: Operation, signal?: AbortSignal) {
    if (!op.teamRepair) {
      if (r.team || r.teamMember) throw new LocalAgentError("LOCAL_TEAM_REPAIR_SOURCE_INVALID");
      return;
    }
    const root = this.repairTeamRoot(r), generation = this.generation;
    const active = async () => {
      await this.assertReceiptOwner(r, generation); this.grant(r);
      if (signal?.aborted || this.closed || r.operation !== op || op.stopped) throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
    };
    await active();
    let receipt = await this.api(root, this.teamURL(root) + "/" + root.team!.run!.id, "GET", undefined, undefined, signal);
    await active();
    if (Number.isSafeInteger(receipt.run?.revision) && receipt.run.revision < root.team!.run!.revision) {
      receipt = await this.api(root, this.teamURL(root) + "/" + root.team!.run!.id, "GET", undefined, undefined, signal);
      await active();
    }
    root.team!.run = parseTeamRun(receipt.run, root.team!);
    this.assertRepairTeamLocal(r, op); await this.persist();
  }
  private repairFields(r: LocalRecord) {
    return { device_id: this.journal!.deviceId, local_session_id: r.id, workspace_hash: r.workspaceHash,
      runtime_version: this.io.runtime.version, runtime_sha256: this.io.runtime.sha256 };
  }
  private async prepareRepairCheckpoint(r: LocalRecord, op: Operation, fields: Record<string, unknown>, signal: AbortSignal) {
    const generation = this.generation;
    const s = op.repair!, taskURL = this.base(r) + "/" + op.taskId;
    const active = async () => {
      await this.live(signal, () => this.assertReceiptOwner(r, generation)); this.grant(r);
      if (this.closed || signal.aborted || r.operation !== op || op.stopped || !sameRepairGrant(repairGrant(this.grant(r)), s.grant)
        || s.deadlineAt <= Date.now() || hash(JSON.stringify(this.outcomeLedger(r))) !== s.seal.ledgerSha256)
        throw new LocalAgentError("LOCAL_REPAIR_AUTHORITY_CHANGED");
    };
    await active();
    if (op.teamRepair) await this.repairTeamPreflight(r, op, signal);
    const body = { protocol: localRepairProtocol, ...fields, startup_fencing_token: s.sourceFencingToken,
      contract_sha256: s.contractSha256, thread_id: s.seal.threadId, turn_id: s.seal.turnId, native_status: "completed",
      ledger_sha256: s.seal.ledgerSha256, grant: s.grant, failures: s.failures };
    let receipt: any;
    try { receipt = await this.api(r, taskURL + "/repair-checkpoint", "POST", body, s.checkpointKey, signal); }
    catch (error) {
      // Recover only this persisted checkpoint identity. No new task, keys or budget.
      await active();
      try {
        const readback = await this.api(r, taskURL + "/repair", "GET", undefined, undefined, signal);
        receipt = readback?.repair ?? readback;
      } catch {
        r.error = "LOCAL_REPAIR_CHECKPOINT_UNCONFIRMED"; await this.persist(); throw error;
      }
    }
    await active();
    const repair = parseRepairPublic(receipt?.repair ?? receipt, s, op.taskId!);
    if (repair.state !== "waiting") throw new LocalRepairError("LOCAL_REPAIR_CHECKPOINT_UNCONFIRMED");
    if (op.teamRepair) s.teamSource = parseRepairTeamSource(repair.team_source, op.teamRepair.expected)!;
    s.checkpoint = repair; op.phase = "repair_pending"; r.error = "LOCAL_REPAIR_PENDING";
    // Never retain a full start receipt (scoped credentials/skills/tool output).
    r.lastTask = { task_id: op.taskId, state: "repair_pending", status: "needs_input", lease_until: receipt?.lease_until ?? r.lastTask?.lease_until };
    await this.persist();
  }
  private async repairAdmission(r: LocalRecord, op: Operation, fields: Record<string, unknown>, signal: AbortSignal) {
    const s = op.repair!;
    if (op.teamRepair) await this.repairTeamPreflight(r, op, signal);
    if (!s.checkpoint || s.checkpoint.state !== "waiting" || !s.admissionRequested || !s.correction || s.launchConsumed)
      throw new LocalRepairError("LOCAL_REPAIR_RECONCILIATION_REQUIRED");
    try {
      return await this.api(r, this.base(r) + "/" + op.taskId + "/repair-continuation", "POST", {
        protocol: localRepairProtocol, ...fields, checkpoint_id: s.checkpoint.id, expected_revision: s.checkpoint.revision,
        correction: s.correction, grant: s.grant,
      }, s.admitKey, signal);
    } catch (error) {
      // A readback can establish ownership/state but cannot supply new authority.
      // Even a committed permit never leads to a launch following a lost ACK.
      try { await this.api(r, this.base(r) + "/" + op.taskId + "/repair", "GET", undefined, undefined, signal); } catch {}
      throw new LocalRepairError("LOCAL_REPAIR_ADMISSION_UNCONFIRMED");
    }
  }
  private async stopRepairLease(id: string) {
    const lease = this.repairLeases.get(id);
    if (!lease) return;
    lease.stopped = true; clearInterval(lease.timer); lease.abort.abort(); this.repairLeases.delete(id);
    await lease.run;
  }
  private startRepairLease(r: LocalRecord, op: Operation, generation: number) {
    if (this.repairLeases.has(r.id) || op.stopped || r.revoked || this.closed) return;
    const lease = { abort: new AbortController(), timer: undefined as unknown as ReturnType<typeof setInterval>, run: undefined as Promise<void> | undefined, stopped: false };
    lease.timer = setInterval(() => {
      if (lease.run || lease.stopped) return;
      lease.run = (async () => {
        const s = op.repair!;
        if (r.operation !== op || op.phase !== "repair_pending" || s.deadlineAt <= Date.now()
          || !sameRepairGrant(repairGrant(this.grant(r)), s.grant)) throw new LocalRepairError("LOCAL_REPAIR_AUTHORITY_CHANGED");
        if (op.teamRepair) await this.repairTeamPreflight(r, op, lease.abort.signal);
        const live = await this.renewDesktopLease(r, this.base(r) + "/" + op.taskId, generation, lease.abort.signal, undefined, true);
        if (!lease.stopped && r.operation === op && op.phase === "repair_pending") {
          const repair = parseRepairPublic(live.repair, s, op.taskId!);
          if (repair.state !== "waiting") throw new LocalRepairError("LOCAL_REPAIR_AUTHORITY_CHANGED");
          s.checkpoint = repair; r.lastTask = { task_id: op.taskId, state: live.state, status: live.status, lease_until: live.lease_until };
        }
      })().catch(async error => {
        if (lease.stopped) return;
        lease.stopped = true; clearInterval(lease.timer); lease.abort.abort(); this.repairLeases.delete(r.id);
        // The pending lease owns no runtime. Expiry/withdrawal can only terminate.
        if (r.operation === op && op.phase === "repair_pending") {
          op.stopped = true; r.error = error instanceof LocalRepairError || error instanceof LocalAgentError ? error.code : "LOCAL_REPAIR_LEASE_UNCONFIRMED";
          try { await this.persist(); await this.stopSingle(r.id); } catch { r.error = "LOCAL_STOPPED_COMPANY_RECEIPT_PENDING"; await this.persist().catch(() => {}); }
        }
      }).finally(() => { lease.run = undefined; this.io.changed(); });
    }, 10000);
    lease.timer.unref?.(); this.repairLeases.set(r.id, lease);
  }
  /** Explicit same-task correction. Neither renderer budget nor an old ready checkpoint is authority. */
  async correct(id: string, input: { checkpointId: string; expectedRevision: number; correction: string }) {
    if (!uuid.test(id) || !input || Object.keys(input).some(key => !["checkpointId","expectedRevision","correction"].includes(key))
      || !uuid.test(input.checkpointId) || !Number.isSafeInteger(input.expectedRevision) || input.expectedRevision < 1
      || typeof input.correction !== "string" || !input.correction.trim() || input.correction.trim().length > 8000)
      throw new LocalAgentError("LOCAL_REPAIR_INPUT_INVALID");
    if (this.admissions.has(id)) throw new LocalAgentError("LOCAL_OPERATION_PENDING");
    this.admissions.add(id);
    try {
      const r = await this.record(id), op = r.operation, generation = this.generation;
      if (!op?.repair || op.phase !== "repair_pending" || this.busy.has(id) || this.permissions.has(id)
        || op.stopped || r.uncertain || (r.team || r.teamMember) && !op.teamRepair || r.geo || r.handoff || op.localHandoff || op.deliveryRevision || op.solution || op.geo || op.dispatchId || op.workflow || op.workflowRunId)
        throw new LocalAgentError("LOCAL_REPAIR_NOT_AVAILABLE");
      await this.repairTeamPreflight(r, op);
      const s = op.repair, grant = this.grant(r);
      if (!s.checkpoint || s.checkpoint.id !== input.checkpointId || s.checkpoint.revision !== input.expectedRevision
        || s.checkpoint.state !== "waiting" || s.admissionRequested || s.launchConsumed || s.turnConsumed
        || !sameRepairGrant(repairGrant(grant), s.grant) || s.deadlineAt <= Date.now()
        || BigInt(s.checkpoint.remaining_budget_micros) <= 0n || hash(JSON.stringify(this.outcomeLedger(r))) !== s.seal.ledgerSha256)
        throw new LocalAgentError("LOCAL_REPAIR_AUTHORITY_CHANGED");
      await this.stopRepairLease(id);
      await this.assertReceiptOwner(r, generation);
      if (op.teamRepair) await this.repairTeamPreflight(r, op);
      const live = await this.api(r, this.base(r) + "/" + op.taskId + "/heartbeat", "POST", {});
      const repair = parseRepairPublic(live.repair, s, op.taskId!);
      await this.assertReceiptOwner(r, generation);
      if (r.operation !== op || op.stopped || repair.state !== "waiting" || live.cancel_requested || live.state !== "repair_pending"
        || live.status !== "needs_input" || !Number.isFinite(Date.parse(live.lease_until)) || Date.parse(live.lease_until) <= Date.now()
        || s.deadlineAt <= Date.now() || !sameRepairGrant(repairGrant(this.grant(r)), s.grant))
        throw new LocalAgentError("LOCAL_REPAIR_AUTHORITY_CHANGED");
      s.checkpoint = repair; s.correction = input.correction.trim(); s.admissionRequested = true; s.recovered = false;
      op.phase = "repair_starting"; r.error = undefined;
      r.messages.push({ role: "user", text: s.correction });
      // Single-session mutex remains held through native turn; consumed request is durable before any await/network.
      await this.persist();
      return await this.execute(r);
    } finally { this.admissions.delete(id); }
  }
  private dispatchFinished(r: LocalRecord, op: Operation) {
    if (!op.dispatchId) return;
    const receipt = r.dispatches?.find((row) => row.id === op.dispatchId);
    if (!receipt)
      throw new LocalAgentError("LOCAL_DISPATCH_RECONCILIATION_REQUIRED");
    receipt.taskId = op.taskId;
    receipt.state =
      r.uncertain || r.lastTask?.status === "reconciling"
        ? "uncertain"
        : r.lastTask?.status === "succeeded"
          ? "succeeded"
          : r.lastTask?.status === "cancelled"
            ? "cancelled"
            : "failed";
  }
  private localStartup(
    r: LocalRecord,
    checkpoint: { startup?: LocalStartupJournal },
    taskId: string,
    taskURL: string,
    fields: Record<string, unknown>,
    signal: AbortSignal,
    assertOwner: () => Promise<void>,
    authorize: () => Promise<void>,
    stopHeartbeat: () => Promise<void>,
    startHeartbeat: () => void,
  ) {
    return new LocalStartupCoordinator({
      checkpoint, taskId, fields, signal, stopHeartbeat, startHeartbeat,
      assertOwner: () => this.live(signal, assertOwner),
      authorize: () => this.live(signal, authorize),
      persist: () => this.persist(),
      request: (suffix, body, requestKey) => this.live(signal, () => this.io.request(taskURL + suffix, {
        method: "POST", tenantId: r.tenant, body, idempotencyKey: requestKey, signal,
      })),
      event: async value => {
        r.events.push({ kind: "local.runtime.startup_recovery", value: { ...value, task_id: taskId } });
        if (r.events.length > 500) r.events.shift();
        await this.persist();
      },
    });
  }
  private async execute(r: LocalRecord, beforeNative?: () => Promise<void>) {
    if (this.closed) throw new LocalAgentError("LOCAL_APP_CLOSED");
    if (this.busy.has(r.id))
      throw new LocalAgentError("LOCAL_OPERATION_PENDING");
    const op = r.operation!;
    const repairing = op.phase === "repair_starting";
    this.busy.add(r.id);
    this.io.changed();
    const generation = this.generation,
      base = this.base(r),
      journal = await this.state();
    const fields = {
      device_id: journal.deviceId,
      local_session_id: r.id,
      workspace_hash: r.workspaceHash,
      runtime_version: this.io.runtime.version,
      runtime_sha256: this.io.runtime.sha256,
    };
    let runtime: LocalAgentRuntime | undefined,
      heartbeat: ReturnType<typeof setInterval> | undefined,
      heartbeatRun: Promise<unknown> | undefined,
      heartbeatAbort: AbortController | undefined;
    let admitted = !!op.startup,
      nativeAccepted = false,
      stoppingHeartbeat = false;
    const abort = new AbortController();
    let resolveDone!: () => void;
    const done = new Promise<void>((resolve) => {
      resolveDone = resolve;
    });
    const active: ActiveLocalOperation = {
      abort,
      done,
      children: new Set(),
      browsers: new Set(),
      programs: new Set(),
    };
    abort.signal.addEventListener(
      "abort",
      () => {
        for (const resource of [...active.browsers, ...active.programs])
          void resource.close().catch(() => {});
      },
      { once: true },
    );
    this.running.set(r.id, active);
    const assertOwner = async () => {
      const actor = await this.identity();
      this.grant(r);
      if (
        generation !== this.generation ||
        actor.actorId !== r.actorId ||
        actor.epoch !== r.epoch
      )
        throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    };
    const stopHeartbeat = async () => {
      stoppingHeartbeat = true;
      if (heartbeat) clearInterval(heartbeat);
      heartbeatAbort?.abort();
      await heartbeatRun;
    };
    const settleReport = async () => {
      await stopHeartbeat();
      await this.assertReceiptOwner(r, generation);
      await this.settleWorkflowReport(r, op, generation);
      await this.assertReceiptOwner(r, generation);
      this.gateNativeReport(r, op.report!, op.taskId!);
      await this.persist();
      // Reporting a terminal/unknown outcome is allowed after local permission
      // withdrawal; it never starts tools or another model request.
      const receipt = await this.api(
        r,
        base + "/" + op.taskId + "/finish",
        "POST",
        op.report,
        op.finishKey,
      );
      await this.assertReceiptOwner(r, generation);
      r.lastTask = receipt;
      if (op.workflowRunId) {
        try {
          const { run } = await this.api(
            r,
            base + "/" + op.taskId + "/workflow-runs/" + op.workflowRunId,
          );
          if (
            run.id === op.workflowRunId &&
            run.execution_location === "desktop"
          ) {
            const previous =
              [...r.events]
                .reverse()
                .find(
                  (event) =>
                    event.kind === "local.workflow.progress" &&
                    event.value.run_id === run.id,
                )?.value ?? {};
            r.events.push({
              kind: "local.workflow.progress",
              value: {
                ...previous,
                run_id: run.id,
                workflow_id: run.workflow_id,
                version: run.version,
                revision: run.revision,
                cursor: run.cursor,
                steps: run.definition.steps.length,
                authorized: run.authorized,
                state: run.state,
                error_code: run.error_code,
              },
            });
          }
        } catch {
          /* Root receipt remains authoritative; content withdrawal may hide the run. */
        }
      }
      await this.assertReceiptOwner(r, generation);
      r.messages.push({
        role: "assistant",
        text: op.report!.output,
        status: r.lastTask.status,
      });
      r.uncertain ||=
        op.report!.status === "unknown" || r.lastTask.status === "reconciling";
      this.dispatchFinished(r, op);
      r.operation = undefined;
      r.error = r.lastTask.status === "failed" || r.lastTask.status === "reconciling"
        ? op.report?.error_code ?? r.lastTask.error_code ?? (r.uncertain ? "LOCAL_EXECUTION_RECONCILIATION_REQUIRED" : "LOCAL_EXECUTION_FAILED")
        : undefined;
      await this.persist();
    };
    try {
      if (op.phase !== "settling" && !op.stopped) await assertOwner();
      if (op.phase === "repair_pending") throw new LocalRepairError("LOCAL_REPAIR_OWNER_REVIEW_REQUIRED");
      if (repairing && op.teamRepair) await this.repairTeamPreflight(r, op, abort.signal);
      if (!op.taskId) {
        if (op.geo) await this.admitGeo(r);
        else if (op.solution) await this.admitSolution(r);
        else {
          const task = await this.api(
            r,
            base,
            "POST",
            {
              ...fields,
              title: op.prompt.slice(0, 100),
              prompt: op.prompt,
              ...(op.deliveryRevision ? { delivery_revision: op.deliveryRevision } : {}),
              ...(op.localHandoff ? { local_handoff: op.localHandoff } : {}),
              role_key: r.role,
              ...(r.specialist ? { agent_id: r.specialist.id, agent_version: r.specialist.version } : {}),
              budget_micros: op.budget,
            },
            op.createKey,
          );
          op.taskId = task.task_id;
          r.lastTask = task;
          op.phase = "starting";
          await this.persist();
        }
      }
      const taskURL = base + "/" + op.taskId;
      if (op.phase !== "settling") {
        if (!op.stopped) await assertOwner();
        if (op.stopped || abort.signal.aborted) {
          r.lastTask = await this.api(
            r,
            taskURL + "/cancel",
            "POST",
            {},
            op.cancelKey,
          );
          if (["finished", "reconciling"].includes(r.lastTask.state)) {
            r.uncertain ||= r.lastTask.state === "reconciling";
            this.dispatchFinished(r, op);
            r.operation = undefined;
            await this.persist();
            return this.view(r);
          }
          // The server may already have accepted a start whose response was
          // lost. No native turn was accepted while the journal was starting.
          op.report = {
            status: "failed",
            output: "",
            thread_id: "unknown",
            turn_id: "unknown",
          };
          op.phase = "settling";
          await this.persist();
          await settleReport();
          return this.view(r);
        }
        const authorize = async (requestedSignal?: AbortSignal) => {
          const checkSignal = requestedSignal ? AbortSignal.any([abort.signal, requestedSignal]) : abort.signal;
          await this.live(checkSignal, assertOwner);
          if (repairing && op.teamRepair) await this.repairTeamPreflight(r, op, checkSignal);
          const live = await this.api(r, taskURL + "/heartbeat", "POST", {}, undefined, checkSignal);
          await this.live(checkSignal, assertOwner);
          if (checkSignal.aborted || live.cancel_requested || live.state !== "running" || live.status !== "running")
            throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
          r.lastTask = live;
        };
        const startHeartbeat = () => {
          if (heartbeat) clearInterval(heartbeat);
          heartbeatAbort = new AbortController();
          stoppingHeartbeat = false;
          heartbeat = setInterval(() => {
            if (heartbeatRun || stoppingHeartbeat) return;
            heartbeatRun = this.renewDesktopLease(r, taskURL, generation, AbortSignal.any([abort.signal, heartbeatAbort!.signal]))
              .then(live => { r.lastTask = live; })
              .catch(error => {
                if (stoppingHeartbeat) return;
                r.error = error instanceof LocalAgentError ? error.code : "LOCAL_COMPANY_API_UNAVAILABLE";
                abort.abort();
                void runtime?.close().catch(() => {});
              })
              .finally(() => {
                heartbeatRun = undefined;
                this.io.changed();
              });
          }, 10000);
        };
        const startup = this.localStartup(
          r, op, op.taskId!, taskURL, fields, abort.signal,
          assertOwner, authorize, stopHeartbeat, startHeartbeat,
        );
        const repairTurn = repairing ? new LocalRepairTurnCoordinator({ saved: op.repair!, taskId: op.taskId!, fields,
          persist: () => this.persist(), active: async () => {
            await this.live(abort.signal, assertOwner);
            if (op.teamRepair) await this.repairTeamPreflight(r, op, abort.signal);
            if (r.operation !== op || op.stopped || !sameRepairGrant(repairGrant(this.grant(r)), op.repair!.grant) || op.repair!.deadlineAt <= Date.now())
              throw new LocalAgentError("LOCAL_REPAIR_AUTHORITY_CHANGED");
          },
          request: (suffix, body, key) => this.live(abort.signal, () => this.io.request(taskURL + suffix, { method: "POST", tenantId: r.tenant, body, idempotencyKey: key, signal: abort.signal })),
        }) : undefined;
        let started = repairTurn ? repairTurn.accept(await this.repairAdmission(r, op, fields, abort.signal)) : await startup.admission(op.startKey);
        if (repairTurn) await this.persist();
        admitted = true;
        await assertOwner();
        if (
          started.runtime?.pinned_version !== this.io.runtime.version ||
          started.runtime?.windows_x64_sha256 !== this.io.runtime.sha256 ||
          started.inference_path !== "/v1/desktop-inference/v1" ||
          !Array.isArray(started.skills)
        )
          throw new LocalAgentError("LOCAL_RUNTIME_UPDATE_REQUIRED");
        if (!!r.geo !== (started.observation_protocol === "codex-desktop-geo-v1") || (r.geo && (!Array.isArray(started.company_tools) || started.company_tools.length || started.project_configuration != null)))
          throw new LocalAgentError("LOCAL_OBSERVATION_ISOLATION_REQUIRED");
        r.lastTask = {
          ...started,
          credential: undefined,
          skills: undefined,
          prompt: undefined,
          company_tools: undefined,
          repair: undefined,
        };
        // The company lease already runs while the customer-local process is
        // validating its binary, initializing and opening its native thread.
        startHeartbeat();
        await beforeNative?.();
        await assertOwner();
        const profile: LocalCodexProfile = {
          executable: this.io.executable,
          version: this.io.runtime.version,
          executableSha256: this.io.runtime.sha256,
          companyOrigin: this.io.companyOrigin,
          baseURL: this.io.companyOrigin + started.inference_path,
          model: started.model,
          effort: started.effort,
        };
        const makeRuntime = (started: any) => {
        const browser =
          r.browserToolsVersion === 1
            ? this.createBrowser(r, active, op.taskId!, r.id, authorize)
            : undefined;
        const programs =
          r.programToolsVersion === 1
            ? this.createPrograms(r, active, op.taskId!, r.id, authorize)
            : undefined;
        const ownedRuntime = this.runtimeFactory(
          profile,
          {
            sessionId: r.id,
            nativeOutcomesVersion: nativeOutcomeProtocol, taskId: op.taskId!, epoch: r.epoch,
            actorId: r.actorId,
            tenantId: r.tenant,
            projectId: r.project,
            workspace: r.workspace,
            stateRoot: this.io.stateRoot,
            grant: { ...this.grant(r) },
            skills: started.skills,
            ...(started.repair_protocol === localRepairProtocol ? { repairProtocol: localRepairProtocol, contractSha256: started.startup.contract_sha256 } : {}),
            ...(repairTurn ? { repairContinuation: repairTurn.binding() } : {}),
            ...(r.geo ? { observationProtocol: "codex-desktop-geo-v1" as const } : {}),
            ...(r.companyToolsVersion === 1
              ? { companyTools: started.company_tools ?? [] }
              : {}),
            ...(browser ? { browserToolsVersion: 1 as const } : {}),
            ...(programs ? { programToolsVersion: 1 as const } : {}),
          },
          {
            authorize,
            nativeOutcomes: this.outcomePort(r, op.taskId!, r.id, generation),
            approval: (kind, value) => this.io.approval(kind, value),
            ...(browser
              ? {
                  browserTool: (
                    call: Parameters<LocalBrowserSession["call"]>[0],
                    signal: AbortSignal,
                  ) =>
                    browser.call(call, AbortSignal.any([signal, abort.signal])),
                }
              : {}),
            ...(programs
              ? {
                  programTool: (
                    call: Parameters<LocalProgramSession["call"]>[0],
                    signal: AbortSignal,
                  ) =>
                    programs.call(
                      call,
                      AbortSignal.any([signal, abort.signal]),
                    ),
                }
              : {}),
            userInput: (request, signal) =>
              this.waitForInput(
                r,
                op,
                request,
                AbortSignal.any([signal, abort.signal]),
                authorize,
              ),
            companyTool: async (call, signal) => {
              await assertOwner();
              if (abort.signal.aborted || signal.aborted)
                throw new LocalCodexError("LOCAL_COMPANY_TOOL_INTERRUPTED");
              const response = await this.io.request(taskURL + "/tools", {
                method: "POST",
                tenantId: r.tenant,
                idempotencyKey: hash(op.taskId + ":" + call.callId),
                signal: AbortSignal.any([signal, abort.signal]),
                body: {
                  tool: call.tool,
                  arguments: call.arguments,
                  call_id: call.callId,
                  thread_id: call.threadId,
                  turn_id: call.turnId,
                  startup_fencing_token: started.startup.fencing_token,
                },
              });
              await assertOwner();
              if (
                response.status === 400 &&
                response.body?.error?.code === "VALIDATION_ERROR"
              )
                throw new LocalCodexError("LOCAL_COMPANY_TOOL_INPUT_INVALID");
              if (
                response.status !== 200 ||
                !response.body ||
                !("output" in response.body)
              )
                throw new LocalCodexError("LOCAL_COMPANY_TOOL_OUTCOME_UNKNOWN");
              const output = response.body.output;
              if (call.tool !== "workflow_run") return output;
              if (r.role !== "workflow-consultant")
                throw new LocalCodexError("LOCAL_COMPANY_TOOL_SCOPE_INVALID");
              if (!uuid.test(output?.run?.id))
                throw new LocalCodexError("LOCAL_COMPANY_TOOL_OUTCOME_UNKNOWN");
              const parentGrant = this.grant(r);
              const parentBinding = { sessionId: r.id, taskId: op.taskId!, threadId: call.threadId, turnId: call.turnId, callId: call.callId,
                grantId: parentGrant.id, grantRevision: parentGrant.revision, permissionMode: parentGrant.mode };
              const parentEntry = this.outcomeLedger(r).entries.find(entry => entry.kind === "company" && entry.tool === "workflow_run"
                && Object.entries(parentBinding).every(([key, value]) => entry.binding[key as keyof typeof parentBinding] === value));
              if (!parentEntry || parentEntry.state !== "pending") throw new LocalCodexError("LOCAL_NATIVE_OUTCOME_UNKNOWN");
              const parentOutcome: NativeWorkflowParentOutcome = { ref: parentEntry.ref, binding: structuredClone(parentBinding) };
              if (!nativeWorkflowRepairPending(this.outcomeLedger(r), parentOutcome)) throw new LocalCodexError("LOCAL_NATIVE_OUTCOME_UNKNOWN");
              op.workflowRunId = output.run.id;
              await this.persist();
              const workflowSignal = AbortSignal.any([signal, abort.signal]);
              return executeLocalWorkflow(
                {
                  base: taskURL,
                  threadId: call.threadId,
                  turnId: call.turnId,
                  signal: workflowSignal,
                  authorize,
                  request: async (url, body, requestKey) => {
                    await assertOwner();
                    let payload = body;
                    if (url === taskURL + "/tools") {
                      if (!body || typeof body !== "object" || Array.isArray(body))
                        throw new LocalCodexError("LOCAL_COMPANY_TOOL_INPUT_INVALID");
                      payload = { ...body, startup_fencing_token: started.startup.fencing_token };
                    }
                    const reply = await this.io.request(url, {
                      method: "POST",
                      tenantId: r.tenant,
                      body: payload,
                      idempotencyKey: requestKey,
                      signal: workflowSignal,
                    });
                    await assertOwner();
                    if (reply.status !== 200)
                      throw new LocalAgentError(
                        reply.body?.error?.code ??
                          "LOCAL_WORKFLOW_OUTCOME_UNKNOWN",
                      );
                    return reply.body;
                  },
                  read: async (url) => {
                    await assertOwner();
                    const reply = await this.io.request(url, {
                      tenantId: r.tenant,
                      signal: workflowSignal,
                    });
                    await assertOwner();
                    if (reply.status !== 200)
                      throw new LocalAgentError(
                        "LOCAL_WORKFLOW_APPROVAL_WITHDRAWN",
                      );
                    return reply.body;
                  },
                  ask: (request, inputSignal, confirm) =>
                    this.waitForInput(r, op, request, inputSignal, confirm),
                  child: (child, run) => {
                    const step = run.definition.steps[run.cursor];
                    if (step?.kind !== "codex") throw new LocalAgentError("LOCAL_WORKFLOW_CONTRACT_INVALID");
                    return this.executeWorkflowChild(
                      r,
                      op,
                      active,
                      child,
                      run.id,
                      run.cursor,
                      workflowSignal,
                      authorize,
                      assertOwner,
                      parentOutcome,
                      workflowRepairFreeze(run, op.taskId!, child.task_id, child.role_key, step.budget_micros),
                    );
                  },
                  event: async (value) => {
                    r.events.push({ kind: "local.workflow.progress", value });
                    if (r.events.length > 500) r.events.shift();
                    await this.persist();
                  },
                },
                output,
              );
            },
            event: async (kind, value) => {
              if (generation !== this.generation) return;
              r.events.push({ kind, value:{...value,workmate_task_id:op.taskId} });
              if (r.events.length > 500) r.events.shift();
              this.io.changed();
            },
          },
        );
        runtime = ownedRuntime;
        active.runtime = ownedRuntime;
        return {
          runtime: ownedRuntime,
          closeResources: async () => {
            await browser?.close();
            if (browser) active.browsers.delete(browser);
            await programs?.close();
            if (programs) active.programs.delete(programs);
          },
        };
        };
        const native = repairTurn ? { ...await repairTurn.start(started, () => makeRuntime(started)), receipt: started } : await startup.start(started, makeRuntime);
        runtime = native.runtime;
        started = native.receipt;
        await authorize();
        if (op.stopped || abort.signal.aborted)
          throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
        op.phase = "native_running";
        await this.persist();
        nativeAccepted = true;
        if (repairTurn) await repairTurn.admitTurn(); else await startup.admitTurn();
        const result: LocalTurnResult = await runtime.turn(
          repairTurn ? repairPrompt(op.repair!.correction!, op.repair!) : started.role_instructions +
            "\n\nCustomer request:\n" +
            started.prompt,
          abort.signal,
        );
        await stopHeartbeat();
        await runtime.close();
        await native.closeResources();
        op.report = {
          status: result.status,
          output: result.text.slice(0, 100000),
          thread_id: result.threadId,
          turn_id: result.turnId,
          ...(result.status !== "completed" ? {error_code: result.errorCode ?? r.error ??
            (result.status === "failed" ? "LOCAL_CODEX_TURN_FAILED" : "LOCAL_EXECUTION_CANCELLED")} : {}),
        };
        if (result.outcomeCoverage === "session-only" || this.requireDurableResults && result.outcomeCoverage !== "durable") { op.report.status = "unknown"; op.report.error_code = "LOCAL_NATIVE_COVERAGE_UNCONFIRMED"; r.uncertain = true; }
        this.gateNativeReport(r, op.report, op.taskId!);
        const candidateInput = { protocol: started.repair_protocol, taskId: op.taskId!, sessionId: r.id,
          contractSha256: op.startup!.contractSha256, owner: this.outcomeOwner(r), grant: this.grant(r), ledger: this.outcomeLedger(r), result,
          stopped: !!op.stopped || abort.signal.aborted || !!r.uncertain };
        const ordinary = !r.geo && !r.handoff && !op.localHandoff && !op.deliveryRevision && !op.solution && !op.geo && !op.dispatchId && !op.workflow && !op.workflowRunId;
        let candidate = null;
        if (!op.repair && (r.team || r.teamMember)) {
          if (op.teamRepair && ordinary && op.startup!.attempt === 1) {
            await this.repairTeamPreflight(r, op, abort.signal);
            candidate = localTeamRepairCandidate({ ...candidateInput, trustedFreeze: op.teamRepair, ordinary, startupAttempt: op.startup!.attempt });
          }
        } else if (!op.repair && (op.startup!.attempt === 1 || op.startup!.attempt === 2 && op.startup!.recovery?.state === "ready")) {
          candidate = localRepairCandidate({ ...candidateInput, standalone: ordinary });
        }
        if (candidate) {
          op.repair = { ...candidate, ...newRepairKeys(), protocol: localRepairProtocol, contractSha256: op.startup!.contractSha256,
            sourceStartupAttempt: op.startup!.attempt, sourceFencingToken: started.startup.fencing_token,
            contractSnapshot: repairContractSnapshot(started), deadlineAt: op.startup!.deadlineAt, originalBudget: op.budget };
          if (op.teamRepair) op.repair.teamExpected = structuredClone(op.teamRepair.expected);
          op.phase = "repair_suspending"; await this.persist();
          await this.prepareRepairCheckpoint(r, op, fields, abort.signal);
          return this.view(r);
        }
        op.phase = "settling";
        await this.persist();
      }
      await settleReport();
      return this.view(r);
    } catch (error) {
      r.error =
        error instanceof LocalAgentError || error instanceof LocalCodexError || error instanceof LocalRepairError
          ? error.code
          : error instanceof Error
            ? error.message
            : "LOCAL_EXECUTION_FAILED";
      if (!(error instanceof LocalStartupRecoveryPending && op.phase === "starting") && (
        op.phase === "native_running" ||
        (admitted && (op.phase === "starting" || op.phase === "repair_starting"))
      )) {
        r.uncertain ||= nativeAccepted || repairing;
        op.report = {
          status: nativeAccepted || repairing ? "unknown" : "failed",
          output: "",
          thread_id: "unknown",
          turn_id: "unknown",
          error_code: /^[A-Z][A-Z0-9_]{2,79}$/.test(r.error ?? "") ? r.error : "LOCAL_EXECUTION_FAILED",
        };
        op.phase = "settling";
        await this.persist();
        await runtime?.close().catch(() => {});
        await settleReport().catch(() => {});
      } else await this.persist();
      throw error;
    } finally {
      abort.abort();
      await stopHeartbeat();
      try {
        await Promise.all([
          runtime?.close(),
          ...[...active.children].map((child) => child.close()),
          ...[...active.browsers, ...active.programs].map((resource) =>
            resource.close(),
          ),
        ]);
        this.running.delete(r.id);
        this.busy.delete(r.id);
        if (r.operation === op && op.phase === "repair_pending" && !op.stopped && !this.closed) this.startRepairLease(r, op, generation);
      } catch (error) {
        r.error = "LOCAL_PROCESS_SHUTDOWN_FAILED";
        r.uncertain = true;
        await this.persist();
        throw error;
      } finally {
        resolveDone();
        this.io.changed();
      }
    }
  }
  private createBrowser(
    r: LocalRecord,
    active: ActiveLocalOperation,
    taskId: string,
    sessionId: string,
    authorize: () => Promise<void>,
  ) {
    if (!this.io.browser)
      throw new LocalAgentError("LOCAL_BROWSER_UNAVAILABLE");
    const browser = this.io.browser(
      {
        actorId: r.actorId,
        epoch: r.epoch,
        tenantId: r.tenant,
        projectId: r.project,
        sessionId,
        taskId,
        workspace: r.workspace,
      },
      async () => {
        if (active.abort.signal.aborted || r.operation?.stopped)
          throw new BrowserToolError("BROWSER_INTERRUPTED", false);
        // Check local permission both before and after company authority awaits.
        if (this.grant(r).mode !== "full-access")
          throw new BrowserToolError("BROWSER_FULL_ACCESS_REQUIRED");
        await authorize();
        if (active.abort.signal.aborted || r.operation?.stopped)
          throw new BrowserToolError("BROWSER_INTERRUPTED", false);
        if (this.grant(r).mode !== "full-access")
          throw new BrowserToolError("BROWSER_FULL_ACCESS_REQUIRED");
      },
    );
    active.browsers.add(browser);
    return browser;
  }
  private createPrograms(
    r: LocalRecord,
    active: ActiveLocalOperation,
    taskId: string,
    sessionId: string,
    authorize: () => Promise<void>,
  ) {
    if (!this.io.program)
      throw new LocalAgentError("LOCAL_PROGRAM_UNAVAILABLE");
    const programs = this.io.program(
      {
        actorId: r.actorId,
        epoch: r.epoch,
        tenantId: r.tenant,
        projectId: r.project,
        sessionId,
        approvalSessionId: r.id,
        taskId,
        workspace: r.workspace,
      },
      async () => {
        if (active.abort.signal.aborted || r.operation?.stopped)
          throw new LocalProgramError("LOCAL_PROGRAM_INTERRUPTED", false);
        if (this.grant(r).mode !== "full-access")
          throw new LocalProgramError("LOCAL_PROGRAM_FULL_ACCESS_REQUIRED");
        await authorize();
        if (active.abort.signal.aborted || r.operation?.stopped)
          throw new LocalProgramError("LOCAL_PROGRAM_INTERRUPTED", false);
        if (this.grant(r).mode !== "full-access")
          throw new LocalProgramError("LOCAL_PROGRAM_FULL_ACCESS_REQUIRED");
      },
    );
    active.programs.add(programs);
    return programs;
  }
  private async executeWorkflowChild(
    r: LocalRecord,
    op: Operation,
    active: ActiveLocalOperation,
    child: NativeWorkflowChild,
    runId: string,
    cursor: number,
    signal: AbortSignal,
    authorizeParent: (signal?: AbortSignal) => Promise<void>,
    assertOwner: () => Promise<void>,
    parentOutcome?: NativeWorkflowParentOutcome,
    frozen?: LocalWorkflowRepairFreeze,
  ) {
    const generation = this.generation;
    const fields = child.fields,
      journal = await this.state();
    if (
      !uuid.test(child.task_id) ||
      !uuid.test(fields.local_session_id) ||
      fields.local_session_id === r.id ||
      fields.device_id !== journal.deviceId ||
      fields.workspace_hash !== r.workspaceHash ||
      fields.runtime_version !== this.io.runtime.version ||
      fields.runtime_sha256 !== this.io.runtime.sha256 ||
      op.workflow?.taskId === child.task_id
    )
      throw new LocalAgentError("LOCAL_WORKFLOW_REPLAY_FORBIDDEN");
    await assertOwner();
    await authorizeParent();
    if (signal.aborted) throw new LocalAgentError("LOCAL_WORKFLOW_INTERRUPTED");
    const checkpoint: NonNullable<Operation["workflow"]> = {
      runId,
      cursor,
      taskId: child.task_id,
      fields: { ...fields }, ...(parentOutcome && frozen ? { parentOutcome: structuredClone(parentOutcome), workflowSource: frozen, budget: frozen.budget } : {}),
      phase: "prepared",
    };
    op.workflow = checkpoint;
    await this.persist();
    const taskURL = this.base(r) + "/" + child.task_id;
    let runtime: LocalAgentRuntime | undefined,
      accepted = false,
      admitted = false;
    let browser: LocalBrowserSession | undefined;
    let programs: LocalProgramSession | undefined;
    let heartbeat: ReturnType<typeof setInterval> | undefined,
      heartbeatRun: Promise<unknown> | undefined,
      heartbeatAbort: AbortController | undefined;
    let stoppingHeartbeat = false, childLease: string | undefined;
    let repairTurn: LocalRepairTurnCoordinator | undefined;
    const verifyRun = async () => {
      const response = await this.api(r, this.base(r) + "/" + op.taskId + "/workflow-runs/" + runId, "GET", undefined, undefined, signal);
      await this.live(signal, assertOwner);
      if (!frozen) throw new LocalRepairError("LOCAL_WORKFLOW_REPAIR_SOURCE_INVALID");
      assertWorkflowRepairRun(response?.run, frozen, checkpoint.repair?.workflowSource);
    };
    const stopHeartbeat = async () => {
      stoppingHeartbeat = true;
      if (heartbeat) clearInterval(heartbeat);
      heartbeatAbort?.abort();
      await heartbeatRun;
    };
    const authorize = async (requestedSignal?: AbortSignal) => {
      const checkSignal = requestedSignal ? AbortSignal.any([signal, requestedSignal]) : signal;
      await this.live(checkSignal, assertOwner);
      await this.live(checkSignal, () => authorizeParent(checkSignal));
      if (checkSignal.aborted)
        throw new LocalAgentError("LOCAL_WORKFLOW_INTERRUPTED");
      const live = await this.api(r, taskURL + "/heartbeat", "POST", {}, undefined, checkSignal);
      await this.live(checkSignal, assertOwner);
      if (
        checkSignal.aborted ||
        live.cancel_requested ||
        (checkpoint.phase === "repair_pending" ? live.state !== "repair_pending" || live.status !== "needs_input" : live.state !== "running" || live.status !== "running")
      )
        throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
      if (checkpoint.repair) {
        const saved = checkpoint.repair;
        if (saved.recovered || saved.deadlineAt <= Date.now() || !sameRepairGrant(repairGrant(this.grant(r)), saved.grant))
          throw new LocalRepairError("LOCAL_REPAIR_AUTHORITY_CHANGED");
        const receipt = parseRepairPublic(live.repair, saved, child.task_id);
        if (checkpoint.phase === "repair_pending" && receipt.state !== "waiting") throw new LocalRepairError("LOCAL_REPAIR_AUTHORITY_CHANGED");
        saved.checkpoint = receipt; await verifyRun();
      }
      childLease = live.lease_until;
    };
    const startHeartbeat = () => {
      if (heartbeat) clearInterval(heartbeat);
      heartbeatAbort = new AbortController();
      stoppingHeartbeat = false;
      heartbeat = setInterval(() => {
        if (heartbeatRun || stoppingHeartbeat) return;
        heartbeatRun = this.renewDesktopLease(r, taskURL, generation, AbortSignal.any([signal, heartbeatAbort!.signal]), childLease, checkpoint.phase === "repair_pending")
          .then(async live => {
            childLease = live.lease_until;
            if (checkpoint.repair) {
              checkpoint.repair.checkpoint = parseRepairPublic(live.repair, checkpoint.repair, child.task_id);
              await verifyRun();
            }
          })
          .catch(error => {
            if (stoppingHeartbeat) return;
            r.error = error instanceof LocalAgentError ? error.code : "LOCAL_COMPANY_API_UNAVAILABLE";
            active.abort.abort();
            shutdownChild();
          })
          .finally(() => {
            heartbeatRun = undefined;
          });
      }, 10000);
    };
    const shutdownChild = () => {
      void runtime
        ?.interrupt()
        .catch(() => {})
        .then(() => runtime?.close())
        .catch(() => {});
    };
    const finish = async () => {
      if (!checkpoint.report) return;
      const result = await this.settleWorkflowReport(r, op, generation);
      if (result?.status === "reconciling")
        throw new LocalAgentError("LOCAL_WORKFLOW_RECONCILIATION_REQUIRED");
    };
    try {
      const startup = this.localStartup(
        r, checkpoint, child.task_id, taskURL, { ...fields }, signal,
        assertOwner, authorize, stopHeartbeat, startHeartbeat,
      );
      let started = await startup.admission(hash("workflow-start:" + child.task_id));
      admitted = true;
      await assertOwner();
      if (
        signal.aborted ||
        started.runtime?.pinned_version !== this.io.runtime.version ||
        started.runtime?.windows_x64_sha256 !== this.io.runtime.sha256 ||
        started.inference_path !== "/v1/desktop-inference/v1" ||
        !Array.isArray(started.skills)
      )
        throw new LocalAgentError("LOCAL_RUNTIME_UPDATE_REQUIRED");
      // Native startup shares the original 45-second lease with execution.
      // Keep both the parent and child authorization current before any turn.
      startHeartbeat();
      signal.addEventListener("abort", shutdownChild, { once: true });
      const makeRuntime = (started: WorkflowStartReceipt) => {
      const ownedBrowser = browser = this.io.browser
        ? this.createBrowser(
            r,
            active,
            child.task_id,
            fields.local_session_id,
            authorize,
          )
        : undefined;
      const ownedPrograms = programs =
        r.programToolsVersion === 1
          ? this.createPrograms(
              r,
              active,
              child.task_id,
              fields.local_session_id,
              authorize,
            )
          : undefined;
      const ownedRuntime = this.runtimeFactory(
        {
          executable: this.io.executable,
          version: this.io.runtime.version,
          executableSha256: this.io.runtime.sha256,
          companyOrigin: this.io.companyOrigin,
          baseURL: this.io.companyOrigin + started.inference_path,
          model: started.model,
          effort: started.effort,
        },
        {
          sessionId: fields.local_session_id,
          ...(parentOutcome ? { workflowParentOutcome: parentOutcome } : {}),
          ...(started.repair_protocol === localRepairProtocol ? { repairProtocol: localRepairProtocol, contractSha256: started.startup.contract_sha256 } : {}),
          ...(repairTurn ? { repairContinuation: repairTurn.binding() } : {}),
          nativeOutcomesVersion: nativeOutcomeProtocol, taskId: child.task_id, epoch: r.epoch,
          actorId: r.actorId,
          tenantId: r.tenant,
          projectId: r.project,
          workspace: r.workspace,
          stateRoot: this.io.stateRoot,
          grant: { ...this.grant(r) },
          skills: started.skills,
          companyTools: started.company_tools ?? [],
          ...(ownedBrowser ? { browserToolsVersion: 1 as const } : {}),
          ...(ownedPrograms ? { programToolsVersion: 1 as const } : {}),
        },
        {
          authorize,
          nativeOutcomes: this.outcomePort(r, child.task_id, fields.local_session_id, generation),
          approval: (kind, value) => this.io.approval(kind, value),
          ...(ownedBrowser
            ? {
                browserTool: (
                  call: Parameters<LocalBrowserSession["call"]>[0],
                  inputSignal: AbortSignal,
                ) =>
                  ownedBrowser!.call(call, AbortSignal.any([inputSignal, signal])),
              }
            : {}),
          ...(ownedPrograms
            ? {
                programTool: (
                  call: Parameters<LocalProgramSession["call"]>[0],
                  inputSignal: AbortSignal,
                ) =>
                  ownedPrograms!.call(call, AbortSignal.any([inputSignal, signal])),
              }
            : {}),
          userInput: (request, inputSignal) =>
            this.waitForInput(
              r,
              op,
              request,
              AbortSignal.any([inputSignal, signal]),
              authorize,
            ),
          companyTool: async (call, inputSignal) => {
            await authorize();
            if (call.tool.startsWith("workflow_"))
              throw new LocalCodexError("LOCAL_COMPANY_TOOL_SCOPE_INVALID");
            const response = await this.io.request(taskURL + "/tools", {
              method: "POST",
              tenantId: r.tenant,
              idempotencyKey: hash(child.task_id + ":" + call.callId),
              signal: AbortSignal.any([signal, inputSignal]),
              body: {
                tool: call.tool,
                arguments: call.arguments,
                call_id: call.callId,
                thread_id: call.threadId,
                turn_id: call.turnId,
                startup_fencing_token: started.startup.fencing_token,
              },
            });
            await assertOwner();
            if (
              response.status === 400 &&
              response.body?.error?.code === "VALIDATION_ERROR"
            )
              throw new LocalCodexError("LOCAL_COMPANY_TOOL_INPUT_INVALID");
            if (
              signal.aborted ||
              inputSignal.aborted ||
              response.status !== 200 ||
              !("output" in (response.body ?? {}))
            )
              throw new LocalCodexError("LOCAL_COMPANY_TOOL_OUTCOME_UNKNOWN");
            return response.body.output;
          },
          event: async (kind, value) => {
            if (active.abort.signal.aborted) return;
            r.events.push({
              kind,
              value: {
                ...value,
                workflow_run_id: runId,
                workflow_cursor: cursor,
                workflow_task_id: child.task_id,
                workmate_task_id: child.task_id,
              },
            });
            if (r.events.length > 500) r.events.shift();
            this.io.changed();
          },
        },
      );
      runtime = ownedRuntime;
      active.children.add(ownedRuntime);
      return {
        runtime: ownedRuntime,
        closeResources: async () => {
          active.children.delete(ownedRuntime);
          await ownedBrowser?.close();
          if (ownedBrowser) active.browsers.delete(ownedBrowser);
          await ownedPrograms?.close();
          if (ownedPrograms) active.programs.delete(ownedPrograms);
        },
      };
      };
      const native = await startup.start(started, makeRuntime);
      runtime = native.runtime;
      started = native.receipt;
      if (signal.aborted)
        throw new LocalAgentError("LOCAL_WORKFLOW_INTERRUPTED");
      await authorize();
      checkpoint.phase = "native_running";
      await this.persist();
      accepted = true;
      await startup.admitTurn();
      let result = await runtime.turn(
        started.role_instructions +
          "\n\nCustomer workflow step:\n" +
          started.prompt,
        signal,
      );
      const recordResult = (turn: LocalTurnResult) => {
        checkpoint.report = { status: turn.status, output: turn.text.slice(0, 100000), thread_id: turn.threadId, turn_id: turn.turnId,
          ...(turn.status !== "completed" ? { error_code: turn.errorCode ?? "LOCAL_NATIVE_OUTCOME_PENDING" } : {}) };
        if (turn.outcomeCoverage === "session-only" || this.requireDurableResults && turn.outcomeCoverage !== "durable") {
          checkpoint.report.status = "unknown"; checkpoint.report.error_code = "LOCAL_NATIVE_COVERAGE_UNCONFIRMED"; r.uncertain = true;
        }
        this.gateNativeReport(r, checkpoint.report, child.task_id);
      };
      await stopHeartbeat();
      await runtime.close();
      await native.closeResources();
      recordResult(result);
      const candidate = !checkpoint.repair && parentOutcome && frozen && localWorkflowRepairCandidate({ protocol: started.repair_protocol, taskId: child.task_id,
        sessionId: fields.local_session_id, contractSha256: checkpoint.startup!.contractSha256, owner: this.outcomeOwner(r),
        grant: this.grant(r), ledger: this.outcomeLedger(r), result, parentOutcome, rootTaskId: op.taskId!, startupAttempt: checkpoint.startup!.attempt,
        startupRecoveryReady: checkpoint.startup!.recovery?.state === "ready",
        ordinary: !r.team && !r.teamMember && !r.geo && !r.handoff && !r.specialist && !op.localHandoff && !op.deliveryRevision && !op.solution && !op.geo && !op.dispatchId,
        stopped: !!op.stopped || signal.aborted || !!r.uncertain, budget: frozen.budget, deadlineAt: checkpoint.startup!.deadlineAt });
      if (candidate && parentOutcome && frozen) {
        const saved: LocalRepairJournal = { ...candidate, ...newRepairKeys(), protocol: localRepairProtocol, sourceStartupAttempt: checkpoint.startup!.attempt,
          sourceFencingToken: started.startup.fencing_token, contractSha256: checkpoint.startup!.contractSha256,
          contractSnapshot: repairContractSnapshot(started), deadlineAt: checkpoint.startup!.deadlineAt, originalBudget: frozen.budget };
        assertWorkflowRepairJournal(saved, child.task_id, fields.local_session_id, this.outcomeOwner(r), this.outcomeLedger(r), parentOutcome, frozen, checkpoint.startup);
        checkpoint.repair = saved; checkpoint.phase = "repair_suspending"; await this.persist();
        const repairActive = async () => {
          await this.live(signal, assertOwner); await authorizeParent(signal);
          if (r.operation !== op || op.workflow !== checkpoint || op.phase !== "native_running" || op.stopped || saved.recovered
            || saved.deadlineAt <= Date.now() || !sameRepairGrant(repairGrant(this.grant(r)), saved.grant)
            || !nativeWorkflowRepairPending(this.outcomeLedger(r), parentOutcome)) throw new LocalRepairError("LOCAL_REPAIR_AUTHORITY_CHANGED");
          await verifyRun();
        };
        await repairActive();
        if (hash(JSON.stringify(this.outcomeLedger(r))) !== saved.seal.ledgerSha256) throw new LocalRepairError("LOCAL_REPAIR_AUTHORITY_CHANGED");
        let receipt: unknown;
        try {
          receipt = await this.api(r, taskURL + "/repair-checkpoint", "POST", { protocol: localRepairProtocol, ...fields,
            startup_fencing_token: saved.sourceFencingToken, contract_sha256: saved.contractSha256, thread_id: saved.seal.threadId,
            turn_id: saved.seal.turnId, native_status: "completed", ledger_sha256: saved.seal.ledgerSha256, grant: saved.grant, failures: saved.failures }, saved.checkpointKey, signal);
        } catch {
          await repairActive();
          receipt = await this.api(r, taskURL + "/repair", "GET", undefined, undefined, signal);
        }
        await repairActive();
        const envelope = receipt as { repair?: unknown };
        const repair = parseRepairPublic(envelope?.repair ?? receipt, saved, child.task_id, frozen);
        if (repair.state !== "waiting" || !repair.workflow_source || BigInt(repair.remaining_budget_micros) <= 0n) throw new LocalRepairError("LOCAL_REPAIR_CHECKPOINT_UNCONFIRMED");
        saved.checkpoint = repair; saved.workflowSource = repair.workflow_source;
        checkpoint.phase = "repair_pending"; await this.persist();
        startHeartbeat();
        const answers = await this.waitForInput(r, op, workflowCorrectionRequest(saved, frozen), signal, async () => {
          await repairActive(); await authorize();
          if (hash(JSON.stringify(this.outcomeLedger(r))) !== saved.seal.ledgerSha256) throw new LocalRepairError("LOCAL_REPAIR_AUTHORITY_CHANGED");
        });
        await repairActive(); await authorize();
        await stopHeartbeat();
        saved.correction = workflowCorrection(answers); saved.admissionRequested = true; checkpoint.phase = "repair_starting";
        await this.persist(); await repairActive();
        repairTurn = new LocalRepairTurnCoordinator({ saved, taskId: child.task_id, fields: { ...fields }, persist: () => this.persist(), active: repairActive,
          request: (suffix, body, key) => this.live(signal, () => this.io.request(taskURL + suffix, { method: "POST", tenantId: r.tenant, body, idempotencyKey: key, signal })) });
        let continuation: WorkflowStartReceipt;
        try {
          continuation = repairTurn.accept(await this.api(r, taskURL + "/repair-continuation", "POST", { protocol: localRepairProtocol, ...fields,
            checkpoint_id: saved.checkpoint!.id, expected_revision: saved.checkpoint!.revision, correction: saved.correction, grant: saved.grant }, saved.admitKey, signal)) as WorkflowStartReceipt;
        } catch {
          await this.api(r, taskURL + "/repair", "GET", undefined, undefined, signal).catch(() => {});
          throw new LocalRepairError("LOCAL_REPAIR_ADMISSION_UNCONFIRMED");
        }
        await this.persist();
        const corrected = await repairTurn.start(continuation, () => makeRuntime(continuation));
        runtime = corrected.runtime; started = continuation; startHeartbeat();
        await repairTurn.admitTurn();
        result = await runtime.turn(repairPrompt(saved.correction, saved), signal);
        await stopHeartbeat(); await runtime.close(); await corrected.closeResources();
        recordResult(result);
      }
      checkpoint.phase = "settling"; await this.persist();
      await finish();
    } catch (error) {
      await stopHeartbeat();
      if (checkpoint.repair && admitted) {
        checkpoint.report = { status: "unknown", output: checkpoint.report?.output ?? "",
          thread_id: checkpoint.report?.thread_id ?? checkpoint.repair.seal.threadId,
          turn_id: checkpoint.report?.turn_id ?? checkpoint.repair.seal.turnId, error_code: "LOCAL_REPAIR_RECONCILIATION_REQUIRED" };
        checkpoint.phase = "settling"; r.uncertain = true; await this.persist();
        await runtime?.close().catch(() => {}); await finish().catch(() => {});
      } else if (admitted && !checkpoint.report) {
        checkpoint.report = {
          status: accepted ? "unknown" : "failed",
          output: "",
          thread_id: "unknown",
          turn_id: "unknown",
        };
        checkpoint.phase = "settling";
        await this.persist();
        await runtime?.close().catch(() => {});
        await finish().catch(() => {});
      }
      throw error;
    } finally {
      await stopHeartbeat();
      signal.removeEventListener("abort", shutdownChild);
      await runtime?.close();
      if (runtime) active.children.delete(runtime);
      await browser?.close();
      if (browser) active.browsers.delete(browser);
      await programs?.close();
      if (programs) active.programs.delete(programs);
    }
  }
  /** Review selects an actual folder and obtains native permission, but reserves
   * no money. The exact reviewed graph is journaled before admission. */
  async prepareTeam(input: LocalAgentScope & { group: string; plan: unknown; mode: LocalPermissionMode }) {
    if (!input || !uuid.test(input.group) || !modes.has(input.mode) || !input.plan ||
      typeof input.plan !== "object" || Array.isArray(input.plan) || JSON.stringify(input.plan).length > 100000)
      throw new LocalAgentError("LOCAL_REQUEST_INVALID");
    const view = await this.create(input, "assistant");
    if (!view) return null;
    const permitted = await this.permission(view.id, input.mode);
    if (!permitted.permission) return null;
    const r = await this.record(view.id), journal = await this.state();
    this.grant(r);
    const binding = { device_id: journal.deviceId, local_session_id: r.id, workspace_hash: r.workspaceHash,
      runtime_version: this.io.runtime.version, runtime_sha256: this.io.runtime.sha256 };
    const review = parseTeamReview(await this.api(r, `/v1/agent-groups/${input.group}/native/preflight`, "POST",
      { plan: input.plan, binding }, randomUUID()));
    await this.record(r.id); this.grant(r);
    r.team = { group: input.group, review, binding, createKey: randomUUID(), phase: "review" };
    r.specialist = { id: review.definition.coordinator.agent_id, version: review.definition.coordinator.agent_version,
      name: review.definition.coordinator.member_name };
    await this.persist();
    return { ...review, local_session_id: r.id, workspace: r.workspace, permission: r.grant!.mode };
  }
  private teamURL(r: LocalRecord) {
    if (!r.team) throw new LocalAgentError("LOCAL_TEAM_NOT_FOUND");
    return `/v1/agent-groups/${r.team.group}/native/runs`;
  }
  private async admitTeam(r: LocalRecord) {
    const t = r.team!;
    if (t.run) return;
    t.phase = "accepting";
    await this.persist();
    const receipt = await this.api(r, this.teamURL(r), "POST", {
      preflight_id: t.review.id, expected_version: t.review.version, definition_hash: t.review.definition_hash,
      approved_budget_micros: t.review.approved_budget_micros, confirm: true, binding: t.binding,
    }, t.createKey);
    // Even a late result after local cancellation must retain its original id.
    t.run = parseTeamRun(receipt.run, t);
    await this.persist();
  }
  async startTeam(id: string, reviewId: string) {
    const r = await this.record(id), t = r.team;
    if (!t || t.review.id !== reviewId || t.cancelled || this.teamAdmissions.has(id) || this.teamRuns.has(id))
      throw new LocalAgentError("LOCAL_TEAM_REVIEW_CHANGED");
    this.grant(r); this.teamAdmissions.add(id);
    try {
      await this.admitTeam(r);
      await this.record(id); this.grant(r);
      if (t.cancelled || this.closed) throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
      this.launchTeam(r);
      return { run: t.run, local_session_id: r.id };
    } finally { this.teamAdmissions.delete(id); this.io.changed(); }
  }
  async resumeTeam(id: string) {
    const r = await this.record(id), t = r.team;
    if (!t || t.cancelled || t.phase === "review" || this.teamRuns.has(id) || this.teamAdmissions.has(id))
      throw new LocalAgentError("LOCAL_TEAM_RESUME_REQUIRED");
    this.grant(r);
    return this.startTeam(id, t.review.id);
  }
  async listTeams(scope: LocalAgentScope) {
    const listed = await this.list(scope);
    return listed.sessions.filter(s => s.team && !s.team.stepKey);
  }
  async cancelTeamRun(input: LocalAgentScope & { group: string; run: string; expectedRevision: number; requestId: string }) {
    if (![input.tenant,input.project,input.group,input.run,input.requestId].every(v => uuid.test(v)) ||
      !Number.isSafeInteger(input.expectedRevision) || input.expectedRevision < 1) throw new LocalAgentError("LOCAL_REQUEST_INVALID");
    const actor = await this.identity(), journal = await this.state();
    const root = journal.sessions.find(r => r.actorId === actor.actorId && r.epoch === actor.epoch &&
      r.tenant === input.tenant && r.project === input.project && r.team?.group === input.group && r.team.run?.id === input.run);
    if (root) { await this.cancelTeam(root.id); return { run: root.team!.run }; }
    const g = await this.io.request(`/v1/agent-groups/${input.group}`, { tenantId: input.tenant });
    if (g.status !== 200 || g.body.project_id !== input.project) throw new LocalAgentError("LOCAL_TEAM_NOT_FOUND");
    const result = await this.io.request(`/v1/agent-groups/${input.group}/native/runs/${input.run}/cancel`, {
      tenantId: input.tenant, method: "POST", body: { expected_revision: input.expectedRevision }, idempotencyKey: input.requestId,
    });
    if (result.status !== 200) throw new LocalAgentError(result.body?.error?.code ?? "LOCAL_COMPANY_API_UNAVAILABLE");
    const current = await this.identity();
    if (current.actorId !== actor.actorId || current.epoch !== actor.epoch) throw new LocalAgentError("LOCAL_ACCOUNT_CHANGED");
    return result.body;
  }
  private teamRecords(root: LocalRecord) {
    return this.journal!.sessions.filter(r => r.actorId === root.actorId && r.epoch === root.epoch &&
      (r.id === root.id || r.teamMember?.rootId === root.id));
  }
  private async assertTeam(root: LocalRecord, signal: AbortSignal, generation: number) {
    if (this.closed || signal.aborted || root.team?.cancelled) throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
    await this.live(signal, () => this.assertReceiptOwner(root, generation));
    this.grant(root);
    const resolved = await realpath(root.workspace);
    if (resolved !== root.workspace || hash(process.platform === "win32" ? resolved.toLowerCase() : resolved) !== root.workspaceHash)
      throw new LocalAgentError("LOCAL_WORKSPACE_CHANGED");
    if (this.closed || signal.aborted || root.team?.cancelled) throw new LocalAgentError("LOCAL_EXECUTION_CANCELLED");
  }
  private async teamRecord(root: LocalRecord, a: LocalTeamAssignment) {
    const t = root.team!, journal = await this.state();
    let r = journal.sessions.find(row => row.id === a.fields.local_session_id);
    if (r) {
      if (r.actorId !== root.actorId || r.epoch !== root.epoch || r.tenant !== root.tenant || r.project !== root.project ||
        r.workspace !== root.workspace || r.workspaceHash !== root.workspaceHash ||
        (a.step_key === "coordinator" ? r !== root : r.teamMember?.rootId !== root.id || r.teamMember.runId !== t.run!.id || r.teamMember.stepKey !== a.step_key))
        throw new LocalAgentError("LOCAL_TEAM_CONTRACT_INVALID");
      if (r.operation && (r.operation.taskId !== a.task_id || r.operation.prompt !== a.prompt || r.operation.budget !== a.budget_micros))
        throw new LocalAgentError("LOCAL_TEAM_CONTRACT_INVALID");
      if (r.operation?.teamRepair) this.assertTeamRepairRecord(r, r.operation);
      if (a.state === "repair_pending") {
        if (!r.operation?.repair || !["repair_pending", "repair_starting", "native_running", "settling"].includes(r.operation.phase)) throw new LocalAgentError("LOCAL_TEAM_JOURNAL_REQUIRED");
        this.assertRepairTeamLocal(r, r.operation);
      }
      if (r.operation || r.lastTask?.task_id === a.task_id) return r;
    }
    // A running company task without its durable native journal is unknown.
    if (a.state !== "prepared" || a.status !== "queued") throw new LocalAgentError("LOCAL_TEAM_JOURNAL_REQUIRED");
    if (!r) {
      r = { tenant: root.tenant, project: root.project, id: a.fields.local_session_id, actorId: root.actorId, epoch: root.epoch,
        workspace: root.workspace, workspaceHash: root.workspaceHash, role: a.role_key, revoked: false,
        specialist: { id: a.agent_id, version: a.agent_version, name: t.review.definition.nodes.find(n => n.key === a.step_key)!.member_name },
        grant: { ...this.grant(root) }, teamMember: { rootId: root.id, runId: t.run!.id, stepKey: a.step_key },
        companyToolsVersion: 1, browserToolsVersion: root.browserToolsVersion, programToolsVersion: root.programToolsVersion,
        messages: [], events: [] };
      r.nativeOutcomesVersion = nativeOutcomeProtocol; r.nativeOutcomes = newNativeOutcomeLedger(this.outcomeOwner(r));
      journal.sessions.push(r);
    }
    r.operation = { createKey: randomUUID(), startKey: randomUUID(), finishKey: randomUUID(), cancelKey: randomUUID(),
      taskId: a.task_id, prompt: a.prompt, budget: a.budget_micros, phase: "starting",
      teamRepair: freezeTeamRepair(t, a, root.id, repairGrant(this.grant(r))) };
    r.lastTask = { task_id: a.task_id, state: "prepared", status: "queued", execution_location: "desktop", budget_micros: a.budget_micros };
    r.messages.push({ role: "user", text: a.prompt }); r.error = undefined;
    await this.persist();
    return r;
  }
  private launchTeam(root: LocalRecord) {
    if (this.closed || this.teamRuns.has(root.id)) throw new LocalAgentError("LOCAL_TEAM_ALREADY_RUNNING");
    const abort = new AbortController(), entry = { abort, done: Promise.resolve() };
    this.teamRuns.set(root.id, entry);
    entry.done = this.executeTeam(root, abort.signal).catch(async error => {
      root.team!.phase = "interrupted";
      root.team!.error = error instanceof LocalAgentError ? error.code : "LOCAL_TEAM_INTERRUPTED";
      await this.persist();
    }).finally(() => { if (this.teamRuns.get(root.id) === entry) this.teamRuns.delete(root.id); this.io.changed(); });
    // Persist failures remain visible through the original call/write tail;
    // background completion must never become an unhandled rejection.
    void entry.done.catch(() => {});
  }
  private async executeTeam(root: LocalRecord, signal: AbortSignal) {
    const t = root.team!, generation = this.generation, jobs = new Map<string, Promise<void>>();
    let memberError: unknown;
    t.phase = "running"; t.error = undefined; await this.persist();
    const start = (r: LocalRecord) => {
      const op = r.operation;
      if (!op || !["starting", "settling"].includes(op.phase) || jobs.has(r.id) || this.busy.has(r.id)) return;
      const p = this.execute(r).then(() => {
        if (r.operation && !(r.operation.repair && r.operation.teamRepair && ["repair_pending", "repair_starting"].includes(r.operation.phase)))
          memberError ??= new LocalAgentError("LOCAL_TEAM_RECEIPT_PENDING");
      }).catch(e => { memberError ??= e; }).finally(() => { jobs.delete(r.id); });
      jobs.set(r.id, p);
    };
    try {
      // Recovered accepted turns are converted to saved unknown receipts by
      // state(). Synchronize those receipts before asking for new assignments.
      for (const r of this.teamRecords(root)) if (r.operation?.phase === "settling") start(r);
      await Promise.all(jobs.values());
      if (memberError) throw memberError;
      while (true) {
        if (memberError) throw memberError;
        await this.assertTeam(root, signal, generation);
        if (memberError) throw memberError;
        let receipt = await this.api(root, this.teamURL(root) + "/" + t.run!.id, "GET", undefined, undefined, signal);
        await this.assertTeam(root, signal, generation);
        if (Number.isSafeInteger(receipt.run?.revision) && receipt.run.revision < t.run!.revision) {
          receipt = await this.api(root, this.teamURL(root) + "/" + t.run!.id, "GET", undefined, undefined, signal);
          await this.assertTeam(root, signal, generation);
        }
        if (memberError) throw memberError;
        t.run = parseTeamRun(receipt.run, t);
        if (localTeamTerminal.has(t.run.state)) {
          t.phase = "finished"; t.error = undefined; await this.persist(); return;
        }
        try {
          receipt = await this.api(root, this.teamURL(root) + "/" + t.run.id + "/advance", "POST",
            { expected_revision: t.run.revision, binding: t.binding }, randomUUID(), signal);
        } catch (error) {
          if (error instanceof LocalAgentError && error.code === "NATIVE_TEAM_REVISION_CHANGED") continue;
          throw error;
        }
        await this.assertTeam(root, signal, generation);
        // An overlapping repair preflight may already have observed a newer revision.
        // Discard this older assignment response and obtain a fresh complete run.
        if (Number.isSafeInteger(receipt.run?.revision) && receipt.run.revision < t.run!.revision) continue;
        t.run = parseTeamRun(receipt.run, t); await this.persist();
        if (memberError) throw memberError;
        if (localTeamTerminal.has(t.run.state)) continue;
        const assigned = parseTeamAssignments(receipt.assignments ?? [], t, a => {
          const r = this.teamRecords(root).find(r => r.id === a.fields.local_session_id);
          if (!r?.operation?.repair || !r.operation.teamRepair || !["repair_pending", "repair_starting", "native_running", "settling"].includes(r.operation.phase)
            || r.operation.taskId !== a.task_id || r.operation.prompt !== a.prompt || r.operation.budget !== a.budget_micros) return false;
          this.assertRepairTeamLocal(r, r.operation); return true;
        });
        // Prepare the whole already-approved batch before starting any member.
        // Otherwise a fast first member can lose its terminal receipt while an
        // approved sibling is still being journaled, prematurely interrupting
        // the graph before that sibling has even reached its original turn.
        const ready: LocalRecord[] = [];
        for (const a of assigned) {
          if (memberError) throw memberError;
          await this.assertTeam(root, signal, generation);
          if (memberError) throw memberError;
          const r = await this.teamRecord(root, a);
          await this.assertTeam(root, signal, generation);
          if (memberError) throw memberError;
          if (r.uncertain) throw new LocalAgentError("LOCAL_EXECUTION_RECONCILIATION_REQUIRED");
          ready.push(r);
        }
        await this.assertTeam(root, signal, generation);
        if (memberError) throw memberError;
        for (const r of ready) start(r);
        if (memberError) throw memberError;
        await new Promise<void>((resolve, reject) => {
          const done = () => { clearTimeout(timer); signal.removeEventListener("abort", cancelled); resolve(); };
          const cancelled = () => { clearTimeout(timer); signal.removeEventListener("abort", cancelled); reject(new LocalAgentError("LOCAL_EXECUTION_CANCELLED")); };
          const timer = setTimeout(done, 700); signal.addEventListener("abort", cancelled, { once: true });
          if (signal.aborted) cancelled();
        });
      }
    } finally {
      // A terminal team or interrupted dispatcher cannot leave member tools
      // running while the owner is no longer supervising this graph.
      for (const r of this.teamRecords(root)) {
        if (r.operation?.repair) r.operation.stopped = true;
        await this.stopRepairLease(r.id);
        const active = this.running.get(r.id);
        active?.abort.abort();
        void active?.runtime?.interrupt().catch(() => {});
      }
      await Promise.allSettled(jobs.values());
    }
  }
  async cancelTeam(id: string) {
    const requested = await this.withdrawalRecord(id);
    const root = requested.teamMember ? await this.withdrawalRecord(requested.teamMember.rootId) : requested;
    const t = root.team;
    if (!t) throw new LocalAgentError("LOCAL_TEAM_NOT_FOUND");
    t.cancelled = true; this.teamRuns.get(root.id)?.abort.abort();
    // Withdrawal is immediate and does not depend on credentials or transport.
    for (const r of this.teamRecords(root)) {
      if (r.operation?.repair) r.operation.stopped = true;
      this.running.get(r.id)?.abort.abort();
    }
    const stopped = Promise.allSettled(this.teamRecords(root).map(r => this.stopSingle(r.id)));
    await this.persist();
    try {
      if (!t.run && t.phase !== "review") await this.admitTeam(root);
      if (t.run) {
        const current = await this.api(root, this.teamURL(root) + "/" + t.run.id);
        t.run = parseTeamRun(current.run, t);
        if (!localTeamTerminal.has(t.run.state)) {
          if (t.cancelRevision !== t.run.revision) { t.cancelKey = randomUUID(); t.cancelRevision = t.run.revision; }
          await this.persist();
          const result = await this.api(root, this.teamURL(root) + "/" + t.run.id + "/cancel", "POST",
            { expected_revision: t.cancelRevision }, t.cancelKey);
          t.run = parseTeamRun(result.run, t);
        }
      }
      t.phase = "finished"; t.error = undefined;
    } catch { t.phase = "interrupted"; t.error = "LOCAL_STOPPED_COMPANY_RECEIPT_PENDING"; }
    await stopped; await this.persist(); return this.view(root);
  }
  async stop(id: string) {
    const r = await this.withdrawalRecord(id);
    return r.team || r.teamMember ? this.cancelTeam(id) : this.stopSingle(id);
  }
  private async stopSingle(id: string) {
    const r = await this.withdrawalRecord(id),
      active = this.running.get(id),
      op = r.operation;
    if (op) op.stopped = true;
    await this.stopRepairLease(id);
    active?.abort.abort();
    // Interrupt immediately, independently of the company's network health.
    const localStop = (async () => {
      await Promise.all([
        active?.runtime?.interrupt().catch(() => {}),
        ...[...(active?.children ?? [])].map((child) =>
          child.interrupt().catch(() => {}),
        ),
      ]);
      if (active) {
        let timer: ReturnType<typeof setTimeout> | undefined;
        try {
          await Promise.race([
            active.done,
            new Promise<void>((resolve) => {
              timer = setTimeout(resolve, 3500);
            }),
          ]);
        } finally {
          if (timer) clearTimeout(timer);
        }
        if (this.running.get(id) === active)
          await Promise.all([
            active.runtime?.close(),
            ...[...active.children].map((child) => child.close()),
          ]);
      }
    })();
    let remoteError: unknown, cancelled: any;
    try {
      await this.persist();
      if (op?.taskId)
        await this.api(
          r,
          this.base(r) + "/" + op.taskId + "/cancel",
          "POST",
          {},
          op.cancelKey,
        )
          .then((value) => {
            cancelled = value;
          })
          .catch((e) => {
            remoteError = e;
          });
    } finally {
      await localStop;
    }
    if (
      !active &&
      !remoteError &&
      r.operation === op &&
      op?.phase === "accepting" &&
      !op.taskId
    ) {
      // Recover only the original idempotent creation, then cancel it. A lost
      // create response must not require a renewed OS grant to release money.
      await this.execute(r);
    }
    if (
      !active &&
      !remoteError &&
      cancelled &&
      r.operation === op &&
      op &&
      ["accepting", "starting", "repair_pending", "repair_suspending", "repair_starting"].includes(op.phase)
    ) {
      r.lastTask = cancelled;
      if (["finished", "reconciling"].includes(cancelled.state)) {
        r.uncertain ||= cancelled.state === "reconciling";
        this.dispatchFinished(r, op);
        r.operation = undefined;
        await this.persist();
      } else {
        op.report = {
          status: "failed",
          output: "",
          thread_id: "unknown",
          turn_id: "unknown",
        };
        op.phase = "settling";
        await this.persist();
        // Receipt synchronization only; execute skips all native startup in
        // the settling phase, even if the local grant has since been revoked.
        await this.execute(r);
      }
    }
    if (remoteError) {
      r.error = "LOCAL_STOPPED_COMPANY_RECEIPT_PENDING";
      await this.persist();
    }
    return this.view(await this.withdrawalRecord(id));
  }
  async revoke(id: string) {
    const requested = await this.withdrawalRecord(id);
    const r = requested.teamMember ? await this.withdrawalRecord(requested.teamMember.rootId) : requested;
    if (r.team) {
      this.teamRuns.get(r.id)?.abort.abort();
      for (const member of this.teamRecords(r)) {
        member.revoked = true;
        const active = this.running.get(member.id); active?.abort.abort();
        void active?.runtime?.revoke().catch(() => {});
      }
      await this.persist();
      return this.cancelTeam(r.id);
    }
    r.revoked = true;
    if (r.operation?.repair) return this.stopSingle(id);
    const active = this.running.get(id);
    active?.abort.abort();
    await Promise.all([
      this.persist(),
      active?.runtime?.revoke(),
      ...[...(active?.children ?? [])].map((child) => child.revoke()),
    ]);
    return this.view(await this.withdrawalRecord(id));
  }
  async invalidate() {
    // Fence an explicit correction synchronously, before any timer cleanup await.
    for (const r of this.journal?.sessions ?? []) if (r.operation?.repair) { r.operation.stopped = true; r.revoked = true; }
    const pending = [...this.repairLeases.keys()];
    for (const id of pending) await this.stopRepairLease(id);
    for (const r of this.journal?.sessions ?? []) if (r.operation?.repair && !this.running.has(r.id)) await this.stopSingle(r.id).catch(() => {});
    ++this.generation;
    for (const entry of this.teamRuns.values()) entry.abort.abort();
    const journal = await this.state();
    for (const r of journal.sessions) r.revoked = true;
    const active = [...this.running.values()];
    for (const item of active) item.abort.abort();
    await Promise.all(
      active.flatMap((item) => [
        item.runtime?.revoke(),
        ...[...item.children].map((child) => child.revoke()),
      ]),
    );
    await this.persist();
  }
  async updateCheckpoint() {
    const state = await this.state();
    await this.writeTail;
    return { safe: !this.busy.size && !this.running.size && !this.permissions.size && !this.inputs.size
      && !this.teamRuns.size && !this.teamAdmissions.size
      && state.sessions.every(r => !r.operation && !r.uncertain && (!r.team ||
        r.team.phase === "review" || r.team.phase === "finished")) };
  }
  async drainWithdrawn() {
    await Promise.allSettled([...this.running.values()].map(item => item.done));
    await Promise.allSettled([...this.teamRuns.values()].map(item => item.done));
    await this.writeTail;
  }
  async close() {
    // No pending correction may enter between shutdown and asynchronous cleanup.
    for (const r of this.journal?.sessions ?? []) if (r.operation?.repair) r.operation.stopped = true;
    for (const id of [...this.repairLeases.keys()]) await this.stopRepairLease(id);
    for (const r of this.journal?.sessions ?? []) if (r.operation?.repair && !this.running.has(r.id)) await this.stopSingle(r.id).catch(() => {});
    this.closed = true;
    for (const entry of this.teamRuns.values()) entry.abort.abort();
    for (const item of this.running.values()) item.abort.abort();
    this.inputs.clear();
    await Promise.all(
      [...this.running.values()].flatMap((item) => [
        item.runtime?.close(),
        ...[...item.children].map((child) => child.close()),
      ]),
    );
    await this.writeTail;
  }
}
