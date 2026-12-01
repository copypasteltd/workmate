import { z } from "zod";
import type { Tx } from "./db.js";
import type { Principal } from "./auth.js";
import { Problem, uuid } from "./lib.js";

const timestamp = z.union([z.string().datetime({ offset: true }), z.date()]);
const memoryCreateResponse = z.object({
  id: uuid,
  tenant_id: uuid,
  project_id: uuid.nullable(),
  brand_id: uuid.nullable(),
  conversation_id: uuid.nullable(),
  private_owner: uuid.nullable(),
  scope: z.enum(["tenant", "project", "brand", "personal", "conversation"]),
  name: z.string().min(1).max(160),
  version: z.literal(1),
  expires_at: timestamp.nullable(),
  created_by: uuid,
  content_state: z.literal("active"),
  moderation_version: z.number().int().positive(),
  created_at: timestamp,
  updated_at: timestamp,
  content: z.string().min(1).max(8000),
}).strict();

type MemoryCreateResponse = z.infer<typeof memoryCreateResponse>;
export interface MemoryCreateInput {
  name: string;
  content: string;
  scope: MemoryCreateResponse["scope"];
  brand_id?: string;
  conversation_id?: string;
  expires_at: string | null;
}
function invalidResult(): never {
  throw new Problem(409, "IDEMPOTENCY_RESULT_INVALID", "The saved memory result cannot be verified");
}
function sameTime(a: string | Date | null, b: string | Date | null) {
  return a === null || b === null ? a === b : new Date(a).getTime() === new Date(b).getTime();
}

/** Validate both the fresh PG row and legacy JSON without accepting unknown fields,
 * an empty tombstone, or an unidentified object. No cache migration/fallback occurs. */
export function identifyMemoryCreateResult(
  result: unknown,
  actor: string,
  tenant: string,
  project: string,
  input: MemoryCreateInput,
): MemoryCreateResponse {
  const parsed = memoryCreateResponse.safeParse(result);
  if (!parsed.success) invalidResult();
  const saved = parsed.data;
  if (saved.tenant_id !== tenant || saved.created_by !== actor || saved.scope !== input.scope)
    invalidResult();
  // Tenant and personal memories deliberately retain their legacy global scope.
  const global = input.scope === "tenant" || input.scope === "personal";
  if (!global && saved.project_id !== project)
    throw new Problem(409, "IDEMPOTENCY_SCOPE_CONFLICT", "This request key belongs to another project");
  if ((global && saved.project_id !== null) ||
      saved.brand_id !== (input.brand_id ?? null) ||
      saved.conversation_id !== (input.conversation_id ?? null) ||
      saved.private_owner !== (["personal", "conversation"].includes(input.scope) ? actor : null) ||
      saved.name !== input.name || saved.content !== input.content ||
      !sameTime(saved.expires_at, input.expires_at)) invalidResult();
  return saved;
}

/** Call after legacy replay(), inside the SAME actor/tenant transaction and after
 * current projectAccess + memoryWriteAccess. The cache is an accepted snapshot,
 * never an authorization source and never a substitute for an actual memory row.
 * In particular, a later PATCH must not change which accepted version is returned. */
export async function validateMemoryCreateResult(
  tx: Tx,
  principal: Principal,
  tenant: string,
  project: string,
  input: MemoryCreateInput,
  result: unknown,
): Promise<MemoryCreateResponse> {
  const saved = identifyMemoryCreateResult(result, principal.id, tenant, project, input);
  // Parent-before-memory matches conversation erasure lock order. No replay-row lock.
  if (saved.brand_id && !(await tx.query(
    "SELECT id FROM brand_profiles WHERE tenant_id=$1 AND project_id=$2 AND id=$3 AND content_state='active' FOR SHARE",
    [tenant, project, saved.brand_id],
  )).rowCount) throw new Problem(404, "NOT_FOUND", "Memory not found");
  if (saved.conversation_id && !(await tx.query(
    "SELECT id FROM conversations WHERE tenant_id=$1 AND project_id=$2 AND id=$3 AND created_by=$4 AND content_state='active' FOR SHARE",
    [tenant, project, saved.conversation_id, principal.id],
  )).rowCount) throw new Problem(404, "NOT_FOUND", "Memory not found");
  const current = (await tx.query(
    `SELECT m.* FROM memories m
      WHERE m.tenant_id=$1 AND m.id=$2 AND m.content_state='active'
        AND (m.expires_at IS NULL OR m.expires_at>clock_timestamp())
      FOR SHARE OF m`,
    [tenant, saved.id],
  )).rows[0];
  if (!current) throw new Problem(410, "REQUEST_RESULT_REMOVED", "The saved memory source is no longer available");
  // Acquire the current parent row before taking a new READ COMMITTED snapshot
  // of its versions. A concurrent PATCH waiting ahead of this SHARE lock must
  // not leave the join using a pre-lock current-version snapshot.
  const versions = (await tx.query(
    `SELECT accepted.content AS accepted_content,accepted.created_by AS accepted_creator,latest.content AS current_content
       FROM memory_versions accepted JOIN memory_versions latest
         ON latest.tenant_id=accepted.tenant_id AND latest.memory_id=accepted.memory_id AND latest.version=$4
      WHERE accepted.tenant_id=$1 AND accepted.memory_id=$2 AND accepted.version=$3`,
    [tenant, saved.id, saved.version, current.version],
  )).rows[0];
  if (versions) Object.assign(current, versions);
  if (!current || current.moderation_version !== saved.moderation_version ||
      typeof current.accepted_content !== "string" || !current.accepted_content.length ||
      typeof current.current_content !== "string" || !current.current_content.length)
    throw new Problem(410, "REQUEST_RESULT_REMOVED", "The saved memory source is no longer available");
  if (current.id !== saved.id || current.tenant_id !== tenant ||
      current.project_id !== saved.project_id || current.scope !== saved.scope ||
      current.brand_id !== saved.brand_id || current.conversation_id !== saved.conversation_id ||
      current.private_owner !== saved.private_owner || current.created_by !== principal.id ||
      current.accepted_creator !== principal.id || current.accepted_content !== saved.content ||
      typeof current.current_content !== "string" || !current.current_content.length ||
      !sameTime(current.created_at, saved.created_at)) invalidResult();
  // Return the original accepted object, not current mutable metadata/content.
  return saved;
}
