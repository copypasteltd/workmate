import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { identifyMemoryCreateResult, type MemoryCreateInput } from "../src/memory-create-replay.js";
import { Problem } from "../src/lib.js";

const actor = randomUUID(), tenant = randomUUID(), project = randomUUID();
const input: MemoryCreateInput = { name: "Accepted", content: "Original accepted content", scope: "project", expires_at: null };
function snapshot(patch: Record<string, unknown> = {}) {
  return {
    id: randomUUID(), tenant_id: tenant, project_id: project,
    brand_id: null, conversation_id: null, private_owner: null,
    scope: "project", name: input.name, content: input.content, version: 1,
    expires_at: null, created_by: actor, content_state: "active", moderation_version: 1,
    created_at: "2026-01-02T03:04:05.000Z", updated_at: "2026-01-02T03:04:05.000Z",
    ...patch,
  };
}
function invalid(value: unknown, code = "IDEMPOTENCY_RESULT_INVALID") {
  assert.throws(() => identifyMemoryCreateResult(value, actor, tenant, project, input),
    (error: unknown) => error instanceof Problem && error.status === 409 && error.code === code &&
      !error.message.includes(input.content));
}

test("R209 identified memory receipt accepts fresh PG dates and legacy JSON without changing the snapshot", () => {
  for (const dates of [false, true]) {
    const value = snapshot(dates ? { created_at: new Date("2026-01-02T03:04:05.000Z"), updated_at: new Date("2026-01-02T03:04:05.000Z") } : {});
    assert.deepEqual(identifyMemoryCreateResult(value, actor, tenant, project, input), value);
  }
});

test("R209 closed JSON domain rejects malformed, unknown and unidentified saved responses", () => {
  for (const value of [null, false, 1, "memory", [], {}, { id: randomUUID() },
    snapshot({ unexpected_content: "not allowed" }), snapshot({ version: 2 }),
    snapshot({ created_at: "not-a-date" }), snapshot({ content: null }),
    snapshot({ content_state: "quarantined" }), snapshot({ id: "invalid-uuid" })]) invalid(value);
  const full = snapshot();
  for (const field of Object.keys(full)) {
    const missing = { ...full } as Record<string, unknown>;
    delete missing[field];
    invalid(missing);
  }
});

test("R209 identity, body and private bindings are checked without echoing saved content", () => {
  for (const patch of [
    { tenant_id: randomUUID() }, { created_by: randomUUID() }, { scope: "personal" },
    { brand_id: randomUUID() }, { conversation_id: randomUUID() }, { private_owner: randomUUID() },
    { content: "foreign body" }, { name: "foreign name" }, { expires_at: "2099-01-01T00:00:00.000Z" },
  ]) invalid(snapshot(patch));
  invalid(snapshot({ project_id: randomUUID() }), "IDEMPOTENCY_SCOPE_CONFLICT");
});

test("R209 all project-scoped receipts bind the URL and global tenant/personal keep project null", () => {
  for (const scope of ["project", "brand", "conversation"] as const) {
    const scoped: MemoryCreateInput = { ...input, scope,
      ...(scope === "brand" ? { brand_id: randomUUID() } : {}),
      ...(scope === "conversation" ? { conversation_id: randomUUID() } : {}),
    };
    const value = snapshot({ scope, brand_id: scoped.brand_id ?? null,
      conversation_id: scoped.conversation_id ?? null, private_owner: scope === "conversation" ? actor : null });
    assert.deepEqual(identifyMemoryCreateResult(value, actor, tenant, project, scoped), value);
    assert.throws(() => identifyMemoryCreateResult(value, actor, tenant, randomUUID(), scoped),
      (error: unknown) => error instanceof Problem && error.code === "IDEMPOTENCY_SCOPE_CONFLICT");
  }
  for (const scope of ["tenant", "personal"] as const) {
    const scoped: MemoryCreateInput = { ...input, scope };
    const value = snapshot({ scope, project_id: null, private_owner: scope === "personal" ? actor : null });
    assert.deepEqual(identifyMemoryCreateResult(value, actor, tenant, randomUUID(), scoped), value);
    assert.throws(() => identifyMemoryCreateResult({ ...value, project_id: project }, actor, tenant, project, scoped), Problem);
  }
});
