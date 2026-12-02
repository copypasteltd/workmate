# Development 224 — desktop workflow child bounded review

结论：已读 child 路径中的逐次交付失败门已经存在，不能据此声称“workflow 会把原失败清除”。拟议能力是严格受限的同 child 单次显式修正，当前已读路径没有该接线；保持独立设计义务，不能以新 child、retry lineage 或删除 standalone 排除项代替。

本报告只做设计与静态反证，不是实施、测试通过或发布结论。用户给定 baseline223 backend 8748c285 / desktop 13ce9782 / main-docs 7f77d99f 未重新 git 核验。本轮无产品及测试修改；无 types/tests/build/app/DB/process/browser/network/virtual 调用。只写本报告及同名 JSON。

## 边界与覆盖

从 2026-12-03 03:54:11+08:00 开始，03:59:08+08:00 达到 **8 个实际证据文件**上限，停止新增源码读取。两份交付文件是输出，不计入证据输入数。路径发现只在 workmate/main/docs、workmate/desktop 和指定 output 目录，未 rootglob。一次 scoped Desktop glob 超时及若干 renderer scoped glob 空结果不构成源码不存在的证明。

已加载 spec-to-code-compliance、audit-context-building、security-review。当前已经是 lead 委派的有界单分支，深度禁止再委派；未运行 skill 所述外部 fan-out/独立反证脚本，故报告不声称独立双人验证。

## 规范与反证

- [205-call-scoped-delivery.md:6](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/205-call-scoped-delivery.md#L6>)：只允许服务器确认未执行且可修正、同任务同权限原预算、同工具精确失败参考号。
- [205-call-scoped-delivery.md:7](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/205-call-scoped-delivery.md#L7>) 与 [205-call-scoped-delivery.md:11](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/205-call-scoped-delivery.md#L11>)：修正失败保留原义务；unknown 核对原操作，不重放；误填引用不生成永久 phantom obligation。
- [205-call-scoped-delivery.md:8](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/205-call-scoped-delivery.md#L8>) 与 [205-call-scoped-delivery.md:10](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/205-call-scoped-delivery.md#L10>)：独立持久交付状态跨等待、原生回合和活动清理；UI 逐项显示失败及安全支援号。
- [03-client-execution-amendment.md:58](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L58>)、[03-client-execution-amendment.md:68](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L68>)：本机 Codex / 本机权限继续成立，不能换云端或悄改 grant。
- DEV01 的精确原文/位置在本次定向 requirements grep 未找到，不能声称已核验。按用户本轮给定 DEV01 边界设计，精确原文由 lead 主链核对；不据未找到而放宽。

**反证 1，当前原失败门已存在。** [local-agent.ts:368](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L368>) 的 gateNativeReport 用 durable ledger 将 unknown 降为 unknown、将 completed+failed 降为 failed。[local-agent.ts:2376](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2376>) 在 child settlement 前调用该门；[local-agent.ts:576](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L576>) 在 finish 前再门控并先持久化。原义务不应为本次扩展而被描述成新漏洞。backend parent finish/advance 未读，不能提升为端到端父成功保证。

**反证 2，原 review 不是原地修正。** [local-workflow.ts:163](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-workflow.ts#L163>) 至 168 校验 failure_review 的 last.cursor+1===run.cursor，问的是略过后继续，明示保留失败和费用、绝不自动重试。这满足失败保留的已读局部，不能复用为 cursor frozen 的修正许可。

**确切缺口。** [local-agent.ts:2378](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2378>) 至 2382 将 child 直接 settling → close → finish；[local-agent.ts:1954](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1954>) 至 1958 的 standalone repair candidate 排除 workflow；[local-agent.ts:1401](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1401>) 至 1403 的 correct 拒绝 busy 和 workflow。它们明确不支持拟议 child 暂停。不能删除排除条件、把 standalone 参数设 true 或调用 parent correct 绕过。

## 精确源码 hunk 与最小设计落点

| 已读 hunk | 当前行为 / 需要的窄改动（仅设计） |
|---|---|
| [local-agent.ts:73](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L73>) 至 80 | workflow checkpoint 仅 runId/cursor/taskId/phase/startup/report。新增 child 专属 repair journal，保留 root op.native_running；不得挂 op.repair 冒充 standalone。 |
| [local-agent.ts:2092](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2092>) 至 2127 | child device/workspace/runtime/session 绑定；child session 必须不同 root。扩展须继续验证全部原值，持久化 run revision/active task 与 child 来源元数据。 |
| [local-agent.ts:2359](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2359>) 至 2382 | 首个 runtime.turn 返回后先 drain child heartbeat、关闭运行资源、验证 nativeStatus completed + durable seal + startup1。符合全部条件才 checkpoint/wait；不能先 finish 再补修正。 |
| [local-agent.ts:2144](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2144>) 至 2178 | 当前 child heartbeat 只接受 running。等待期必须有专属 child repair_pending/needs_input lease 校验，同时保留 parent heartbeat/hold。不可把等待解释为运行许可。 |
| [local-agent.ts:2187](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2187>) 至 2191 / [local-agent.ts:569](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L569>) 至 595 | 只有修正后的 durable gate clear 且原 child finish 被确认成功，才解除冻结并返回 sequencer。unknown/reconciling 不可返回正常 child completion。 |
| [local-workflow.ts:155](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-workflow.ts#L155>) 至 177 | 保留 await io.child 为阻塞边界，修正 wait 内不执行下一次 /advance。seenChildren 与 child replay 禁令继续保留；不能再次 dispatch 相同 child，也不能创建替代 child。 |
| [local-agent.ts:1882](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1882>) 至 1895 / [local-agent.ts:597](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L597>) 至 685 | 复用 io.ask → waitForInput → answer；root op 保持 native_running，active root/running mutex 保留。授权回调须检查 root+run+child frozen tuple 和双 lease。 |
| [local-repair-continuation.ts:56](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L56>) 至 75 | 原 helper 的 standalone 前提不可改宽。可抽纯 exact failure 验证逻辑，另设窄 workflow-child admission；本轮只 startup1，不继承支持 startup2。 |
| [local-repair-continuation.ts:128](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L128>) 至 134 | 原 assertRepairJournal 要求 seal.sessionId===owner.rootSessionId；与 child session!=root 有实质冲突。新 journal 必须独立验证 child task/session、同 root owner，不可改 owner 消解冲突。 |
| [local-repair-continuation.ts:150](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L150>) 至 203 | 可借鉴原 contract snapshot、source seal、旋转 fencing、persist-before-launch/turn、lost ACK 无重放，但必须再校验 workflow frozen tuple；不能把现有类视为直接可用。 |
| [local-agent.ts:267](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L267>) 至 303 | 恢复仍须持久化 unknown/reconcile，不能自动重新 ask/dispatch/turn。child waiting journal 的读取校验必须另加，restart 不自动消费修正权。 |
| [main.ts:742](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L742>) 至 795 / [local-input.ts:51](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-input.ts#L51>) 至 68 | 已有受控 answer IPC，允许单个有界自填回答。无需扩展任意 child id、budget、permission IPC；现 standalone correct 不适用。 |

## 仅允许的状态序列

1. **唯一入口**：ordinary Desktop workflow 的 codex child、原 startup attempt=1、首个 native completed turn。排除 specialist/team/teamMember/GEO/solution/handoff/schedule/delivery revision、startup2/recovered 和嵌套 workflow。
2. 主进程验证所有未解决项均属于同 child/task/session/thread/turn/grant，全部 server-confirmed failed + not_performed + repairable=true + partial=false，ledger durable 无 coverage/storage fault，exact refs 和 registered tool 均绑定；原 deadline/remainder 为正。客户端不能凭 completed 文本或 ready 字段自授许可。
3. 服务端 child checkpoint 进入 repair_pending/needs_input。root operation 保持原 active/native_running；**parent run id/version/revision/cursor/active_task 不变**，definition/input/source authority/step budget 不变。child 自己的 repair revision 可递增，不能代替 run revision。
4. 继续 parent lease/child waiting lease 与原 hold，等待期间没有 child inference/runtime 工具。io.child promise 保持未完成，无 /advance、无 child /finish、无 parent success。root 停止/撤权立即中断等待。
5. 使用现有 io.ask 提交一份主进程生成、source-bound 的安全摘要和一个显式修正文。服务器再确认 exact tuple 后给同 child 一次 continuation permit；admission/launch/turn consumed 必须在对应 effect 前落盘。保持原 child thread、原 grant/device/runtime/contract/step budget；不得重发原用户 prompt。
6. exact 修正成功不自动清空其他失败。仅 durable original obligation 全清、真实交付和原费用成立、同 child finish 成功 receipt 已确认后，返回 sequencer 执行一次正常 advance。修正再次失败保留原义务；unknown/partial/ACK不明进入原回执 reconcile，绝不再运行或生新 child。

## UI 与来源入口

已有适配器证据：[local-agent.ts:1882](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1882>) 的 io.ask 进入 [local-agent.ts:597](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L597>)，[main.ts:795](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L795>) 将现有 answer IPC 路由回主进程。[local-input.ts:30](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-input.ts#L30>) 限问题 4000 字，[local-input.ts:62](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-input.ts#L62>) 限回答 8000 字；问题可使用 options:null / isOther=true，主进程不得把取消或空白解析为修正许可。

source card 至少显示 run/step、child task、安全失败 code/ref、仍使用原权限和原余额、仅一次修正、unknown 需核对；不展示 credential、不新增预算/权限控制，不以普通“批准略过”冒充修正。card/requestId/repair revision/frozen tuple 须关联，answer 时再次 dual authorize。root 保持等待状态，禁止 WorkflowView/父成果显示 success。

**renderer/WorkflowView 实际源码未读，UI支持为 UNKNOWN。** 定向 renderer 路径空结果/timeout 无法证明实际入口缺失，也不能虚构组件或新 UX。若既有 pending input card 支持上述单字段自填，可原样复用；否则需要真实 source UI 组件补线，这是后续有界实施前置，不得宣称已完成。[local-agent.ts:502](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L502>) 的 standalone repairPending 投影只代表 parent task，也不可直接当 child card。

## 持久字段与 lease 要求（设计名，不是当前 schema）

- 原 root ownership：parent task/local session、tenant/project/actor/epoch 与现 owner，root phase、run id/version/**expected_run_revision/cursor/active_child_task_id**、definition_sha256/input_sha256/source authority fingerprint。
- 原 child contract：child task/local session/thread、source turn、role、device/workspace/runtime identity、startup1 原 fencing token、contract hash/snapshot、source ledger hash、exact failure refs hash 与每项 registered tool/not_performed/no-partial proof。不能在 journal 存 token。
- 金额与有效期：原 step budget、已用与剩余预算 receipt、原 deadline、root_lease_until、child_lease_until、hold identity/expiry。child heartbeat 不得意外借 r.lastTask 的 parent lease；明确 child lease 来源，不能用过期 lease 自复活。
- 一次性：child checkpoint id/revision、checkpoint/admit/turn admission keys、主进程 source requestId、admissionRequested/launchConsumed/turnConsumed、recovered、finish receipt state。单独 snapshot freeze 与进度 revision 分离；parent run revision 在等待到 child 成功 finish 之前保持固定。
- 服务端原 parent locks/contract/stepbudget/sourceauthority/lease/credential 实现由 lead 主链核验，本报告未读 backend。不能只加客户端字段就宣称安全成立。

## 待实施验证矩阵（本轮未运行）

- **T01**：ordinary desktop workflow codex child startup1, first native completed, exact all pending failed/not_performed/repairable/no partial, durable seal → checkpoint child needs_input; parent/run revision cursor active_task unchanged; no finish/advance。
- **T02**：explicit exact same child correction, positive original remainder, both valid leases and unchanged authority → one admission, one native continuation, same original child thread; successful durable finish receipt then next advance once。
- **T03**：native turn failed/interrupted, startup2/recovered, wrong protocol, no seal, coverage/session-only/storage fault → no correction permit; preserve failed/unknown and receipts。
- **T04**：unknown/pending/partial operation, changed params or duplicate call identity → reconcile original receipt; zero native replay and zero replacement child。
- **T05**：mixed unrelated success plus unresolved exact failure → failure remains; parent cannot succeed from unrelated output。
- **T06**：wrong repair ref, wrong registered tool or source child/task/thread → preserve original obligation; no phantom obligation; allow metadata validation correction before consumed admission。
- **T07**：correction fails or leaves another unresolved operation → once exhausted; preserve original failure/cost/files; no third native turn/new child。
- **T08**：lost checkpoint/admission/turn ACK or crash after consumed flag → GET receipt/reconcile only; no repeat start/turn/new permit。
- **T09**：restart during waiting or correction, stale renderer requestId/revision → no auto resume; mark owner review/reconcile; stale answer cannot launch。
- **T10**：root lease expires, child lease expires, cancel, stop, revoke, grant mode/revision changes → abort wait/runtime; no revive from child heartbeat, no parent success。
- **T11**：definition/input/sourceauthority/role/model/skills/company tools/contract/runtime/workspace/device mutation → reject before inference; frozen snapshot remains。
- **T12**：root pending output or root ledger item versus exact child failures → never make another owner pending item repairable through this child。
- **T13**：two answers / two windows / late callback after cancellation → request mutex plus persisted admission and turn consumption admits at most one。
- **T14**：team/teamMember/GEO/specialist/solution/handoff/revision/schedule/nested workflow → all excluded; zero permission expansion。
- **T15**：budget zero, original deadline, quote/reservation/credential binding changed → reject; retain actual usage and no additional reservation。
- **T16**：first child finish success ACK lost, run advance response lost → receipt readback with exact child id; do not create another child or rerun turn。
- **T17**：on_failure review legacy terminal failure → existing skip behavior retains failure; never relabel as exact repair。
- **T18**：UI stale card, overflow >4000 display, >8000 correction, activity pruning → bounded display/pagination; safe source child identifiers and persistent obligation survive pruning; no budget/permission controls。

## 未验证与交付事实

8 个证据输入：[205-call-scoped-delivery.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/205-call-scoped-delivery.md>)、[local-workflow.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-workflow.ts>)、[local-agent.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts>)、[03-client-execution-amendment.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md>)、[main.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts>)、[local-repair-continuation.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts>)、[01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)、[local-input.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-input.ts>)。未读 backend、renderer/WorkflowView、local-codex thread resume、native outcome reducer；DEV01 精确原文未确认。未执行任何测试或命令，未启动进程，未访问浏览器/网络/DB/虚拟化。结果是 source-backed 有界设计和已读局部反证，不是全产品合规结论。
