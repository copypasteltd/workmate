import { canonicalTeam, localTeamDigest, parseTeamReview, parseTeamRun, parseTeamAssignments, teamRepairExpected,
  parseRepairTeamSource, sameRepairTeamSource, type DedicatedLocalTeamRepairExpected,
  type LocalTeamState, type LocalTeamAssignment, type LocalTeamReview, type LocalTeamBinding } from "./local-team.js";
import { LocalRepairError, projectLocalRepairCandidate, repairGrant, sameRepairGrant,
  type LocalRepairCandidateInput, type LocalRepairJournal, type LocalRepairGrant } from "./local-repair-continuation.js";
export { parseRepairTeamSource, sameRepairTeamSource } from "./local-team.js";
export type { DedicatedLocalTeamRepairExpected, DedicatedLocalTeamRepairSource } from "./local-team.js";

export interface LocalTeamRepairFreeze {
  expected: DedicatedLocalTeamRepairExpected; rootSessionId: string;
  review: LocalTeamReview; binding: LocalTeamBinding; assignment: LocalTeamAssignment;
  dependencyTasks: { key: string; taskId: string }[]; grant: LocalRepairGrant;
}
export interface LocalTeamRepairOwn {
  sessionId: string; taskId: string; role: string; agentId?: string; agentVersion?: number; prompt: string; budget: number;
}
const invalid = (): never => { throw new LocalRepairError("LOCAL_TEAM_REPAIR_SOURCE_INVALID"); };
function dependencies(team: LocalTeamState, assignment: LocalTeamAssignment) {
  const run = team.run!, def = [team.review.definition.coordinator, ...team.review.definition.nodes].find(n => n.key === assignment.step_key);
  if (!def) return invalid();
  return [...def.depends_on].sort().map(key => {
    const node = run.nodes.find(n => n.step_key === key);
    if (!node?.task_id || node.state !== "succeeded" || !run.tasks.some(t => t.id === node.task_id && t.step_key === key && t.status === "succeeded")) return invalid();
    return { key, taskId: node.task_id };
  });
}
/** Invoked only after the original prepared/queued assignment passed teamRecord. */
export function freezeTeamRepair(team: LocalTeamState, assignment: LocalTeamAssignment, rootSessionId: string, grant: LocalRepairGrant): LocalTeamRepairFreeze {
  parseTeamReview(team.review);
  if (!team.run || team.phase !== "running" || team.run.state !== "running" || team.cancelled
    || team.binding.local_session_id !== rootSessionId || assignment.state !== "prepared" || assignment.status !== "queued") return invalid();
  parseTeamRun(team.run, team); parseTeamAssignments([assignment], team);
  if (assignment.step_key === "coordinator" && (team.run.nodes.some(n => n.state !== "succeeded")
    || team.run.tasks.some(t => t.id !== assignment.task_id && t.status !== "succeeded"))) return invalid();
  return { expected: teamRepairExpected({ group_id: team.group, run_id: team.run.id, coordinator_task_id: team.run.coordinator_task_id,
    task_id: assignment.task_id, step_key: assignment.step_key, definition_sha256: team.review.definition_hash, version: team.review.version }),
    rootSessionId, review: structuredClone(team.review), binding: structuredClone(team.binding), assignment: structuredClone(assignment),
    dependencyTasks: dependencies(team, assignment), grant: structuredClone(grant) };
}
function assertOwn(f: LocalTeamRepairFreeze, own: LocalTeamRepairOwn) {
  if (!f?.assignment || !f.review || !f.binding || !f.expected) return invalid();
  const a = f.assignment, e = teamRepairExpected(f.expected);
  parseTeamReview(f.review);
  const node = [f.review.definition.coordinator, ...f.review.definition.nodes].find(n => n.key === e.step_key);
  if (!node || f.rootSessionId !== f.binding.local_session_id || f.review.version !== e.version
    || f.review.definition_hash !== e.definition_sha256 || localTeamDigest(f.review.definition) !== e.definition_sha256
    || a.state !== "prepared" || a.status !== "queued" || a.task_id !== e.task_id || a.step_key !== e.step_key
    || a.role_key !== node.role_key || a.agent_id !== node.agent_id || a.agent_version !== node.agent_version
    || a.prompt !== node.prompt || a.title !== node.title || a.budget_micros !== node.budget_micros
    || own.sessionId !== a.fields.local_session_id || own.taskId !== e.task_id || own.role !== a.role_key
    || own.agentId !== a.agent_id || own.agentVersion !== a.agent_version || own.prompt !== a.prompt || own.budget !== a.budget_micros
    || (e.step_key === "coordinator" ? own.sessionId !== f.rootSessionId || own.taskId !== e.coordinator_task_id : own.sessionId === f.rootSessionId)) return invalid();
}
/** Stable identity excludes revision/progress; current dependencies and cancellation remain mandatory. */
export function assertTeamRepairFreeze(team: LocalTeamState, frozen: LocalTeamRepairFreeze, own: LocalTeamRepairOwn, grant: LocalRepairGrant): void {
  assertOwn(frozen, own);
  if (!team.run || team.cancelled || team.phase !== "running" || team.run.state !== "running") return invalid();
  parseTeamReview(team.review); parseTeamRun(team.run, team);
  const e = frozen.expected, a = frozen.assignment;
  if (team.group !== e.group_id || team.run.id !== e.run_id || team.run.coordinator_task_id !== e.coordinator_task_id
    || canonicalTeam(team.review) !== canonicalTeam(frozen.review) || canonicalTeam(team.binding) !== canonicalTeam(frozen.binding)
    || !sameRepairGrant(grant, frozen.grant)
    || team.run.tasks.some(t => t.id !== e.task_id && ["failed", "cancelled", "reconciling"].includes(t.status))
    || team.run.nodes.some(n => n.task_id !== e.task_id && ["failed", "cancelled"].includes(n.state))
    || canonicalTeam(dependencies(team, a)) !== canonicalTeam(frozen.dependencyTasks)) return invalid();
  parseTeamAssignments([{ ...a, state: "running", status: "running" }], team);
  const current = team.run.tasks.find(t => t.id === e.task_id && t.step_key === e.step_key);
  if (!current || !["running", "needs_input"].includes(current.status)) return invalid();
  if (e.step_key === "coordinator" && team.run.nodes.some(n => n.state !== "succeeded")) return invalid();
}
/** Dedicated entry: full own ledger, no workflow parent filter or standalone authority. */
export function localTeamRepairCandidate(input: LocalRepairCandidateInput & { trustedFreeze: LocalTeamRepairFreeze; ordinary: boolean; startupAttempt: number }) {
  const f = input.trustedFreeze;
  if (!input.ordinary || input.startupAttempt !== 1 || !f || input.owner.rootSessionId !== input.sessionId
    || input.sessionId !== f.assignment.fields.local_session_id || input.taskId !== f.expected.task_id
    || !sameRepairGrant(repairGrant(input.grant), f.grant)) return null;
  return projectLocalRepairCandidate(input);
}
/** Offline proof validation never invents a missing startup1 marker or server source. */
export function assertTeamRepairJournal(saved: LocalRepairJournal, frozen: LocalTeamRepairFreeze, own: LocalTeamRepairOwn,
  startup?: { attempt: number; contractSha256: string; deadlineAt: number; fencingToken: string }) {
  assertOwn(frozen, own);
  if (saved.sourceStartupAttempt !== 1 || !startup || startup.attempt !== 1 || startup.contractSha256 !== saved.contractSha256
    || startup.deadlineAt !== saved.deadlineAt || startup.fencingToken !== saved.sourceFencingToken
    || saved.workflowSource !== undefined || saved.checkpoint?.workflow_source != null
    || !saved.teamExpected || canonicalTeam(saved.teamExpected) !== canonicalTeam(frozen.expected)
    || saved.seal.sessionId !== own.sessionId || saved.seal.taskId !== own.taskId || saved.originalBudget !== own.budget
    || !sameRepairGrant(saved.grant, frozen.grant) || saved.checkpoint && !saved.teamSource) return invalid();
  if (saved.teamSource) parseRepairTeamSource(saved.teamSource, frozen.expected);
  if (saved.checkpoint && !sameRepairTeamSource(parseRepairTeamSource(saved.checkpoint.team_source, frozen.expected), saved.teamSource ?? null)) return invalid();
}
