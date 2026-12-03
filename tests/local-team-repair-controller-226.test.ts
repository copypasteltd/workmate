import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { LocalAgentController, type LocalAgentIO, type LocalAgentJournal, type LocalRuntimeFactory } from "../src/local-agent.js";
import type { LocalCodexHooks, LocalSessionBinding, LocalTurnResult } from "../src/local-codex.js";
import { localTeamDigest } from "../src/local-team.js";
import { localRepairProtocol, type LocalRepairPublic } from "../src/local-repair-continuation.js";
import { nativeHash, nativeOutcomeGate, type NativeOutcomeBinding } from "../src/native-tool-outcomes.js";
import { startupFixture, startupTurnFixture } from "./startup-receipt-fixture.js";

/** AUTHORING ONLY / UNEXECUTED. Actual public LocalAgentController, startup and
 * repair coordinators; explicit in-memory company peer and synthetic runtime.
 * No Codex process, provider, socket or real service is used. This is not SQL,
 * native executable, HTTP transport, application or production acceptance proof. */
const budget = 100000;
const correction = "Use the exact corrected value for the original failed reference";
const runtime = { version: "1.2.3", sha256: "b".repeat(64) };
const runtimeBody = { pinned_version: runtime.version, windows_x64_sha256: runtime.sha256, role_keys: ["assistant"] };
const sourceKeys = ["group_id", "run_id", "coordinator_task_id", "task_id", "step_key", "definition_sha256", "version", "source_sha256"].sort();
const clone = <T>(value: T): T => structuredClone(value);
type Fault = "permit-ack" | "turn-ack";
type Peer = { binding: LocalSessionBinding; hooks: LocalCodexHooks; closed: boolean; turns: number; prompts: string[] };
type Call = { url: string; method?: string; body: any; key?: string; journal: LocalAgentJournal | null };

async function fixture(failedStep: "member" | "coordinator" = "member", fault?: Fault) {
  const directory = await mkdtemp(path.join(os.tmpdir(), "team-controller226-"));
  const scope = { tenant: randomUUID(), project: randomUUID() }, actor = { actorId: randomUUID(), epoch: randomUUID() };
  const group = randomUUID();
  const member = (key: string, depends_on: string[] = []) => ({ key, agent_id: randomUUID(), agent_version: 2,
    role_key: "assistant", member_name: key, role_hash: nativeHash("role:" + key), title: "Approved " + key,
    prompt: "ORIGINAL_APPROVED_TEAM_226_" + key, depends_on, budget_micros: budget });
  const definition = { execution_location: "desktop", max_parallelism: 2, approved_budget_micros: 3 * budget,
    brief: "Ordinary approved native team; exact explicit correction", coordinator: member("coordinator", ["member", "sibling"]),
    nodes: [member("member"), member("sibling")] };
  const review = { id: randomUUID(), version: 4, definition_hash: localTeamDigest(definition), approved_budget_micros: 3 * budget,
    execution_location: "desktop", confirmation_required: true, funds_reserved_micros: 0, definition };
  let stored: LocalAgentJournal | null = null, binding: any, run: any, rootId = "", failureRef = "";
  let repair: LocalRepairPublic | undefined, targetAtCheckpoint: any, checkpointJournal: LocalAgentJournal | undefined;
  let sourceAtCheckpoint: any, checkpointRevision = 0, releasedCoordinator = false, siblingReleased = false;
  let releaseSibling!: () => void;
  const siblingGate = new Promise<void>(resolve => { releaseSibling = () => { siblingReleased = true; resolve(); }; });
  const calls: Call[] = [], peers: Peer[] = [], snapshots: LocalAgentJournal[] = [], tasks = new Map<string, any>();
  const journal = () => { assert.ok(stored); return clone(stored); };
  const task = (step: string) => { const value = [...tasks.values()].find(value => value.step_key === step); assert.ok(value, "Original team task exists: " + step); return value; };
  const record = (id: string) => { const value = journal().sessions.find(row => row.id === id); assert.ok(value); return value; };
  const target = () => task(failedStep);
  const targetRecord = () => record(target().fields.local_session_id);
  const ledger = () => { const value = targetRecord().nativeOutcomes; assert.ok(value); return value; };
  const response = (body: any, status = 200) => ({ status, body: clone(body) });
  const publicRun = () => ({ ...clone(run), tasks: [...tasks.values()].map(t => ({ id: t.task_id, status: t.status, step_key: t.step_key })),
    charged_micros: [...tasks.values()].reduce((sum, t) => sum + Number(t.charged_micros), 0),
    reserved_micros: [...tasks.values()].filter(t => t.state !== "finished" && t.state !== "reconciling").length * budget });
  const admit = (m: any, session: string) => {
    const id = randomUUID(); tasks.set(id, { ...clone(m), task_id: id, state: "prepared", status: m.key === "coordinator" ? "paused" : "queued",
      step_key: m.key, cancel_requested: false, charged_micros: "0", accrued_micros: "0", lease_until: new Date(Date.now() + 45000).toISOString(),
      fields: { ...binding, local_session_id: session }, hold_id: randomUUID() }); return id;
  };
  const assignments = () => [...tasks.values()].filter(t => ["queued", "running", "needs_input"].includes(t.status)).map(t => ({
    task_id: t.task_id, step_key: t.step_key, role_key: t.role_key, agent_id: t.agent_id, agent_version: t.agent_version, title: t.title,
    prompt: t.prompt, budget_micros: t.budget_micros, status: t.status, state: t.state, fields: clone(t.fields) }));
  const source = () => ({ group_id: group, run_id: run.id, coordinator_task_id: run.coordinator_task_id, task_id: target().task_id,
    step_key: failedStep, definition_sha256: review.definition_hash, version: run.version,
    // Synthetic private server identity: revision/progress/lease/charges intentionally excluded.
    source_sha256: nativeHash(JSON.stringify({ group, run: run.id, coordinator: run.coordinator_task_id, target: target().task_id,
      session: target().fields.local_session_id, hash: review.definition_hash, version: run.version, hold: target().hold_id })) });
  const receipt = (t: any) => ({ ...startupFixture(t), runtime: clone(runtimeBody), repair_protocol: localRepairProtocol,
    inference_path: "/v1/desktop-inference/v1", skills: [], company_tools: [], model: "explicit-synthetic-team-peer", effort: "max",
    role_instructions: "Frozen approved team role " + t.step_key, prompt: t.prompt });
  const io: LocalAgentIO = {
    read: async () => clone(stored), write: async value => { stored = clone(value); snapshots.push(clone(value)); },
    identity: async () => ({ ...actor }), localEpoch: async () => actor.epoch, chooseWorkspace: async () => directory,
    consent: async () => true, approval: async () => "decline", changed: () => {}, stateRoot: directory,
    companyOrigin: "https://protocol-fixture.invalid", executable: path.join(directory, "MUST_NEVER_SPAWN_CODEX.exe"), runtime,
    request: async (url, options) => {
      const b = (options?.body ?? {}) as any; calls.push({ url, method: options?.method, body: clone(b), key: options?.idempotencyKey, journal: clone(stored) });
      if (url.endsWith("/runtime")) return response(runtimeBody);
      if (url.endsWith("/native/preflight")) { binding = clone(b.binding); rootId = binding.local_session_id; return response(review); }
      if (url.endsWith("/native/runs") && options?.method === "POST") {
        assert.equal(run, undefined, "Exactly one original team admission/reservation envelope");
        assert.equal(b.preflight_id, review.id); assert.equal(b.definition_hash, review.definition_hash);
        assert.equal(b.approved_budget_micros, 3 * budget); assert.deepEqual(b.binding, binding);
        run = { id: randomUUID(), group_id: group, version: review.version, revision: 1, state: "running", execution_location: "desktop",
          definition_hash: review.definition_hash, approved_budget_micros: 3 * budget, max_parallelism: 2, definition: clone(definition),
          nodes: definition.nodes.map(n => ({ step_key: n.key, state: "pending", task_id: null })) };
        run.coordinator_task_id = admit(definition.coordinator, rootId); return response({ run: publicRun() });
      }
      if (url.includes("/native/runs/")) {
        if (options?.method !== "POST") return response({ run: publicRun() });
        if (url.endsWith("/cancel")) {
          run.state = "cancelled"; run.revision++;
          for (const n of run.nodes) if (n.state !== "succeeded") n.state = "cancelled";
          for (const t of tasks.values()) if (t.status !== "succeeded") { t.cancel_requested = true; if (t.state === "prepared") { t.state = "finished"; t.status = "cancelled"; } }
          return response({ run: publicRun() });
        }
        assert.ok(url.endsWith("/advance"));
        if (b.expected_revision !== run.revision) return response({ error: { code: "NATIVE_TEAM_REVISION_CHANGED" } }, 409);
        if (run.state !== "running") return response({ run: publicRun(), assignments: [] });
        for (const n of run.nodes) if (n.task_id) {
          const t = tasks.get(n.task_id)!;
          if (t.status === "succeeded" && n.state !== "succeeded") { n.state = "succeeded"; run.revision++; }
          if (["failed", "cancelled", "reconciling"].includes(t.status)) { run.state = t.status === "reconciling" ? "reconciling" : "failed"; run.revision++; }
        }
        if (run.state !== "running") return response({ run: publicRun(), assignments: [] });
        const coordinator = task("coordinator");
        if (coordinator.status === "succeeded") { run.state = "succeeded"; run.revision++; }
        else if (["failed", "cancelled", "reconciling"].includes(coordinator.status)) { run.state = "failed"; run.revision++; }
        else if (run.nodes.every((n: any) => n.state === "succeeded")) {
          if (coordinator.status === "paused") { coordinator.status = "queued"; releasedCoordinator = true; run.revision++; }
        } else for (const n of run.nodes) if (n.state === "pending") {
          n.task_id = admit(definition.nodes.find(m => m.key === n.step_key), randomUUID()); n.state = "active"; run.revision++;
        }
        return response({ run: publicRun(), assignments: run.state === "running" ? assignments() : [] });
      }
      assert.ok(url.includes("/desktop-executions/"), "No generic, workflow, cloud or special-source admission");
      const suffix = url.split("/").at(-1)!, id = url.split("/").at(-2)!, t = tasks.get(id); assert.ok(t);
      if (suffix === "start") {
        assert.equal(t.startup, undefined, "No startup replay or startup2"); assert.deepEqual({ device_id: b.device_id, local_session_id: b.local_session_id,
          workspace_hash: b.workspace_hash, runtime_version: b.runtime_version, runtime_sha256: b.runtime_sha256 }, t.fields);
        t.state = t.status = "running"; const value = receipt(t);
        assert.equal("team_source" in value, false); assert.equal("task_attempt" in value, false); return response(value);
      }
      if (suffix === "turn-admission") return startupTurnFixture(t, b);
      if (suffix === "heartbeat") { t.lease_until = new Date(Date.now() + 45000).toISOString(); return response({ ...t, ...(t === target() && repair ? { repair } : {}) }); }
      if (suffix === "repair-checkpoint") {
        assert.equal(t, target()); const r = targetRecord(), op = r.operation!, saved = op.repair!;
        assert.equal(op.phase, "repair_suspending"); assert.equal(saved.sourceStartupAttempt, 1); assert.equal(op.startup!.attempt, 1);
        assert.equal(op.startup!.recovery, undefined); assert.equal(saved.workflowSource, undefined); assert.equal(op.workflow, undefined);
        assert.equal(saved.teamSource, undefined, "First source proof comes from checkpoint response, never start receipt");
        assert.equal(r.nativeOutcomes!.owner.rootSessionId, r.id);
        assert.ok(r.nativeOutcomes!.entries.every(e => e.binding.sessionId === r.id && e.binding.taskId === t.task_id && e.tool !== "workflow_run"));
        assert.equal(nativeOutcomeGate(ledger(), t.task_id), "failed"); assert.equal(b.ledger_sha256, nativeHash(JSON.stringify(ledger())));
        assert.deepEqual(b.failures, saved.failures); assert.equal(options?.idempotencyKey, saved.checkpointKey);
        assert.ok(peers.filter(p => p.binding.taskId === t.task_id).every(p => p.closed), "Original runtime closes before checkpoint");
        targetAtCheckpoint = clone(t); checkpointJournal = journal(); sourceAtCheckpoint = source(); checkpointRevision = run.revision;
        repair = { protocol: localRepairProtocol, id: randomUUID(), state: "waiting", revision: 1, task_id: t.task_id,
          thread_id: b.thread_id, turn_id: b.turn_id, ledger_sha256: b.ledger_sha256, grant: clone(saved.grant), failures: clone(saved.failures),
          deadline_at: t.startup.deadline_at, remaining_budget_micros: "99970", source_startup_attempt: 1, source_startup_recovery_sha256: null,
          team_source: clone(sourceAtCheckpoint) };
        assert.deepEqual(Object.keys(repair.team_source!).sort(), sourceKeys);
        t.state = "repair_pending"; t.status = "needs_input"; return response({ repair });
      }
      if (suffix === "repair") return response({ repair });
      if (suffix === "repair-continuation" || suffix === "repair-turn-admission") {
        assert.equal(t, target()); assert.ok(repair); const saved = targetRecord().operation!.repair!;
        assert.equal(b.checkpoint_id, repair.id); assert.deepEqual(saved.teamSource, sourceAtCheckpoint);
        assert.deepEqual(source(), sourceAtCheckpoint, "Legitimate sibling progress must not alter the original target source");
        for (const [key, value] of Object.entries(t.fields)) assert.equal(b[key], value);
        assert.equal("team_source" in b || "budget_micros" in b || "deadline_at" in b, false);
        assert.equal(t.budget_micros, targetAtCheckpoint.budget_micros); assert.equal(t.hold_id, targetAtCheckpoint.hold_id);
        assert.equal(t.startup.deadline_at, targetAtCheckpoint.startup.deadline_at); assert.equal(t.startup.attempt, 1);
        if (suffix === "repair-continuation") {
          assert.equal(options?.idempotencyKey, saved.admitKey); assert.equal(saved.admissionRequested, true);
          assert.equal(saved.launchConsumed, undefined); assert.equal(b.expected_revision, 1); assert.equal(b.correction, correction);
          assert.deepEqual(b.grant, repair.grant); repair.state = "preparing"; repair.revision = 2;
          t.state = t.status = "running"; t.startup.fencing_token = randomUUID();
          assert.notEqual(t.startup.fencing_token, targetAtCheckpoint.startup.fencing_token);
          if (fault === "permit-ack") throw new Error("Synthetic accepted continuation ACK lost");
          return response({ ...receipt(t), repair: { ...clone(repair), continuation_key: randomUUID() } });
        }
        assert.equal(options?.idempotencyKey, saved.turnAdmitKey); assert.equal(saved.launchConsumed, true); assert.equal(saved.turnConsumed, true);
        assert.equal(b.expected_revision, 2); assert.equal(b.startup_fencing_token, t.startup.fencing_token);
        repair.state = "turn_admitted"; repair.revision = 3;
        if (fault === "turn-ack") throw new Error("Synthetic committed repair turn ACK lost");
        return response({ admitted: true, task_id: t.task_id, startup_fencing_token: t.startup.fencing_token, repair });
      }
      if (suffix === "cancel") { t.cancel_requested = true; return response(t); }
      if (suffix === "finish") {
        if (t === target() && b.status === "completed") {
          assert.equal(nativeOutcomeGate(ledger(), t.task_id), "completed"); assert.equal(t.accrued_micros, "60");
          assert.deepEqual(source(), sourceAtCheckpoint); assert.equal(t.startup.deadline_at, targetAtCheckpoint.startup.deadline_at);
        }
        t.state = b.status === "unknown" ? "reconciling" : "finished";
        t.status = b.status === "unknown" ? "reconciling" : b.status === "completed" ? "succeeded" : t.cancel_requested ? "cancelled" : "failed";
        t.charged_micros = t.accrued_micros;
        if (t === target() && repair) { repair.state = "closed"; repair.revision++; }
        return response(t);
      }
      throw new Error("Unexpected synthetic team controller route " + url);
    },
  };
  const factory: LocalRuntimeFactory = (profile, nativeBinding, hooks) => {
    assert.equal(profile.executable, io.executable); assert.equal(nativeBinding.workflowParentOutcome, undefined);
    const peer: Peer = { binding: clone(nativeBinding), hooks, closed: false, turns: 0, prompts: [] }; peers.push(peer);
    const t = tasks.get(nativeBinding.taskId!)!; assert.ok(t);
    const outcomeBinding = (threadId: string, turnId: string, callId: string): NativeOutcomeBinding => ({
      sessionId: nativeBinding.sessionId, taskId: nativeBinding.taskId!, threadId, turnId, callId,
      grantId: nativeBinding.grant.id, grantRevision: nativeBinding.grant.revision, permissionMode: nativeBinding.grant.mode });
    return {
      start: async () => {
        await hooks.authorize(); const r = record(nativeBinding.sessionId), root = record(rootId);
        assert.deepEqual({ id: nativeBinding.grant.id, revision: nativeBinding.grant.revision, mode: nativeBinding.grant.mode },
          { id: root.grant!.id, revision: root.grant!.revision, mode: root.grant!.mode });
        assert.equal(r.nativeOutcomes!.owner.rootSessionId, r.id); assert.equal(r.operation!.workflow, undefined);
        if (nativeBinding.repairContinuation) assert.equal(r.operation!.repair!.launchConsumed, true, "Persist consumed launch before factory start");
        else assert.equal(r.operation!.startup!.attempt, 1);
        if (t.step_key === "coordinator") { assert.equal(releasedCoordinator, true); assert.ok(run.nodes.every((n: any) => n.state === "succeeded")); }
      },
      close: async () => { peer.closed = true; }, interrupt: async () => { peer.closed = true; }, revoke: async () => { peer.closed = true; },
      turn: async (prompt, signal) => {
        await hooks.authorize(); peer.turns++; peer.prompts.push(prompt);
        const fixing = !!nativeBinding.repairContinuation, failing = t.step_key === failedStep && !fixing;
        if (t.step_key === "sibling" && failedStep === "member" && !siblingReleased) {
          await new Promise<void>((resolve, reject) => {
            const abort = () => reject(new Error("Synthetic team sibling cancelled"));
            signal?.addEventListener("abort", abort, { once: true });
            siblingGate.then(() => { signal?.removeEventListener("abort", abort); resolve(); });
            if (signal?.aborted) abort();
          });
          await hooks.authorize();
        }
        const threadId = "team-thread-" + t.step_key, turnId = (fixing ? "repair-" : "first-") + t.step_key;
        if (fixing) {
          assert.equal(record(nativeBinding.sessionId).operation!.repair!.turnConsumed, true);
          assert.equal(nativeBinding.repairContinuation!.sourceThreadId, threadId);
          assert.equal(nativeBinding.repairContinuation!.sourceTurnId, "first-" + t.step_key);
          assert.ok(prompt.includes(failureRef)); assert.ok(prompt.includes(correction)); assert.equal(prompt.includes(t.prompt), false);
        }
        const begun = await hooks.nativeOutcomes!.change({ type: "begin", binding: outcomeBinding(threadId, turnId, (fixing ? "repair-call-" : "first-call-") + t.step_key),
          kind: "company", tool: "fixture_write", inputHash: nativeHash(failing ? "invalid exact input" : "valid exact input"), ...(fixing ? { repairOf: failureRef } : {}) });
        const entry = begun.entries.at(-1)!; if (failing) failureRef = entry.ref;
        await hooks.nativeOutcomes!.change({ type: "finish", ref: entry.ref, evidence: failing
          ? { state: "failed", effect: "not_performed", code: "FIXTURE_INPUT_INVALID", repairable: true, partial: false }
          : { state: "succeeded", effect: "performed", code: "FIXTURE_WRITE_SUCCEEDED", repairable: false, partial: false } });
        t.accrued_micros = fixing ? "60" : "30";
        const full = await hooks.nativeOutcomes!.change({ type: "seal", taskId: t.task_id, turnId });
        const result: LocalTurnResult = { status: failing ? "failed" : "completed", nativeStatus: "completed",
          text: failing ? "No effect performed; explicit exact correction required" : "Approved exact team work completed", threadId, turnId,
          nativeTokenUsage: null, outcomeCoverage: "durable", nativeSeal: { protocol: 1, taskId: t.task_id, sessionId: nativeBinding.sessionId,
            threadId, turnId, ledgerSha256: nativeHash(JSON.stringify(full)), contractSha256: nativeBinding.contractSha256! } };
        return result;
      },
    };
  };
  const controller = new LocalAgentController(io, factory);
  const wait = async (predicate: () => boolean, label: string) => {
    const deadline = Date.now() + 15000; while (!predicate()) {
      assert.ok(Date.now() < deadline, "Bounded team controller wait: " + label + "; " + JSON.stringify(stored?.sessions.map(r => ({ id: r.id, phase: r.operation?.phase, error: r.error, team: r.team?.error }))));
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  };
  const pending = async () => {
    const configured = await controller.prepareTeam({ ...scope, group, plan: { fixture: true }, mode: "workspace-write" }); assert.ok(configured);
    assert.equal(tasks.size, 0); assert.equal(peers.length, 0, "Preflight/root grant does not launch");
    await controller.startTeam(configured.local_session_id, configured.id);
    await wait(() => !!stored?.sessions.some(r => r.operation?.taskId === [...tasks.values()].find(t => t.step_key === failedStep)?.task_id
      && r.operation?.phase === "repair_pending"), "original target reaches explicit correction checkpoint");
    await wait(() => calls.some(call => call.url.endsWith("/advance") && call.journal?.sessions.some(r => r.operation?.taskId === target().task_id
      && r.operation.phase === "repair_pending")), "dispatcher observes the saved pending assignment without interrupting or restarting it");
    return configured;
  };
  const correct = () => { assert.ok(repair); return controller.correct(targetRecord().id, { checkpointId: repair.id, expectedRevision: 1, correction }); };
  return { controller, scope, calls, peers, tasks, snapshots, journal, target, targetRecord, ledger, pending, correct, wait,
    run: publicRun, record, root: () => record(rootId), source: () => clone(sourceAtCheckpoint), repair: () => clone(repair!),
    checkpointRevision: () => checkpointRevision, checkpointJournal: () => clone(checkpointJournal!), targetAtCheckpoint: () => clone(targetAtCheckpoint),
    releaseSibling, mutate: (kind: "grant" | "source") => { assert.ok(repair);
      if (kind === "grant") repair.grant.revision++; else repair.team_source!.source_sha256 = nativeHash("mutated private source"); },
    clean: async () => { releaseSibling(); await controller.close(); await controller.drainWithdrawn(); await rm(directory, { recursive: true, force: true }); },
  };
}

type Fixture = Awaited<ReturnType<typeof fixture>>;
const callsTo = (f: Fixture, suffix: string) => f.calls.filter(call => call.url.endsWith(suffix));
function assertWaiting(f: Fixture) {
  const r = f.targetRecord(), op = r.operation!, saved = op.repair!, t = f.target(), root = f.root();
  assert.equal(op.phase, "repair_pending"); assert.equal(op.taskId, t.task_id); assert.equal(op.budget, budget);
  assert.equal(saved.originalBudget, budget); assert.equal(saved.deadlineAt, Date.parse(f.targetAtCheckpoint().startup.deadline_at));
  assert.equal(saved.sourceStartupAttempt, 1); assert.equal(op.startup!.recovery, undefined);
  assert.deepEqual(saved.teamSource, f.source()); assert.deepEqual(saved.checkpoint!.team_source, f.source());
  const { source_sha256: _proof, ...coordinates } = f.source();
  assert.deepEqual(saved.teamExpected, coordinates, "Trusted main process freezes the original seven approved coordinates");
  assert.deepEqual(Object.keys(saved.teamSource!).sort(), sourceKeys); assert.equal(saved.workflowSource, undefined);
  assert.equal(r.nativeOutcomes!.owner.rootSessionId, r.id); assert.ok(r.nativeOutcomes!.entries.every(e => e.binding.sessionId === r.id && e.tool !== "workflow_run"));
  assert.equal(saved.grant.id, root.grant!.id); assert.equal(saved.grant.revision, root.grant!.revision); assert.equal(saved.grant.mode, root.grant!.mode);
  assert.equal(f.run().state, "running"); assert.equal(root.team!.error, undefined);
  assert.equal(callsTo(f, "/finish").filter(call => call.url.includes("/" + t.task_id + "/")).length, 0, "Do not finish the pending original task");
  assert.equal(callsTo(f, "/repair-continuation").length, 0);
  assert.equal(f.peers.filter(p => p.binding.taskId === t.task_id).length, 1);
}
function assertOriginalEnvelope(f: Fixture) {
  assert.equal(callsTo(f, "/native/runs").length, 1); assert.equal(f.tasks.size, 3);
  assert.ok(f.calls.every(call => !call.url.includes("startup-recovery") && !call.url.includes("workflow-runs") && !call.url.endsWith("/desktop-executions")));
  assert.equal(callsTo(f, "/start").length, new Set(callsTo(f, "/start").map(call => call.url)).size);
  assert.equal(f.target().budget_micros, budget); assert.equal(f.target().hold_id, f.targetAtCheckpoint().hold_id);
  assert.equal(f.target().startup.deadline_at, f.targetAtCheckpoint().startup.deadline_at); assert.equal(f.target().startup.attempt, 1);
  assert.equal(f.target().fields.local_session_id, f.targetAtCheckpoint().fields.local_session_id);
  assert.equal(f.journal().sessions.length, 3, "No cloned session/task while correcting the original assignment");
}

test("team member public correction survives sibling revision progress with exact own-ledger resolution and original envelope", { timeout: 25000 }, async () => {
  const f = await fixture(); try {
    await f.pending(); assertWaiting(f); const original = f.targetRecord().operation!, before = clone(original), source = f.source();
    assert.equal(f.root().operation, undefined, "Paused coordinator is not a pending workflow parent entry");
    const view = (await f.controller.list(f.scope)).sessions.find(s => s.id === f.targetRecord().id)!;
    assert.equal(view.repairPending!.id, f.repair().id); assert.equal(view.repairPending!.revision, 1); assert.equal(view.repairPending!.count, 1);
    for (const input of [{ checkpointId: randomUUID(), expectedRevision: 1, correction },
      { checkpointId: f.repair().id, expectedRevision: 2, correction },
      { checkpointId: f.repair().id, expectedRevision: 1, correction: " " },
      { checkpointId: f.repair().id, expectedRevision: 1, correction: "x".repeat(8001) }])
      await assert.rejects(f.controller.correct(f.targetRecord().id, input));
    assertWaiting(f);
    f.releaseSibling();
    await f.wait(() => f.run().nodes.find((n: any) => n.step_key === "sibling").state === "succeeded" && f.run().revision > f.checkpointRevision(), "successful sibling advances team revision");
    assertWaiting(f); assert.deepEqual(f.targetRecord().operation!.repair!.teamSource, source);
    assert.equal(f.targetRecord().operation!.createKey, before.createKey); assert.equal(f.targetRecord().operation!.taskId, before.taskId);
    await f.correct(); await f.wait(() => f.run().state === "succeeded" && f.root().team!.phase === "finished", "team completes after exact member correction");
    const entries = f.ledger().entries, failed = entries.find(e => e.state === "failed")!, corrected = entries.find(e => e.repairOf === failed.ref)!;
    assert.equal(corrected.state, "succeeded"); assert.equal(failed.resolvedBy, corrected.ref); assert.equal(nativeOutcomeGate(f.ledger()), "completed");
    assert.equal(callsTo(f, "/repair-continuation").length, 1); assert.equal(callsTo(f, "/repair-turn-admission").length, 1);
    assert.deepEqual(f.peers.filter(p => p.binding.taskId === f.target().task_id).map(p => p.turns), [1, 1]);
    assert.equal(f.peers.filter(p => p.binding.taskId === f.run().coordinator_task_id).length, 1); assertOriginalEnvelope(f);
  } finally { await f.clean(); }
});

test("normally released original coordinator uses the same public once-only repair and its own root ledger", { timeout: 25000 }, async () => {
  const f = await fixture("coordinator"); try {
    await f.pending(); assertWaiting(f); assert.equal(f.targetRecord().id, f.root().id);
    assert.ok(f.run().nodes.every((n: any) => n.state === "succeeded")); assert.equal(f.source().task_id, f.run().coordinator_task_id);
    const memberStarts = callsTo(f, "/start").length, snapshot = f.checkpointJournal().sessions.find(r => r.id === f.root().id)!;
    assert.equal(snapshot.nativeOutcomes!.entries.length, 1); assert.equal(snapshot.nativeOutcomes!.entries[0].tool, "fixture_write");
    await f.correct(); await f.wait(() => f.run().state === "succeeded" && f.root().team!.phase === "finished", "released coordinator correction completes");
    assert.equal(callsTo(f, "/start").length, memberStarts);
    const failed = f.ledger().entries.find(e => e.state === "failed")!, corrected = f.ledger().entries.find(e => e.repairOf === failed.ref)!;
    assert.equal(failed.resolvedBy, corrected.ref); assert.equal(corrected.binding.taskId, f.run().coordinator_task_id);
    assert.equal(callsTo(f, "/repair-checkpoint").length, 1); assert.equal(f.peers.length, 4); assertOriginalEnvelope(f);
  } finally { await f.clean(); }
});

test("lost correction permit or turn ACK never creates a replay turn or second repair authority", { timeout: 55000 }, async context => {
  for (const fault of ["permit-ack", "turn-ack"] as const) await context.test(fault, { timeout: 25000 }, async () => {
    const f = await fixture("member", fault); try {
      await f.pending(); assertWaiting(f); f.releaseSibling();
      await f.wait(() => f.run().nodes.find((n: any) => n.step_key === "sibling").state === "succeeded", "sibling finishes before lost ACK");
      const originalId = f.targetRecord().id, checkpoint = f.repair();
      await f.correct().catch(() => undefined); // Public failure may reject or return an uncertain receipt; neither permits replay.
      await assert.rejects(f.controller.correct(originalId, { checkpointId: checkpoint.id, expectedRevision: 1, correction }));
      assert.equal(callsTo(f, "/repair-continuation").length, 1);
      assert.equal(callsTo(f, "/repair-turn-admission").length, fault === "turn-ack" ? 1 : 0);
      const targetPeers = f.peers.filter(p => p.binding.taskId === f.target().task_id);
      assert.equal(targetPeers.length, fault === "turn-ack" ? 2 : 1); assert.equal(targetPeers.reduce((sum, p) => sum + p.turns, 0), 1);
      assert.equal(f.ledger().entries.filter(e => e.repairOf).length, 0); assert.notEqual(f.target().status, "succeeded");
      assert.equal(callsTo(f, "/repair-checkpoint").length, 1); assertOriginalEnvelope(f);
    } finally { await f.clean(); }
  });
});

test("root cancellation and changed permission or source proof block correction without extra native turns", { timeout: 75000 }, async context => {
  for (const mutation of ["cancel", "grant", "source"] as const) await context.test(mutation, { timeout: 25000 }, async () => {
    const f = await fixture(); try {
      await f.pending(); assertWaiting(f); const id = f.targetRecord().id, checkpoint = f.repair();
      await assert.rejects(f.controller.permission(f.root().id, "full-access"), "A team grant cannot be broadened during correction");
      if (mutation === "cancel") await f.controller.cancelTeam(f.root().id); else f.mutate(mutation);
      await assert.rejects(f.controller.correct(id, { checkpointId: checkpoint.id, expectedRevision: checkpoint.revision, correction }));
      assert.equal(callsTo(f, "/repair-continuation").length, 0); assert.equal(callsTo(f, "/repair-turn-admission").length, 0);
      assert.equal(f.peers.filter(p => p.binding.taskId === f.target().task_id).length, 1);
      assert.equal(f.peers.filter(p => p.binding.taskId === f.target().task_id).reduce((sum, p) => sum + p.turns, 0), 1);
      assert.equal(f.ledger().entries.filter(e => e.repairOf).length, 0);
      if (mutation === "cancel") { assert.equal(f.run().state, "cancelled"); await assert.rejects(f.peers.find(p => p.binding.taskId === f.target().task_id)!.hooks.authorize()); }
    } finally { await f.clean(); }
  });
});
