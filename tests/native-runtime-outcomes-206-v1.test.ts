import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { LocalCodexSession, LocalCodexError, type LocalCodexHooks, type LocalSessionBinding, type LocalTurnResult } from "../src/local-codex.js";
import { LocalAgentController, type LocalAgentIO, type LocalAgentJournal, type LocalRuntimeFactory } from "../src/local-agent.js";
import { BrowserToolError } from "../src/browser-contract.js";
import { localRuntimeLock } from "../src/local-runtime.js";
import { startupFixture, startupTurnFixture } from "./startup-receipt-fixture.js";
import { newNativeOutcomeLedger, applyNativeOutcomeChange, nativeOutcomeGate, nativeOutcomePending, nativeInputHash, nativeHash,
  type NativeOutcomePort, type NativeOutcomeBinding } from "../src/native-tool-outcomes.js";

/** Protocol doubles exercise the real message()/dispatch/gate implementation.
 * No Electron, native binary, provider, business API or paid call is used. */
async function runtimeFixture(durable = true) {
  const parent = path.resolve(".data/native-outcomes-206"); await mkdir(parent, { recursive: true });
  const root = await mkdtemp(path.join(parent, "owned-"));
  const actorId = randomUUID(), sessionId = randomUUID(), taskId = randomUUID(), epoch = randomUUID();
  const binding: LocalSessionBinding = { sessionId, actorId, tenantId: randomUUID(), projectId: randomUUID(), workspace: root, stateRoot: root,
    grant: { id: randomUUID(), actorId, mode: "full-access", revision: 1, expiresAt: Date.now() + 300000 }, skills: [], browserToolsVersion: 1, programToolsVersion: 1,
    companyTools: [{ name: "workflow_run", description: "fixture", inputSchema: { type: "object", properties: {} } }],
    ...(durable ? { nativeOutcomesVersion: 1, taskId, epoch } : {}) };
  let ledger = newNativeOutcomeLedger({ actorId, epoch, tenantId: binding.tenantId, projectId: binding.projectId, rootSessionId: sessionId,
    workspaceHash: nativeHash(process.platform === "win32" ? root.toLowerCase() : root) });
  const writes: any[] = [], events: any[] = [], results: LocalTurnResult[] = []; let effects = 0, fault = false;
  const port: NativeOutcomePort = { read: async () => structuredClone(ledger), change: async change => {
    const next = applyNativeOutcomeChange(ledger, change); if (fault) throw new Error("storage failed"); ledger = next; writes.push(structuredClone(ledger)); return structuredClone(ledger);
  } };
  const hooks: LocalCodexHooks = { authorize: async () => {}, event: async (kind, value) => { events.push({ kind, value }); },
    browserTool: async () => { effects++; assert.equal(writes.at(-1).entries.at(-1).state, "pending"); return { success: true, contentItems: [] }; },
    programTool: async () => ({ success: true, contentItems: [] }), companyTool: async () => ({}), ...(durable ? { nativeOutcomes: port } : {}) };
  const native = new LocalCodexSession({ executable: path.join(root, "not-executed.exe"), version: "1.0.0", executableSha256: "a".repeat(64),
    companyOrigin: "https://company.test", baseURL: "https://company.test/v1", model: "fixture", effort: "low" }, binding, hooks);
  const internal = native as any;
  internal.threadId = "thread"; internal.bindingHash = "a".repeat(64); internal.receiptFile = path.join(root, "checkpoint.json");
  internal.checkpoint = { phase: "ready" }; internal.outcomesReady = durable;
  const arm = (turnId = "turn") => { const timer = setTimeout(() => {}, 60000); timer.unref(); internal.active = { id: turnId, text: "partial file remains", timer,
    resolve: (value: LocalTurnResult) => results.push(value), reject: () => {} }; };
  arm();
  const inject = async (value: unknown) => { internal.message(value); await internal.eventTail; };
  const dynamic = (callId: string, args: any = {}, tool = "tabs", namespace = "copypaste_browser") => inject({ id: callId, method: "item/tool/call",
    params: { namespace, tool, callId, threadId: "thread", turnId: internal.active?.id ?? "turn", arguments: args } });
  const item = (method: string, value: any, scope: any = {}) => inject({ method, params: { threadId: "thread", turnId: "turn", ...scope, item: value } });
  const complete = () => inject({ method: "turn/completed", params: { threadId: "thread", turn: { id: internal.active.id, status: "completed" } } });
  const clean = async () => { await native.close(); assert.equal(path.dirname(root), parent); await rm(root, { recursive: true, force: true }); };
  return { native, internal, binding, taskId, epoch, hooks, writes, events, results, port, inject, dynamic, item, complete, arm, clean,
    ledger: () => structuredClone(ledger), effects: () => effects, failStore: () => { fault = true; } };
}

test("real dynamic dispatcher reserves before effect, strips repair metadata and clears only exact failure", async () => {
  const f = await runtimeFixture();
  try {
    await f.dynamic("bad", { unexpected: true });
    const first = f.ledger().entries[0]; assert.equal(first.effect, "not_performed"); assert.equal(first.repairable, true); assert.equal(f.effects(), 0);
    await f.dynamic("independent"); assert.equal(nativeOutcomePending(f.ledger()).length, 1);
    await f.dynamic("repair", { _workmate_repair_of: first.ref });
    assert.equal(f.effects(), 2); assert.equal(nativeOutcomeGate(f.ledger()), "completed");
    await f.dynamic("repair", { _workmate_repair_of: first.ref }); assert.equal(f.effects(), 2, "same exact ID may return a local receipt, never rerun");
    await f.complete(); assert.equal(f.results[0].status, "completed"); assert.equal(f.results[0].outcomeCoverage, "durable");
    assert.equal(JSON.stringify(f.ledger()).includes("unexpected"), false);
  } finally { await f.clean(); }
});

test("dynamic duplicate ID with changed arguments creates a durable gap and does not dispatch again", async () => {
  const f = await runtimeFixture();
  try { await f.dynamic("one"); await f.dynamic("one", { different: true }); assert.equal(f.effects(), 1);
    assert.ok(f.ledger().coverage.some(g => g.code === "LOCAL_OUTCOME_CALL_CONFLICT")); assert.equal(nativeOutcomeGate(f.ledger()), "unknown");
  } finally { await f.clean(); }
});

test("unknown browser error is not inferred not_performed from recoverable class and never repaired", async () => {
  const f = await runtimeFixture();
  try { f.hooks.browserTool = async () => { throw new BrowserToolError("BROWSER_NAVIGATION_FAILED"); };
    await f.dynamic("unknown"); const entry = f.ledger().entries[0]; assert.equal(entry.state, "unknown"); assert.equal(entry.repairable, false); assert.equal(entry.partial, true);
    assert.equal(f.events.some(e => e.kind === "local.native-outcome" && e.value.effect === "not_performed"), false);
  } finally { await f.clean(); }
});

test("nested workflow validation failure keeps original run potentially partial, not an automatic repair anchor", async () => {
  const f = await runtimeFixture();
  try { f.hooks.companyTool = async () => { throw new LocalCodexError("LOCAL_COMPANY_TOOL_INPUT_INVALID"); };
    await f.dynamic("workflow", {}, "workflow_run", "copypaste");
    const entry = f.ledger().entries[0]; assert.equal(entry.state, "unknown"); assert.equal(entry.partial, true); assert.equal(entry.repairable, false);
  } finally { await f.clean(); }
});

test("durable store rejection fences dynamic effects and cannot return success", async () => {
  const f = await runtimeFixture();
  try { f.failStore(); await f.dynamic("never"); assert.equal(f.effects(), 0); assert.equal(f.results.length, 0); assert.equal(f.internal.outcomeFault, true); }
  finally { await f.clean(); }
});

test("native command nonzero exit remains failed across success, waiting and later turns", async () => {
  const f = await runtimeFixture();
  try {
    await f.item("item/started", { id: "cmd", type: "commandExecution", command: "fixture command", cwd: f.binding.workspace, status: "inProgress" });
    await f.item("item/completed", { id: "cmd", type: "commandExecution", command: "fixture command", cwd: f.binding.workspace, status: "completed", exitCode: 7, aggregatedOutput: "partial" });
    await f.dynamic("read"); await f.complete(); assert.equal(f.results[0].status, "failed"); assert.equal(f.results[0].errorCode, "LOCAL_NATIVE_OUTCOME_PENDING");
    assert.equal(f.results[0].text, "partial file remains"); assert.equal(f.ledger().entries[0].repairable, false); assert.equal(f.ledger().entries[0].exitCode, 7);
    f.arm("next-turn"); await f.dynamic("next-read"); await f.complete(); assert.equal(f.results[1].status, "failed");
    assert.equal(JSON.stringify(f.ledger()).includes("fixture command"), false); assert.equal(JSON.stringify(f.ledger()).includes("partial file remains"), false);
  } finally { await f.clean(); }
});

test("missing native start, exit code or identity never supplies proof of successful effect", async () => {
  for (const variant of ["start", "exit", "id", "scope"]) {
    const f = await runtimeFixture();
    try {
      if (variant !== "start") await f.item("item/started", { id: "cmd", type: "commandExecution", command: "fixture" });
      const item: any = { id: "cmd", type: "commandExecution", command: "fixture", status: "completed", exitCode: 0 };
      if (variant === "exit") delete item.exitCode; if (variant === "id") delete item.id;
      await f.item("item/completed", item, variant === "scope" ? { threadId: undefined } : {});
      await f.complete(); assert.equal(f.results[0].status, "failed", variant); assert.equal(f.results[0].errorCode, "LOCAL_NATIVE_OUTCOME_UNKNOWN", variant);
    } finally { await f.clean(); }
  }
});

test("native duplicate started cannot change command identity and a different file success cannot repair it", async () => {
  const f = await runtimeFixture();
  try {
    await f.item("item/started", { id: "cmd", type: "commandExecution", command: "first" });
    await f.item("item/started", { id: "cmd", type: "commandExecution", command: "second" });
    await f.item("item/completed", { id: "cmd", type: "commandExecution", command: "second", status: "completed", exitCode: 0 });
    await f.item("item/started", { id: "file", type: "fileChange", changes: [{ path: "out.txt", diff: "partial preserved" }] });
    await f.item("item/completed", { id: "file", type: "fileChange", changes: [{ path: "out.txt", diff: "partial preserved" }], status: "completed" });
    await f.complete(); assert.equal(f.results[0].errorCode, "LOCAL_NATIVE_OUTCOME_UNKNOWN");
    assert.equal(f.ledger().entries.find(e => e.kind === "file")?.state, "succeeded");
    assert.equal(JSON.stringify(f.ledger()).includes("partial preserved"), false);
  } finally { await f.clean(); }
});

test("native file completion requires the complete original changes digest, not a later or different patch", async () => {
  for (const variant of ["matching", "start-missing-changes", "changed-patch", "completed-missing-changes"]) {
    const f = await runtimeFixture();
    try {
      const original = [{ path: "out.txt", diff: "original patch" }];
      await f.item("item/started", { id: "file", type: "fileChange", ...(variant === "start-missing-changes" ? {} : { changes: original }) });
      await f.item("item/completed", { id: "file", type: "fileChange", status: "completed",
        ...(variant === "completed-missing-changes" ? {} : { changes: variant === "changed-patch" ? [{ path: "out.txt", diff: "different patch" }] : original }) });
      if (variant === "matching") {
        assert.equal(f.ledger().entries[0].state, "succeeded"); assert.equal(nativeOutcomeGate(f.ledger()), "completed");
      } else {
        assert.notEqual(f.ledger().entries[0].state, "succeeded", variant);
        assert.ok(f.ledger().coverage.some(g => g.code === "LOCAL_OUTCOME_CALL_CONFLICT"), variant);
        await f.complete(); assert.equal(f.results[0].errorCode, "LOCAL_NATIVE_OUTCOME_UNKNOWN", variant);
        assert.equal(f.ledger().entries[0].state, "unknown", variant);
      }
      assert.equal(JSON.stringify(f.ledger()).includes("original patch"), false);
      assert.equal(JSON.stringify(f.ledger()).includes("different patch"), false);
    } finally { await f.clean(); }
  }
});

test("program success boolean cannot hide a failed native exit receipt", async () => {
  const f = await runtimeFixture();
  try {
    f.hooks.programTool = async call => ({ success: true, contentItems: [{ type: "inputText", text: JSON.stringify({ id: randomUUID(), taskId: f.taskId,
      sessionId: f.binding.sessionId, key: nativeHash(JSON.stringify([f.binding.actorId, f.epoch, f.taskId, call.callId])), owner: { actorId: f.binding.actorId,
        epoch: f.epoch, tenant: f.binding.tenantId, project: f.binding.projectId, workspace: f.binding.workspace, permission: "full-access", grantRevision: 1 },
      state: "failed", pid: 123, exitCode: 5, stdout: "partial", stderr: "failed" }) }] });
    await f.dynamic("program", { program_id: randomUUID(), argv: [] }, "run", "copypaste_programs");
    assert.equal(f.ledger().entries[0].state, "failed"); assert.equal(f.ledger().entries[0].effect, "performed"); assert.equal(f.ledger().entries[0].partial, true);
    await f.complete(); assert.equal(f.results[0].status, "failed");
  } finally { await f.clean(); }
});

test("legacy direct protocol fixture produces explicit session-only coverage, not durable proof", async () => {
  const f = await runtimeFixture(false);
  try { await f.complete(); assert.equal(f.results[0].status, "completed"); assert.equal(f.results[0].outcomeCoverage, "session-only"); }
  finally { await f.clean(); }
});

test("a durable hook without complete task authority is rejected before any native startup", async () => {
  const f = await runtimeFixture(false);
  try {
    const native = new LocalCodexSession({} as any, f.binding, { ...f.hooks, nativeOutcomes: f.port });
    await assert.rejects(native.start({ token: "x".repeat(32), expiresAt: Date.now() + 60000 }), { code: "LOCAL_OUTCOME_AUTHORITY_REQUIRED" });
  } finally { await f.clean(); }
});

async function controllerFixture() {
  const parent = path.resolve(".data/native-outcome-controller-206"); await mkdir(parent, { recursive: true }); const root = await mkdtemp(path.join(parent, "owned-"));
  const actor = { actorId: randomUUID(), epoch: randomUUID() }, scope = { tenant: randomUUID(), project: randomUUID() };
  let journal: LocalAgentJournal | null = null, turn: ((binding: LocalSessionBinding, hooks: LocalCodexHooks) => Promise<void>) | undefined;
  const calls: any[] = [], writes: any[] = [], tasks = new Map<string, any>();
  const io: LocalAgentIO = { stateRoot: root, companyOrigin: "https://company.test", executable: path.join(root, "not-executed.exe"), runtime: localRuntimeLock,
    identity: async () => ({ ...actor }), localEpoch: async () => actor.epoch, chooseWorkspace: async () => root, consent: async () => true,
    approval: async () => "decline", changed: () => {}, read: async () => structuredClone(journal), write: async value => { journal = structuredClone(value); writes.push(structuredClone(value)); },
    request: async (url, options) => {
      calls.push({ url, ...options });
      const runtime = { pinned_version: localRuntimeLock.version, windows_x64_sha256: localRuntimeLock.sha256, role_keys: ["fullstack"] };
      if (url.endsWith("/runtime")) return { status: 200, body: runtime };
      if (url.endsWith("/desktop-executions")) { const task = { task_id: randomUUID(), state: "prepared", status: "queued", charged_micros: "13", accrued_micros: "13" }; tasks.set(task.task_id, task); return { status: 200, body: { ...task } }; }
      const task = tasks.get(url.split("/").at(-2)!); assert.ok(task);
      if (url.endsWith("/start")) { task.state = task.status = "running"; const s = startupFixture(task); return { status: 200, body: { ...s, runtime, skills: [], inference_path: "/v1/desktop-inference/v1", model: "fixture", effort: "low", role_instructions: "fixture", prompt: "fixture" } }; }
      if (url.endsWith("/turn-admission")) return startupTurnFixture(task, options?.body);
      if (url.endsWith("/heartbeat")) return { status: 200, body: { ...task } };
      if (url.endsWith("/finish")) { task.status = (options?.body as any).status === "unknown" ? "reconciling" : (options?.body as any).status === "completed" ? "succeeded" : "failed"; task.state = task.status === "reconciling" ? "reconciling" : "finished"; return { status: 200, body: { ...task } }; }
      if (url.endsWith("/cancel")) return { status: 200, body: { ...task } };
      throw new Error("Unexpected fixture route");
    } };
  const factory: LocalRuntimeFactory = (_profile, binding, hooks) => ({ start: async () => { assert.equal(binding.nativeOutcomesVersion, 1); assert.ok(binding.taskId); assert.equal(binding.epoch, actor.epoch); assert.ok(hooks.nativeOutcomes); },
    turn: async () => { await turn?.(binding, hooks); return { status: "completed", text: "partial retained", threadId: "thread", turnId: "turn", nativeTokenUsage: null, outcomeCoverage: "durable" }; },
    close: async () => {}, interrupt: async () => {}, revoke: async () => {} });
  const controller = new LocalAgentController(io, factory);
  const create = async () => { const s = (await controller.create(scope, "fullstack"))!; await controller.permission(s.id, "full-access"); return s; };
  const clean = async () => { await controller.close(); assert.equal(path.dirname(root), parent); await rm(root, { recursive: true, force: true }); };
  return { actor, scope, controller, io, factory, calls, writes, create, clean, setTurn: (fn: NonNullable<typeof turn>) => { turn = fn; }, journal: () => structuredClone(journal), setJournal: (j: LocalAgentJournal) => { journal = structuredClone(j); } };
}
const reserve = async (b: LocalSessionBinding, h: LocalCodexHooks, callId = "call") => {
  const binding: NativeOutcomeBinding = { sessionId: b.sessionId, taskId: b.taskId!, threadId: "thread", turnId: "turn", callId, grantId: b.grant.id,
    grantRevision: b.grant.revision, permissionMode: b.grant.mode };
  const ledger = await h.nativeOutcomes!.change({ type: "begin", binding, kind: "command", tool: "commandExecution", inputHash: nativeInputHash({ command: "not retained" }) });
  return ledger.entries.at(-1)!;
};

test("controller independently gates a native success from durable failures, preserves charges and reloads beyond event trimming", async () => {
  const f = await controllerFixture(); let restored: LocalAgentController | undefined;
  try { const s = await f.create();
    f.setTurn(async (b, h) => { const e = await reserve(b, h); await h.nativeOutcomes!.change({ type: "finish", ref: e.ref,
      evidence: { state: "failed", effect: "performed", code: "LOCAL_COMMAND_NONZERO_EXIT", repairable: false, partial: true, exitCode: 8 } });
      for (let i = 0; i < 550; i++) await h.event("fixture.unrelated", { index: i }); });
    await f.controller.send(s.id, "preserve original failure", 10000);
    const report = f.calls.find(c => c.url.endsWith("/finish")).body; assert.equal(report.status, "failed"); assert.equal(report.output, "partial retained");
    restored = new LocalAgentController(f.io, f.factory); const v = (await restored.list(f.scope)).sessions[0];
    assert.equal(v.nativeOutcomes.pending.length, 1); assert.equal(v.events.length, 500); assert.equal(v.task.charged_micros, "13");
    assert.equal(v.nativeOutcomes.pending[0].exitCode, 8);
    const independent = await f.create(); assert.notEqual(independent.id, s.id, "past ledger capacity/failure is session-local, not global denial");
  } finally { await restored?.close(); await f.clean(); }
});

test("controller persists pending-to-unknown on application restart before exposing recovery and never restarts tools", async () => {
  const f = await controllerFixture(); let restored: LocalAgentController | undefined;
  try { const s = await f.create(); f.setTurn(async (b, h) => { await reserve(b, h); });
    await f.controller.send(s.id, "unknown", 10000); const saved = f.journal()!;
    assert.equal(saved.sessions[0].nativeOutcomes!.entries[0].state, "pending"); const before = f.calls.length;
    restored = new LocalAgentController(f.io, f.factory); const v = (await restored.list(f.scope)).sessions[0];
    assert.equal(v.nativeOutcomes.pending[0].state, "unknown"); assert.equal(f.journal()!.sessions[0].nativeOutcomes!.entries[0].state, "unknown");
    assert.equal(f.calls.slice(before).some(c => c.url.endsWith("/start")), false); assert.equal(v.task.status, "reconciling");
    assert.equal(v.id, s.id);
  } finally { await restored?.close(); await f.clean(); }
});

test("controller fails closed on corrupt or missing durable ledger and does not reserve business work", async () => {
  const f = await controllerFixture(); let corrupt: LocalAgentController | undefined;
  try { await f.create(); const saved = f.journal()!; delete saved.sessions[0].nativeOutcomes; f.setJournal(saved);
    const before = f.calls.length; corrupt = new LocalAgentController(f.io, f.factory);
    await assert.rejects(corrupt.list(f.scope), { code: "LOCAL_OUTCOME_STATE_INVALID" });
    assert.equal(f.calls.slice(before).some(c => c.method === "POST"), false);
  } finally { await corrupt?.close().catch(() => {}); await f.clean(); }
});

test("controller journal write failure prevents later effects and retains the attempted pending record", async () => {
  const f = await controllerFixture();
  try { const s = await f.create(); const write = f.io.write;
    f.setTurn(async (b, h) => { f.io.write = async () => { throw new Error("storage failed"); };
      await assert.rejects(reserve(b, h), { code: "LOCAL_OUTCOME_STORAGE_FAILED" });
      f.io.write = write; await assert.rejects(reserve(b, h, "another"), { code: "LOCAL_OUTCOME_STORAGE_FAILED" }); });
    await f.controller.send(s.id, "storage error", 10000); const ledger = f.journal()!.sessions[0].nativeOutcomes!;
    assert.equal(ledger.storageFault, true); assert.equal(ledger.entries.length, 1); assert.equal(ledger.entries[0].state, "pending");
    assert.equal(f.calls.find(c => c.url.endsWith("/finish")).body.status, "unknown");
  } finally { await f.clean(); }
});
