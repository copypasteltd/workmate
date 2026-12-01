import { test } from "node:test";
import assert from "node:assert/strict";
import { applyNativeOutcomeChange as apply, newNativeOutcomeLedger, validateNativeOutcomeLedger, restoreNativeOutcomeLedger,
  nativeOutcomeRef, nativeOutcomePending, nativeOutcomeGate, nativeInputHash, nativeRepairDefinition, splitNativeRepair,
  nativeOutcomeLimit, type NativeOutcomeBinding, type NativeOutcomeLedger, type NativeOutcomeEvidence } from "../src/native-tool-outcomes.js";

const owner = { actorId: "actor", epoch: "epoch", tenantId: "tenant", projectId: "project", rootSessionId: "session", workspaceHash: "a".repeat(64) };
const binding = (callId: string, extra: Partial<NativeOutcomeBinding> = {}): NativeOutcomeBinding => ({ sessionId: "session", taskId: "task", threadId: "thread",
  turnId: "turn", callId, grantId: "grant", grantRevision: 1, permissionMode: "full-access", ...extra });
const failed: NativeOutcomeEvidence = { state: "failed", effect: "not_performed", code: "BROWSER_INPUT_INVALID", repairable: true, partial: false };
const succeeded: NativeOutcomeEvidence = { state: "succeeded", effect: "performed", code: "LOCAL_TOOL_SUCCEEDED", repairable: false, partial: false };
const unknown: NativeOutcomeEvidence = { state: "unknown", effect: "unknown", code: "LOCAL_OUTCOME_RECEIPT_MISSING", repairable: false, partial: true };
function begin(ledger: NativeOutcomeLedger, call: string, repairOf?: string, extra: Partial<NativeOutcomeBinding> = {}) {
  return apply(ledger, { type: "begin", binding: binding(call, extra), kind: "browser", tool: "open", inputHash: nativeInputHash({ url: "https://example.test/" }), ...(repairOf ? { repairOf } : {}) });
}
function finish(ledger: NativeOutcomeLedger, index: number, evidence = succeeded) { return apply(ledger, { type: "finish", ref: ledger.entries[index].ref, evidence }); }

test("independent success never repairs another call, task, grant or turn; exact repair closes only its target", () => {
  let ledger = finish(begin(newNativeOutcomeLedger(owner), "a"), 0, failed);
  ledger = finish(begin(ledger, "b"), 1, failed);
  ledger = finish(begin(ledger, "independent", undefined, { turnId: "next-turn", taskId: "next-task" }), 2);
  assert.equal(nativeOutcomeGate(ledger), "failed");
  assert.deepEqual(nativeOutcomePending(ledger).map(e => e.binding.callId), ["a", "b"]);
  ledger = finish(begin(ledger, "repair-a", ledger.entries[0].ref), 3);
  assert.deepEqual(nativeOutcomePending(ledger).map(e => e.binding.callId), ["b"]);
  assert.equal(ledger.entries[0].state, "failed"); assert.equal(ledger.entries[0].effect, "not_performed");
  for (const extra of [{ taskId: "foreign" }, { sessionId: "foreign" }, { grantId: "foreign" }, { grantRevision: 2 }, { permissionMode: "read-only" as const }])
    assert.throws(() => begin(ledger, "illegal", ledger.entries[1].ref, extra), { code: "LOCAL_OUTCOME_REPAIR_NOT_ALLOWED" });
});

test("correction chains close by a successful descendant without overwriting historical failures", () => {
  let ledger = finish(begin(newNativeOutcomeLedger(owner), "a"), 0, failed);
  const original = ledger.entries[0].ref;
  ledger = finish(begin(ledger, "b", original), 1, failed);
  assert.throws(() => begin(ledger, "sibling", original), { code: "LOCAL_OUTCOME_REPAIR_NOT_ALLOWED" });
  ledger = finish(begin(ledger, "c", ledger.entries[1].ref), 2);
  assert.equal(nativeOutcomeGate(ledger), "completed"); assert.equal(nativeOutcomePending(ledger).length, 0);
  assert.deepEqual(ledger.entries.map(e => e.state), ["failed", "failed", "succeeded"]);
  assert.deepEqual(ledger.entries.map(e => e.effect), ["not_performed", "not_performed", "performed"]);
  assert.equal(nativeOutcomeGate(restoreNativeOutcomeLedger(JSON.parse(JSON.stringify(ledger)))), "completed");
});

for (const terminal of [unknown, { ...failed, effect: "performed" as const, repairable: false, partial: true },
  { ...failed, repairable: false, partial: true }, succeeded]) test("a used repair anchor cannot replay after " + terminal.state + "/" + terminal.effect, () => {
  let ledger = finish(begin(newNativeOutcomeLedger(owner), "a"), 0, failed);
  const original = ledger.entries[0].ref;
  ledger = finish(begin(ledger, "b", original), 1, terminal);
  assert.throws(() => begin(ledger, "c", original), { code: "LOCAL_OUTCOME_REPAIR_NOT_ALLOWED" });
  if (terminal.state !== "succeeded") assert.throws(() => begin(ledger, "d", ledger.entries[1].ref), { code: "LOCAL_OUTCOME_REPAIR_NOT_ALLOWED" });
});

test("same ID identity is idempotent; changed parameters/grant/turn reject rather than replace", () => {
  const first = begin(newNativeOutcomeLedger(owner), "one");
  assert.deepEqual(begin(first, "one"), first);
  for (const extra of [{ turnId: "later" }, { threadId: "later" }, { grantId: "later" }, { grantRevision: 2 }])
    assert.throws(() => begin(first, "one", undefined, extra), { code: "LOCAL_OUTCOME_CALL_CONFLICT" });
  assert.throws(() => apply(first, { type: "begin", binding: binding("one"), kind: "browser", tool: "open", inputHash: "b".repeat(64) }), { code: "LOCAL_OUTCOME_CALL_CONFLICT" });
  const terminal = finish(first, 0);
  assert.throws(() => finish(terminal, 0, failed), { code: "LOCAL_OUTCOME_RECEIPT_CONFLICT" });
  assert.equal(first.entries[0].state, "pending", "reducer must not mutate previous durable snapshots");
});

test("pending after crash becomes unknown, retains exact bindings, metadata and failures forever", () => {
  let ledger = begin(newNativeOutcomeLedger(owner), "pending");
  ledger = finish(begin(ledger, "failure"), 1, { ...failed, partial: false });
  const restored = restoreNativeOutcomeLedger(JSON.parse(JSON.stringify(ledger)));
  assert.deepEqual(restored.entries[0].binding, ledger.entries[0].binding);
  assert.equal(restored.entries[0].state, "unknown"); assert.equal(restored.entries[0].repairable, false);
  assert.deepEqual(restored.entries[1], ledger.entries[1]); assert.equal(nativeOutcomeGate(restored), "unknown");
  assert.throws(() => begin(restored, "not-a-retry", restored.entries[0].ref), { code: "LOCAL_OUTCOME_REPAIR_NOT_ALLOWED" });
  assert.deepEqual(restoreNativeOutcomeLedger(restored), restored);
  const storageFault = structuredClone(ledger); storageFault.storageFault = true;
  assert.equal(restoreNativeOutcomeLedger(storageFault).entries[0].state, "unknown");
  assert.throws(() => begin(storageFault, "never"), { code: "LOCAL_OUTCOME_STORAGE_FAILED" });
});

test("strict corruption checks reject identity, state, metadata, links and removed fields instead of filtering", () => {
  const good = finish(begin(newNativeOutcomeLedger(owner), "a"), 0, failed);
  const mutations: ((v: any) => void)[] = [v => { delete v.entries; }, v => { v.schema = 2; }, v => { v.owner.epoch = "foreign"; },
    v => { v.entries[0].binding.grantRevision = 0; }, v => { v.entries[0].state = "succeeded"; }, v => { v.entries[0].repairOf = v.entries[0].ref; },
    v => { v.entries[0].command = "secret command must never persist"; }, v => { v.entries.push(structuredClone(v.entries[0])); },
    v => { v.entries[0].ref = "f".repeat(64); }, v => { v.entries[0].resolvedBy = "f".repeat(64); }, v => { v.entries[0].inputHash = "bad"; },
    v => { v.entries[0].outputBytes = Infinity; }, v => { v.coverage.push({ taskId: {}, turnId: null, code: "BAD" }); }];
  for (const mutate of mutations) { const value = structuredClone(good); mutate(value); assert.throws(() => validateNativeOutcomeLedger(value, owner), { code: "LOCAL_OUTCOME_STATE_INVALID" }); }
  for (const key of Object.keys(owner)) assert.throws(() => validateNativeOutcomeLedger(good, { ...owner, [key]: key === "workspaceHash" ? "b".repeat(64) : "other" }), { code: "LOCAL_OUTCOME_STATE_INVALID" });
});

test("bounded history never evicts unknown/failed calls; overflow refuses a new effect", () => {
  // Assemble legitimate rows without O(n^3) generation. Loader still validates
  // every row and the real reducer enforces the same capacity before admission.
  const ledger = newNativeOutcomeLedger(owner);
  for (let i = 0; i < nativeOutcomeLimit; i++) {
    const b = binding("call-" + i);
    ledger.entries.push({ ref: nativeOutcomeRef(owner, b, "browser"), binding: b, kind: "browser", tool: "open", inputHash: "a".repeat(64), ...unknown });
  }
  validateNativeOutcomeLedger(ledger, owner);
  assert.throws(() => begin(ledger, "overflow"), { code: "LOCAL_OUTCOME_HISTORY_LIMIT" });
  assert.equal(ledger.entries.length, nativeOutcomeLimit); assert.equal(nativeOutcomePending(ledger).length, nativeOutcomeLimit);
  const coverage = newNativeOutcomeLedger(owner);
  for (let i = 0; i < 64; i++) coverage.coverage.push({ taskId: "task-" + i, turnId: "turn", code: "LOCAL_GAP" });
  const full = apply(coverage, { type: "coverage", taskId: "overflow", turnId: "turn", code: "LOCAL_GAP" });
  assert.equal(full.storageFault, true); assert.equal(nativeOutcomeGate(full, "new-task"), "unknown");
});

test("canonical digest is order independent but sensitive to values; reserved repair field is metadata only", () => {
  for (let i = 0; i < 200; i++) {
    const left = { z: [i, false, null], a: { key: "x".repeat(i) } }, right = { a: { key: "x".repeat(i) }, z: [i, false, null] };
    assert.equal(nativeInputHash(left), nativeInputHash(right));
    assert.notEqual(nativeInputHash(left), nativeInputHash({ ...right, z: [i + 1, false, null] }));
  }
  const original = { description: "existing tool", inputSchema: { type: "object", properties: { value: { type: "string" } }, additionalProperties: false } };
  const extended = nativeRepairDefinition(original);
  assert.equal(original.inputSchema.properties["_workmate_repair_of" as "value"], undefined);
  assert.equal(extended.inputSchema.additionalProperties, false);
  assert.deepEqual(splitNativeRepair({ value: "unchanged", _workmate_repair_of: "a".repeat(64) }), { arguments: { value: "unchanged" }, repairOf: "a".repeat(64) });
  assert.throws(() => splitNativeRepair({ _workmate_repair_of: "fake" }), { code: "LOCAL_OUTCOME_REPAIR_NOT_ALLOWED" });
  assert.throws(() => nativeRepairDefinition({ ...original, inputSchema: { properties: { _workmate_repair_of: {} } } }), { code: "LOCAL_OUTCOME_RESERVED_FIELD_CONFLICT" });
  assert.throws(() => nativeInputHash({ n: Infinity }), { code: "LOCAL_OUTCOME_INPUT_INVALID" });
  let deep: any = {}; for (let i = 0; i < 40; i++) deep = { deep };
  assert.throws(() => nativeInputHash(deep), { code: "LOCAL_OUTCOME_INPUT_LIMIT" });
});

test("deterministic generated interleavings preserve failures across waits, success, reload and exact correction", () => {
  for (let seed = 1; seed <= 48; seed++) {
    let n = seed, serial = 0, ledger = newNativeOutcomeLedger(owner);
    const expected = new Set<string>();
    const next = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0);
    for (let step = 0; step < 36; step++) {
      const action = next() % 5;
      if (action < 3) {
        const call = "s" + seed + "-" + serial++;
        ledger = begin(ledger, call, undefined, { turnId: "turn-" + step });
        const index = ledger.entries.length - 1;
        ledger = finish(ledger, index, action === 0 ? succeeded : action === 1 ? failed : unknown);
        if (action !== 0) expected.add(ledger.entries[index].ref);
      } else if (action === 3) {
        const target = ledger.entries.find(e => expected.has(e.ref) && e.repairable && !ledger.entries.some(child => child.repairOf === e.ref));
        if (target) { ledger = finish(begin(ledger, "repair-" + serial++, target.ref), ledger.entries.length); expected.delete(target.ref); }
      } else ledger = restoreNativeOutcomeLedger(JSON.parse(JSON.stringify(ledger)));
      assert.deepEqual(new Set(nativeOutcomePending(ledger).map(e => e.ref)), expected, "seed=" + seed + " step=" + step);
      assert.equal(ledger.entries.filter(e => e.state === "failed").every(e => e.effect === "not_performed"), true);
      validateNativeOutcomeLedger(ledger, owner);
    }
  }
});
