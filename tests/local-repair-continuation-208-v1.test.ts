import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalAgentController, type LocalAgentIO, type LocalAgentJournal, type LocalRuntimeFactory } from "../src/local-agent.js";
import { localRepairProtocol, localRepairCandidate, repairRefsHash, parseRepairPublic, type LocalRepairFailure } from "../src/local-repair-continuation.js";
import { nativeHash, nativeOutcomeGate } from "../src/native-tool-outcomes.js";
import type { LocalTurnResult, LocalSessionBinding } from "../src/local-codex.js";

/** Real controller/journal/ledger, synthetic company dispatcher and native peer. No AI/network. */
async function fixture() {
  const root = await mkdtemp(path.join(os.tmpdir(), "repair208-")), scope = { tenant: randomUUID(), project: randomUUID() };
  const actor = { actorId: randomUUID(), epoch: randomUUID() }, calls: { url: string; body: any; key?: string }[] = [];
  let stored: LocalAgentJournal | null = null, task: any, checkpoint: any, creates = 0, turns = 0, closes = 0;
  let nativeStatus: LocalTurnResult["nativeStatus"] = "completed", foreign = false, unknown = false, negotiated = true, unrelated = false;
  let lost: "checkpoint" | "admission" | "turn" | undefined;
  let admissionGate: (() => Promise<void>) | undefined;
  const bindings: LocalSessionBinding[] = [], prompts: string[] = [];
  const repair = () => structuredClone(checkpoint);
  const receipt = () => ({ ...task, startup: { ...task.startup }, runtime: { pinned_version: "1.2.3", windows_x64_sha256: "b".repeat(64) },
    ...(negotiated ? { repair_protocol: localRepairProtocol } : {}), inference_path: "/v1/desktop-inference/v1", model: "fixture", effort: "max",
    skills: [], company_tools: [], role_instructions: "Frozen instructions", prompt: "ORIGINAL_REQUEST_NOT_REPEATED",
    credential: { token: "synthetic_token_never_in_view", expires_at: task.startup.deadline_at } });
  const io: LocalAgentIO = {
    read: async () => structuredClone(stored), write: async j => { stored = structuredClone(j); },
    identity: async () => ({ ...actor }), localEpoch: async () => actor.epoch,
    chooseWorkspace: async () => root, consent: async () => true, approval: async () => "accept", changed: () => {},
    stateRoot: root, companyOrigin: "https://fixture.invalid", executable: path.join(root, "not-launched.exe"), runtime: { version: "1.2.3", sha256: "b".repeat(64) },
    request: async (url, options) => {
      const body: any = options?.body; calls.push({ url, body: structuredClone(body), key: options?.idempotencyKey });
      if (url.endsWith("/runtime")) return { status: 200, body: { role_keys: ["fullstack"], pinned_version: "1.2.3", windows_x64_sha256: "b".repeat(64) } };
      if (url.endsWith("/desktop-executions") && options?.method === "POST") {
        creates++; task = { task_id: randomUUID(), state: "prepared", status: "queued", budget_micros: body.budget_micros, cancel_requested: false,
          lease_until: new Date(Date.now()+45000).toISOString() }; return { status: 201, body: { ...task } };
      }
      if (url.endsWith("/start")) {
        task.state = task.status = "running";
        task.startup = { protocol: "desktop-startup-recovery-v1", attempt: 1, max_attempts: 2, state: "preparing", fencing_token: randomUUID(),
          contract_sha256: "a".repeat(64), deadline_at: new Date(Date.now()+300000).toISOString() };
        return { status: 200, body: receipt() };
      }
      if (url.endsWith("/turn-admission")) {
        assert.equal(body.startup_fencing_token, task.startup.fencing_token); task.startup.state = "turn_admitted";
        return { status: 200, body: { admitted: true, task_id: task.task_id, startup_fencing_token: task.startup.fencing_token } };
      }
      if (url.endsWith("/heartbeat")) {
        task.lease_until = new Date(Date.now()+45000).toISOString(); return { status: 200, body: { ...task, ...(checkpoint ? { repair: repair() } : {}) } };
      }
      if (url.endsWith("/repair-checkpoint")) {
        const saved = stored!.sessions[0].operation!; assert.equal(saved.phase, "repair_suspending");
        assert.equal(saved.repair!.checkpointKey, options?.idempotencyKey); assert.ok(closes > 0, "Owned runtime closed before waiting");
        assert.equal(saved.budget, 100000); assert.equal(body.native_status, "completed"); assert.equal(body.ledger_sha256, saved.repair!.seal.ledgerSha256);
        checkpoint = { protocol: localRepairProtocol, id: randomUUID(), state: "waiting", revision: 1, task_id: task.task_id,
          thread_id: body.thread_id, turn_id: body.turn_id, ledger_sha256: body.ledger_sha256, grant: body.grant,
          source_startup_attempt: 1, source_startup_recovery_sha256: null,
          // JSONB-like reordered object keys, not original insertion order.
          failures: body.failures.map((e: any) => Object.fromEntries(Object.entries(e).reverse())), deadline_at: task.startup.deadline_at, remaining_budget_micros: "90000" };
        task.state = "repair_pending"; task.status = "needs_input";
        if (lost === "checkpoint") throw new Error("Synthetic checkpoint ACK lost");
        return { status: 200, body: { repair: repair() } };
      }
      if (url.endsWith("/repair-continuation")) {
        await admissionGate?.();
        assert.equal(stored!.sessions[0].operation!.repair!.admissionRequested, true);
        assert.equal(body.checkpoint_id, checkpoint.id); assert.equal(body.expected_revision, 1); assert.equal("budget" in body, false);
        assert.equal(checkpoint.state, "waiting"); checkpoint.state = "preparing"; checkpoint.revision = 2;
        task.state = task.status = "running"; task.startup.fencing_token = randomUUID();
        if (lost === "admission") throw new Error("Synthetic continuation ACK lost");
        return { status: 200, body: { ...receipt(), repair: { ...repair(), continuation_key: randomUUID() } } };
      }
      if (url.endsWith("/repair-turn-admission")) {
        assert.equal(stored!.sessions[0].operation!.repair!.turnConsumed, true);
        assert.equal(body.startup_fencing_token, task.startup.fencing_token); assert.equal(body.expected_revision, 2);
        checkpoint.state = "turn_admitted"; checkpoint.revision = 3;
        if (lost === "turn") throw new Error("Synthetic turn ACK lost");
        return { status: 200, body: { admitted: true, task_id: task.task_id, startup_fencing_token: task.startup.fencing_token, repair: repair() } };
      }
      if (url.endsWith("/repair")) return { status: 200, body: { repair: repair() } };
      if (url.endsWith("/finish")) {
        task.state = body.status === "unknown" ? "reconciling" : "finished";
        task.status = body.status === "unknown" ? "reconciling" : body.status === "completed" ? "succeeded" : "failed";
        return { status: 200, body: { ...task, repair: undefined } };
      }
      if (url.endsWith("/cancel")) { task.state = "finished"; task.status = "cancelled"; task.cancel_requested = true; return { status: 200, body: { ...task, repair: undefined } }; }
      throw new Error("Unexpected synthetic route: " + url);
    },
  };
  const factory: LocalRuntimeFactory = (_p,b,h) => {
    bindings.push(b);
    return { start: async () => {}, close: async () => { closes++; }, interrupt: async () => {}, revoke: async () => {},
      turn: async prompt => {
        turns++; prompts.push(prompt);
        const turnId = "turn-" + turns, source = (await h.nativeOutcomes!.read()).entries[0];
        const binding = { sessionId: b.sessionId, taskId: foreign && turns === 1 ? randomUUID() : b.taskId!, threadId: "native-thread", turnId,
          callId: "call-" + turns, grantId: b.grant.id, grantRevision: b.grant.revision, permissionMode: b.grant.mode };
        // Foreign pending is inserted through the authenticated fixture journal below, never by a production port bypass.
        if (foreign && turns === 1) binding.taskId = b.taskId!;
        const ledger = await h.nativeOutcomes!.change({ type: "begin", binding, kind: "company", tool: "fixture_tool", inputHash: nativeHash("safe-input"),
          ...(turns > 1 && !unrelated ? { repairOf: source.ref } : {}) });
        const entry = ledger.entries.at(-1)!;
        await h.nativeOutcomes!.change({ type: "finish", ref: entry.ref, evidence: turns === 1 || unrelated
          ? { state: unknown ? "unknown" : "failed", effect: unknown ? "unknown" : "not_performed", code: "FIXTURE_INPUT_INVALID", repairable: !unknown, partial: false }
          : { state: "succeeded", effect: "performed", code: "FIXTURE_TOOL_SUCCEEDED", repairable: false, partial: false } });
        const sealed = await h.nativeOutcomes!.change({ type: "seal", taskId: b.taskId!, turnId });
        return { threadId: "native-thread", turnId, status: nativeOutcomeGate(sealed) === "completed" ? "completed" : "failed", nativeStatus,
          text: turns === 1 ? "Not delivered yet" : "Exact original reference corrected", nativeTokenUsage: null, outcomeCoverage: "durable",
          ...(b.repairProtocol ? { nativeSeal: { protocol: 1, taskId: b.taskId!, sessionId: b.sessionId, threadId: "native-thread", turnId,
            ledgerSha256: nativeHash(JSON.stringify(sealed)), contractSha256: b.contractSha256! } } : {}) };
      } };
  };
  let controller = new LocalAgentController(io, factory);
  const create = async () => { const s = await controller.create(scope, "fullstack"); await controller.permission(s!.id, "full-access"); return s!; };
  return { io, scope, actor, calls, bindings, prompts, create, get controller() { return controller; }, journal: () => structuredClone(stored!),
    setJournal: (j: LocalAgentJournal) => { stored = structuredClone(j); }, checkpoint: repair, task: () => task,
    setNative: (v: LocalTurnResult["nativeStatus"]) => { nativeStatus = v; }, setUnknown: () => { unknown = true; }, noNegotiation: () => { negotiated = false; },
    setUnrelated: () => { unrelated = true; }, lose: (v: typeof lost) => { lost = v; }, gate: (v: typeof admissionGate) => { admissionGate = v; },
    reload: () => { controller = new LocalAgentController(io, factory); return controller; }, creates: () => creates, turns: () => turns,
    clean: async () => { await controller.close(); await rm(root, { recursive: true, force: true }); } };
}
const input = (view: any) => ({ checkpointId: view.repairPending.id, expectedRevision: view.repairPending.revision, correction: "Use the exact corrected parameter" });

test("208 controller retains original task/hold/budget and finishes once only after exact repair", async () => {
  const f = await fixture(); try {
    const s = await f.create(), waiting = await f.controller.send(s.id, "ORIGINAL_REQUEST_NOT_REPEATED", 100000);
    assert.equal(waiting.phase, "repair_pending"); assert.equal(waiting.busy, true); assert.equal(f.creates(), 1); assert.equal(f.turns(), 1);
    assert.equal(f.calls.filter(c => c.url.endsWith("/finish")).length, 0);
    const original = f.journal().sessions[0].operation!, originalStartup = structuredClone(original.startup);
    assert.equal(f.journal().schema, 2); assert.equal(original.budget, 100000);
    const done = await f.controller.correct(s.id, input(waiting));
    assert.equal(done.task.status, "succeeded"); assert.equal(f.creates(), 1); assert.equal(f.turns(), 2);
    assert.equal(f.calls.filter(c => c.url.endsWith("/start")).length, 1);
    assert.equal(f.calls.filter(c => c.url.endsWith("/turn-admission")).length, 1);
    assert.equal(f.calls.filter(c => c.url.endsWith("/repair-turn-admission")).length, 1);
    assert.equal(f.calls.filter(c => c.url.endsWith("/finish")).length, 1);
    assert.equal(f.calls.find(c => c.url.endsWith("/finish"))!.key, original.finishKey);
    assert.equal(f.bindings[1].taskId, original.taskId); assert.equal(f.bindings[1].repairContinuation!.taskId, original.taskId);
    assert.equal(f.prompts[1].includes("ORIGINAL_REQUEST_NOT_REPEATED"), false); assert.equal(f.prompts[1].includes(original.repair!.failures[0].ref), true);
    assert.equal(original.startup!.turnKey, originalStartup!.turnKey); assert.equal(original.startup!.attempt, originalStartup!.attempt);
    assert.equal(JSON.stringify(waiting.repairPending).includes("grant"), false); assert.equal(JSON.stringify(f.journal()).includes("synthetic_token_never_in_view"), false);
  } finally { await f.clean(); }
});
for (const state of ["failed", "interrupted", undefined] as const) test("208 no native completed proof: " + state, async () => {
  const f = await fixture(); try { const s = await f.create(); f.setNative(state); const v = await f.controller.send(s.id, "No ambiguous repair", 100000);
    assert.equal(v.repairPending, undefined); assert.equal(f.calls.filter(c => c.url.endsWith("/repair-checkpoint")).length, 0); assert.equal(f.turns(), 1);
  } finally { await f.clean(); }
});
test("208 unknown effects and unnegotiated old behavior never enter repair", async () => {
  for (const kind of ["unknown", "old"] as const) { const f = await fixture(); try { const s = await f.create(); if (kind === "unknown") f.setUnknown(); else f.noNegotiation();
    const v = await f.controller.send(s.id, "Do not guess", 100000); assert.equal(v.repairPending, undefined); assert.equal(f.turns(), 1);
  } finally { await f.clean(); } }
});
test("208 unrelated success/failure cannot loop the original repair allowance", async () => {
  const f = await fixture(); try { const s = await f.create(), v = await f.controller.send(s.id, "Original task", 100000); f.setUnrelated();
    const done = await f.controller.correct(s.id, input(v)); assert.equal(done.task.status, "failed"); assert.equal(f.turns(), 2);
    assert.equal(f.calls.filter(c => c.url.endsWith("/repair-checkpoint")).length, 1); assert.equal(f.calls.filter(c => c.url.endsWith("/finish")).length, 1);
  } finally { await f.clean(); }
});
test("208 stop withdraws waiting authority and expiry/grant mutation reject without native turn", async () => {
  for (const action of ["stop", "revoke", "permission", "expiry", "grant"] as const) { const f = await fixture(); try {
    const s = await f.create(), v = await f.controller.send(s.id, "Original task", 100000);
    if (action === "stop") await f.controller.stop(s.id);
    else if (action === "revoke") await f.controller.revoke(s.id);
    else if (action === "permission") await f.controller.permission(s.id, "read-only");
    else { const r = (f.controller as any).journal.sessions[0]; if (action === "expiry") r.operation.repair.deadlineAt = Date.now()-1; else r.grant.revision++; }
    await assert.rejects(f.controller.correct(s.id, input(v))); assert.equal(f.turns(), 1); assert.equal(f.creates(), 1);
  } finally { await f.clean(); } }
});
test("208 concurrent correction/send/stop dispatches at most one continuation and never another task", async () => {
  const f = await fixture(); let enter!: () => void, release!: () => void;
  const entered = new Promise<void>(r => { enter = r; }), gate = new Promise<void>(r => { release = r; });
  try { const s = await f.create(), v = await f.controller.send(s.id, "Original task", 100000);
    f.gate(async () => { enter(); await gate; }); const correcting = f.controller.correct(s.id, input(v)); const failed = correcting.catch(e => e); await entered;
    await assert.rejects(f.controller.correct(s.id, input(v))); await assert.rejects(f.controller.send(s.id, "Must not create T2", 200000));
    const stopping = f.controller.stop(s.id); release(); await failed; await stopping;
    assert.equal(f.creates(), 1); assert.ok(f.turns() <= 2); assert.equal(f.calls.filter(c => c.url.endsWith("/repair-continuation")).length, 1);
  } finally { release?.(); await f.clean(); }
});
test("208 pending restart is passive and requires explicit current owner correction", async () => {
  const f = await fixture(); try { const s = await f.create(), v = await f.controller.send(s.id, "Original task", 100000);
    await (f.controller as any).stopRepairLease(s.id); const restored = f.reload();
    const view = (await restored.list(f.scope)).sessions[0]; assert.equal(view.phase, "repair_pending"); assert.equal(f.turns(), 1);
    await restored.correct(s.id, input(v)); assert.equal(f.turns(), 2); assert.equal(f.creates(), 1);
  } finally { await f.clean(); }
});
for (const ack of ["checkpoint", "admission", "turn"] as const) test("208 lost " + ack + " ACK cannot allocate a new native turn", async () => {
  const f = await fixture(); try { const s = await f.create(); f.lose(ack);
    const v = await f.controller.send(s.id, "Original task", 100000);
    if (ack === "checkpoint") { assert.equal(v.phase, "repair_pending"); assert.equal(f.calls.filter(c => c.url.endsWith("/repair-checkpoint")).length, 1); }
    else { await assert.rejects(f.controller.correct(s.id, input(v))); assert.equal(f.turns(), 1); await assert.rejects(f.controller.correct(s.id, input(v))); }
    assert.equal(f.creates(), 1); assert.equal(f.calls.filter(c => c.url.endsWith("/repair-continuation")).length <= 1, true);
  } finally { await f.clean(); }
});
test("208 failure reference hashing is JSONB key/order independent and rejects semantic mutations", () => {
  const rows: LocalRepairFailure[] = ["a","b"].map(ref => ({ ref: ref.repeat(64), tool: "fixture_tool", kind: "company", code: "FIXTURE_INPUT_INVALID", state: "failed", effect: "not_performed", repairable: true, partial: false }));
  const expected = repairRefsHash(rows);
  for (const order of [rows, [...rows].reverse()]) for (const permutation of [false,true]) {
    const mapped = order.map(e => Object.fromEntries(permutation ? Object.entries(e).reverse() : Object.entries(e))) as LocalRepairFailure[];
    assert.equal(repairRefsHash(mapped), expected);
  }
  for (const [field,value] of [["ref","c".repeat(64)],["tool","other_tool"],["code","OTHER_INPUT_INVALID"]]) {
    const changed: any = structuredClone(rows); changed[0][field] = value; assert.notEqual(repairRefsHash(changed), expected);
  }
  for (const value of [null, [], [{ ...rows[0], state: "unknown" }], [{ ...rows[0], partial: true }], [{ ...rows[0], surprise: true }]])
    assert.throws(() => repairRefsHash(value as any));
});
test("208 public repair parser rejects coerced micros and preserves safe projection", () => {
  const rows: LocalRepairFailure[] = [{ ref: "a".repeat(64), tool: "fixture_tool", kind: "company", code: "FIXTURE_INPUT_INVALID", state: "failed", effect: "not_performed", repairable: true, partial: false }];
  const task = randomUUID(), deadlineAt = Date.now()+100000, grant = { id: randomUUID(), revision: 1, mode: "full-access" as const };
  const saved: any = { seal: { threadId: "thread", turnId: "turn", ledgerSha256: "c".repeat(64) }, grant, failures: rows, refsHash: repairRefsHash(rows), originalBudget: 100000, deadlineAt };
  const value: any = { protocol: localRepairProtocol, id: randomUUID(), task_id: task, state: "waiting", revision: 1, thread_id: "thread", turn_id: "turn", ledger_sha256: "c".repeat(64), failures: rows, grant, deadline_at: new Date(deadlineAt).toISOString(), remaining_budget_micros: "90000", credential: "never copied" };
  assert.equal((parseRepairPublic(value,saved,task) as any).credential, undefined);
  for (const micros of [90000, "090000", "9e4", null, [], {}, "100001"]) assert.throws(() => parseRepairPublic({ ...value, remaining_budget_micros: micros },saved,task));
});
