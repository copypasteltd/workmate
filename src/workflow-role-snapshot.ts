import type { Catalog } from "./catalog.js";
import type { Config } from "./config.js";
import type { Tx } from "./db.js";
import { Problem } from "./lib.js";

/** A workflow run binds each Codex role once, not once per child task. */
export async function freezeWorkflowRoleSnapshot(
  tx: Tx,
  config: Config,
  catalog: Catalog,
  definition: { steps: readonly { kind: string; role_key?: string }[] },
) {
  const hashes: Record<string, string> = {};
  for (const step of definition.steps) {
    if (step.kind !== "codex") continue;
    const key = step.role_key!;
    if (Object.hasOwn(hashes, key)) continue;
    // Includes the default assistant: it is a versioned role too.
    const role = catalog.role(key);
    await catalog.boundSkills(role);
    const digest = catalog.digest(role);
    await catalog.ensureEnabled(tx, key, digest);
    const ready = await catalog.availableFor(tx, config, role);
    if (!ready.available)
      throw new Problem(
        503,
        ready.reason ?? "AI_SETUP_REQUIRED",
        "The workflow role requires workspace setup",
      );
    hashes[key] = digest;
  }
  return hashes;
}

/** Never adopt installed current for a legacy or incomplete run snapshot. */
export function resolveWorkflowRoleSnapshot(
  catalog: Catalog,
  hashes: unknown,
  key: string,
) {
  if (
    !hashes ||
    typeof hashes !== "object" ||
    Array.isArray(hashes) ||
    !Object.hasOwn(hashes, key) ||
    typeof (hashes as Record<string, unknown>)[key] !== "string" ||
    !/^[a-f0-9]{64}$/.test((hashes as Record<string, string>)[key])
  )
    throw new Problem(
      409,
      "WORKFLOW_ROLE_SNAPSHOT_MISSING",
      "This workflow run has no frozen role version; start a new reviewed run",
    );
  const digest = (hashes as Record<string, string>)[key];
  let role;
  try {
    role = catalog.role(key, digest);
  } catch (error) {
    if (!(error instanceof Problem) ||
        !["ROLE_NOT_FOUND", "ROLE_VERSION_CHANGED"].includes(error.code))
      throw error;
    throw new Problem(409, "ROLE_VERSION_CHANGED", "The frozen workflow role version is not installed");
  }
  if (catalog.digest(role) !== digest)
    throw new Problem(409, "ROLE_VERSION_CHANGED", "The frozen workflow role version is not installed");
  return { role, digest };
}
