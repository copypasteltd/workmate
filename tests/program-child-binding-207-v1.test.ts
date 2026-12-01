import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LocalProgramController, type ProgramIO, type ProgramJournal, type ProgramOwner, type ProgramReceipt } from "../src/local-programs.js";
import { createProgramSession } from "../src/program-session-adapter.js";
import { LocalCodexSession, type LocalSessionBinding, type LocalTurnResult } from "../src/local-codex.js";
import type { BrowserOwner } from "../src/browser-contract.js";
import type { ProgramToolCall, ProgramToolResult } from "../src/program-contract.js";
import { applyNativeOutcomeChange, nativeHash, nativeOutcomeGate, newNativeOutcomeLedger, type NativeOutcomePort } from "../src/native-tool-outcomes.js";

const signal = () => new AbortController().signal;
const value = (result: ProgramToolResult): ProgramReceipt => JSON.parse(result.contentItems[0].text);
const host = fileURLToPath(new URL("../.data/native-program-host/local-program-host.exe", import.meta.url));

/** Real approved Node programs run through the original C# host. Only the Codex
 * wire transport is a dispatcher fixture; the production main adapter, program
 * controller, dynamic dispatch and strict receipt reducer all remain real. */
async function fixture() {
  assert.equal(process.platform, "win32", "207 native program regressions require the original Windows host");
  assert.ok((await stat(host)).isFile(), "Use the already built original C# program host; no test replacement");
  const parent = path.resolve(tmpdir()), root = await mkdtemp(path.join(parent, "copypaste-program-207-"));
  const rootSessionId = randomUUID(), executionSessionId = randomUUID(), taskId = randomUUID();
  const owner: ProgramOwner = { actorId: randomUUID(), epoch: randomUUID(), tenant: randomUUID(), project: randomUUID(), workspace: root,
    permission: "full-access", revoked: false, grantRevision: 1, expiresAt: Date.now() + 300000, programToolsVersion: 1 };
  let journal: ProgramJournal | null = null, authority = true;
  const io: ProgramIO = { read: async () => structuredClone(journal), write: async next => { journal = structuredClone(next); },
    owner: async id => { assert.equal(id, rootSessionId, "approval/grant lookup must never use the execution child"); return { ...owner }; },
    context: async id => { assert.equal(id, rootSessionId); return { ...owner }; },
    choose: async () => process.execPath, confirm: async () => true, review: async receipt => { assert.equal(receipt.sessionId, executionSessionId); return true; },
    host, changed: () => {} };
  const controller = new LocalProgramController(io), controllers = [controller];
  const authorize = async () => { if (!authority) throw new Error("Parent authority withdrawn"); };
  const context = (sessionId = executionSessionId, task = taskId): BrowserOwner & { approvalSessionId: string } => ({ actorId: owner.actorId, epoch: owner.epoch,
    tenantId: owner.tenant, projectId: owner.project, workspace: root, sessionId, taskId: task, approvalSessionId: rootSessionId });
  const session = createProgramSession(controller, context(), authorize);
  const call = (tool: string, args: Record<string, unknown>, callId = randomUUID()): ProgramToolCall => ({ namespace: "copypaste_programs", tool, arguments: args,
    callId, threadId: "program-thread", turnId: "program-turn" });
  const programId = (await controller.approve(rootSessionId))!.id;
  const counter = path.join(root, "once.txt"), script = path.join(root, "owned-program.cjs");
  await writeFile(script, "require('fs').appendFileSync(process.argv[2],'one\\n');console.log('CHILD_EXECUTION_EXACT_207');console.error('CHILD_STDERR_207');");
  const run = () => call("run", { program_id: programId, argv: [script, counter], timeout_ms: 5000 });
  const restart = () => { const next = new LocalProgramController(io); controllers.push(next); return next; };
  const clean = async () => { await Promise.all(controllers.map(item => item.close())); assert.equal(path.dirname(root), parent); assert.match(path.basename(root), /^copypaste-program-207-/); await rm(root, { recursive: true, force: true, maxRetries: 3 }); };
  return { root, rootSessionId, executionSessionId, taskId, owner, controller, session, programId, counter, script, call, run, context, authorize,
    restart, journal: () => journal!, setAuthority: (v: boolean) => { authority = v; }, clean };
}

async function dispatcher(f: Awaited<ReturnType<typeof fixture>>) {
  const binding: LocalSessionBinding = { sessionId: f.executionSessionId, actorId: f.owner.actorId, tenantId: f.owner.tenant, projectId: f.owner.project,
    workspace: f.root, stateRoot: f.root, grant: { id: randomUUID(), actorId: f.owner.actorId, revision: 1, mode: "full-access", expiresAt: f.owner.expiresAt },
    skills: [], programToolsVersion: 1, nativeOutcomesVersion: 1, taskId: f.taskId, epoch: f.owner.epoch };
  let ledger = newNativeOutcomeLedger({ actorId: f.owner.actorId, epoch: f.owner.epoch, tenantId: f.owner.tenant, projectId: f.owner.project,
    rootSessionId: f.rootSessionId, workspaceHash: nativeHash(f.root.toLowerCase()) });
  const events: { kind: string; value: Record<string, unknown> }[] = [], results: LocalTurnResult[] = [], receipts: ProgramReceipt[] = [];
  const port: NativeOutcomePort = { read: async () => structuredClone(ledger), change: async change => { ledger = applyNativeOutcomeChange(ledger, change); return structuredClone(ledger); } };
  const native = new LocalCodexSession({ executable: path.join(f.root, "never-launched-codex.exe"), version: "1.0.0", executableSha256: "a".repeat(64),
    companyOrigin: "https://company.test", baseURL: "https://company.test/v1", model: "dispatcher-only", effort: "low" }, binding,
  { authorize: f.authorize, event: async (kind, v) => { events.push({ kind, value: v }); }, nativeOutcomes: port,
    programTool: async (call, abort) => { const result = await f.session.call(call, abort); if (call.tool !== "list") receipts.push(value(result)); return result; } });
  const internal = native as any;
  internal.threadId = "program-thread"; internal.bindingHash = "b".repeat(64); internal.receiptFile = path.join(f.root, "codex-checkpoint.json");
  internal.checkpoint = { phase: "ready" }; internal.outcomesReady = true;
  const timer = setTimeout(() => {}, 60000); timer.unref();
  internal.active = { id: "program-turn", text: "", timer, resolve: (result: LocalTurnResult) => results.push(result), reject: () => {} };
  const inject = async (message: unknown) => { internal.message(message); await internal.eventTail; };
  const dynamic = (call: ProgramToolCall) => inject({ id: call.callId, method: "item/tool/call", params: call });
  const complete = () => inject({ method: "turn/completed", params: { threadId: "program-thread", turn: { id: "program-turn", status: "completed" } } });
  return { native, events, receipts, results, dynamic, complete, ledger: () => structuredClone(ledger), clean: () => native.close() };
}

test("207 production main factory retains child execution: real approved program has exact child/task receipt and Codex success", async () => {
  const f = await fixture(), d = await dispatcher(f);
  try {
    const source = await readFile(new URL("../src/main.ts", import.meta.url), "utf8");
    assert.ok(source.includes("program: (owner, authorize) => createProgramSession(localPrograms, owner, authorize)"), "Main must use the very same tested adapter");
    const run = f.run(); await d.dynamic(run); await d.dynamic(run);
    const receipt = d.receipts[0]; assert.equal(d.receipts.length, 1, "Codex duplicate must not redispatch a real program");
    assert.equal(receipt.sessionId, f.executionSessionId); assert.notEqual(receipt.sessionId, f.rootSessionId);
    assert.equal(receipt.approvalSessionId, f.rootSessionId); assert.equal(receipt.taskId, f.taskId); assert.equal(receipt.state, "succeeded"); assert.equal(receipt.exitCode, 0);
    assert.ok(receipt.hostPid! > 0); assert.ok(receipt.pid! > 0); assert.match(receipt.stdout, /CHILD_EXECUTION_EXACT_207/); assert.match(receipt.stderr, /CHILD_STDERR_207/);
    assert.equal(receipt.key, createHash("sha256").update(JSON.stringify([f.owner.actorId, f.owner.epoch, f.taskId, run.callId])).digest("hex"));
    assert.equal(await readFile(f.counter, "utf8"), "one\n");
    await d.dynamic(f.call("status", { receipt_id: receipt.id }));
    assert.equal(d.ledger().entries.length, 2); assert.ok(d.ledger().entries.every(e => e.state === "succeeded" && e.binding.sessionId === f.executionSessionId && e.binding.taskId === f.taskId));
    assert.equal(nativeOutcomeGate(d.ledger()), "completed"); await d.complete(); assert.equal(d.results[0].status, "completed");
    assert.equal(d.events.some(e => e.kind === "local.program-tool.failed"), false);
  } finally { await d.clean(); await f.clean(); }
});

test("207 sibling child, other task and root cannot read or reuse another child receipt; list exposes only root approvals", async () => {
  const f = await fixture();
  try {
    const run = f.run(), receipt = value(await f.session.call(run, signal()));
    const sibling = createProgramSession(f.controller, f.context(randomUUID()), f.authorize);
    const otherTask = createProgramSession(f.controller, f.context(f.executionSessionId, randomUUID()), f.authorize);
    const root = f.controller.session({ sessionId: f.rootSessionId, taskId: f.taskId }, f.authorize);
    for (const session of [sibling, otherTask, root]) await assert.rejects(session.call(f.call("status", { receipt_id: receipt.id }), signal()), { code: "LOCAL_PROGRAM_RECEIPT_NOT_FOUND" });
    // A deliberately colliding immutable protocol key cannot return a sibling result.
    await assert.rejects(sibling.call(run, signal()), { code: "LOCAL_PROGRAM_RECEIPT_NOT_FOUND" });
    const listed = JSON.parse((await sibling.call(f.call("list", {}), signal())).contentItems[0].text);
    assert.deepEqual(listed.programs.map((p: any) => p.id), [f.programId]); assert.equal(listed.receipts, undefined);
    assert.equal((await f.controller.list(f.rootSessionId)).receipts[0].sessionId, f.executionSessionId);
    await assert.rejects(f.controller.list(f.executionSessionId)); assert.equal(await readFile(f.counter, "utf8"), "one\n");
  } finally { await f.clean(); }
});

test("207 exact calls remain idempotent in memory and after a new child session uses the durable receipt", async () => {
  const f = await fixture();
  try {
    const run = f.run(); const [a, b] = await Promise.all([f.session.call(run, signal()), f.session.call(run, signal())]);
    const reopened = createProgramSession(f.controller, f.context(), f.authorize);
    assert.deepEqual(value(a), value(b)); assert.deepEqual(value(await reopened.call(run, signal())), value(a));
    await assert.rejects(reopened.call({ ...run, arguments: { ...run.arguments, argv: [f.script, f.counter, "changed"] } }, signal()), { code: "LOCAL_PROGRAM_CALL_CONFLICT" });
    assert.equal(f.journal().receipts.length, 1); assert.equal(await readFile(f.counter, "utf8"), "one\n");
  } finally { await f.clean(); }
});

test("207 legacy root=root callers and old receipts without approvalSessionId retain their exact key and no replay", async () => {
  const f = await fixture();
  try {
    const root = f.controller.session({ sessionId: f.rootSessionId, taskId: f.taskId }, f.authorize), run = f.run();
    const original = value(await root.call(run, signal())); assert.equal(original.sessionId, f.rootSessionId);
    await f.controller.close(); delete f.journal().receipts[0].approvalSessionId;
    const restarted = f.restart(), reopened = restarted.session({ sessionId: f.rootSessionId, taskId: f.taskId }, f.authorize);
    assert.equal(value(await reopened.call(run, signal())).id, original.id);
    assert.equal(value(await reopened.call(f.call("status", { receipt_id: original.id }), signal())).sessionId, f.rootSessionId);
    assert.equal(await readFile(f.counter, "utf8"), "one\n");
  } finally { await f.clean(); }
});

test("207 root revocation, grant revision changes and authority withdrawal deny cached success and fresh-session durable replay", async () => {
  const f = await fixture();
  try {
    const run = f.run(), receipt = value(await f.session.call(run, signal()));
    const status = f.call("status", { receipt_id: receipt.id }); await f.session.call(status, signal());
    f.owner.revoked = true;
    for (const call of [run, status]) await assert.rejects(f.session.call(call, signal()), { code: "LOCAL_PROGRAM_FULL_ACCESS_REQUIRED" });
    f.owner.revoked = false; f.owner.grantRevision = 2;
    await assert.rejects(f.session.call(run, signal()), { code: "LOCAL_PROGRAM_NOT_APPROVED" });
    await assert.rejects(f.session.call(status, signal()), { code: "LOCAL_PROGRAM_PERMISSION_CHANGED" });
    const reopened = createProgramSession(f.controller, f.context(), f.authorize);
    await assert.rejects(reopened.call(run, signal()), { code: "LOCAL_PROGRAM_NOT_APPROVED" });
    f.owner.grantRevision = 1; f.setAuthority(false); await assert.rejects(f.session.call(run, signal()), /Parent authority withdrawn/);
    f.setAuthority(true); await f.controller.revoke(f.rootSessionId, f.programId);
    await assert.rejects(f.session.call(run, signal()), { code: "LOCAL_PROGRAM_NOT_APPROVED" });
    await assert.rejects(f.session.call(status, signal()), { code: "LOCAL_PROGRAM_NOT_APPROVED" });
    assert.equal(await readFile(f.counter, "utf8"), "one\n");
  } finally { await f.clean(); }
});

test("207 child binding requires trusted parent verification and rejects owner substitution or payload-selected identities", async () => {
  const f = await fixture();
  try {
    assert.throws(() => f.controller.session({ approvalSessionId: f.rootSessionId, executionSessionId: f.executionSessionId, taskId: f.taskId }, f.authorize), { code: "LOCAL_PROGRAM_PARENT_CONTEXT_REQUIRED" });
    for (const patch of [{ actorId: randomUUID() }, { epoch: randomUUID() }, { tenantId: randomUUID() }, { projectId: randomUUID() }, { workspace: f.root + "-other" }]) {
      const forged = createProgramSession(f.controller, { ...f.context(), ...patch }, f.authorize);
      await assert.rejects(forged.call(f.call("list", {}), signal()), { code: "LOCAL_PROGRAM_PARENT_CONTEXT_CHANGED" });
    }
    const context = f.context(), copied = createProgramSession(f.controller, context, f.authorize); context.sessionId = randomUUID();
    const receipt = value(await copied.call(f.run(), signal())); assert.equal(receipt.sessionId, f.executionSessionId);
    const call = f.run(); call.arguments.executionSessionId = randomUUID();
    await assert.rejects(f.session.call(call, signal()), { code: "LOCAL_PROGRAM_INPUT_INVALID" });
    assert.equal(f.journal().receipts.length, 1);
  } finally { await f.clean(); }
});

test("207 root review is declaration-only on the original child unknown record and cannot mark it completed", async () => {
  const f = await fixture();
  try {
    const run = f.run(), receipt = value(await f.session.call(run, signal())); await f.controller.close();
    f.journal().receipts[0].state = "running"; const restarted = f.restart();
    const session = createProgramSession(restarted, f.context(), f.authorize);
    assert.equal(value(await session.call(run, signal())).state, "unknown");
    await assert.rejects(restarted.review(f.executionSessionId, receipt.id));
    await restarted.review(f.rootSessionId, receipt.id);
    const listed = (await restarted.list(f.rootSessionId)).receipts[0]; assert.equal(listed.id, receipt.id); assert.equal(listed.sessionId, f.executionSessionId);
    assert.equal(listed.state, "unknown"); assert.ok(listed.reviewedAt); assert.equal(await readFile(f.counter, "utf8"), "one\n");
    assert.equal(value(await session.call(f.call("status", { receipt_id: receipt.id }), signal())).state, "unknown");
    await assert.rejects(restarted.review(f.rootSessionId, randomUUID()), { code: "LOCAL_PROGRAM_RECEIPT_NOT_FOUND" });
  } finally { await f.clean(); }
});

test("207 withdrawing the approval root fences every child session including already cached results", async () => {
  const f = await fixture();
  try {
    const sibling = createProgramSession(f.controller, f.context(randomUUID(), randomUUID()), f.authorize);
    const first = f.run(), second = f.run(); await f.session.call(first, signal()); await sibling.call(second, signal());
    await f.controller.withdraw(f.rootSessionId);
    for (const [session, call] of [[f.session, first], [sibling, second]] as const) await assert.rejects(session.call(call, signal()), { code: "LOCAL_PROGRAM_INTERRUPTED" });
    assert.equal(await readFile(f.counter, "utf8"), "one\none\n");
  } finally { await f.clean(); }
});
