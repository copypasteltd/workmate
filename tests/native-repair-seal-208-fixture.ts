import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { LocalCodexSession, type LocalCodexHooks, type LocalCodexProfile, type LocalSessionBinding, type LocalTurnResult } from "../src/local-codex.js";
import { browserToolDefinitions } from "../src/browser-contract.js";
import { applyNativeOutcomeChange, nativeHash, newNativeOutcomeLedger, type NativeOutcomeLedger, type NativeOutcomePort } from "../src/native-tool-outcomes.js";

export const repairProtocol208 = "desktop-repair-continuation-v1" as const;
export const boundary208 = new Error("208_PROTOCOL_FIXTURE_STOP_BEFORE_SPAWN");

/** Protocol/state-machine tests only, not native E2E. No binary or API is used.
 * message(), dispatcher, ledger reducer, checkpoint save and start validation are
 * real. Only verifyProfile is bypassed in explicitly scoped preflight tests;
 * the final authorize callback always throws BEFORE the actual spawn statement. */
export async function repairFixture208(options: { negotiated?: boolean; durable?: boolean } = {}) {
  const parent = path.resolve(".data/native-repair-seal-208");
  await mkdir(parent, { recursive: true });
  const root = await realpath(await mkdtemp(path.join(parent, "owned-")));
  const actorId = randomUUID(), sessionId = randomUUID(), taskId = randomUUID(), epoch = randomUUID();
  const threadId = randomUUID(), turnId = randomUUID();
  const durable = options.durable !== false, negotiated = options.negotiated !== false;
  const binding: LocalSessionBinding = { sessionId, actorId, tenantId: randomUUID(), projectId: randomUUID(), workspace: root, stateRoot: root,
    grant: { id: randomUUID(), actorId, mode: "full-access", revision: 1, expiresAt: Date.now() + 600000 }, skills: [], browserToolsVersion: 1,
    ...(durable ? { nativeOutcomesVersion: 1, taskId, epoch } : {}),
    ...(negotiated ? { repairProtocol: repairProtocol208, contractSha256: nativeHash("208 fixture negotiated contract") } : {}) };
  const profile: LocalCodexProfile = { executable: path.join(root, "NEVER-EXECUTED.exe"), version: "1.0.0", executableSha256: "a".repeat(64),
    companyOrigin: "https://company.invalid", baseURL: "https://company.invalid/v1", model: "fixture", effort: "low" };
  let ledger = newNativeOutcomeLedger({ actorId, epoch, tenantId: binding.tenantId, projectId: binding.projectId, rootSessionId: sessionId,
    workspaceHash: nativeHash(process.platform === "win32" ? root.toLowerCase() : root) });
  const events: { kind: string; value: Record<string, unknown> }[] = [], writes: NativeOutcomeLedger[] = [];
  const results: LocalTurnResult[] = [], errors: unknown[] = [], sessions: LocalCodexSession[] = [];
  let effects = 0, failStore = false;
  const port: NativeOutcomePort = { read: async () => structuredClone(ledger), change: async change => {
    if (failStore) throw new Error("208 fixture storage failure");
    ledger = applyNativeOutcomeChange(ledger, change); writes.push(structuredClone(ledger)); return structuredClone(ledger);
  } };
  const hooks: LocalCodexHooks = { authorize: async () => {}, event: async (kind, value) => { events.push({ kind, value }); },
    browserTool: async () => { effects++; assert.equal(writes.at(-1)?.entries.at(-1)?.state, "pending"); return { success: true, contentItems: [] }; },
    ...(durable ? { nativeOutcomes: port } : {}) };
  const folder = path.join(root, "local-codex", sessionId); await mkdir(folder, { recursive: true });
  const receiptFile = path.join(folder, "checkpoint.json");
  // Exact known fixture profile/capabilities; start() independently recomputes it.
  const bindingHash = nativeHash(JSON.stringify({ session: sessionId, actor: actorId, tenant: binding.tenantId, project: binding.projectId, cwd: root,
    version: profile.version, binary: profile.executableSha256, endpoint: profile.baseURL, model: profile.model, effort: profile.effort, skills: [],
    ...(durable ? { nativeOutcomesVersion: 1 } : {}), browserToolsVersion: 1, browserTools: browserToolDefinitions }));
  const native = new LocalCodexSession(profile, binding, hooks); sessions.push(native); const internal = native as any;
  internal.threadId = threadId; internal.bindingHash = bindingHash; internal.receiptFile = receiptFile; internal.outcomesReady = durable;
  internal.hasTurns = true;
  internal.checkpoint = { schema: negotiated ? 3 : 2, binding: bindingHash, threadId, phase: "ready", hasTurns: true,
    grantRevision: binding.grant.revision, grantId: binding.grant.id, permissionMode: binding.grant.mode,
    ...(negotiated ? { taskId, contractSha256: binding.contractSha256 } : {}) };
  const arm = (id = turnId) => { const timer = setTimeout(() => {}, 60000); timer.unref();
    internal.active = { id, text: "208 partial output retained", timer, resolve: (v: LocalTurnResult) => results.push(v), reject: (e: unknown) => errors.push(e) }; };
  const inject = async (value: unknown) => { internal.message(value); await internal.eventTail; };
  const dynamic = (callId = randomUUID(), args: Record<string, unknown> = { unexpected: true }) => inject({ id: callId, method: "item/tool/call",
    params: { namespace: "copypaste_browser", tool: "tabs", callId, threadId, turnId: internal.active?.id ?? turnId, arguments: args } });
  const complete = (status: LocalTurnResult["status"] = "completed") => inject({ method: "turn/completed", params: { threadId, turn: { id: internal.active.id, status } } });
  const checkpoint = async () => JSON.parse(await readFile(receiptFile, "utf8"));
  const putCheckpoint = async (value: unknown) => writeFile(receiptFile, JSON.stringify(value));
  const continuation = () => { const seal = results.at(-1)!.nativeSeal!; assert.ok(seal);
    return { protocol: repairProtocol208, id: randomUUID(), taskId, sourceThreadId: seal.threadId, sourceTurnId: seal.turnId,
      ledgerSha256: seal.ledgerSha256, contractSha256: seal.contractSha256 }; };
  const preflight = (b: LocalSessionBinding = binding, onBoundary?: (checkpoint: any) => Promise<void>) => {
    let authorizations = 0, verifications = 0;
    const scopedHooks = { ...hooks, authorize: async () => { if (++authorizations === 2) { await onBoundary?.(await checkpoint()); throw boundary208; } } };
    const session = new LocalCodexSession(profile, b, scopedHooks); sessions.push(session); const state = session as any;
    // Scope: bypass only actual executable hash/version probing. No company binary
    // is impersonated, and no spawn, RPC initialization or provider call occurs.
    state.verifyProfile = async () => { verifications++; };
    return { session, state, authorizations: () => authorizations, verifications: () => verifications,
      start: () => session.start({ token: "208_PROTOCOL_ONLY_NOT_A_SECRET_TOKEN", expiresAt: Date.now() + 60000 }) };
  };
  const clean = async () => { try { for (const session of sessions) await session.close(); } finally {
    assert.equal(path.dirname(root).toLowerCase(), parent.toLowerCase()); await rm(root, { recursive: true, force: true });
  } };
  arm();
  return { root, parent, binding, profile, native, internal, hooks, port, threadId, turnId, taskId, events, writes, results, errors, arm, inject, dynamic, complete,
    checkpoint, putCheckpoint, continuation, preflight, clean, ledger: () => structuredClone(ledger), effects: () => effects,
    setLedger: (value: NativeOutcomeLedger) => { ledger = structuredClone(value); }, failStore: () => { failStore = true; } };
}
