import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, realpath, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LocalCodexSession, type LocalCodexHooks, type LocalCodexProfile, type LocalSessionBinding, type LocalNativeSeal, type LocalTurnResult } from "../src/local-codex.js";
import { browserToolDefinitions } from "../src/browser-contract.js";
import { atomicFile } from "../src/files.js";
import { applyNativeOutcomeChange, nativeHash, nativeOutcomePending, newNativeOutcomeLedger, validateNativeOutcomeLedger,
  type NativeOutcomeBinding, type NativeOutcomeLedger, type NativeOutcomePort } from "../src/native-tool-outcomes.js";
import { boundary208, repairProtocol208 } from "./native-repair-seal-208-fixture.js";

/** Protocol/preflight tests, NOT native E2E. No binary, browser, API or provider.
 * Every start() is real, except verifyProfile alone is explicitly bypassed.
 * The second authorize() unconditionally throws boundary208, before spawn.
 * This deliberately INVALID profile is never represented as a verified kernel:
 * no executable is created, no executable digest is fabricated, no probe runs.
 * Message reducers, outcome changes, atomic saves and checkpoint reads are real.
 * Event-only sessions model received frames, not a running native transport.
 */
export async function secondRootFixture211() {
  const parent = fileURLToPath(new URL("../../../.data/native-second-root-211-v1/", import.meta.url));
  const ownedId = randomUUID();
  await mkdir(path.join(parent, ownedId), { recursive: true });
  const root = await realpath(path.join(parent, ownedId));
  const actorId = randomUUID(), sessionId = randomUUID(), epoch = randomUUID(), threadId = randomUUID();
  const bindingA: LocalSessionBinding = { sessionId, actorId, tenantId: randomUUID(), projectId: randomUUID(), workspace: root, stateRoot: root,
    grant: { id: randomUUID(), actorId, mode: "full-access", revision: 1, expiresAt: Date.now() + 600000 }, skills: [], browserToolsVersion: 1,
    nativeOutcomesVersion: 1, epoch, taskId: randomUUID(), repairProtocol: repairProtocol208, contractSha256: nativeHash("211 contract A") };
  const bindingB: LocalSessionBinding = { ...structuredClone(bindingA), taskId: randomUUID(), contractSha256: nativeHash("211 contract B"),
    grant: { ...bindingA.grant, id: randomUUID(), revision: 2 } };
  const profile: LocalCodexProfile = { executable: path.join(root, "PROTOCOL_ONLY_NOT_AN_EXECUTABLE"), version: "0.0.0",
    executableSha256: "UNVERIFIED_PROTOCOL_ONLY", companyOrigin: "https://company.invalid", baseURL: "https://company.invalid/v1", model: "protocol-only", effort: "low" };
  const owner = { actorId, epoch, tenantId: bindingA.tenantId, projectId: bindingA.projectId, rootSessionId: sessionId,
    workspaceHash: nativeHash(process.platform === "win32" ? root.toLowerCase() : root) };
  const ledgerFile = path.join(root, "protocol-ledger.json");
  const checkpointFile = path.join(root, "local-codex", sessionId, "checkpoint.json");
  await atomicFile(ledgerFile, Buffer.from(JSON.stringify(newNativeOutcomeLedger(owner))));
  const ledger = async () => validateNativeOutcomeLedger(JSON.parse(await readFile(ledgerFile, "utf8")), owner);
  const port: NativeOutcomePort = { read: ledger, change: async change => {
    const next = applyNativeOutcomeChange(await ledger(), change);
    await atomicFile(ledgerFile, Buffer.from(JSON.stringify(next)));
    return next;
  } };
  const putLedger = async (value: NativeOutcomeLedger) => {
    validateNativeOutcomeLedger(value, owner);
    await atomicFile(ledgerFile, Buffer.from(JSON.stringify(value)));
  };
  const checkpoint = async () => JSON.parse(await readFile(checkpointFile, "utf8"));
  const putCheckpoint = async (value: unknown) => atomicFile(checkpointFile, Buffer.from(JSON.stringify(value)));
  const events: { kind: string; value: Record<string, unknown> }[] = [];
  const sessions: LocalCodexSession[] = [];
  let handlerCalls = 0;
  const hooks: LocalCodexHooks = { authorize: async () => {}, nativeOutcomes: port,
    event: async (kind, value) => { events.push({ kind, value }); },
    browserTool: async () => { handlerCalls++; throw new Error("211_BROWSER_HANDLER_MUST_NOT_RUN"); } };
  const bindingHash = (b: LocalSessionBinding) => nativeHash(JSON.stringify({ session: b.sessionId, actor: b.actorId, tenant: b.tenantId,
    project: b.projectId, cwd: root, version: profile.version, binary: profile.executableSha256, endpoint: profile.baseURL, model: profile.model,
    effort: profile.effort, skills: [], nativeOutcomesVersion: 1, browserToolsVersion: 1, browserTools: browserToolDefinitions }));
  const preflight = (b: LocalSessionBinding, onBoundary?: (state: any) => Promise<void>) => {
    let authorizations = 0, verifications = 0;
    const session = new LocalCodexSession(profile, b, { ...hooks, authorize: async () => {
      if (++authorizations >= 2) { await onBoundary?.(state); throw boundary208; }
    } });
    const state = session as any; sessions.push(session);
    state.verifyProfile = async () => { verifications++; };
    return { session, state, authorizations: () => authorizations, verifications: () => verifications,
      start: () => session.start({ token: "211_PROTOCOL_ONLY_NOT_A_SECRET_TOKEN", expiresAt: Date.now() + 60000 }) };
  };
  const eventSession = async (b: LocalSessionBinding, initial = false) => {
    const session = new LocalCodexSession(profile, b, hooks), state = session as any;
    sessions.push(session);
    const results: LocalTurnResult[] = [], errors: unknown[] = [];
    state.threadId = threadId; state.receiptFile = checkpointFile; state.bindingHash = bindingHash(b); state.hasTurns = true; state.outcomesReady = true;
    state.checkpoint = initial ? { schema: 3, binding: bindingHash(b), threadId, phase: "ready", hasTurns: true,
      grantRevision: b.grant.revision, grantId: b.grant.id, permissionMode: b.grant.mode, taskId: b.taskId, contractSha256: b.contractSha256 } : await checkpoint();
    const turnId = randomUUID(), timer = setTimeout(() => {}, 60000); timer.unref();
    state.active = { id: turnId, text: "211 protocol event output", timer,
      resolve: (value: LocalTurnResult) => results.push(value), reject: (error: unknown) => errors.push(error) };
    await state.save("running");
    const inject = async (value: unknown) => { state.message(value); await state.eventTail; };
    const invalidCall = (callId = randomUUID(), repairOf?: string) => inject({ id: callId, method: "item/tool/call", params: {
      namespace: "copypaste_browser", tool: "tabs", callId, threadId, turnId,
      arguments: { unexpected: true, ...(repairOf ? { _workmate_repair_of: repairOf } : {}) } } });
    const complete = async () => {
      await inject({ method: "turn/completed", params: { threadId, turn: { id: turnId, status: "completed" } } });
      assert.equal(errors.length, 0); assert.equal(results.length, 1);
      return results[0];
    };
    return { session, state, turnId, invalidCall, complete };
  };
  const continuation = (seal: LocalNativeSeal) => ({ protocol: repairProtocol208, id: randomUUID(), taskId: seal.taskId,
    sourceThreadId: seal.threadId, sourceTurnId: seal.turnId, ledgerSha256: seal.ledgerSha256, contractSha256: seal.contractSha256 });
  const outcomeBinding = (b: LocalSessionBinding, turnId: string, callId = randomUUID()): NativeOutcomeBinding => ({ sessionId, taskId: b.taskId!, threadId,
    turnId, callId, grantId: b.grant.id, grantRevision: b.grant.revision, permissionMode: b.grant.mode });
  // Build a genuinely consumed, then successfully repaired A history via the real
  // start preflight/save and reducer. The succeeded evidence below is an explicit
  // synthetic protocol receipt, not a claim of an executed browser/OS operation.
  const successfulA = async () => {
    const first = await eventSession(bindingA, true), callA = randomUUID();
    await first.invalidCall(callA); const failed = await first.complete();
    assert.equal(failed.status, "failed"); assert.ok(failed.nativeSeal); await first.session.close();
    const consumedA = continuation(failed.nativeSeal);
    const p = preflight({ ...bindingA, repairContinuation: consumedA });
    await assert.rejects(p.start(), error => error === boundary208);
    assert.equal((await checkpoint()).consumedContinuationId, consumedA.id);
    const repaired = await eventSession(bindingA), old = nativeOutcomePending(await ledger())[0];
    const begun = await port.change({ type: "begin", binding: outcomeBinding(bindingA, repaired.turnId), kind: "browser", tool: "tabs",
      inputHash: nativeHash("211 synthetic successful repair receipt"), repairOf: old.ref });
    await port.change({ type: "finish", ref: begun.entries.at(-1)!.ref, evidence: { state: "succeeded", effect: "performed",
      code: "LOCAL_TOOL_SUCCEEDED", repairable: false, partial: false } });
    const result = await repaired.complete(); assert.equal(result.status, "completed"); assert.ok(result.nativeSeal);
    assert.deepEqual(nativeOutcomePending(await ledger()), []);
    const saved = await checkpoint(), ledgerA = await ledger();
    assert.equal(saved.consumedContinuationId, consumedA.id); assert.deepEqual(saved.completedSeal, result.nativeSeal);
    await repaired.session.close();
    assert.equal(nativeHash(JSON.stringify(await ledger())), result.nativeSeal.ledgerSha256);
    return { checkpointA: saved, ledgerA, sealA: result.nativeSeal, consumedA, callA };
  };
  const sequentialB = async () => {
    const p = preflight(bindingB, async state => {
      // Model the first task snapshot save, not native initialize/thread/resume.
      // Real start reached its final authorization with the clean A checkpoint.
      assert.equal((await checkpoint()).taskId, bindingA.taskId);
      await state.save("ready");
    });
    await assert.rejects(p.start(), error => error === boundary208);
    assert.equal(p.authorizations(), 2); assert.equal(p.verifications(), 1); assert.equal(p.state.child, undefined);
    const saved = await checkpoint(); assert.equal(saved.taskId, bindingB.taskId);
    assert.equal(saved.contractSha256, bindingB.contractSha256); assert.equal(saved.completedSeal, undefined); assert.equal(saved.consumedContinuationId, undefined);
    return p;
  };
  const completedB = async () => {
    const a = await successfulA(); await sequentialB();
    const b = await eventSession(bindingB), callB = randomUUID(); await b.invalidCall(callB); const result = await b.complete();
    assert.equal(result.status, "failed"); assert.equal(result.nativeStatus, "completed"); assert.ok(result.nativeSeal);
    const checkpointB = await checkpoint(), ledgerB = await ledger();
    await b.session.close(); assert.equal(nativeHash(JSON.stringify(await ledger())), result.nativeSeal.ledgerSha256);
    return { ...a, b, callB, checkpointB, ledgerB, sealB: result.nativeSeal };
  };
  const assertNoNative = () => {
    assert.equal(handlerCalls, 0);
    for (const session of sessions) assert.equal((session as any).child, undefined, "pre-spawn boundary must never acquire a child");
  };
  const clean = async () => {
    try { for (const session of sessions) await session.close(); assertNoNative(); }
    finally { assert.equal(path.basename(root), ownedId); assert.equal(path.dirname(root).toLowerCase(), path.resolve(parent).toLowerCase()); await rm(root, { recursive: true, force: true }); }
  };
  return { root, bindingA, bindingB, threadId, port, ledger, putLedger, checkpoint, putCheckpoint, preflight, eventSession,
    continuation, outcomeBinding, successfulA, sequentialB, completedB, events, assertNoNative, clean };
}
