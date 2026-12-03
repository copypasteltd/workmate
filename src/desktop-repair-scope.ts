import type { Tx } from "./db.js";
import { Problem } from "./lib.js";
import { assertTaskContentSources } from "./task-content-sources.js";

const special = /workflow|group|team|geo|solution|handoff|schedule|revision|dispatch/;
// Transaction-local evidence: a later child lock must not switch to an unlocked chain.
const lockedChains = new WeakMap<Tx, Map<string, string[] | null>>();
const unsupported = () => new Problem(409, "DESKTOP_REPAIR_SCOPE_UNSUPPORTED", "This original local task is outside the supported repair scope.");
const taskIdentity = ["tenant_id", "project_id", "private_owner", "created_by", "role_key", "role_hash"] as const;
const executionIdentity = ["tenant_id", "project_id", "actor_id", "native_family_id", "device_id", "local_session_id", "workspace_hash", "runtime_sha256"] as const;
type Pair = { t: any; d: any; r: any };

/** No parent governance, inherited workflow, dispatch, revision or handoff authority. */
export function desktopRepairOrdinary(t: any, d: any): boolean {
  return !!t && !!d && t.execution_location === "desktop" && !t.conversation_id
    && !Object.entries(t).some(([k, v]) => special.test(k) && v != null)
    && !Object.entries(d).some(([k, v]) => special.test(k) && v != null)
    && !Object.keys(t.input_context ?? {}).some(k => special.test(k));
}
function identity(t: any, d: any, a: Pair): boolean {
  return taskIdentity.every(k => t[k] != null && t[k] === a.t[k])
    && executionIdentity.every(k => d[k] != null && d[k] === a.d[k])
    && t.tenant_id === d.tenant_id && t.project_id === d.project_id
    && t.private_owner === t.created_by && t.created_by === d.actor_id
    && a.t.private_owner === a.t.created_by && a.t.created_by === a.d.actor_id;
}
function settled(a: Pair): boolean {
  // billing.settle writes settled for a known positive charge, released for zero.
  // An ancestor never supplies the current task's reserved hold or budget.
  if (!a.r || a.r.task_id !== a.t.id || a.r.tenant_id !== a.t.tenant_id) return false;
  try {
    const charge = BigInt(a.t.charged_micros), amount = BigInt(a.r.amount_micros);
    return amount === BigInt(a.t.budget_micros) && charge >= 0n && charge <= amount
      && (a.r.status === "settled" && charge > 0n || a.r.status === "released" && charge === 0n);
  } catch { return false; }
}
async function collect(tx: Tx, t: any, d: any): Promise<Pair[]> {
  if (!desktopRepairOrdinary(t, d)) throw unsupported();
  const ancestors: Pair[] = [], seen = new Set<string>([t.id]);
  let id = t.parent_id;
  while (id) {
    if (ancestors.length >= 64 || seen.has(id)) throw unsupported();
    seen.add(id);
    const a = {
      t: (await tx.query("SELECT * FROM tasks WHERE id=$1", [id])).rows[0],
      d: (await tx.query("SELECT * FROM desktop_executions WHERE task_id=$1", [id])).rows[0],
      r: (await tx.query("SELECT * FROM reservations WHERE task_id=$1", [id])).rows[0],
    };
    if (!desktopRepairOrdinary(a.t, a.d) || !identity(t, d, a)
      || a.t.status !== "succeeded" || a.t.content_state !== "active" || a.t.cancel_requested
      || a.d.state !== "finished" || !settled(a)) throw unsupported();
    ancestors.push(a); id = a.t.parent_id;
  }
  return ancestors.reverse();
}
/** Read-only scope evidence; callers acquire ancestor locks BEFORE their child. */
export async function assertDesktopRepairScope(tx: Tx, t: any, d: any) {
  if (t.attempt !== 1 || ![1, 2].includes(d.startup_attempt)
    || (d.startup_attempt === 2 && t.parent_id)) throw unsupported();
  // SQL also revalidates the immutable recovery source after the repair fence rotates.
  if ((await tx.query("SELECT desktop_repair_startup_source_223($1) AS ok", [t.id])).rows[0]?.ok !== true) throw unsupported();
  if (t.agent_group_run_id) {
    if (d.startup_attempt !== 1 || (await tx.query("SELECT desktop_repair_team_source_valid_226($1) AS ok", [t.id])).rows[0]?.ok !== true) throw unsupported();
    return { kind: "team" as const, ancestor_task_ids: [] as string[] };
  }
  if (t.desktop_workflow_run_id) {
    if ((await tx.query("SELECT desktop_repair_workflow_matches_224($1) AS ok", [t.id])).rows[0]?.ok !== true) throw unsupported();
    return { kind: "workflow" as const, ancestor_task_ids: [] as string[] };
  }
  const ancestors = await collect(tx, t, d);
  // No locking here: scope assertions also run after the current child is locked.
  for (const a of ancestors) {
    if ((await tx.query("SELECT task_content_sources_available($1) AS ok", [a.t.id])).rows[0]?.ok !== true) throw unsupported();
  }
  const proof = lockedChains.get(tx)?.get(t.id);
  if (proof === null || proof && (proof.length !== ancestors.length || proof.some((id, i) => id !== ancestors[i].t.id))) throw unsupported();
  return { kind: ancestors.length ? "sequential" as const : "root" as const, ancestor_task_ids: ancestors.map(a => a.t.id) };
}
/**
 * Only proven ordinary sequential ancestry is locked, root to leaf, task then exe.
 * SQL092 freezes native identity. The complete selected parent chain is compared
 * again after locking and on scope assertion; no late ancestor lock is acquired.
 * Re-read the entire chain after locking; do not lock governance parents here.
 * This must run before the current task/execution FOR UPDATE (including inference).
 */
export async function lockDesktopRepairSequentialAncestors(tx: Tx, t: any, d?: any) {
  if (!t) return;
  let proofs = lockedChains.get(tx);
  if (!proofs) lockedChains.set(tx, proofs = new Map());
  proofs.set(t.id, t.parent_id ? null : []);
  if (!t.parent_id) return;
  d ??= (await tx.query("SELECT * FROM desktop_executions WHERE task_id=$1", [t.id])).rows[0];
  let ancestors: Pair[];
  try { ancestors = await collect(tx, t, d); } catch (e) {
    if (e instanceof Problem && e.code === "DESKTOP_REPAIR_SCOPE_UNSUPPORTED") return;
    throw e;
  }
  for (const a of ancestors) {
    await tx.query("SELECT id FROM tasks WHERE id=$1 FOR SHARE", [a.t.id]);
    await tx.query("SELECT task_id FROM desktop_executions WHERE task_id=$1 FOR SHARE", [a.t.id]);
  }
  // Pin each ancestor's existing source authority before any current-child lock.
  // These are source locks, never a new budget/hold or historical authorization.
  for (const a of ancestors) {
    try { await assertTaskContentSources(tx, a.t); } catch (e) {
      if (e instanceof Problem && e.status === 409) throw unsupported();
      throw e;
    }
  }
  const current = (await tx.query("SELECT * FROM tasks WHERE id=$1", [t.id])).rows[0];
  const execution = (await tx.query("SELECT * FROM desktop_executions WHERE task_id=$1", [t.id])).rows[0];
  const verified = await collect(tx, current, execution);
  if (current.parent_id !== t.parent_id || !identity(t, d, { t: current, d: execution, r: null })
    || verified.length !== ancestors.length || verified.some((a, i) => a.t.id !== ancestors[i].t.id || a.t.parent_id !== ancestors[i].t.parent_id)) throw unsupported();
  proofs.set(t.id, verified.map(a => a.t.id));
}
