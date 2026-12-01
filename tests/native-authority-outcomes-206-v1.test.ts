import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { LocalAgentController, type LocalAgentIO } from "../src/local-agent.js";
import { newNativeOutcomeLedger, nativeInputHash, type NativeOutcomeBinding } from "../src/native-tool-outcomes.js";

test("main-process port fences revoked owner, changed epoch/task and grant without clearing historical metadata", async () => {
  const actorId = randomUUID(), epoch = randomUUID(), session = randomUUID(), task = randomUUID(), grantId = randomUUID();
  let currentEpoch: string | null = epoch;
  const record: any = { actorId, epoch, id: session, tenant: randomUUID(), project: randomUUID(), workspaceHash: "a".repeat(64), revoked: false,
    grant: { id: grantId, actorId, revision: 1, mode: "full-access", expiresAt: Date.now() + 100000 }, operation: { taskId: task } };
  record.nativeOutcomesVersion = 1;
  record.nativeOutcomes = newNativeOutcomeLedger({ actorId, epoch, rootSessionId: session, tenantId: record.tenant, projectId: record.project, workspaceHash: record.workspaceHash });
  let writes = 0;
  const io = { localEpoch: async () => currentEpoch, write: async () => { writes++; }, changed: () => {} } as unknown as LocalAgentIO;
  const controller = new LocalAgentController(io, () => { throw new Error("No runtime is started"); });
  const internal = controller as any;
  internal.journal = { schema: 1, deviceId: randomUUID(), sessions: [record] };
  const port = internal.outcomePort(record, task, session, 0);
  const binding: NativeOutcomeBinding = { sessionId: session, taskId: task, threadId: "thread", turnId: "turn", callId: "one", grantId,
    grantRevision: 1, permissionMode: "full-access" };
  const begin = (extra: Partial<NativeOutcomeBinding> = {}) => port.change({ type: "begin", binding: { ...binding, ...extra }, kind: "browser", tool: "tabs", inputHash: nativeInputHash({}) });
  record.revoked = true; await assert.rejects(begin(), { code: "LOCAL_PERMISSION_REQUIRED" }); record.revoked = false;
  currentEpoch = "new-epoch"; await assert.rejects(begin(), { code: "LOCAL_OUTCOME_OWNER_CHANGED" }); currentEpoch = epoch;
  record.grant.revision = 2; await assert.rejects(begin(), { code: "LOCAL_OUTCOME_AUTHORITY_CHANGED" }); record.grant.revision = 1;
  await assert.rejects(begin({ taskId: randomUUID() }), { code: "LOCAL_OUTCOME_AUTHORITY_CHANGED" });
  assert.equal(writes, 0); assert.equal(record.nativeOutcomes.entries.length, 0);
  await begin(); assert.equal(writes, 1); assert.equal(record.nativeOutcomes.entries.length, 1);
  record.revoked = true;
  // Retaining the exact original receipt after local withdrawal is reporting,
  // not permission to execute a new call. Metadata is preserved.
  await port.change({ type: "seal", taskId: task }); assert.equal(record.nativeOutcomes.entries[0].state, "unknown");
  assert.equal(record.nativeOutcomes.owner.epoch, epoch);
  currentEpoch = "new-epoch"; await assert.rejects(port.read(), { code: "LOCAL_OUTCOME_OWNER_CHANGED" });
  assert.equal(record.nativeOutcomes.entries.length, 1);
});
