import { test } from "node:test";
import assert from "node:assert/strict";
import { LocalRepairError, LocalRepairTurnCoordinator, localRepairProtocol, parseRepairPublic,
  repairContractSnapshot, repairPublicStateRevision, repairRefsHash, type LocalRepairJournal } from "../src/local-repair-continuation.js";

const task = "20000000-0000-4000-8000-000000000002", session = "30000000-0000-4000-8000-000000000003";
const id = "10000000-0000-4000-8000-000000000001", sourceFence = "40000000-0000-4000-8000-000000000004";
const targetFence = "50000000-0000-4000-8000-000000000005", continuationKey = "60000000-0000-4000-8000-000000000006";
const failures = [{ ref: "a".repeat(64), tool: "browser.click", kind: "browser" as const, code: "BROWSER_INPUT_INVALID",
  state: "failed" as const, effect: "not_performed" as const, repairable: true as const, partial: false as const }];
const grant = { id: "70000000-0000-4000-8000-000000000007", revision: 1, mode: "full-access" as const };
const deadlineAt = Date.parse("2099-12-01T10:05:00Z");
const contract = { runtime: { pinned_version: "fixture209", windows_x64_sha256: "e".repeat(64) }, inference_path: "/fixture",
  model: "fixture", effort: "low", role_instructions: "original role", prompt: "original task", skills: [], company_tools: [] };
function journal(): LocalRepairJournal {
  return { protocol: localRepairProtocol, checkpointKey: id, admitKey: sourceFence, turnAdmitKey: targetFence,
    seal: { protocol: 1, taskId: task, sessionId: session, threadId: "thread209", turnId: "turn209", ledgerSha256: "b".repeat(64), contractSha256: "c".repeat(64) },
    grant: { ...grant }, failures: structuredClone(failures), refsHash: repairRefsHash(failures), contractSha256: "c".repeat(64),
    contractSnapshot: repairContractSnapshot(contract), deadlineAt, originalBudget: 100000, sourceFencingToken: sourceFence };
}
function record(state: string, revision: unknown): any {
  return { protocol: localRepairProtocol, id, task_id: task, state, revision, thread_id: "thread209", turn_id: "turn209",
    ledger_sha256: "b".repeat(64), failures: structuredClone(failures), grant: { ...grant },
    deadline_at: new Date(deadlineAt).toISOString(), remaining_budget_micros: "90000" };
}
function receipt(repair = record("preparing", 2)): any {
  return { ...structuredClone(contract), task_id: task, state: "running", status: "running", cancel_requested: false,
    repair_protocol: localRepairProtocol, repair: { ...repair, continuation_key: continuationKey },
    startup: { attempt: 1, contract_sha256: "c".repeat(64), fencing_token: targetFence, deadline_at: new Date(deadlineAt).toISOString() },
    credential: { token: "209_SYNTHETIC_NOT_A_SECRET", expires_at: new Date(deadlineAt).toISOString() } };
}
const invalid = (run: () => unknown) => assert.throws(run, (error: unknown) => error instanceof LocalRepairError && error.code === "LOCAL_REPAIR_RECEIPT_INVALID");
const states = [["waiting", 1], ["preparing", 2], ["turn_admitted", 3]] as const;

// The database can close suspending@0 before a public waiting checkpoint exists.
// This is protocol coverage only: no backend, API, actual runtime or provider executes.
for (const [prior, revision] of [["suspending", 0], ...states] as const) test("209 exact original binding " + prior + "@" + revision + " -> closed@" + (revision + 1), () => {
  const saved = journal();
  for (const [state, rev] of states) if (rev <= revision) saved.checkpoint = parseRepairPublic(record(state, rev), saved, task);
  const before = structuredClone(saved), closed = parseRepairPublic({ ...record("closed", revision + 1), continuation_key: continuationKey,
    credential: { token: "NEVER_PROJECTED" } }, saved, task);
  assert.equal(closed.state, "closed"); assert.equal(closed.revision, revision + 1); assert.equal(closed.id, id);
  assert.equal(closed.task_id, saved.seal.taskId); assert.equal(closed.thread_id, saved.seal.threadId);
  assert.equal(closed.turn_id, saved.seal.turnId); assert.equal(closed.ledger_sha256, saved.seal.ledgerSha256);
  assert.equal(saved.seal.contractSha256, saved.contractSha256); assert.deepEqual(closed.grant, saved.grant);
  assert.equal(repairRefsHash(closed.failures), saved.refsHash); assert.equal(Date.parse(closed.deadline_at), saved.deadlineAt);
  assert.equal("continuation_key" in closed, false); assert.equal("credential" in closed, false); assert.deepEqual(saved, before);
  saved.checkpoint = closed; assert.deepEqual(parseRepairPublic(closed, saved, task), closed, "same terminal observation is idempotent");
});

test("209 strict nonterminal revision pairs and forward progression are unchanged", () => {
  const saved = journal();
  for (const [state, revision] of states) {
    const parsed = parseRepairPublic(record(state, revision), saved, task); assert.equal(parsed.revision, revision);
    saved.checkpoint = parsed; assert.deepEqual(parseRepairPublic(parsed, saved, task), parsed);
  }
  for (const [state, revision] of states.slice(0, 2)) invalid(() => parseRepairPublic(record(state, revision), saved, task));
  const allowed = new Set(["waiting:1", "preparing:2", "turn_admitted:3", "closed:1", "closed:2", "closed:3", "closed:4"]);
  for (const state of ["suspending", "waiting", "preparing", "turn_admitted", "closed", "other", "toString", "__proto__"])
    for (let revision = -2; revision <= 6; revision++) {
      const valid = allowed.has(state + ":" + revision); assert.equal(repairPublicStateRevision(state, revision), valid);
      if (valid) assert.equal(parseRepairPublic(record(state, revision), journal(), task).revision, revision);
      else invalid(() => parseRepairPublic(record(state, revision), journal(), task));
    }
});

test("209 known saved revision rejects stale/same-revision closes, including closed@1 over admitted@3", () => {
  for (const [state, revision] of states) {
    const saved = journal(); saved.checkpoint = parseRepairPublic(record(state, revision), saved, task);
    for (let closedRevision = 1; closedRevision <= revision; closedRevision++) invalid(() => parseRepairPublic(record("closed", closedRevision), saved, task));
    for (let closedRevision = revision + 1; closedRevision <= 4; closedRevision++) assert.equal(parseRepairPublic(record("closed", closedRevision), saved, task).state, "closed");
  }
  for (let revision = 1; revision <= 4; revision++) {
    const saved = journal(); saved.checkpoint = parseRepairPublic(record("closed", revision), saved, task);
    for (const [state, rev] of states) invalid(() => parseRepairPublic(record(state, rev), saved, task));
    for (let other = 1; other <= 4; other++) if (other !== revision) invalid(() => parseRepairPublic(record("closed", other), saved, task));
    invalid(() => parseRepairPublic({ ...record("closed", revision), id: sourceFence }, saved, task));
  }
});

test("209 terminal acceptance does not relax identity, refs, grant, deadline or budget proof", () => {
  const saved = journal(), base = record("closed", 1);
  for (const change of [{ task_id: session }, { thread_id: "other-thread" }, { turn_id: "other-turn" }, { ledger_sha256: "f".repeat(64) },
    { grant: { ...grant, revision: 2 } }, { grant: { ...grant, mode: "read-only" } },
    { failures: [{ ...failures[0], ref: "f".repeat(64) }] }, { failures: [{ ...failures[0], effect: "unknown" }] },
    { deadline_at: "2099-12-01T10:05:01Z" }, { remaining_budget_micros: "100001" }]) invalid(() => parseRepairPublic({ ...base, ...change }, saved, task));
});

test("209 malformed JSON and non-JSON revision scalars cannot acquire terminal status", () => {
  const saved = journal(), base = record("closed", 1);
  for (const input of [null, false, true, 0, 1, "closed", [], [base], {}, { value: base }]) invalid(() => parseRepairPublic(input, saved, task));
  for (const bad of [undefined, null, false, true, "1", "4", 0, -1, 5, 1.5, NaN, Infinity, -Infinity, [], [1], {}, { value: 1 }]) {
    assert.equal(repairPublicStateRevision("closed", bad), false); invalid(() => parseRepairPublic({ ...base, revision: bad }, saved, task));
  }
  for (const field of ["protocol", "id", "task_id", "state", "thread_id", "turn_id", "ledger_sha256", "grant", "deadline_at", "remaining_budget_micros"])
    for (const bad of [null, 0, true, [], [base[field]], {}, { value: base[field] }]) invalid(() => parseRepairPublic({ ...base, [field]: bad }, saved, task));
  for (const bad of [null, {}, [], [null], [[failures[0]]], [{ ...failures[0], ref: [failures[0].ref] }]]) invalid(() => parseRepairPublic({ ...base, failures: bad }, saved, task));
});

function coordinator(saved = journal()) {
  let requests = 0, factories = 0, starts = 0, persists = 0;
  let onPersist = () => {}, response = { status: 200, body: { admitted: true, task_id: task, startup_fencing_token: targetFence, repair: record("turn_admitted", 3) } };
  const instance = new LocalRepairTurnCoordinator({ saved, taskId: task, fields: {}, active: async () => {},
    persist: async () => { persists++; onPersist(); }, request: async () => { requests++; return response; } });
  const factory = () => { factories++; return { runtime: { start: async () => { starts++; } } as any, closeResources: async () => {} }; };
  return { instance, saved, factory, counts: () => ({ requests, factories, starts, persists }),
    onPersist: (fn: () => void) => { onPersist = fn; }, respond: (repair: any) => { response = { ...response, body: { ...response.body, repair } }; } };
}

for (let revision = 1; revision <= 4; revision++) test("209 same-id closed@" + revision + " never admits, binds, launches or requests a turn", async () => {
  const f = coordinator(); f.saved.checkpoint = parseRepairPublic(record("closed", revision), f.saved, task);
  // Retaining all previously granted fields must not revive terminal authority.
  Object.assign(f.saved, { continuationKey, admittedRevision: 2, rotatedFencingToken: targetFence });
  assert.throws(() => f.instance.accept(receipt(record("closed", revision))));
  assert.throws(() => f.instance.accept(receipt())); assert.throws(() => f.instance.binding());
  await assert.rejects(f.instance.start(receipt(), f.factory)); f.saved.launchConsumed = true;
  await assert.rejects(f.instance.admitTurn()); assert.deepEqual(f.counts(), { requests: 0, factories: 0, starts: 0, persists: 0 });
  assert.equal(f.saved.checkpoint.state, "closed"); assert.equal(f.saved.checkpoint.revision, revision);
});

test("209 valid preparing@2 still launches once and turn_admitted@3 still confirms once", async () => {
  const f = coordinator(); f.saved.checkpoint = parseRepairPublic(record("waiting", 1), f.saved, task);
  const accepted = f.instance.accept(receipt()); assert.equal(f.instance.binding().contractSha256, f.saved.contractSha256);
  await f.instance.start(accepted, f.factory); await f.instance.admitTurn(); assert.equal(f.saved.checkpoint.state, "turn_admitted");
  assert.equal(f.instance.binding().id, id); await assert.rejects(f.instance.start(accepted, f.factory)); await assert.rejects(f.instance.admitTurn());
  assert.deepEqual(f.counts(), { requests: 1, factories: 1, starts: 1, persists: 3 });
});

test("209 exact closed receipt cannot be used as start receipt or turn admission confirmation", async () => {
  const f = coordinator(); f.instance.accept(receipt());
  await assert.rejects(f.instance.start(receipt(record("closed", 3)), f.factory)); assert.equal(f.counts().starts, 0);
  await f.instance.start(receipt(), f.factory); f.respond(record("closed", 3));
  await assert.rejects(f.instance.admitTurn(), (e: unknown) => e instanceof LocalRepairError && e.code === "LOCAL_REPAIR_TURN_UNCONFIRMED");
  assert.equal(f.saved.checkpoint!.state, "preparing"); assert.equal(f.saved.turnConsumed, true); assert.equal(f.counts().requests, 1);
});

test("209 closed across persistence await revokes launch and turn-request eligibility", async () => {
  for (const boundary of ["launch", "turn"] as const) {
    const f = coordinator(); f.instance.accept(receipt()); if (boundary === "turn") await f.instance.start(receipt(), f.factory);
    f.onPersist(() => { f.saved.checkpoint = parseRepairPublic(record("closed", 3), f.saved, task); });
    if (boundary === "launch") await assert.rejects(f.instance.start(receipt(), f.factory)); else await assert.rejects(f.instance.admitTurn());
    assert.equal(f.counts().requests, 0); assert.equal(f.counts().starts, boundary === "turn" ? 1 : 0);
    assert.equal(f.saved.checkpoint!.state, "closed"); assert.throws(() => f.instance.binding());
  }
});
