import { z } from "zod";
import { canonical, hash, Problem } from "./lib.js";

export const SHARED_WORKFLOW_APPROVAL_PROTOCOL = "shared-workflow-approval-v1" as const;
export const sharedWorkflowDecisionSchema = z.object({
  decision: z.enum(["approve", "cancel"]),
  protocol: z.literal(SHARED_WORKFLOW_APPROVAL_PROTOCOL),
  expected_revision: z.number().int().positive().safe(),
  expected_cursor: z.number().int().min(0).max(8),
  definition_hash: z.string().regex(/^[a-f0-9]{64}$/),
  workflow_version: z.number().int().positive().safe().nullable(),
}).strict();
export type SharedWorkflowDecisionRequest = z.infer<typeof sharedWorkflowDecisionSchema>;
export type SharedWorkflowApprovalBinding = Omit<SharedWorkflowDecisionRequest, "decision">;

/** Hash the persisted snapshot, never a freshly parsed or current workflow definition. */
export function sharedWorkflowApproval(run: any): SharedWorkflowApprovalBinding | null {
  if (!run || run.private_owner !== null || run.execution_location !== "cloud" ||
      run.content_state !== "active" || run.state !== "awaiting_approval" ||
      run.definition?.steps?.[run.cursor]?.kind !== "approval") return null;
  return { protocol: SHARED_WORKFLOW_APPROVAL_PROTOCOL, expected_revision: run.revision,
    expected_cursor: run.cursor, definition_hash: hash(canonical(run.definition)),
    // A legacy NULL is evidence of no frozen historical version, not permission to invent one.
    workflow_version: run.workflow_version };
}

export function parseSharedWorkflowDecision(body: unknown): SharedWorkflowDecisionRequest {
  const fields = ["protocol", "expected_revision", "expected_cursor", "definition_hash", "workflow_version"];
  if (!body || typeof body !== "object" || fields.some(k => !Object.hasOwn(body, k)))
    throw new Problem(409, "WORKFLOW_APPROVAL_BINDING_REQUIRED", "Refresh the workflow approval snapshot before deciding");
  return sharedWorkflowDecisionSchema.parse(body);
}

/** Clients echo the exact GET binding; they do not compute or refresh it while deciding. */
export function sharedWorkflowDecisionRequest(
  binding: SharedWorkflowApprovalBinding, decision: "approve" | "cancel",
): SharedWorkflowDecisionRequest {
  return sharedWorkflowDecisionSchema.parse({ ...binding, decision });
}

export function assertSharedWorkflowApproval(run: any, body: SharedWorkflowDecisionRequest) {
  const current = sharedWorkflowApproval(run);
  if (!current || current.expected_revision !== body.expected_revision ||
      current.expected_cursor !== body.expected_cursor || current.definition_hash !== body.definition_hash ||
      current.workflow_version !== body.workflow_version)
    throw new Problem(409, "WORKFLOW_APPROVAL_CHANGED", "Workflow approval changed; refresh and review it again");
}
