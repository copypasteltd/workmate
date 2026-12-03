import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalAgentController, type LocalAgentIO, type LocalAgentJournal, type LocalRuntimeFactory } from "../src/local-agent.js";
import { LocalCodexStartupFailure, type LocalCodexHooks, type LocalSessionBinding, type LocalTurnResult } from "../src/local-codex.js";
import type { LocalPendingInput } from "../src/local-input.js";
import { localRepairProtocol, type LocalRepairPublic, type LocalWorkflowRepairSource } from "../src/local-repair-continuation.js";
import { nativeHash, nativeOutcomeGate, nativeWorkflowOutcomeGate, type NativeOutcomeBinding, type NativeOutcomeLedger } from "../src/native-tool-outcomes.js";

/** Authored only; UNEXECUTED. Actual public controller and startup/repair coordinators,
 * with explicit in-memory company I/O and a synthetic native peer. No Codex,
 * provider, binary, network, browser, process or virtualization is run by this peer.
 * This fixture cannot prove SQL/HTTP, executable integrity or application acceptance. */
const stepBudget = 100000;
const rootPrompt = "ORIGINAL_ROOT_REQUEST_225";
const childPrompt = "ORIGINAL_CHILD_REQUEST_225";
const correction = "Use the corrected exact parameter on the original failed reference";
const runtime = { version: "1.2.3", sha256: "b".repeat(64) };
const runtimeBody = { pinned_version: runtime.version, windows_x64_sha256: runtime.sha256, role_keys: ["workflow-consultant", "fullstack"] };
const clone = <T>(value: T): T => structuredClone(value);
const object = (value: unknown): Record<string, unknown> => {
  assert.ok(value && typeof value === "object" && !Array.isArray(value));
  return value as Record<string, unknown>;
};
function canonical(value: unknown): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  const row = object(value);
  return "{" + Object.keys(row).sort().map(key => JSON.stringify(key) + ":" + canonical(row[key])).join(",") + "}";
}
function inputCards(value: unknown): LocalPendingInput[] {
  if (!value || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap(inputCards);
  const row = value as Record<string, unknown>;
  if (typeof row.requestId === "string" && Array.isArray(row.questions)) return [row as unknown as LocalPendingInput];
  return Object.values(row).flatMap(inputCards);
}
type Startup = { protocol: "desktop-startup-recovery-v1"; attempt: 1 | 2; max_attempts: 2; state: string;
  fencing_token: string; contract_sha256: string; deadline_at: string };
type Task = { task_id: string; state: string; status: string; budget_micros: number;
  cancel_requested: boolean; charged_micros: string; accrued_micros: string; lease_until: string; startup?: Startup };
type SavedCall = { url: string; method?: string; body: Record<string, unknown>; key?: string; journal: LocalAgentJournal | null };
type Peer = { binding: LocalSessionBinding; hooks: LocalCodexHooks; closed: boolean; starts: number; turns: number; prompts: string[]; atCreation: LocalAgentJournal };

type Fault = "recovery-ack" | "admission" | "turn" | "recovery-hash" | "workflow-hash";
async function fixture(lost?: Fault) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "workflow-controller225-"));
  const scope = { tenant: randomUUID(), project: randomUUID() }, actor = { actorId: randomUUID(), epoch: randomUUID() };
  const childId = randomUUID(), childSession = randomUUID(), runId = randomUUID(), workflowId = randomUUID();
  const definition = { steps: [{ kind: "codex", role_key: "fullstack", prompt: childPrompt, budget_micros: stepBudget }] };
  const definitionHash = nativeHash(canonical(definition));
  const run = { id: runId, workflow_id: workflowId, version: 4, revision: 1, state: "running", cursor: 0,
    authorized: false, execution_location: "desktop", active_task: null as string | null,
    input_hash: null, results: [] as Record<string, unknown>[], definition };
  let stored: LocalAgentJournal | null = null, rootTask: Task | undefined, childTask: Task | undefined;
  let repair: LocalRepairPublic | undefined, fields: Record<string, unknown> | undefined, parentRef = "", failureRef = "";
  let beforeRootResult: NativeOutcomeLedger | undefined, ended = false;
  let startupA: Startup | undefined, recoveryEffects = 0;
  let recoveryIntent: { key: string; body: Record<string, unknown>; receipt: Record<string, unknown>; sourceHash: string } | undefined;
  let fenceB: string | undefined, fenceC: string | undefined;
  const calls: SavedCall[] = [], peers: Peer[] = [], persisted: LocalAgentJournal[] = [], notices = new Set<() => void>();
  const notify = () => { for (const notice of [...notices]) notice(); };
  const journal = () => { assert.ok(stored); return clone(stored); };
  const record = () => journal().sessions[0];
  const ledger = () => { const value = record().nativeOutcomes; assert.ok(value); return value; };
  const savedChild = () => { const value = record().operation?.workflow; assert.ok(value); return value; };
  const pendingParent = () => {
    const value = ledger().entries.find(entry => entry.ref === parentRef);
    assert.ok(value, "workflow_run must exist in the real durable journal");
    assert.equal(value.state, "pending"); assert.equal(value.tool, "workflow_run");
    assert.equal(value.resolvedBy, undefined);
    if (childTask && run.state === "running") {
      assert.equal(run.revision, 3); assert.equal(run.cursor, 0);
      assert.equal(run.active_task, childId); assert.deepEqual(run.results, []);
      assert.equal(childTask.budget_micros, stepBudget); assert.equal(rootTask!.budget_micros, 200000);
    }
    return value;
  };
  const taskFor = (id: string) => {
    const value = id === rootTask?.task_id ? rootTask : id === childId ? childTask : undefined;
    assert.ok(value, "Unexpected fake task " + id); return value;
  };
  const receipt = (task: Task) => {
    assert.ok(task.startup);
    return { ...clone(task), runtime: clone(runtimeBody), repair_protocol: localRepairProtocol,
      inference_path: "/v1/desktop-inference/v1", model: "synthetic-protocol-peer", effort: "max", skills: [], company_tools: [],
      role_instructions: "Frozen original instructions", prompt: task.task_id === childId ? childPrompt : rootPrompt,
      credential: { token: "ONLY_PROTOCOL_FIXTURE_NOT_A_REAL_CREDENTIAL", expires_at: task.startup.deadline_at } };
  };
  const source = (): LocalWorkflowRepairSource => {
    assert.ok(rootTask);
    return { run_id: runId, root_task_id: rootTask.task_id, cursor: 0, run_revision: run.revision,
      definition_sha256: definitionHash, input_hash: null,
      // Deliberately synthetic server-owned proof; never presented as SQL proof.
      source_sha256: nativeHash(canonical({ root: rootTask.task_id, runId, recovery: recoveryIntent!.sourceHash, fenceB })) };
  };
  const io: LocalAgentIO = {
    read: async () => clone(stored), write: async value => { stored = clone(value); persisted.push(clone(value)); },
    identity: async () => ({ ...actor }), localEpoch: async () => actor.epoch,
    chooseWorkspace: async () => directory, consent: async () => true, approval: async () => "decline", changed: notify,
    stateRoot: directory, companyOrigin: "https://protocol-fixture.invalid", runtime,
    // No file is created here, and the injected factory never spawns anything.
    executable: path.join(directory, "MUST_NEVER_LAUNCH_CODEX.exe"),
    request: async (url, options) => {
      const body = options?.body === undefined ? {} : object(options.body);
      calls.push({ url, method: options?.method, body: clone(body), key: options?.idempotencyKey, journal: clone(stored) });
      if (url.endsWith("/runtime")) return { status: 200, body: clone(runtimeBody) };
      if (url.endsWith("/desktop-executions")) {
        assert.equal(options?.method, "POST"); assert.equal(rootTask, undefined, "No second root/hold");
        rootTask = { task_id: randomUUID(), state: "prepared", status: "queued", budget_micros: Number(body.budget_micros),
          cancel_requested: false, charged_micros: "0", accrued_micros: "0", lease_until: new Date(Date.now() + 45000).toISOString() };
        return { status: 201, body: clone(rootTask) };
      }
      if (url.includes("/workflow-runs/")) {
        assert.ok(url.includes("/" + rootTask!.task_id + "/workflow-runs/" + runId));
        pendingParent();
        if (url.endsWith("/decision")) {
          assert.equal(body.expected_revision, 1); assert.equal(body.definition_hash, definitionHash);
          assert.equal(body.stage, "launch"); assert.equal(body.decision, "approve");
          run.authorized = true; run.revision = 2;
        } else if (url.endsWith("/advance")) {
          assert.equal(body.expected_revision, run.revision);
          assert.equal(savedChildOrUndefined()?.phase === "repair_pending", false, "No advance during unresolved input");
          if (!childTask) {
            assert.equal(run.authorized, true);
            const r = record(); fields = { device_id: journal().deviceId, local_session_id: childSession, workspace_hash: r.workspaceHash,
              runtime_version: runtime.version, runtime_sha256: runtime.sha256 };
            childTask = { task_id: childId, state: "prepared", status: "queued", budget_micros: stepBudget, cancel_requested: false,
              charged_micros: "0", accrued_micros: "0", lease_until: new Date(Date.now() + 45000).toISOString() };
            run.active_task = childId; run.revision = 3;
            return { status: 200, body: { run: clone(run), action: "codex", child: { task_id: childId, role_key: "fullstack", fields: clone(fields) } } };
          }
          assert.equal(childTask.status, "succeeded", "Failed/unknown repair must not advance");
          assert.equal(savedChild().phase, "finished");
          assert.equal(nativeWorkflowOutcomeGate(ledger(), savedChild().parentOutcome!), "completed");
          run.results.push({ cursor: 0, task_id: childId, status: "succeeded", charged_micros: childTask.charged_micros });
          run.cursor = 1; run.revision++; run.active_task = null; run.state = "succeeded";
          return { status: 200, body: { run: clone(run), action: "terminal" } };
        }
        return { status: 200, body: { run: clone(run) } };
      }
      const segments = url.split("/"), suffix = segments.at(-1)!, task = taskFor(segments.at(-2)!);
      if (suffix === "start") {
        assert.equal(task.startup, undefined, "Original startup occurs once per task");
        task.state = task.status = "running";
        task.startup = { protocol: "desktop-startup-recovery-v1", attempt: 1, max_attempts: 2, state: "preparing",
          fencing_token: randomUUID(), contract_sha256: nativeHash("contract:" + task.task_id), deadline_at: new Date(Date.now() + 300000).toISOString() };
        if (task.task_id === childId) startupA = clone(task.startup);
        return { status: 200, body: receipt(task) };
      }
      if (suffix === "startup-recovery") {
        assert.equal(task.task_id, childId); pendingParent(); assert.ok(startupA);
        const saved = savedChild().startup!;
        assert.equal(saved.attempt, 1); assert.equal(saved.launchAttempt, undefined);
        assert.equal(saved.recovery!.state, "pending"); assert.equal(options?.method, "POST");
        assert.equal(options?.idempotencyKey, saved.recovery!.key); assert.deepEqual(body, saved.recovery!.body);
        assert.equal(body.stage, "initialize"); assert.equal(body.expected_attempt, 1);
        assert.equal(body.startup_fencing_token, startupA.fencing_token); assert.equal(body.contract_sha256, startupA.contract_sha256);
        for (const [key, value] of Object.entries(fields!)) assert.equal(body[key], value);
        assert.equal("budget_micros" in body || "deadline_at" in body, false);
        const childPeers = peers.filter(peer => peer.binding.taskId === childId);
        assert.equal(childPeers.length, 1); assert.equal(childPeers[0].closed, true); assert.equal(childPeers[0].turns, 0);
        if (recoveryIntent) {
          assert.equal(options?.idempotencyKey, recoveryIntent.key); assert.deepEqual(body, recoveryIntent.body);
          // Lost ACK is only a readback of the original intent: no allocation/rotation.
          assert.equal(task.startup!.fencing_token, fenceB); assert.equal(recoveryEffects, 1);
          return { status: 200, body: clone(recoveryIntent.receipt) };
        }
        assert.ok(options?.idempotencyKey); recoveryEffects++; fenceB = randomUUID();
        task.startup = { ...clone(startupA), attempt: 2, fencing_token: fenceB };
        assert.notEqual(fenceB, startupA.fencing_token);
        recoveryIntent = { key: options.idempotencyKey, body: clone(body), receipt: receipt(task),
          sourceHash: nativeHash(canonical({ key: options.idempotencyKey, body, original: startupA, recovered: task.startup })) };
        if (lost === "recovery-ack") throw new Error("Synthetic accepted recovery ACK lost; read original intent only");
        return { status: 200, body: clone(recoveryIntent.receipt) };
      }
      if (suffix === "turn-admission") {
        const startup = task.task_id === childId ? savedChild().startup! : record().operation!.startup!;
        assert.ok(startup.turnKey); assert.equal(options?.idempotencyKey, startup.turnKey);
        assert.equal(startup.launchAttempt, startup.attempt);
        if (task.task_id === childId) {
          assert.equal(startup.attempt, 2); assert.equal(startup.recovery!.state, "ready");
          assert.equal(startup.fencingToken, fenceB); assert.equal(startup.deadlineAt, Date.parse(startupA!.deadline_at));
          assert.equal(startup.contractSha256, startupA!.contract_sha256); pendingParent();
        }
        assert.equal(body.startup_fencing_token, task.startup!.fencing_token); task.startup!.state = "turn_admitted";
        return { status: 200, body: { admitted: true, task_id: task.task_id, startup_fencing_token: task.startup!.fencing_token } };
      }
      if (suffix === "heartbeat") return { status: 200, body: { ...clone(task), ...(task.task_id === childId && repair ? { repair: clone(repair) } : {}) } };
      if (suffix === "tools") {
        assert.equal(task, rootTask); assert.equal(body.tool, "workflow_run");
        const parent = pendingParent();
        assert.equal(parent.binding.callId, body.call_id); assert.equal(parent.binding.threadId, body.thread_id); assert.equal(parent.binding.turnId, body.turn_id);
        return { status: 200, body: { output: { run: clone(run), definition_hash: definitionHash, customer_confirmation_required: true,
          step_budget_micros: stepBudget, budget_excludes_current_consultant: true } } };
      }
      if (suffix.startsWith("repair")) {
        assert.equal(task.task_id, childId); pendingParent();
        const child = savedChild(), saved = child.repair; assert.ok(saved);
        if (suffix === "repair-checkpoint") {
          assert.equal(child.phase, "repair_suspending"); assert.equal(record().operation!.phase, "native_running");
          const childPeers = peers.filter(peer => peer.binding.taskId === childId);
          assert.equal(childPeers.length, 2); assert.ok(childPeers.every(peer => peer.closed), "Both startup peers closed before checkpoint");
          assert.deepEqual(childPeers.map(peer => peer.turns), [0, 1]);
          assert.equal(saved.sourceStartupAttempt, 2); assert.equal(saved.sourceFencingToken, fenceB);
          assert.equal(child.startup!.attempt, 2); assert.equal(child.startup!.recovery!.state, "ready");
          assert.equal(saved.deadlineAt, Date.parse(startupA!.deadline_at));
          assert.equal(body.startup_fencing_token, fenceB); assert.equal(body.contract_sha256, startupA!.contract_sha256);
          assert.equal(child.budget, stepBudget); assert.equal(saved.originalBudget, stepBudget);
          assert.equal(options?.idempotencyKey, saved.checkpointKey); assert.equal(body.native_status, "completed");
          assert.equal(body.ledger_sha256, nativeHash(JSON.stringify(ledger())));
          assert.equal(body.ledger_sha256, saved.seal.ledgerSha256);
          assert.deepEqual(body.failures, saved.failures); assert.equal(nativeOutcomeGate(ledger()), "unknown");
          assert.equal(nativeWorkflowOutcomeGate(ledger(), child.parentOutcome!), "failed");
          repair = { protocol: localRepairProtocol, id: randomUUID(), state: "waiting", revision: 1, task_id: childId,
            thread_id: String(body.thread_id), turn_id: String(body.turn_id), ledger_sha256: String(body.ledger_sha256), grant: clone(saved.grant),
            failures: clone(saved.failures), deadline_at: task.startup!.deadline_at, remaining_budget_micros: "90000",
            source_startup_attempt: 2, source_startup_recovery_sha256: recoveryIntent!.sourceHash, workflow_source: source() };
          assert.match(repair.source_startup_recovery_sha256!, /^[a-f0-9]{64}$/);
          assert.deepEqual(Object.keys(repair.workflow_source!).sort(), ["run_id", "root_task_id", "cursor", "run_revision", "definition_sha256", "input_hash", "source_sha256"].sort());
          task.accrued_micros = "30";
          task.state = "repair_pending"; task.status = "needs_input";
          return { status: 200, body: { repair: clone(repair) } };
        }
        if (suffix === "repair") return { status: 200, body: { repair: clone(repair) } };
        assert.ok(repair); assert.deepEqual(child.fields, fields);
        for (const [key, value] of Object.entries(fields!)) assert.equal(body[key], value, "Same child native identity");
        assert.equal("budget" in body || "budget_micros" in body, false);
        assert.equal(body.checkpoint_id, repair.id);
        if (suffix === "repair-continuation") {
          assert.equal(options?.idempotencyKey, saved.admitKey); assert.equal(saved.admissionRequested, true);
          assert.equal(saved.launchConsumed, undefined); assert.equal(body.expected_revision, 1); assert.equal(body.correction, correction);
          assert.deepEqual(saved.workflowSource, repair.workflow_source);
          assert.equal(saved.sourceStartupAttempt, 2); assert.equal(saved.sourceFencingToken, fenceB);
          assert.equal(saved.deadlineAt, Date.parse(startupA!.deadline_at)); assert.equal(task.accrued_micros, "30");
          repair.state = "preparing"; repair.revision = 2; task.state = task.status = "running"; fenceC = task.startup!.fencing_token = randomUUID();
          assert.notEqual(fenceC, fenceB); assert.notEqual(fenceC, startupA!.fencing_token);
          if (lost === "recovery-hash") repair.source_startup_recovery_sha256 = nativeHash("changed recovery proof");
          if (lost === "workflow-hash") repair.workflow_source!.source_sha256 = nativeHash("changed workflow proof");
          if (lost === "admission") throw new Error("Synthetic accepted continuation ACK lost");
          return { status: 200, body: { ...receipt(task), repair: { ...clone(repair), continuation_key: randomUUID() } } };
        }
        assert.equal(suffix, "repair-turn-admission");
        assert.equal(options?.idempotencyKey, saved.turnAdmitKey); assert.equal(saved.launchConsumed, true); assert.equal(saved.turnConsumed, true);
        assert.equal(body.expected_revision, 2); assert.equal(body.startup_fencing_token, task.startup!.fencing_token);
        assert.equal(saved.sourceStartupAttempt, 2); assert.equal(body.startup_fencing_token, fenceC);
        repair.state = "turn_admitted"; repair.revision = 3;
        if (lost === "turn") throw new Error("Synthetic admitted repair-turn ACK lost");
        return { status: 200, body: { admitted: true, task_id: childId, startup_fencing_token: task.startup!.fencing_token, repair: clone(repair) } };
      }
      if (suffix === "cancel") { task.cancel_requested = true; return { status: 200, body: clone(task) }; }
      if (suffix === "finish") {
        if (task.task_id === childId) {
          pendingParent(); assert.notEqual(savedChild().phase, "repair_pending", "No child finish while input awaits");
          assert.equal(body.status === "completed", nativeWorkflowOutcomeGate(ledger(), savedChild().parentOutcome!) === "completed");
        } else if (body.status === "completed") {
          assert.equal(run.state, "succeeded"); assert.equal(nativeOutcomeGate(ledger()), "completed");
        }
        task.state = body.status === "unknown" ? "reconciling" : "finished";
        task.status = body.status === "unknown" ? "reconciling" : body.status === "completed" ? "succeeded" : "failed";
        if (task.task_id === childId && body.status === "completed") { assert.equal(task.accrued_micros, "60"); }
        task.charged_micros = task.task_id === childId ? task.accrued_micros : "7";
        return { status: 200, body: clone(task) };
      }
      throw new Error("Unexpected fake protocol route " + url);
    },
  };
  const savedChildOrUndefined = () => record().operation?.workflow;
  const factory: LocalRuntimeFactory = (profile, binding, hooks) => {
    assert.equal(profile.executable, io.executable);
    const peer: Peer = { binding: clone(binding), hooks, closed: false, starts: 0, turns: 0, prompts: [], atCreation: journal() }; peers.push(peer);
    if (binding.repairContinuation) assert.equal(savedChild().repair!.launchConsumed, true, "Persist launch consumption before factory");
    const outcomeBinding = (threadId: string, turnId: string, callId: string): NativeOutcomeBinding => ({
      sessionId: binding.sessionId, taskId: binding.taskId!, threadId, turnId, callId,
      grantId: binding.grant.id, grantRevision: binding.grant.revision, permissionMode: binding.grant.mode });
    const seal = async (threadId: string, turnId: string, text: string, status: LocalTurnResult["status"]): Promise<LocalTurnResult> => {
      const full = await hooks.nativeOutcomes!.change({ type: "seal", taskId: binding.taskId!, turnId });
      return { status, nativeStatus: "completed", text, threadId, turnId, nativeTokenUsage: null, outcomeCoverage: "durable",
        nativeSeal: { protocol: 1, taskId: binding.taskId!, sessionId: binding.sessionId, threadId, turnId,
          ledgerSha256: nativeHash(JSON.stringify(full)), contractSha256: binding.contractSha256! } };
    };
    return {
      start: async () => {
        peer.starts++; await hooks.authorize();
        if (binding.taskId === childId) {
          const saved = savedChild(), childPeers = peers.filter(value => value.binding.taskId === childId);
          pendingParent();
          if (binding.repairContinuation) {
            assert.equal(saved.repair!.admissionRequested, true); assert.equal(saved.repair!.launchConsumed, true);
            assert.equal(saved.repair!.sourceStartupAttempt, 2); assert.equal(saved.repair!.rotatedFencingToken, fenceC);
          } else {
            assert.equal(saved.startup!.launchAttempt, childPeers.length);
            if (childPeers.length === 1) throw new LocalCodexStartupFailure("LOCAL_CODEX_INITIALIZE_FAILED", "initialize");
            assert.equal(childPeers.length, 2, "No third ordinary startup");
            assert.equal(saved.startup!.attempt, 2); assert.equal(saved.startup!.recovery!.state, "ready");
            assert.equal(saved.startup!.fencingToken, fenceB);
          }
        }
      },
      close: async () => { peer.closed = true; }, interrupt: async () => {}, revoke: async () => {},
      turn: async (prompt, signal) => {
        peer.turns++; peer.prompts.push(prompt); await hooks.authorize();
        if (!binding.workflowParentOutcome) {
          assert.equal(binding.taskId, rootTask!.task_id); assert.equal(peers.length, 1);
          const call = { tool: "workflow_run", arguments: { workflow_id: workflowId, version: run.version }, callId: "workflow-root-call",
            threadId: "root-thread-225", turnId: "root-turn-225" };
          const begun = await hooks.nativeOutcomes!.change({ type: "begin", binding: outcomeBinding(call.threadId, call.turnId, call.callId),
            kind: "company", tool: "workflow_run", inputHash: nativeHash(JSON.stringify(call.arguments)) });
          parentRef = begun.entries.at(-1)!.ref; pendingParent();
          try {
            const output: unknown = await hooks.companyTool!(call, signal ?? new AbortController().signal);
            assert.equal(object(object(output).run).state, "succeeded"); pendingParent(); beforeRootResult = ledger();
            await hooks.nativeOutcomes!.change({ type: "finish", ref: parentRef,
              evidence: { state: "succeeded", effect: "performed", code: "FIXTURE_WORKFLOW_SUCCEEDED", repairable: false, partial: false } });
            return seal(call.threadId, call.turnId, "Workflow completed after exact child repair", "completed");
          } catch (error) {
            beforeRootResult = ledger();
            // An uncertain child cannot be converted into a successful parent.
            await hooks.nativeOutcomes!.change({ type: "finish", ref: parentRef,
              evidence: { state: "unknown", effect: "unknown", code: "FIXTURE_WORKFLOW_UNCONFIRMED", repairable: false, partial: false } }).catch(() => {});
            return seal(call.threadId, call.turnId, "Workflow requires reconciliation: " + (error instanceof Error ? error.message : String(error)), "failed");
          }
        }
        pendingParent(); assert.equal(binding.sessionId, childSession); assert.equal(binding.taskId, childId);
        assert.deepEqual(binding.workflowParentOutcome, savedChild().parentOutcome);
        const correcting = !!binding.repairContinuation, turnId = correcting ? "child-repair-turn-225" : "child-first-turn-225";
        if (correcting) {
          assert.equal(savedChild().repair!.turnConsumed, true); assert.equal(binding.repairContinuation!.sourceThreadId, "child-thread-225");
          assert.equal(binding.repairContinuation!.sourceTurnId, "child-first-turn-225");
          assert.ok(prompt.includes(failureRef)); assert.ok(prompt.includes(correction)); assert.equal(prompt.includes(childPrompt), false);
        }
        const begun = await hooks.nativeOutcomes!.change({ type: "begin", binding: outcomeBinding("child-thread-225", turnId, correcting ? "child-repair-call-225" : "child-first-call-225"),
          kind: "company", tool: "fixture_write", inputHash: nativeHash(correcting ? "corrected parameter" : "invalid parameter"), ...(correcting ? { repairOf: failureRef } : {}) });
        const entry = begun.entries.at(-1)!; if (!correcting) failureRef = entry.ref;
        await hooks.nativeOutcomes!.change({ type: "finish", ref: entry.ref, evidence: correcting
          ? { state: "succeeded", effect: "performed", code: "FIXTURE_WRITE_SUCCEEDED", repairable: false, partial: false }
          : { state: "failed", effect: "not_performed", code: "FIXTURE_INPUT_INVALID", repairable: true, partial: false } });
        pendingParent();
        childTask!.accrued_micros = correcting ? "60" : "30";
        return seal("child-thread-225", turnId, correcting ? "Exact failed write corrected" : "No write performed; explicit correction needed", correcting ? "completed" : "failed");
      },
    };
  };
  const controller = new LocalAgentController(io, factory);
  const waitInput = async (questionId: string) => {
    for (let count = 0; count < 200; count++) {
      let wake!: () => void; const changed = new Promise<void>(resolve => { wake = resolve; }); notices.add(wake);
      try {
        const state = (await controller.list(scope)).sessions[0];
        const card = inputCards(state).find(value => value.questions.some(question => question.id === questionId));
        if (card) return card;
        assert.equal(ended, false, "Controller settled before expected " + questionId);
        await changed;
      } finally { notices.delete(wake); }
    }
    throw new Error("Too many state changes before " + questionId);
  };
  const start = async () => {
    const session = await controller.create(scope, "workflow-consultant"); assert.ok(session);
    await controller.permission(session.id, "full-access");
    const sending = controller.send(session.id, rootPrompt, 200000);
    const outcome = sending.then(value => { ended = true; notify(); return { value }; }, error => { ended = true; notify(); return { error }; });
    return { session, outcome };
  };
  const reachCorrection = async () => {
    const started = await start(), launch = await waitInput("workflow_decision");
    assert.ok(launch.questions[0].question.includes(definitionHash));
    await controller.answer(started.session.id, launch.requestId, { workflow_decision: { answers: ["批准 / Approve"] } });
    const card = await waitInput("workflow_correction"); return { ...started, launch, card };
  };
  return { controller, scope, calls, peers, persisted, journal, ledger, savedChild, pendingParent, waitInput, start, reachCorrection,
    childId, childSession, root: () => rootTask!, child: () => childTask!, repair: () => clone(repair!), beforeRootResult: () => clone(beforeRootResult!),
    startupA: () => clone(startupA!), fenceB: () => fenceB!, fenceC: () => fenceC!, recoveryEffects: () => recoveryEffects,
    sourceHash: () => recoveryIntent!.sourceHash, run: () => clone(run),
    clean: async () => { await controller.close(); await rm(directory, { recursive: true, force: true }); } };
}

const count = (calls: SavedCall[], suffix: string) => calls.filter(call => call.url.endsWith(suffix)).length;
function assertWaiting(f: Awaited<ReturnType<typeof fixture>>) {
  const child = f.savedChild(), saved = child.repair!;
  assert.equal(f.journal().sessions[0].operation!.phase, "native_running"); assert.equal(child.phase, "repair_pending");
  assert.equal(child.taskId, f.childId); assert.equal(child.fields!.local_session_id, f.childSession);
  assert.equal(child.budget, stepBudget); assert.equal(saved.originalBudget, stepBudget);
  assert.equal(saved.seal.sessionId, f.childSession); assert.deepEqual(saved.workflowSource, f.repair().workflow_source);
  assert.equal(Object.keys(saved.workflowSource!).length, 7); f.pendingParent();
  assert.equal(count(f.calls, "/finish"), 0); assert.equal(count(f.calls, "/advance"), 1);
  assert.equal(count(f.calls, "/repair-continuation"), 0); assert.equal(f.peers.length, 3);
  assert.equal(f.peers[0].closed, false); assert.equal(f.peers[1].closed, true); assert.equal(f.peers[2].closed, true);
  assert.deepEqual(f.peers.map(peer => peer.turns), [1, 0, 1]);
  assert.equal(saved.sourceStartupAttempt, 2); assert.equal(saved.sourceFencingToken, f.fenceB());
  assert.equal(child.startup!.attempt, 2); assert.equal(child.startup!.recovery!.state, "ready");
  assert.equal(saved.checkpoint!.source_startup_attempt, 2); assert.equal(saved.checkpoint!.source_startup_recovery_sha256, f.sourceHash());
  assert.match(f.sourceHash(), /^[a-f0-9]{64}$/);
  assert.equal(saved.deadlineAt, Date.parse(f.startupA().deadline_at));
  assert.equal(saved.contractSha256, f.startupA().contract_sha256);
  assert.equal(f.recoveryEffects(), 1);
  assert.equal(nativeOutcomeGate(f.ledger()), "unknown", "Ordinary gate must continue to see pending root");
  assert.equal(nativeWorkflowOutcomeGate(f.ledger(), child.parentOutcome!), "failed");
}

test("225 recovered2 actual controller repairs exact child while parent remains pending until root result", { timeout: 15000 }, async () => {
  const f = await fixture(); try {
    const { session, outcome, card } = await f.reachCorrection(); assertWaiting(f);
    assert.equal(card.questions.length, 1); assert.equal(card.questions[0].isOther, true); assert.equal(card.questions[0].options, null);
    assert.ok(card.questions[0].question.includes("90000")); assert.ok(card.questions[0].question.includes(f.childId));
    const original = clone(f.savedChild());
    await assert.rejects(f.controller.answer(session.id, randomUUID(), { workflow_correction: { answers: [correction] } }));
    await assert.rejects(f.controller.answer(session.id, card.requestId, { workflow_correction: { answers: ["x".repeat(8001)] } }));
    assertWaiting(f);
    await f.controller.answer(session.id, card.requestId, { workflow_correction: { answers: [correction] } });
    const finished = await outcome; assert.equal("error" in finished, false);
    assert.equal(f.child().status, "succeeded"); assert.equal(f.root().status, "succeeded");
    assert.equal(count(f.calls, "/desktop-executions"), 1); assert.equal(count(f.calls, "/start"), 2);
    assert.equal(count(f.calls, "/startup-recovery"), 1); assert.equal(f.recoveryEffects(), 1);
    assert.equal(count(f.calls, "/turn-admission"), 2); assert.equal(count(f.calls, "/advance"), 2);
    for (const route of ["/repair-checkpoint", "/repair-continuation", "/repair-turn-admission"]) assert.equal(count(f.calls, route), 1);
    assert.equal(count(f.calls, "/finish"), 2);
    const children = f.peers.filter(peer => peer.binding.taskId === f.childId);
    assert.equal(children.length, 3); assert.deepEqual(children.map(peer => peer.starts), [1, 1, 1]);
    assert.deepEqual(children.map(peer => peer.turns), [0, 1, 1]);
    for (const peer of children) {
      assert.equal(peer.binding.taskId, f.childId); assert.equal(peer.binding.sessionId, f.childSession);
      assert.deepEqual(peer.binding.grant, children[0].binding.grant);
      assert.equal(peer.binding.contractSha256, f.startupA().contract_sha256);
    }
    assert.notEqual(f.fenceB(), f.startupA().fencing_token); assert.notEqual(f.fenceC(), f.fenceB());
    assert.equal(children[1].atCreation.sessions[0].operation!.workflow!.startup!.recovery!.state, "ready");
    assert.equal(children[2].atCreation.sessions[0].operation!.workflow!.repair!.launchConsumed, true);
    const continuation = f.calls.find(call => call.url.endsWith("/repair-continuation"))!;
    assert.equal(continuation.journal!.sessions[0].operation!.workflow!.repair!.admissionRequested, true);
    const turn = f.calls.find(call => call.url.endsWith("/repair-turn-admission"))!;
    assert.equal(turn.journal!.sessions[0].operation!.workflow!.repair!.turnConsumed, true);
    assert.equal(turn.journal!.sessions[0].operation!.workflow!.repair!.launchConsumed, true);
    const beforeRoot = f.beforeRootResult();
    assert.equal(beforeRoot.entries.find(entry => entry.ref === original.parentOutcome!.ref)!.state, "pending");
    const failed = beforeRoot.entries.find(entry => entry.ref === original.repair!.failures[0].ref)!;
    const repaired = beforeRoot.entries.find(entry => entry.repairOf === failed.ref)!;
    assert.equal(failed.state, "failed"); assert.equal(failed.resolvedBy, repaired.ref);
    assert.equal(repaired.repairOf, failed.ref); assert.equal(repaired.state, "succeeded");
    assert.equal(nativeOutcomeGate(f.ledger()), "completed"); assert.equal(f.child().charged_micros, "60");
    assert.equal(f.root().budget_micros, 200000); assert.equal(f.child().budget_micros, stepBudget);
    assert.equal(f.child().startup!.deadline_at, f.startupA().deadline_at);
    assert.equal(f.run().cursor, 1); assert.equal(f.run().results.length, 1);
    assert.equal(JSON.stringify(f.journal()).includes("ONLY_PROTOCOL_FIXTURE"), false);
    await assert.rejects(f.controller.answer(session.id, card.requestId, { workflow_correction: { answers: [correction] } }));
    assert.equal(children.reduce((sum, peer) => sum + peer.turns, 0), 2);
  } finally { await f.clean(); }
});

test("225 lost recovery ACK reads only original durable intent then repairs with exactly three child starts", { timeout: 15000 }, async () => {
  const f = await fixture("recovery-ack"); try {
    const { session, outcome, card } = await f.reachCorrection(); assertWaiting(f);
    const recovery = f.calls.filter(call => call.url.endsWith("/startup-recovery")); assert.equal(recovery.length, 2);
    assert.equal(recovery[0].key, recovery[1].key); assert.deepEqual(recovery[0].body, recovery[1].body);
    for (const call of recovery) {
      const saved = call.journal!.sessions[0].operation!.workflow!.startup!;
      assert.equal(saved.recovery!.state, "pending"); assert.equal(saved.recovery!.key, call.key);
      assert.deepEqual(saved.recovery!.body, call.body); assert.equal(saved.launchAttempt, undefined);
    }
    assert.equal(f.recoveryEffects(), 1);
    await f.controller.answer(session.id, card.requestId, { workflow_correction: { answers: [correction] } });
    await outcome;
    assert.equal(f.root().status, "succeeded"); assert.equal(f.child().status, "succeeded");
    const children = f.peers.filter(peer => peer.binding.taskId === f.childId);
    assert.equal(children.length, 3); assert.deepEqual(children.map(peer => peer.turns), [0, 1, 1]);
    assert.equal(f.recoveryEffects(), 1); assert.equal(count(f.calls, "/start"), 2);
    assert.equal(count(f.calls, "/desktop-executions"), 1); assert.equal(count(f.calls, "/advance"), 2);
    assert.equal(f.child().startup!.deadline_at, f.startupA().deadline_at);
    assert.equal(f.beforeRootResult().entries.find(entry => entry.tool === "workflow_run")!.state, "pending");
    assert.equal(nativeOutcomeGate(f.ledger()), "completed");
  } finally { await f.clean(); }
});

test("225 lost correction ACK or changed immutable proof fails closed without any additional child turn", { timeout: 30000 }, async () => {
  // Exhaust the small protocol fault domain; no randomized dependency or new package is needed.
  for (const fault of ["admission", "turn", "recovery-hash", "workflow-hash"] as const) {
    const f = await fixture(fault); try {
      const { session, outcome, card } = await f.reachCorrection(); assertWaiting(f);
      await f.controller.answer(session.id, card.requestId, { workflow_correction: { answers: [correction] } });
      await outcome;
      assert.equal(count(f.calls, "/repair-continuation"), 1, fault);
      assert.equal(count(f.calls, "/repair-turn-admission"), fault === "turn" ? 1 : 0, fault);
      assert.equal(count(f.calls, "/startup-recovery"), 1); assert.equal(f.recoveryEffects(), 1);
      assert.equal(count(f.calls, "/start"), 2); assert.equal(count(f.calls, "/desktop-executions"), 1);
      assert.equal(count(f.calls, "/advance"), 1);
      const children = f.peers.filter(peer => peer.binding.taskId === f.childId);
      assert.equal(children.length, fault === "turn" ? 3 : 2);
      assert.equal(children.reduce((sum, peer) => sum + peer.turns, 0), 1, "No correction turn after uncertain ACK/proof");
      const sent = f.calls.find(call => call.url.endsWith(fault === "turn" ? "/repair-turn-admission" : "/repair-continuation"))!;
      const saved = sent.journal!.sessions[0].operation!.workflow!.repair!;
      assert.equal(saved.admissionRequested, true); assert.equal(saved.sourceStartupAttempt, 2);
      if (fault === "turn") { assert.equal(saved.launchConsumed, true); assert.equal(saved.turnConsumed, true); }
      const full = f.beforeRootResult();
      assert.equal(full.entries.find(entry => entry.tool === "workflow_run")!.state, "pending");
      assert.equal(full.entries.find(entry => entry.tool === "fixture_write")!.resolvedBy, undefined);
      assert.equal(full.entries.some(entry => entry.repairOf !== undefined), false);
      assert.notEqual(f.child().status, "succeeded"); assert.notEqual(f.root().status, "succeeded");
      assert.equal(nativeOutcomeGate(f.ledger()), "unknown");
      assert.equal(f.child().startup!.deadline_at, f.startupA().deadline_at);
      await assert.rejects(f.controller.answer(session.id, card.requestId, { workflow_correction: { answers: [correction] } }));
      assert.equal(count(f.calls, "/repair-continuation"), 1);
      assert.equal(f.peers.filter(peer => peer.binding.taskId === f.childId).reduce((sum, peer) => sum + peer.turns, 0), 1);
    } finally { await f.clean(); }
  }
});
