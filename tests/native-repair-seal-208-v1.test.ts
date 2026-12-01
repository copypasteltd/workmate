import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { nativeHash, nativeOutcomeGate, nativeOutcomePending } from "../src/native-tool-outcomes.js";
import { boundary208, repairFixture208 } from "./native-repair-seal-208-fixture.js";

// Scope: protocol/state-machine + real durable reducer/checkpoint I/O, NOT native E2E.
// The pinned executable has not been matched. These tests never launch any binary.

test("208 completed native event returns durable safe seal after checkpoint save despite delivery-gated failed status", async () => {
  const f = await repairFixture208();
  try {
    await f.dynamic(); assert.equal(f.effects(), 0);
    assert.equal(nativeOutcomePending(f.ledger())[0].effect, "not_performed");
    await f.complete();
    const result = f.results[0], saved = await f.checkpoint();
    assert.equal(result.nativeStatus, "completed"); assert.equal(result.status, "failed");
    assert.equal(result.errorCode, "LOCAL_NATIVE_OUTCOME_PENDING"); assert.equal(result.outcomeCoverage, "durable");
    assert.equal(result.text, "208 partial output retained");
    assert.deepEqual(result.nativeSeal, { protocol: 1, taskId: f.taskId, sessionId: f.binding.sessionId, threadId: f.threadId, turnId: f.turnId,
      ledgerSha256: nativeHash(JSON.stringify(f.ledger())), contractSha256: f.binding.contractSha256 });
    assert.equal(saved.schema, 3); assert.equal(saved.phase, "ready"); assert.deepEqual(saved.completedSeal, result.nativeSeal);
    assert.deepEqual(Object.keys(result.nativeSeal!).sort(), ["protocol", "taskId", "sessionId", "threadId", "turnId", "ledgerSha256", "contractSha256"].sort());
    assert.equal(JSON.stringify(result.nativeSeal).includes(f.root), false, "seal must not expose workspace, prompt or token");
    await f.native.close();
    assert.equal(nativeHash(JSON.stringify(f.ledger())), result.nativeSeal!.ledgerSha256, "normal close must not invalidate already sealed ledger");
  } finally { await f.clean(); }
});

for (const nativeStatus of ["failed", "interrupted"] as const) test(`208 native ${nativeStatus} cannot mint a repair seal`, async () => {
  const f = await repairFixture208();
  try { await f.dynamic(); await f.complete(nativeStatus);
    assert.equal(f.results[0].nativeStatus, nativeStatus); assert.equal(f.results[0].nativeSeal, undefined);
    assert.equal((await f.checkpoint()).completedSeal, undefined);
  } finally { await f.clean(); }
});

for (const variant of ["coverage", "unknown", "pending", "storageFault", "store-reject"] as const) test(`208 ${variant} cannot return a seal`, async () => {
  const f = await repairFixture208();
  try {
    if (variant === "coverage") await f.port.change({ type: "coverage", taskId: f.taskId, turnId: f.turnId, code: "LOCAL_FIXTURE_UNOBSERVED" });
    else if (variant === "pending") await f.inject({ method: "item/started", params: { threadId: f.threadId, turnId: f.turnId,
      item: { id: randomUUID(), type: "commandExecution", command: "NEVER EXECUTED protocol-only item" } } });
    else if (variant === "unknown") {
      const ledger = await f.port.change({ type: "begin", kind: "command", tool: "commandExecution", inputHash: nativeHash("208 unknown command identity"),
        binding: { sessionId: f.binding.sessionId, taskId: f.taskId, threadId: f.threadId, turnId: f.turnId, callId: randomUUID(),
          grantId: f.binding.grant.id, grantRevision: f.binding.grant.revision, permissionMode: f.binding.grant.mode } });
      await f.port.change({ type: "finish", ref: ledger.entries.at(-1)!.ref, evidence: { state: "unknown", effect: "unknown",
        code: "LOCAL_TOOL_OUTCOME_UNKNOWN", repairable: false, partial: true } });
    }
    else if (variant === "storageFault") { const ledger = f.ledger(); ledger.storageFault = true; f.setLedger(ledger); }
    else f.failStore();
    await f.complete();
    assert.equal(f.results.some(result => result.nativeSeal !== undefined), false);
    assert.equal(f.internal.checkpoint?.completedSeal, undefined);
    if (["coverage", "unknown", "pending"].includes(variant)) {
      assert.equal(f.results[0].nativeStatus, "completed"); assert.equal(f.results[0].errorCode, "LOCAL_NATIVE_OUTCOME_UNKNOWN");
      assert.equal((await f.checkpoint()).phase, "uncertain");
    } else assert.equal(f.results.length, 0, "storage failure cannot return a completed proof");
  } finally { await f.clean(); }
});

test("208 failed checkpoint save never delivers an in-memory candidate seal as proof", async () => {
  const f = await repairFixture208();
  try { await f.dynamic(); f.internal.receiptFile = f.root; await f.complete();
    assert.equal(f.results.length, 0); assert.equal(f.errors.length, 1);
  } finally { await f.clean(); }
});

for (const durable of [true, false]) test(`208 first ordinary schema2 turn (${durable ? "durable" : "session-only"}) has no negotiated seal`, async () => {
  const f = await repairFixture208({ negotiated: false, durable });
  try { await f.complete(); assert.equal(f.results[0].nativeStatus, "completed"); assert.equal(f.results[0].nativeSeal, undefined);
    assert.equal((await f.checkpoint()).schema, 2); assert.equal((await f.checkpoint()).completedSeal, undefined);
  } finally { await f.clean(); }
});

const mismatchCases: { name: string; mutate: (checkpoint: any, binding: any) => void; code?: string }[] = [
  { name: "continuation task", mutate: (_c, b) => { b.repairContinuation.taskId = randomUUID(); } },
  { name: "source thread", mutate: (_c, b) => { b.repairContinuation.sourceThreadId = randomUUID(); } },
  { name: "source turn", mutate: (_c, b) => { b.repairContinuation.sourceTurnId = randomUUID(); } },
  { name: "contract hash", mutate: (_c, b) => { b.repairContinuation.contractSha256 = "b".repeat(64); } },
  { name: "ledger hash", mutate: (_c, b) => { b.repairContinuation.ledgerSha256 = "b".repeat(64); } },
  { name: "checkpoint task", mutate: c => { c.taskId = randomUUID(); } },
  { name: "checkpoint contract", mutate: c => { c.contractSha256 = "b".repeat(64); } },
  { name: "checkpoint thread", mutate: c => { c.threadId = randomUUID(); } },
  { name: "seal session", mutate: c => { c.completedSeal.sessionId = randomUUID(); } },
  { name: "seal task", mutate: c => { c.completedSeal.taskId = randomUUID(); } },
  { name: "seal turn", mutate: c => { c.completedSeal.turnId = randomUUID(); } },
  { name: "consumed id", mutate: c => { c.consumedContinuationId = randomUUID(); } },
  { name: "grant id", mutate: c => { c.grantId = randomUUID(); }, code: "LOCAL_PERMISSION_VERSION_CONFLICT" },
  { name: "grant revision", mutate: (_c, b) => { b.grant.revision++; } },
  { name: "permission mode", mutate: (_c, b) => { b.grant.revision++; b.grant.mode = "workspace-write"; } },
  { name: "legacy schema2", mutate: c => { c.schema = 2; } },
];
for (const variant of mismatchCases) test(`208 correction ${variant.name} mismatch is rejected before spawn`, async () => {
  const f = await repairFixture208();
  try {
    await f.dynamic(); await f.complete(); await f.native.close();
    const checkpoint = await f.checkpoint(), binding = { ...structuredClone(f.binding), repairContinuation: f.continuation() };
    variant.mutate(checkpoint, binding); await f.putCheckpoint(checkpoint);
    const p = f.preflight(binding); await assert.rejects(p.start(), { code: variant.code ?? "LOCAL_REPAIR_CHECKPOINT_MISMATCH" });
    assert.equal(p.verifications(), 1); assert.equal(p.authorizations(), 1); assert.equal(p.state.child, undefined); assert.equal(f.effects(), 0);
  } finally { await f.clean(); }
});

test("208 continuation is durably consumed before startup and failed startup never permits replay", async () => {
  const f = await repairFixture208();
  try {
    await f.dynamic(); await f.complete(); await f.native.close();
    const continuation = f.continuation(), binding = { ...f.binding, repairContinuation: continuation }; let boundaryReached = false;
    const p = f.preflight(binding, async saved => { boundaryReached = true; assert.equal(saved.consumedContinuationId, continuation.id); assert.equal(saved.phase, "ready"); });
    await assert.rejects(p.start(), error => error === boundary208); assert.equal(boundaryReached, true); assert.equal(p.state.child, undefined);
    assert.equal((await f.checkpoint()).consumedContinuationId, continuation.id);
    const replay = f.preflight(binding); await assert.rejects(replay.start(), { code: "LOCAL_REPAIR_CHECKPOINT_MISMATCH" });
    assert.equal(replay.authorizations(), 1); assert.equal(replay.state.child, undefined);
  } finally { await f.clean(); }
});

for (const phase of ["running", "uncertain"] as const) test(`208 ${phase} checkpoint is never replayed`, async () => {
  const f = await repairFixture208();
  try { await f.dynamic(); await f.complete(); await f.native.close(); const c = await f.checkpoint(); c.phase = phase; await f.putCheckpoint(c);
    const p = f.preflight({ ...f.binding, repairContinuation: f.continuation() });
    await assert.rejects(p.start(), { code: "LOCAL_CHECKPOINT_RECONCILIATION_REQUIRED" }); assert.equal(p.authorizations(), 1); assert.equal(p.state.child, undefined);
  } finally { await f.clean(); }
});

test("208 same runtime continuation permits one real turn() only, not a second paid turn", async () => {
  const f = await repairFixture208();
  try {
    await f.dynamic(); await f.complete(); f.internal.binding.repairContinuation = f.continuation();
    let starts = 0; const nextTurn = randomUUID();
    f.internal.rpc = async (method: string) => { assert.equal(method, "turn/start"); starts++;
      setImmediate(() => { void f.inject({ method: "turn/completed", params: { threadId: f.threadId, turn: { id: nextTurn, status: "completed" } } }); });
      return { turn: { id: nextTurn } }; };
    const first = await f.native.turn("one explicitly authorized correction"); assert.equal(first.nativeStatus, "completed"); assert.equal(starts, 1);
    await assert.rejects(f.native.turn("forbidden second correction"), { code: "LOCAL_REPAIR_TURN_ALREADY_STARTED" }); assert.equal(starts, 1);
  } finally { await f.clean(); }
});

test("208 ordinary new task resumes old schema3 but never inherits prior task seal or consumed id", async () => {
  const f = await repairFixture208();
  try {
    await f.dynamic(); await f.complete(); await f.native.close(); const c = await f.checkpoint(); c.consumedContinuationId = randomUUID(); await f.putCheckpoint(c);
    const binding = { ...f.binding, taskId: randomUUID() }; const p = f.preflight(binding);
    await assert.rejects(p.start(), error => error === boundary208); assert.equal(p.authorizations(), 2); assert.equal(p.state.child, undefined);
    await p.state.save("ready"); const saved = await f.checkpoint(); assert.equal(saved.taskId, binding.taskId);
    assert.equal(saved.completedSeal, undefined); assert.equal(saved.consumedContinuationId, undefined); assert.equal(binding.repairContinuation, undefined);
  } finally { await f.clean(); }
});

test("208 unnegotiated correction rejects before profile probe, checkpoint access or spawn", async () => {
  const f = await repairFixture208();
  try { await f.dynamic(); await f.complete(); await f.native.close(); const binding = { ...f.binding, repairContinuation: f.continuation() }; delete binding.repairProtocol;
    const p = f.preflight(binding); await assert.rejects(p.start(), { code: "LOCAL_REPAIR_AUTHORITY_INVALID" });
    assert.equal(p.verifications(), 0); assert.equal(p.authorizations(), 0); assert.equal(p.state.child, undefined);
  } finally { await f.clean(); }
});

test("208 close seals unfinished pending effect as unknown without minting completion proof", async () => {
  const f = await repairFixture208();
  try { await f.inject({ method: "item/started", params: { threadId: f.threadId, turnId: f.turnId, item: { id: randomUUID(), type: "commandExecution", command: "protocol only" } } });
    assert.equal(f.ledger().entries[0].state, "pending"); await f.native.close();
    assert.equal(f.ledger().entries[0].state, "unknown"); assert.equal(nativeOutcomeGate(f.ledger()), "unknown"); assert.equal(f.results.length, 0);
  } finally { await f.clean(); }
});
