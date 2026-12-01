import type { Database } from "./db.js";

export type WorkflowAdvanceCandidate = {
  id: string;
  tenant_id: string;
  created_by: string;
};

/** Persist a bounded fair checking order, not an execution lease. The business
 * loop must still lock and revalidate each run and use its existing child-task
 * idempotency constraints. A crash after this transaction merely delays these
 * checks for a later rotation; waiting children must still be checked for revocation.
 * Unchecked runs use their creation time as a virtual check time: a continuing
 * stream of newly created runs cannot always jump ahead of older checked runs.
 * Progress depends on a finite older backlog and continued polling, not a hard SLO.
 */
export async function claimWorkflowAdvanceCandidates(
  db: Database,
  privatePool: boolean,
  limit = 20,
): Promise<WorkflowAdvanceCandidate[]> {
  if (typeof privatePool !== "boolean")
    throw new Error("WORKFLOW_ADVANCE_POOL_INVALID");
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 20)
    throw new Error("WORKFLOW_ADVANCE_LIMIT_INVALID");
  return db.tx(async (tx) => {
    const candidates = (
      await tx.query<WorkflowAdvanceCandidate>(
        `SELECT workflow_runs.id,workflow_runs.tenant_id,workflow_runs.created_by
         FROM workflow_runs
         LEFT JOIN workflow_advance_checks checks ON checks.run_id=workflow_runs.id
         WHERE workflow_runs.state='running' AND workflow_runs.execution_location='cloud'
           AND (workflow_runs.private_owner IS NOT NULL)=$1::boolean
         ORDER BY coalesce(checks.checked_at,workflow_runs.created_at) ASC,workflow_runs.created_at ASC,workflow_runs.id ASC
         LIMIT $2::integer FOR UPDATE OF workflow_runs SKIP LOCKED`,
        [privatePool, limit],
      )
    ).rows;
    if (candidates.length)
      await tx.query(
        `INSERT INTO workflow_advance_checks(run_id,checked_at)
         SELECT run_id,clock_timestamp() FROM unnest($1::uuid[]) AS selected(run_id)
         ON CONFLICT(run_id) DO UPDATE SET checked_at=excluded.checked_at`,
        [candidates.map((candidate) => candidate.id)],
      );
    return candidates;
  }, undefined, true);
}
