// Browser-only projection of the server-owned shared approval capability.
// No backend import, hash computation, inferred cursor, transport key, or raw body spread.
export type SharedWorkflowApprovalBinding = Readonly<{
  protocol: "shared-workflow-approval-v1";
  expected_revision: number;
  expected_cursor: number;
  definition_hash: string;
  workflow_version: number | null;
}>;
export type SharedWorkflowApprovalScope = Readonly<{
  ownerId: string; tenantId: string; projectId: string; sessionGeneration: number;
}>;
export type SharedWorkflowApprovalSnapshot = Readonly<{
  scope: SharedWorkflowApprovalScope; runId: string; binding: SharedWorkflowApprovalBinding;
}>;
export type SharedWorkflowApprovalBody = SharedWorkflowApprovalBinding & Readonly<{ decision: "approve" | "cancel" }>;
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
const text = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.trim() === value;
const positive = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value > 0;
const cursor = (value: unknown): value is number => typeof value === "number" && Number.isSafeInteger(value) && value >= 0 && value <= 8;
const version = (value: unknown): value is number | null => value === null || positive(value);
export function projectSharedWorkflowApproval(run: unknown, scope: unknown): SharedWorkflowApprovalSnapshot | null {
  if (!record(scope) || !text(scope.ownerId) || !text(scope.tenantId) || !text(scope.projectId) ||
      typeof scope.sessionGeneration !== "number" || !Number.isSafeInteger(scope.sessionGeneration) || scope.sessionGeneration < 0) return null;
  if (!record(run) || !text(run.id) || run.tenant_id !== scope.tenantId || run.project_id !== scope.projectId ||
      run.private_owner !== null || run.execution_location !== "cloud" || run.content_state !== "active" ||
      run.state !== "awaiting_approval" || !positive(run.revision) || !cursor(run.cursor) || !version(run.workflow_version)) return null;
  if (!record(run.definition) || !Array.isArray(run.definition.steps) || run.definition.steps.length > 9 ||
      !record(run.definition.steps[run.cursor]) || run.definition.steps[run.cursor].kind !== "approval") return null;
  const binding = run.approval;
  if (!record(binding) || binding.protocol !== "shared-workflow-approval-v1" || !positive(binding.expected_revision) ||
      !cursor(binding.expected_cursor) || typeof binding.definition_hash !== "string" || !/^[a-f0-9]{64}$/.test(binding.definition_hash) ||
      !version(binding.workflow_version) || run.revision !== binding.expected_revision || run.cursor !== binding.expected_cursor ||
      run.workflow_version !== binding.workflow_version) return null;
  return Object.freeze({
    scope: Object.freeze({ ownerId: scope.ownerId, tenantId: scope.tenantId, projectId: scope.projectId, sessionGeneration: scope.sessionGeneration }),
    runId: run.id,
    binding: Object.freeze({ protocol: "shared-workflow-approval-v1", expected_revision: binding.expected_revision,
      expected_cursor: binding.expected_cursor, definition_hash: binding.definition_hash, workflow_version: binding.workflow_version }),
  });
}
export function sharedWorkflowApprovalBody(observed: SharedWorkflowApprovalSnapshot | null, currentRun: unknown,
    currentScope: unknown, decision: unknown): SharedWorkflowApprovalBody | null {
  if (!observed || (decision !== "approve" && decision !== "cancel")) return null;
  const current = projectSharedWorkflowApproval(currentRun, currentScope);
  if (!current || current.runId !== observed.runId || current.scope.ownerId !== observed.scope.ownerId ||
      current.scope.tenantId !== observed.scope.tenantId || current.scope.projectId !== observed.scope.projectId ||
      current.scope.sessionGeneration !== observed.scope.sessionGeneration ||
      current.binding.protocol !== observed.binding.protocol || current.binding.expected_revision !== observed.binding.expected_revision ||
      current.binding.expected_cursor !== observed.binding.expected_cursor || current.binding.definition_hash !== observed.binding.definition_hash ||
      current.binding.workflow_version !== observed.binding.workflow_version) return null;
  // Copy the observed capability verbatim, never replace it with a newer current binding.
  return { decision, protocol: observed.binding.protocol, expected_revision: observed.binding.expected_revision,
    expected_cursor: observed.binding.expected_cursor, definition_hash: observed.binding.definition_hash,
    workflow_version: observed.binding.workflow_version };
}
