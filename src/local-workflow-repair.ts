import type { LocalInputAnswers, LocalInputRequest } from "./local-input.js";
import type { LocalStartupJournal } from "./local-startup.js";
import type { LocalRepairCandidateInput, LocalRepairJournal, LocalWorkflowRepairExpected, LocalWorkflowRepairSource } from "./local-repair-continuation.js";
import { LocalRepairError, assertRepairJournal, projectLocalRepairCandidate } from "./local-repair-continuation.js";
import { nativeHash, nativeWorkflowRepairPending, type NativeOutcomeLedger, type NativeOutcomeOwner, type NativeWorkflowParentOutcome } from "./native-tool-outcomes.js";

export interface LocalWorkflowRepairFreeze extends LocalWorkflowRepairExpected { version: number; child_task_id: string; role_key: string; budget: number }
function canonical(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  const row = value as Record<string, unknown>;
  return "{" + Object.keys(row).sort().map(k => JSON.stringify(k) + ":" + canonical(row[k])).join(",") + "}";
}
export function workflowRepairFreeze(raw: unknown, rootTaskId: string, childTaskId: string, roleKey: string, budget: number): LocalWorkflowRepairFreeze {
  const run = raw as Record<string, unknown>;
  const definition = run?.definition as { steps?: { kind: string; role_key?: string; budget_micros?: number }[] };
  const cursor = run?.cursor;
  const step = typeof cursor === "number" ? definition?.steps?.[cursor] : undefined;
  if (!run || !Number.isSafeInteger(cursor) || (cursor as number) < 0 || !Number.isSafeInteger(run.revision) || (run.revision as number) < 1
    || !Number.isSafeInteger(run.version) || (run.version as number) < 1 || typeof run.id !== "string"
    || run.state !== "running" || run.authorized !== true || run.execution_location !== "desktop" || run.active_task !== childTaskId
    || step?.kind !== "codex" || step.role_key !== roleKey || step.budget_micros !== budget || !Number.isSafeInteger(budget) || budget < 10000
    || run.input_hash !== undefined && run.input_hash !== null && (typeof run.input_hash !== "string" || !/^[a-f0-9]{64}$/.test(run.input_hash)))
    throw new LocalRepairError("LOCAL_WORKFLOW_REPAIR_SOURCE_INVALID");
  return { run_id: run.id, root_task_id: rootTaskId, cursor: cursor as number, run_revision: run.revision as number, version: run.version as number,
    definition_sha256: nativeHash(canonical(run.definition)), input_hash: typeof run.input_hash === "string" ? run.input_hash : null,
    child_task_id: childTaskId, role_key: roleKey, budget };
}
export function assertWorkflowRepairRun(raw: unknown, frozen: LocalWorkflowRepairFreeze, source?: LocalWorkflowRepairSource): void {
  const current = workflowRepairFreeze(raw, frozen.root_task_id, frozen.child_task_id, frozen.role_key, frozen.budget);
  if (Object.keys(frozen).some(k => current[k as keyof LocalWorkflowRepairFreeze] !== frozen[k as keyof LocalWorkflowRepairFreeze])
    || source && (source.run_id !== frozen.run_id || source.root_task_id !== frozen.root_task_id || source.cursor !== frozen.cursor
      || source.run_revision !== frozen.run_revision || source.definition_sha256 !== frozen.definition_sha256 || source.input_hash !== frozen.input_hash))
    throw new LocalRepairError("LOCAL_WORKFLOW_REPAIR_AUTHORITY_CHANGED");
}
/** This is a separate child admission path; it never claims standalone authority. */
export function localWorkflowRepairCandidate(input: LocalRepairCandidateInput & { parentOutcome: NativeWorkflowParentOutcome; rootTaskId: string;
  startupAttempt: number; startupRecoveryReady?: boolean; ordinary: boolean; budget: number; deadlineAt: number }) {
  const parent = input.parentOutcome;
  if (!input.ordinary || (input.startupAttempt !== 1 && (input.startupAttempt !== 2 || input.startupRecoveryReady !== true))
    || !Number.isSafeInteger(input.budget) || input.budget < 10000
    || !Number.isSafeInteger(input.deadlineAt) || input.deadlineAt <= Date.now() || !parent
    || parent.binding.taskId !== input.rootTaskId || parent.binding.sessionId !== input.owner.rootSessionId
    || input.sessionId === input.owner.rootSessionId || parent.binding.grantId !== input.grant.id
    || parent.binding.grantRevision !== input.grant.revision || parent.binding.permissionMode !== input.grant.mode) return null;
  return projectLocalRepairCandidate(input, parent);
}
export function assertWorkflowRepairJournal(saved: LocalRepairJournal, taskId: string, sessionId: string, owner: NativeOutcomeOwner,
  ledger: NativeOutcomeLedger, parent: NativeWorkflowParentOutcome, frozen: LocalWorkflowRepairFreeze, startup?: LocalStartupJournal): void {
  assertRepairJournal(saved, taskId, owner, ledger, { sessionId, parentOutcome: parent });
  // Startup recovery is trusted main-process evidence, independent of repair restart recovery.
  if (startup && startup.attempt !== saved.sourceStartupAttempt) throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
  if (saved.sourceStartupAttempt === 2) {
    const recovery = startup?.recovery, body = recovery?.body;
    const requestKey = /^[A-Za-z0-9_:-]{16,128}$/;
    const fence = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
    if (!startup || startup.attempt !== 2 || startup.launchAttempt !== 2 || !requestKey.test(startup.turnKey ?? "")
      || recovery?.state !== "ready" || !requestKey.test(recovery.key) || !body || Array.isArray(body)
      || body.expected_attempt !== 1 || !["initialize","thread/start","thread/resume"].includes(String(body.stage))
      || body.local_session_id !== sessionId || body.contract_sha256 !== saved.contractSha256
      || typeof body.startup_fencing_token !== "string" || !fence.test(body.startup_fencing_token) || body.startup_fencing_token === saved.sourceFencingToken
      || startup.fencingToken !== saved.sourceFencingToken || startup.contractSha256 !== saved.contractSha256
      || startup.deadlineAt !== saved.deadlineAt) throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
  }
  if (saved.originalBudget !== frozen.budget || parent.binding.taskId !== frozen.root_task_id || parent.binding.sessionId !== owner.rootSessionId
    || frozen.child_task_id !== taskId || !saved.recovered && !nativeWorkflowRepairPending(ledger, parent)) throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
  if (saved.recovered) {
    const entry = ledger.entries.find(item => item.ref === parent.ref);
    if (!entry || entry.kind !== "company" || entry.tool !== "workflow_run" || !["pending","unknown"].includes(entry.state)
      || entry.resolvedBy || entry.repairOf || Object.keys(parent.binding).some(key => (entry.binding as any)[key] !== (parent.binding as any)[key]))
      throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
  }
  const source = saved.workflowSource;
  const entries = new Map(ledger.entries.map(entry => [entry.ref, entry]));
  if (saved.failures.some(failure => {
    const entry = entries.get(failure.ref);
    return !entry || entry.kind !== failure.kind || entry.tool !== failure.tool || entry.binding.taskId !== taskId
      || entry.binding.sessionId !== sessionId || entry.binding.threadId !== saved.seal.threadId || entry.binding.turnId !== saved.seal.turnId
      || entry.binding.grantId !== saved.grant.id || entry.binding.grantRevision !== saved.grant.revision || entry.binding.permissionMode !== saved.grant.mode;
  })) throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
  if (source && (source.run_id !== frozen.run_id || source.root_task_id !== frozen.root_task_id || source.cursor !== frozen.cursor
    || source.run_revision !== frozen.run_revision || source.definition_sha256 !== frozen.definition_sha256 || source.input_hash !== frozen.input_hash))
    throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
}
export function workflowCorrectionRequest(saved: LocalRepairJournal, frozen: LocalWorkflowRepairFreeze): LocalInputRequest {
  if (!saved.checkpoint || saved.checkpoint.state !== "waiting" || !saved.workflowSource) throw new LocalRepairError("LOCAL_REPAIR_STATE_INVALID");
  const failures = saved.failures.slice(0, 8).map(f => `${f.code} · ${f.tool} · ${f.ref}`).join("\n");
  return { threadId: saved.seal.threadId, turnId: saved.seal.turnId, itemId: "workflow-repair-" + saved.checkpoint.id, isBlocking: true, questions: [{
    id: "workflow_correction", header: "同一步驟修正 / Correct this workflow step", isOther: true, isSecret: false, options: null,
    question: `Workflow ${frozen.run_id} · v${frozen.version} · step ${frozen.cursor + 1}\nChild ${frozen.child_task_id}\n${failures}\n${saved.failures.length > 8 ? `Total unresolved: ${saved.failures.length}\n` : ""}Remaining original budget: ${saved.checkpoint.remaining_budget_micros} micros · deadline ${saved.checkpoint.deadline_at}\n原操作已確認未執行；請輸入一次明確修正文。沿用原權限、同 child 與原預算。未知或部分執行須核對原回執，不能重播。\nEnter one explicit correction. Same child, original grant and budget; no automatic replay.`.slice(0, 4000),
  }] };
}
export function workflowCorrection(answers: LocalInputAnswers): string {
  const row = answers.workflow_correction;
  if (Object.keys(answers).length !== 1 || !row || row.answers.length !== 1 || typeof row.answers[0] !== "string"
    || !row.answers[0].trim() || row.answers[0].length > 8000 || row.answers[0].includes("\0")) throw new LocalRepairError("LOCAL_REPAIR_INPUT_INVALID");
  return row.answers[0].trim();
}
