import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LocalAgentController, type LocalAgentIO, type LocalAgentJournal, type LocalRuntimeFactory } from "../src/local-agent.js";
import { localRepairProtocol } from "../src/local-repair-continuation.js";
import { nativeHash, nativeOutcomeGate } from "../src/native-tool-outcomes.js";
import type { LocalSessionBinding, LocalTurnResult } from "../src/local-codex.js";

export type FirstOutcome = "succeeded" | "failed" | "unknown";
export interface CompanyTask {
  task_id: string; state: string; status: string; budget_micros: number; cancel_requested: boolean; lease_until: string;
  parent_id: string | null; previous_task_id: string | null;
  hold_id: string; prompt: string; thread: string; outcome: FirstOutcome; nativeStatus: LocalTurnResult["nativeStatus"];
  startup?: any; checkpoint?: any; finish?: any; launches: number; turns: number;
}
/** 211 controller contract fixture, NOT native E2E. Real controller/journal/reducer;
 * synthetic company dispatcher and in-process native peer. No executable is created or spawned.
 * Derived from the fully read 208 controller fixture, replacing its single global task with task-ID routing.
 * Same-session B is a sequential follow-up child (parent A), NOT an independent backend root.
 * Checkpoint acceptance is synthetic and proves controller isolation only; it does not establish backend child eligibility. */
export async function secondRootFixture() {
  const root = path.join(fileURLToPath(new URL("../../../.data/", import.meta.url)), "repair211-" + randomUUID());
  await mkdir(root, { recursive: true });
  const scope = { tenant: randomUUID(), project: randomUUID() }, actor = { actorId: randomUUID(), epoch: randomUUID() };
  const calls: { url: string; taskId?: string; route: string; body: any; key?: string }[] = [];
  const tasks = new Map<string, CompanyTask>(), bindings: LocalSessionBinding[] = [], prompts: string[] = [];
  const keys = new Map<string, string>(), snapshots: LocalAgentJournal[] = [], previousBySession = new Map<string, string>();
  let checkpointGuard: (task: CompanyTask) => boolean = () => true;
  let stored: LocalAgentJournal | null = null, nextOutcome: FirstOutcome = "succeeded";
  let nextNativeStatus: LocalTurnResult["nativeStatus"] = "completed";
  let admissionGate: (() => Promise<void>) | undefined, heartbeatOverride: ((task: CompanyTask) => any) | undefined;
  let closes = 0;
  const receipt = (t: CompanyTask) => ({ ...structuredClone(t), runtime: { pinned_version: "1.2.3", windows_x64_sha256: "b".repeat(64) },
    repair_protocol: localRepairProtocol, inference_path: "/v1/desktop-inference/v1", model: "fixture", effort: "max",
    skills: [], company_tools: [], role_instructions: "Frozen task instructions", prompt: t.prompt,
    credential: { token: "synthetic_211_token_not_a_secret", expires_at: t.startup.deadline_at } });
  const operation = () => stored!.sessions[0].operation!;
  const io: LocalAgentIO = {
    read: async () => structuredClone(stored), write: async j => { stored = structuredClone(j); snapshots.push(structuredClone(j)); },
    identity: async () => ({ ...actor }), localEpoch: async () => actor.epoch, chooseWorkspace: async () => root,
    consent: async () => true, approval: async () => "accept", changed: () => {}, stateRoot: root,
    companyOrigin: "https://fixture.invalid", executable: path.join(root, "never-created-or-launched.exe"),
    runtime: { version: "1.2.3", sha256: "b".repeat(64) },
    request: async (url, options) => {
      const body: any = options?.body, segments = new URL(url, "https://fixture.invalid").pathname.split("/").filter(Boolean);
      const at = segments.indexOf("desktop-executions"), taskId = at >= 0 ? segments[at + 1] : undefined;
      const route = at >= 0 ? segments[at + 2] ?? "create" : segments.at(-1)!;
      calls.push({ url, taskId, route, body: structuredClone(body), key: options?.idempotencyKey });
      if (options?.idempotencyKey) {
        const index = `${taskId ?? "new-" + options.idempotencyKey}:${route}`;
        const prior = keys.get(index); if (prior) assert.equal(options.idempotencyKey, prior); else keys.set(index, options.idempotencyKey);
      }
      if (url.endsWith("/runtime")) return { status: 200, body: { role_keys: ["fullstack"], pinned_version: "1.2.3", windows_x64_sha256: "b".repeat(64) } };
      if (at >= 0 && !taskId && options?.method === "POST") {
        const previous = previousBySession.get(body.local_session_id) ?? null;
        const id = randomUUID(), t: CompanyTask = { task_id: id, parent_id: previous, previous_task_id: previous, state: "prepared", status: "queued", budget_micros: body.budget_micros,
          cancel_requested: false, lease_until: new Date(Date.now() + 45000).toISOString(), hold_id: randomUUID(),
          prompt: body.prompt, thread: "thread-" + id, outcome: nextOutcome, nativeStatus: nextNativeStatus, launches: 0, turns: 0 };
        tasks.set(id, t); previousBySession.set(body.local_session_id, id); return { status: 201, body: structuredClone(t) };
      }
      const t = taskId ? tasks.get(taskId) : undefined;
      assert.ok(t, "Every non-create company route must select an existing task ID: " + url);
      if (route === "start") {
        t.state = t.status = "running";
        t.startup = { protocol: "desktop-startup-recovery-v1", attempt: 1, max_attempts: 2, state: "preparing", fencing_token: randomUUID(),
          contract_sha256: nativeHash("frozen-contract:" + t.task_id + ":" + t.prompt), deadline_at: new Date(Date.now() + 300000).toISOString() };
        return { status: 200, body: receipt(t) };
      }
      if (route === "turn-admission") {
        assert.equal(body.startup_fencing_token, t.startup.fencing_token); t.startup.state = "turn_admitted";
        return { status: 200, body: { admitted: true, task_id: t.task_id, startup_fencing_token: t.startup.fencing_token } };
      }
      if (route === "heartbeat") {
        t.lease_until = new Date(Date.now() + 45000).toISOString();
        return { status: 200, body: { ...structuredClone(t), ...(t.checkpoint ? { repair: structuredClone(t.checkpoint) } : {}), ...heartbeatOverride?.(t) } };
      }
      if (route === "repair-checkpoint") {
        if (!checkpointGuard(t)) return { status: 409, body: { error: { code: "LOCAL_REPAIR_NOT_AVAILABLE" } } };
        const saved = operation(); assert.equal(saved.taskId, t.task_id); assert.equal(saved.phase, "repair_suspending");
        assert.equal(saved.repair!.checkpointKey, options?.idempotencyKey); assert.ok(closes >= t.launches);
        assert.equal(saved.budget, t.budget_micros); assert.equal(body.native_status, "completed");
        assert.equal(body.ledger_sha256, saved.repair!.seal.ledgerSha256);
        t.checkpoint = { protocol: localRepairProtocol, id: randomUUID(), state: "waiting", revision: 1, task_id: t.task_id,
          thread_id: body.thread_id, turn_id: body.turn_id, ledger_sha256: body.ledger_sha256, grant: body.grant,
          source_startup_attempt: 1, source_startup_recovery_sha256: null,
          failures: body.failures.map((e: any) => Object.fromEntries(Object.entries(e).reverse())),
          deadline_at: t.startup.deadline_at, remaining_budget_micros: String(t.budget_micros - 10000) };
        t.state = "repair_pending"; t.status = "needs_input"; return { status: 200, body: { repair: structuredClone(t.checkpoint) } };
      }
      if (route === "repair-continuation") {
        await admissionGate?.(); const saved = operation(); assert.equal(saved.taskId, t.task_id); assert.equal(saved.repair!.admissionRequested, true);
        assert.equal(body.checkpoint_id, t.checkpoint.id); assert.equal(body.expected_revision, 1); assert.equal("budget" in body, false);
        assert.equal(t.checkpoint.state, "waiting"); t.checkpoint.state = "preparing"; t.checkpoint.revision = 2;
        t.state = t.status = "running"; t.startup.fencing_token = randomUUID();
        return { status: 200, body: { ...receipt(t), repair: { ...structuredClone(t.checkpoint), continuation_key: randomUUID() } } };
      }
      if (route === "repair-turn-admission") {
        assert.equal(operation().repair!.turnConsumed, true); assert.equal(body.startup_fencing_token, t.startup.fencing_token);
        assert.equal(body.expected_revision, 2); t.checkpoint.state = "turn_admitted"; t.checkpoint.revision = 3;
        return { status: 200, body: { admitted: true, task_id: t.task_id, startup_fencing_token: t.startup.fencing_token, repair: structuredClone(t.checkpoint) } };
      }
      if (route === "repair") return { status: 200, body: { repair: structuredClone(t.checkpoint) } };
      if (route === "finish") {
        t.finish = structuredClone(body); t.state = body.status === "unknown" ? "reconciling" : "finished";
        t.status = body.status === "unknown" ? "reconciling" : body.status === "completed" ? "succeeded" : "failed";
        if (t.checkpoint) { t.checkpoint.state = "closed"; t.checkpoint.revision++; }
        return { status: 200, body: { ...structuredClone(t), repair: undefined } };
      }
      if (route === "cancel") {
        t.state = "finished"; t.status = "cancelled"; t.cancel_requested = true;
        if (t.checkpoint) { t.checkpoint.state = "closed"; t.checkpoint.revision++; }
        return { status: 200, body: { ...structuredClone(t), repair: undefined } };
      }
      throw new Error("Unexpected synthetic route: " + url);
    },
  };
  const factory: LocalRuntimeFactory = (_profile, b, h) => {
    const t = tasks.get(b.taskId!)!; assert.ok(t); t.launches++; bindings.push(structuredClone(b));
    return { start: async () => {}, close: async () => { closes++; }, interrupt: async () => {}, revoke: async () => {},
      turn: async prompt => {
        t.turns++; prompts.push(prompt); const turnId = "turn-" + t.task_id + "-" + t.turns;
        const before = await h.nativeOutcomes!.read();
        const source = before.entries.find(e => e.binding.taskId === t.task_id && e.state === "failed" && !e.resolvedBy);
        if (b.repairContinuation) {
          assert.equal(b.repairContinuation.taskId, t.task_id); assert.ok(source);
          assert.notEqual(source.binding.turnId, turnId); assert.ok(prompt.includes(source.ref));
        }
        const ledger = await h.nativeOutcomes!.change({ type: "begin", binding: { sessionId: b.sessionId, taskId: t.task_id,
          threadId: t.thread, turnId, callId: "call-" + t.task_id + "-" + t.turns, grantId: b.grant.id,
          grantRevision: b.grant.revision, permissionMode: b.grant.mode }, kind: "company", tool: "fixture_tool",
          inputHash: nativeHash("task-input:" + t.task_id + ":" + t.turns), ...(b.repairContinuation ? { repairOf: source!.ref } : {}) });
        const entry = ledger.entries.at(-1)!, result = b.repairContinuation ? "succeeded" : t.outcome;
        await h.nativeOutcomes!.change({ type: "finish", ref: entry.ref, evidence: result === "succeeded"
          ? { state: "succeeded", effect: "performed", code: "FIXTURE_TOOL_SUCCEEDED", repairable: false, partial: false }
          : { state: result, effect: result === "unknown" ? "unknown" : "not_performed", code: "FIXTURE_INPUT_INVALID", repairable: result === "failed", partial: false } });
        const sealed = await h.nativeOutcomes!.change({ type: "seal", taskId: t.task_id, turnId });
        return { threadId: t.thread, turnId, status: nativeOutcomeGate(sealed) === "completed" ? "completed" : "failed", nativeStatus: t.nativeStatus,
          text: result === "succeeded" ? "Delivered exact task" : "Not delivered", nativeTokenUsage: null, outcomeCoverage: "durable",
          nativeSeal: { protocol: 1, taskId: t.task_id, sessionId: b.sessionId, threadId: t.thread, turnId,
            ledgerSha256: nativeHash(JSON.stringify(sealed)), contractSha256: b.contractSha256! } };
      } };
  };
  const controller = new LocalAgentController(io, factory);
  return { root, actor, calls, tasks, keys, bindings, prompts, snapshots, controller,
    journal: () => structuredClone(stored!), operation: () => structuredClone(operation()),
    liveRecord: () => (controller as any).journal.sessions[0],
    create: async () => { const s = await controller.create(scope, "fullstack"); await controller.permission(s!.id, "full-access"); return s!; },
    next: (outcome: FirstOutcome, nativeStatus: LocalTurnResult["nativeStatus"] = "completed") => { nextOutcome = outcome; nextNativeStatus = nativeStatus; },
    checkpointGuard: (guard: typeof checkpointGuard) => { checkpointGuard = guard; },
    gate: (value: typeof admissionGate) => { admissionGate = value; }, heartbeat: (value: typeof heartbeatOverride) => { heartbeatOverride = value; },
    taskCalls: (id: string, route?: string) => calls.filter(c => c.taskId === id && (!route || c.route === route)),
    clean: async () => { await controller.close(); await rm(root, { recursive: true, force: true }); } };
}
export const correction = (view: any) => ({ checkpointId: view.repairPending.id, expectedRevision: view.repairPending.revision, correction: "Correct only this task exact failed reference" });
