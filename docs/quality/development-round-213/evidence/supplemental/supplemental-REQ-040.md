# REQ-040 · development-213 supplemental · FINAL

结论：**partial；0 candidate，0 confirmed divergence；非 all accepted**。只读源码证据，不构成本机验收或矩阵关闭。

权威：[01-srs.md:162](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L162>)；[current-scope.json:13589](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L13589>)，仅提取 requirements.find(REQ-040)。原文：本地调度：授权目录内监听、批量处理及批准程序调用；规范化路径、拒绝越界、检测冲突并支持撤销。

Owner：产品＋Desktop/Runtime＋实机QA。原 remaining：冻结Codex Desktop对标版本、目标应用/动作清单，再验收冲突/撤权/离线重连/休眠恢复/OS与DPI。
统一native逐调用持久repair见NATIVE-DEV-01；不能凭获准程序启动宣称任意应用支持。 原 close criteria：批准的应用/动作/权限/异常矩阵具本机进程/实际文件/操作/撤权及费用回执，unknown不重放。 原 bounded/full 均 open；原102/32/89及REQ095原十二条件accepted不变。

唯一有界序列：

1. main IPC schedule.create/activate input -> native folder selection and explicit enable confirmation
2. LocalScheduleController.create/activate -> canonical workspace/input identity, grant owner+revision+expiry checks
3. watch/poll -> bounded stable scan -> serial queue -> snapshot preparation and persisted dispatching
4. main ScheduleIO.dispatch -> LocalAgent.dispatch durable dispatchId+digest -> execute beforeNative input/snapshot recheck -> assertOwner
5. LocalCodexSession.dynamicTool program namespace -> full-access check -> hooks.programTool -> programs.call -> approved program identity recheck -> execute/spawn(shell:false)
6. schedule.revoke -> persist revoked, unlisten/cancel queued -> localAgent.stop -> abort+runtime interrupt/close; whole-session revoke additionally revokes program and runtime authority

边界判断：

- **rootgrant**：Actual native folder picker; canonical root device/inode captured and rechecked. local-agent.permission grants mode only after native consent, bumps revision; expiresAt Number.MAX_SAFE_INTEGER (source831-854), so explicit revocation/revision change matters; no short TTL claim.
- **capability**：Schedule requires workspace-write/full-access. Program tool requires full-access plus approved executable and live matching owner. Permission grant is wider than a schedule output folder.
- **fence**：resolveInGrant rejects absolute/traversal/NUL/ADS/reserved names and links then checks realpath containment. directory identity and open-handle fingerprint checks cover snapshot source. Snapshot-only/output-only prompt text is instruction, not an independent OS fence. localPermissionPolicy(full-access) is dangerFullAccess; workspace-write uses workspaceWrite with networkAccess false. Arbitrary approved executable filesystem behavior is not established by cwd.
- **time**：Grant expiry/revision checked around awaits and before dispatch; native abort signals are carried to programs. No dynamic claim about zero-time TOCTOU or finished effects being undone. Actual host/OS stop timing remains unknown.
- **unknown**：Schedule receipt uncertain -> job uncertain plus reconciliation required; program prepared/running exception after pid/hostPid remains unknown, unreviewed unknown receipt blocks fresh runs. Duplicate dispatch id with matching digest returns existing receipt. No unknown automatic replay assertion beyond read path.

仅下列八个实际源码片段；其余为定位引用，无额外 test assert 片段。

**E1 — main caller/input and dispatch wiring**

[main.ts:273](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L273>)（至 295）；[main.ts:803](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L803>)（至 807）

```typescript
dispatch: (id, jobId, prompt, budget, beforeNative) => updateAdmission.run(() => localAgent.dispatch(id, jobId, prompt, budget, beforeNative)), stop: id => localAgent.stop(id),
```

**E2 — owner root grant revision time guard**

[local-schedule.ts:99](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-schedule.ts#L99>)（至 107）

```typescript
if (owner.revoked || !["workspace-write", "full-access"].includes(owner.permission ?? "") || owner.expiresAt <= Date.now()
  || owner.grantRevision !== rule.owner.grantRevision) throw new ScheduleError("LOCAL_SCHEDULE_PERMISSION_CHANGED");
```

**E3 — canonical selected input and containment**

[local-schedule-files.ts:22](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-schedule-files.ts#L22>)（至 64）；[files.ts:54](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L54>)（至 103）

```typescript
const relative = path.relative(workspace.path, selected);
if (path.isAbsolute(relative) || relative.split(/[\\/]/).includes("..")) throw new ScheduleFileError("LOCAL_SCHEDULE_PATH_INVALID");
```

**E4 — dispatch snapshot/original conflict and unknown fence**

[local-schedule.ts:248](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-schedule.ts#L248>)（至 295）

```typescript
if (snapshot.fingerprint.sha256 !== job.input.sha256 || original.fingerprint.sha256 !== job.input.sha256
  || original.fingerprint.inode !== job.input.inode || original.fingerprint.device !== job.input.device) throw new ScheduleError("LOCAL_SCHEDULE_FILE_CONFLICT");
```

**E5 — actual native admission and tool hook caller**

[local-agent.ts:1238](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1238>)（至 1303）；[local-agent.ts:1723](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1723>)（至 1789）；[local-agent.ts:2055](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2055>)（至 2088）

```typescript
await beforeNative?.();
await assertOwner();
```

**E6 — runtime capability and program dispatch**

[local-codex.ts:188](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L188>)（至 200）；[local-codex.ts:633](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L633>)（至 721）

```typescript
if (this.grant.mode !== "full-access") throw new LocalProgramError("LOCAL_PROGRAM_FULL_ACCESS_REQUIRED");
```

**E7 — approved program callee checks before effect**

[local-programs.ts:105](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L105>)（至 140）；[local-programs.ts:163](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L163>)（至 187）；[local-programs.ts:213](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L213>)（至 279）

```typescript
const current = await inspectProgram(program.path);
if (["path", "sha256", "size", "dev", "ino", "mtimeMs"].some(key => current[key as keyof Identity] !== program[key as keyof Identity])) throw new LocalProgramError("LOCAL_PROGRAM_CHANGED");
await check();
if (activeSignal.aborted || program.revokedAt) throw new LocalProgramError("LOCAL_PROGRAM_INTERRUPTED", false);
await this.execute(program, receipt, owner.workspace, activeSignal);
```

**E8 — schedule revoke and actual stop/revoke callees**

[local-schedule.ts:311](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-schedule.ts#L311>)（至 325）；[main.ts:791](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L791>)（至 807）；[local-agent.ts:2635](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2635>)（至 2670）；[local-agent.ts:2738](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2738>)（至 2759）；[local-codex.ts:1037](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L1037>)（至 1046）

```typescript
rule.state = "revoked"; rule.reason = "LOCAL_SCHEDULE_REVOKED"; this.unlisten(rule.id);
for (const job of rule.jobs) if (job.state === "queued" || job.state === "preparing") job.state = "cancelled";
await this.persist(); if (this.runningRule === rule.id) await this.io.stop(sessionId); return this.view(rule);
```

既有测试只读：[local-schedule.test.ts:59](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-schedule.test.ts#L59>)（至 104）；[local-schedule.test.ts:116](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-schedule.test.ts#L116>)（至 150）；[local-schedule-files.test.ts:28](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-schedule-files.test.ts#L28>)（至 56）。覆盖 watch/串行队列、unknown、撤权以及越界/目录替换断言的源码存在；本轮未执行，不宣称通过。

补充边界定位：[local-agent.ts:831](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L831>) 为原生同意后签发权限及revision；[local-codex.ts:135](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L135>) 为sandbox模式映射。主进程 io.program factory adapter 本身未独立读到，program hook/controller 链为条件性源码链，不是runtime端到端证明。

保留 unknown：

- Frozen target application/action matrix and professional/external/production acceptance remain open.
- OS/DPI/install matrix, real host cancellation latency, sleep/offline/reconnect combinations not reverified; unknown is not absent.
- Native host implementation was not executed or independently verified in this bounded source pass.
- Exact runtime behavior of a fully approved program outside the workspace not simulated; broad full-access grant is explicit.

没有可报告 candidate；已向 lead 交付 spec/caller/callee/bounded sequence 与 full-access 边界供独立复核。本轮不以0 candidate或unknown转为all accepted，也不将专业、外部、OS或安装矩阵的unknown写为absent。

操作约束：只写本报告及对应JSON；未改产品/tests/catalog/QA，未运行tests/DB/API/host/browser/网络/虚拟化/push。根目录未glob；未启动hash job，212前置hash由root sole-job负责，本报告不证明该前置已满足。

Closed: 2026-12-02T06:46:50.722Z。
