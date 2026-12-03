# Development 225 — client design / static counterexample review

结论：可将 223 的普通 root startup2 exact repair 与 224 的普通 workflow child startup1 exact repair 组合，但不能只删掉 startup1 判断。最小客户端设计涉及四处接线：候选显式 ready 门、保存实际 source attempt、workflow journal 接受显式 1|2、loader 将实际 child startup 元数据与 repair source 严格对齐。现有 source2 服务端 hash 解析、exact parent、冻结坐标、once launch/turn 与 unknown/partial 禁重放必须沿用。此文只给设计和反证，没有实现、执行或原生运行证明。

读取预算：实际读取六个产品文件，随后停止源码访问。开始时间采用用户提供 2026-12-03 06:11:32 +08:00；本报告写入于 2026-12-02T22:16:47.376Z。仅使用文件读取/内容定位与两份报告写入。局部 glob 的两次超时及若干不存在路径只作定位失败，不作缺失证明；没有读取第七个实际源码文件。基线 backend 588a3aba / desktop c67ebe0a / main docs 63d3be05、8 clones clean/pushed 均为上游提供，未在本次复核 Git。

使用 security-review 与 audit-context-building 的边界验证/不变量梳理原则。受用户“最多六文件、只写双报告”及子代理深度限制，未执行该 skill 的派生代理/额外 dossier 工作流；不额外创建 skill 所述目录。

## 实际证据与调用关系

- E1：[local-workflow-repair.ts:39](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-workflow-repair.ts#L39>) 把普通 workflow candidate 硬限制 startup1；之后 [local-workflow-repair.ts:44](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-workflow-repair.ts#L44>) 才调用共享 projection，不能用 ready 文本绕过共享 exact failure 规则。
- E2：[local-agent.ts:2442](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2442>) 已传实际 child startup attempt；[local-agent.ts:2446](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2446>) 却将 saved.sourceStartupAttempt 固定为 1；[local-agent.ts:2470](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2470>) 首次 parse 带 frozen，[local-agent.ts:2472](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2472>) 保存服务端 workflow_source。
- E3：[local-repair-continuation.ts:129](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L129>) 至 [local-repair-continuation.ts:139](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L139>) 已执行 source attempt 和 source2 hash 验证、previous hash 一致性；[local-repair-continuation.ts:146](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L146>) 绑定源 thread/turn/ledger。首次 hash 是 opaque server commitment，客户端不自行计算替代。
- E4：[local-repair-continuation.ts:177](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L177>) 的 workflow 分支再次限定 sourceStartupAttempt===1，单改 candidate 不够。泛型字段声明已支持 1|2。
- E5：[local-startup.ts:70](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L70>) 检验 contract/deadline 与 recovery pending；[local-startup.ts:83](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L83>) 要求恢复 fence 旋转；[local-startup.ts:85](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L85>) 才把 actual journal 标记 ready，[local-startup.ts:179](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L179>) 持久化，[local-startup.ts:180](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L180>) 才发 ready event。source2 不是重启 repair 的意思。
- E6：[local-agent.ts:280](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L280>) 检查 child run/cursor/root，再调用 journal 校验；[local-agent.ts:284](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L284>) 把 repair.recovered 置 true；[local-agent.ts:289](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L289>) 才 restore ledger。这段没有将 child.startup 的 attempt/recovery/fence 与 saved repair 绑定。
- E7：[local-agent.ts:1990](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1990>) 和 [local-agent.ts:1997](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1997>) 已是 223 root 的实际 ready/实际 source attempt 模式；[local-agent.ts:2443](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2443>) 的 ordinary 排除项必须全留；[local-agent.ts:2452](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2452>) 的 owner/parent/grant/deadline/live run 复核继续使用。
- E8：[local-repair-continuation.ts:73](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L73>) 起要求 native completed、durable seal、完整 ledger；[local-repair-continuation.ts:82](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L82>) 只接受 failed/not_performed/repairable/non-partial 且同 child/session/thread/turn/grant。[local-repair-continuation.ts:199](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L199>) 继续绑定 source startup attempt；[local-repair-continuation.ts:201](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L201>) 只接受新 fence。[local-repair-continuation.ts:223](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L223>) 与 [local-repair-continuation.ts:236](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L236>) 都先保存 consumed 再起作用。
- E9：[local-workflow-repair-224.test.ts:38](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-workflow-repair-224.test.ts#L38>) 拒绝无 proof startup2；[local-workflow-repair-224.test.ts:41](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-workflow-repair-224.test.ts#L41>) 测 source freeze；[local-workflow-repair-224.test.ts:60](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-workflow-repair-224.test.ts#L60>) 测 once 与 ACK loss；[local-workflow-repair-224.test.ts:81](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-workflow-repair-224.test.ts#L81>) 测重启 unknown，不恢复执行。
- E10：[local-repair-recovered-startup-223.test.ts:8](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-repair-recovered-startup-223.test.ts#L8>) 明确是 synthetic helper/coordinator fixture，不能算实际 Codex 证明；[local-repair-recovered-startup-223.test.ts:72](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-repair-recovered-startup-223.test.ts#L72>) / [local-repair-recovered-startup-223.test.ts:79](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-repair-recovered-startup-223.test.ts#L79>) / [local-repair-recovered-startup-223.test.ts:113](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-repair-recovered-startup-223.test.ts#L113>) / [local-repair-recovered-startup-223.test.ts:123](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-repair-recovered-startup-223.test.ts#L123>) / [local-repair-recovered-startup-223.test.ts:134](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-repair-recovered-startup-223.test.ts#L134>) 分别覆盖 source metadata、hash、wrong turn、unknown/partial、once。

## 最小候选 hunks（仅报告内草案，未应用）

1. [local-workflow-repair.ts:36](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-workflow-repair.ts#L36>)：仅为原 startup2 加显式 ready 前置事实，source1 保持不需 recovery。可选字段用于兼容既有 source1 调用；只有严格 true 才放 source2。

```diff
-  startupAttempt: number; ordinary: boolean; budget: number; deadlineAt: number }) {
+  startupAttempt: number; startupRecoveryReady?: boolean; ordinary: boolean; budget: number; deadlineAt: number }) {
-  if (!input.ordinary || input.startupAttempt !== 1 || !Number.isSafeInteger(input.budget) || input.budget < 10000
+  if (!input.ordinary || !(input.startupAttempt === 1
+      || input.startupAttempt === 2 && input.startupRecoveryReady === true)
+    || !Number.isSafeInteger(input.budget) || input.budget < 10000
```

2. [local-agent.ts:2442](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2442>) / [local-agent.ts:2446](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2446>)：caller 是唯一 ready 事实来源；读取实际 checkpoint.startup.recovery，不读 event/status，不从 repaired.recovered 推导。

```diff
         grant: this.grant(r), ledger: this.outcomeLedger(r), result, parentOutcome, rootTaskId: op.taskId!, startupAttempt: checkpoint.startup!.attempt,
+        startupRecoveryReady: checkpoint.startup!.recovery?.state === "ready",
-        const saved: LocalRepairJournal = { ...candidate, ...newRepairKeys(), protocol: localRepairProtocol, sourceStartupAttempt: 1,
+        const saved: LocalRepairJournal = { ...candidate, ...newRepairKeys(), protocol: localRepairProtocol, sourceStartupAttempt: checkpoint.startup!.attempt,
```

原 [local-agent.ts:2447](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2447>) 的 sourceFencingToken 保留实际 accepted receipt fence；在 capture 前应断言它等于 child startup journal 原 fence。不要将 startup attempt 变成 task attempt，不创建 child task，不推进 parent cursor，不重置 startup turnKey，不触发第三次 startup。

3. [local-repair-continuation.ts:177](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L177>)：workflow journal 仅从显式 1 放宽为显式 1|2；不允许 workflow 新 journal 缺 attempt 默认 1。[local-repair-continuation.ts:129](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L129>) 的旧 root startup1 兼容逻辑不扩大。

```diff
-  if (workflow && (workflow.sessionId === owner.rootSessionId || saved.checkpoint && !saved.workflowSource || saved.sourceStartupAttempt !== 1
+  if (workflow && (workflow.sessionId === owner.rootSessionId || saved.checkpoint && !saved.workflowSource
+    || saved.sourceStartupAttempt !== 1 && saved.sourceStartupAttempt !== 2
```

[local-repair-continuation.ts:123](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L123>) 无须放宽：source2 必须有 64 位小写 hex 的 server source_startup_recovery_sha256，waiting 到 preparing/turn_admitted/closed 固定不变，source2 无任何 fallback1。hash 格式正确只代表解析通过，不是客户端自行提供的 admission authority。后端来源 proof 是否真实受约束由后端独立审查，本次未读后端。

4. [local-agent.ts:278](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L278>) 的 loader：在现有 assertWorkflowRepairJournal 之前追加下列实际 child startup 交叉绑定；同时在 live capture/repairActive 使用相同不变量，确保元数据不能在等待期间被删。这里只表达新增条件，沿用现有 LOCAL_REPAIR_STATE_INVALID，不引入 API 或 schema 版本。

```ts
const saved = child.repair, startup = child.startup;
if (!startup
  || (saved.sourceStartupAttempt !== 1 && saved.sourceStartupAttempt !== 2)
  || startup.attempt !== saved.sourceStartupAttempt
  || startup.launchAttempt !== startup.attempt
  || typeof startup.turnKey !== "string" || !uuid.test(startup.turnKey)
  || startup.contractSha256 !== saved.contractSha256
  || startup.deadlineAt !== saved.deadlineAt
  || startup.fencingToken !== saved.sourceFencingToken
  || (startup.attempt === 2
      ? startup.recovery?.state !== "ready"
      : startup.recovery !== undefined)
  || child.budget !== child.workflowSource.budget
  || saved.originalBudget !== child.workflowSource.budget)
  throw new LocalAgentError("LOCAL_REPAIR_STATE_INVALID");
// Existing fields/parentOutcome/workflowSource/run/root/cursor guard and
// assertWorkflowRepairJournal stay before restoreNativeOutcomeLedger.
```

source2 ready 还必须保留实际 recovery.key/body，而不是只保存字符串 ready。对 actual LocalStartupJournal 的恢复来源，最小拒绝条件：key 是 UUID、body 是非数组对象、expected_attempt===1、body.contract_sha256===startup.contractSha256、body.startup_fencing_token 是 UUID 且不同于 startup.fencingToken；body 里原 startup 申请的 fields 与当前 child.fields 完全对应。字段来源见 [local-startup.ts:164](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L164>)。删 recovery/key/body/fields 或把 startup2/source2 同时涂改成 source1 都必须拒绝；这层检查不复制凭据，也不在本地产生 recovery hash。若完整删除并重写所有历史字段，单一可写本地 JSON 无法提供密码学防篡改证明；仍依赖 authenticated server proof/ledger/owner，不能声称本地元数据即可信签名。

原 sourceFencingToken 永不覆盖为 repair rotatedFencingToken：[local-repair-continuation.ts:205](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L205>) 保存 repair 新 fence；原 child.startup journal 保留原 startup fence。重启 loader 先比较原 fence，再对 preparing/turn_admitted 的 rotated fence、admitted revision 和 consumed 状态做一致性检查；不知道效果时只 reconciliation，绝不重发。parent/root 与 child 的 startup attempt 不必相同：比较的是 child.repair 对 child.startup；parent 的 task/session/grant/ref/run 继续由现有 exact parent 规则独立约束。

5. [local-startup.ts:56](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L56>) 到 [local-startup.ts:202](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L202>) 不建议扩大 startup 算法：原最多两次启动、typed transient only、清理完成后才恢复、fence 旋转、原 deadline 与 turn gate 全留。[local-repair-continuation.ts:221](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L221>) 的 saved.recovered 拒绝也不移除。startup.recovery.state===ready 表示已完成同一次 startup 恢复；repair.recovered===true 表示应用重启后只对账。两个状态不能互相转换。

## 反证与 regression matrix（未运行）

| ID | 输入/扰动 | 必须结果 |
|---|---|---|
| M01 | 224 source1 ordinary child, explicit source1 journal | Existing exact repair remains eligible; no recovery hash accepted |
| M02 | source2 ordinary codex child after actual startup journal recovery.ready, launchAttempt2 and original startup turn admission, durable exact failure | One same-child repair checkpoint may be requested; sourceStartupAttempt2 captured; only server receipt supplies recovery hash |
| M03 | attempt2 with readiness missing/false/string/partial/status-only or factory assertion | No candidate, checkpoint, permit or repair turn |
| M04 | source2 response missing/null/uppercase/short recovery hash or omitted source attempt | LOCAL_REPAIR_RECEIPT_INVALID before saved checkpoint/input/runtime |
| M05 | saved source2 or actual startup2 downgraded to source1, deleting sourceStartupAttempt, checkpoint attempt/hash or actual recovery metadata | Loader/parser reject; no legacy fallback for workflow source2 |
| M06 | source2 changes hash between waiting/preparing/turn_admitted/closed | Reject and retain prior source hash; no replacement checkpoint |
| M07 | failure/receipt from different source child/thread/turn/ledger/grant/session | Candidate null or receipt/journal invalid |
| M08 | unknown/pending/partial/effect unknown/storageFault/coverage gap/not durable | Never candidate; no automatic replay |
| M09 | missing/extraneous/changed/resolved parent workflow_run, foreign parent root/session/grant | Reject exact parent exception; retain pending/unknown for reconciliation |
| M10 | run revision/version/cursor/definition hash/input hash/active child/role/budget changed | Reject admission under existing freeze and live run guards |
| M11 | actual startup source fence differs from saved original fence; contract/deadline differ; continuation reuses original fence; ACK fence differs | Reject in loader, continuation accept or repair turn ACK; do not overwrite original startup fence |
| M12 | startup2 recovery ready with repair.recovered=true after application restart | Valid record may reconcile only; never restart repair/clear consumed flags |
| M13 | loss of permit ACK / turn admission ACK / durable persist; already consumed launch/turn | No second launch/turn; report unknown/reconciliation; no replay |
| M14 | stop/revoke/hold/expiry/deadline/exhausted original budget/owner epoch changed | Preserve all existing authority and budget guards, no new budget or deadline |
| M15 | team/member/geo/handoff/specialist/localHandoff/deliveryRevision/solution/dispatch special | Ordinary predicate stays false; no expansion |
| M16 | parent startup1, child startup2 or parent startup2, child startup1 | Compare child repair with child startup only; exact parent outcome binding independently enforced, no forced equal attempts across tasks |
| M17 | 223 standalone root source2 and legacy source1 journals | Existing root behavior preserved; any generic fallback change must be workflow-scoped |
| M18 | drop child fields/parentOutcome/workflowSource/startup/budget or mutate frozen root_task/run/cursor | Reject loader before restore and before any source attempt default |

224 的 naked startupAttempt2 拒绝用例继续保留，新增 ready===true 正例和 missing/false/非布尔拒绝组；既有 223 helper 复用 parser/coordinator 的 server hash 和 once 断言。新增 controller 接线回归必须让真实 LocalStartupCoordinator 路径把 journal pending→ready 后再进入候选，并观察保存 source2 与服务器 proof；使用受控 fixture 时明确标注 synthetic，不得称 actual native admission proof。六文件上限内未读 controller 专用 test 文件，不能声称其覆盖充分。

验收执行仍需要后续明确授权：本次不跑 types/tests/build、DB/API、process/browser/network 或虚拟环境，不修改 src/tests。对金额 hold、task attempt1、后端 source recovery proof、exact parent pending 的内部实现，本次只保留既有客户端契约，不替未读后端作运行结论。

## 执行偏差披露

源码读取止于六文件；首次报告写入时间为 06:16:47 +08:00，距提供起始时间 315 秒，已超过五分钟 cap 15 秒。最终归位时间 2026-12-02T22:18:37.802Z，累计约 426 秒，不能声称五分钟内完成。报告最初误落中央 docs 的 analysis 子目录，现已通过 no-clobber revision-checked move 归位到用户唯一授权的根 analysis 路径，原两份文件已移除；没有产品源码或测试修改。此路径写入偏差与耗时超限均如实保留，不扩展审计。

## 交付状态

FINAL / design-only。只写 [Markdown 报告](<D:/dev/copypaste/企业agent/analysis/development-225/client-design.md>) 与 [JSON 报告](<D:/dev/copypaste/企业agent/analysis/development-225/client-design.json>)。实际产品读取共六文件，读到 cap 即停止；报告中的 hunks 和矩阵均未应用、未执行。
