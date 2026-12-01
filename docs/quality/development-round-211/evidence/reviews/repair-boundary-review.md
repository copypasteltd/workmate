# 211 Repair boundary — independent qualified review

## 当前结论（真实 create caller 复核后，取代下方初判）

**QUALIFIED / SCOPE-BLOCKED：当前真实同 session A → B 不是第二个 standalone root。** 后端 [desktop-executions.ts:734–759](<../../workmate/backend/src/desktop-executions.ts#L734-L759>) 读取前驱并校验同 session identity 及 previous.state=finished；[800–818](<../../workmate/backend/src/desktop-executions.ts#L800-L818>) 无条件给有 previous 的 B 写入 parent_id=previous.task_id。因此 B 是普通 sequential followup child。当前 [desktop-repair-continuation.ts:73–75](<../../workmate/backend/src/desktop-repair-continuation.ts#L73-L75>) 与 [SQL168:49–55](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L49-L55>) 的 parent 拒绝会阻断真实 B 的 repair；只证明 task/startup attempt=1，不能证明 B 是 root。**撤回初稿 existing-allowed / merely qualification-missing 的路径总判定**。这不是漏洞，而是现有 fail-closed 范围边界。保持“不支持任何 parent”的原211定义时，真实同 session B 不能进入；若 lead 明确接受仅普通 sequential followup，必须单独 narrow predicate/SQL defense，不能将 B.parent_id mock 成 null，不取消 SQL168，不支持 child-of-special。

B 自己的 seal/owner/grant/contract/fence/checkpoint/hold/deadline/one-shot 绑定分析仍有效，不能被新的 scope 条件替代；未发现通过旧 A checkpoint 冒充 B 或重置 B 预算的路径。nativeOutcomeGate 虽接受 taskId 参数，但 [140–146](<../../workmate/desktop/src/native-tool-outcomes.ts#L140-L146>) 实际不使用 taskId，仍为全 session pending gate。未解 A 后明确新请求 B 的准入仅保留 qualification/产品策略问题，不强报漏洞或宣称必须全局阻断。

### 仅普通 sequential followup 的最小可允许谓词（建议，不表示已落地）

- 子 B 及全部 parent 链都有 desktop execution，same tenant/project/created_by/private_owner/actor/native_family/device/local_session/workspace/runtime/role_key/role_hash；B 与父按真实 lineage 匹配，不删除 parent_id。链有界、无环、不允许跨 session、缺失祖先或跳父。
- 全部祖先必须 active content、未 cancel、tasks.status=succeeded 与 desktop.state=finished；不是仅 previous finished（failed 同样可能 finished），不得允许 repair_pending/reconciling/未知成本、child effects。父预算已 settled，**不能要求父仍 reserved/活 lease/有效 credential，也不能用父 hold 代替 B hold**；B repair 全程继续原 B reservation、attempt、charge/deadline。
- 子及全部祖先排除 conversation/team/group/workflow/GEO/solution/handoff/schedule/revision/media/特殊 content/context lineage；具体 special 字段和 input_context marker 两层都查。只校验 B 或直接父不够：普通外观子可能来自 special 祖先。保留 [task-service.ts:126–191](<../../workmate/backend/src/task-service.ts#L126-L191>) 原 parent context 防线。
- 事务先锁 root→leaf 的祖先，再锁 B 的 task/execution/repair/hold；不能在 own 已 FOR UPDATE B 后才倒锁 A。checkpoint、continuation、turn admission、推理/company admission 与其 revalidation 都需再次校验父撤销/删除与 [task-content-sources.ts:7–30](<../../workmate/backend/src/task-content-sources.ts#L7-L30>) 内容源，避免 permit 后父被删仍 dispatch。
- 用 SQL 独立约束 scope，不仅 TS 枚举。必须在 scope exception 之外继续保留 SQL168 的 original-budget/attempt/deadline/proof/monotonic/one-permit/one-turn 约束；不能以 parent 存在为由继承 A repair authority 或预算。

### 本 reviewer 收口与后续

本报告仅 static-readonly，不跑 Native E2E。初步时限估计不足、实际审查超出六分钟预算，在此明确记录；初稿曾遗漏真实 create ancestry，以上校正为最终当前判断。lead 正安排 narrow helper/SQL169；尚未收到作者 ready/path 通知，不将未落地代码报 absent，也不在本轮作已审结论。收到通知后只复核该 scoped diff 一次，不扩大为第二次全系统 review。

## 历史初判（已被上方 caller 复核纠正，不是当前结论）

**已撤回的初判：曾将同 session B 错当成独立 standalone root，误判断当前已经允许。真实 create caller 为 B 设置 parent_id=A，因此该总判断不成立。** 未发现此正常序列能把旧 A checkpoint/seal 冒充 B、给 B 新增 repair attempt/reservation/预算、刷新 deadline 或重复 paid turn 的具体路径。该结论是 static-readonly，不是 Native E2E，不代表所有错误路径已验证。

“first”需要分层：task.attempt=1、execution.startup_attempt=1 是每个 task/execution 的首次启动；不是 session 第一个 task。startup recovery attempt=2 后 correction 被拒，是另一个恢复边界，不能与 second standalone root 混为一谈。不存在必须强制 session 序号=1 的安全理由；现有 task/seal/owner/grant/ledger/contract/fence/one-shot 绑定必须原样保持。

## 范围及 provenance

只读检查 backend/desktop 实际 source 与 SQL168；仅写本目录独占两份报告。未运行 source、test、API、服务、build、浏览器、Docker/WSL/虚拟化或 push。读取时 backend HEAD=9599091a1ad3d45292d87324a2deca0cea87bbb4，desktop HEAD=a632d3b96725641176b39a638207d9a013c45ae2；两工作树 status 无改动。未审将来实现，不将未落地实现标成 absent。有界静态审查不建立完整全仓覆盖；实际时间超预算，见当前结论。

## 已有允许路径与必须维持的绑定

1. **A settled 后可新建 B**：普通 send 在忙、未完成 operation、uncertain 时拒绝，但没有 session-first 计数限制；新 operation 生成新 task admission keys。见 [local-agent.ts:860–898](<../../workmate/desktop/src/local-agent.ts#L860-L898>)。后端每个 B 启动把自己的 startup_attempt 初始化为 1，见 [desktop-executions.ts:880–923](<../../workmate/backend/src/desktop-executions.ts#L880-L923>)。SQL168 的 active-session 唯一索引不包括 finished，见 [SQL168:7–9](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L7-L9>)。
2. **B 候选必须 B 自己证明**：native completed 后才生成 task/session/thread/turn/contract/ledger seal，checkpoint durable save 后才返回结果，见 [local-codex.ts:925–963](<../../workmate/desktop/src/local-codex.ts#L925-L963>)。candidate 要求 standalone、durable completed seal、未 stopped、live grant、完整 ledger hash，且所有 session pending 均为 B 的 failed/not_performed/repairable/non-partial，同 session/thread/grant/revision/mode，见 [local-repair-continuation.ts:51–71](<../../workmate/desktop/src/local-repair-continuation.ts#L51-L71>)。A 已成功的历史 entries 不在 pending；无需清历史或把全 ledger 改为只看 B。
3. **旧 A checkpoint 不能假 B**：普通启动可复用 session thread 的历史 checkpoint，这不是 repair authority。save 只继承相同 taskId/contract 的 seal，consumed id 也只继承同 task；见 [local-codex.ts:213–222](<../../workmate/desktop/src/local-codex.ts#L213-L222>)。B correction 启动还必须 checkpoint.taskId、seal.taskId、continuation.taskId 都等于 B，以及 session/thread/source turn/contract/ledger/grant 全匹配；不匹配即 LOCAL_REPAIR_CHECKPOINT_MISMATCH，见 [local-codex.ts:367–388](<../../workmate/desktop/src/local-codex.ts#L367-L388>)。
4. **B owner 与 scope**：后端 own 依据 execution/task 取行，匹配 tenant/project/creator/private_owner/desktop actor/native_family，见 [desktop-executions.ts:267–309](<../../workmate/backend/src/desktop-executions.ts#L267-L309>)；repair bound 绑定 device/local_session/workspace/runtime，standalone 排除 parent/conversation/workflow/group/team/GEO/solution/handoff/schedule/revision，见 [desktop-repair-continuation.ts:70–75](<../../workmate/backend/src/desktop-repair-continuation.ts#L70-L75>)。desktop 自己再排除 team/member/GEO/handoff/solution/dispatch/workflow，见 [local-agent.ts:1954–1962](<../../workmate/desktop/src/local-agent.ts#L1954-L1962>)。
5. **same original B budget/reservation**：KnownIdle 使用 B taskId 的累计 receipt、所有 pending/accounting/provider/company/media/device views；不确定、violation、in-flight、非 reserved 或 amount != B.budget 一律拒绝，见 [desktop-repair-continuation.ts:61–68](<../../workmate/backend/src/desktop-repair-continuation.ts#L61-L68>)。checkpoint 冻结 B 原 budget，deadline=min(original startup deadline, credential expiry)；continuation 仅换 fence/credential，不新增 reserve/attempt/deadline，见 [desktop-repair-continuation.ts:109–119](<../../workmate/backend/src/desktop-repair-continuation.ts#L109-L119>)、[160–168](<../../workmate/backend/src/desktop-repair-continuation.ts#L160-L168>)。SQL immutable identity/hold/proof、known charge 单调，capacity 只改原 B 状态和 fencing token，不改 attempt/token累计/预算，见 [SQL168:49–79](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L49-L79>)、[103–128](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L103-L128>)。credential 内容会按设计轮换；“不能新增 token”应理解为不能新增 token 配额/重置累计计费，而非禁止这次安全轮换。
6. **startup 与 repair consumed/key 分开**：原 startup_turn_key 绑定 desktop.turn:B，见 [desktop-startup-recovery.ts:163–180](<../../workmate/backend/src/desktop-startup-recovery.ts#L163-L180>)。repair 另持 checkpointKey/admitKey/turnAdmitKey；launchConsumed 在 factory/start 前持久化，turnConsumed 在唯一 turn-admission 请求前持久化，ACK 丢失不调用 runtime.turn，见 [local-repair-continuation.ts:132–185](<../../workmate/desktop/src/local-repair-continuation.ts#L132-L185>)；native checkpoint consumedContinuationId 在 process startup 前保存，见上述 runtime 367–388；SQL 和 backend repair-turn 只准同 key/digest 重放，不赋第二轮权限，见 [desktop-repair-continuation.ts:172–187](<../../workmate/backend/src/desktop-repair-continuation.ts#L172-L187>)、[SQL168:65–73](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L65-L73>)。

## 哪些 sequence/count 应绑定

- 绑定 B 的 task.attempt=1、B execution.startup_attempt=1；不得拿 session 累计任务/turn 次数替代。两者不是 A 的计数，B=第二 root 不意味着 attempt=2。
- 绑定 checkpoint revision 单调 0→1→2→3→closed，checkpoint/admit/turn 三种 request key + exact payload digest，startup source fence→一次 target fence、原 contract、B 的 source native turn。
- 绑定 ledger 完整 SHA（包含 owner/entries/revision/coverage），不要求 revision=首轮固定值；A 历史成功使 revision 更大并不失效。seal 后 no-op 再 seal 会改变 revision/hash，因此 close 只在有未结 pending 时 seal，见 [local-codex.ts:1073–1079](<../../workmate/desktop/src/local-codex.ts#L1073-L1079>)。
- native repairOf 还必须同 task/session/grant/revision/mode 与 kind/tool；旧 A failure 不可由 B 成功消账，见 [native-tool-outcomes.ts:127–146](<../../workmate/desktop/src/native-tool-outcomes.ts#L127-L146>)、[172–189](<../../workmate/desktop/src/native-tool-outcomes.ts#L172-L189>)。不能以 scope 扩展为由放宽 unknown/partial/coverage/child-effects。

## 最强负例 / 给 lead 的准入阻断序列

**应单独 qualification，不能把它当“A成功 → B”或以删除 session allPending 修复：**

A first native turn completed + confirmed not_performed failure → A correction 获一次 permit → correction 再次 confirmed not_performed 失败（可不作工具或工具再次失败）→ 已有 op.repair 使 candidate 不再生成 → known-idle 正常 failed finish/settlement → 同 session 客户再 send B。

静态可达依据：
- [local-agent.ts:1954–1968](<../../workmate/desktop/src/local-agent.ts#L1954-L1968>) 的 !op.repair 阻止第二 repair，但会正常 settleReport。
- [local-agent.ts:1531–1546](<../../workmate/desktop/src/local-agent.ts#L1531-L1546>) gateReport 允许 truthful failed 报告；[1593–1600](<../../workmate/desktop/src/local-agent.ts#L1593-L1600>) 只有 unknown/reconciling 设置 uncertain，然后清 operation。
- [desktop-executions.ts:1234–1274](<../../workmate/backend/src/desktop-executions.ts#L1234-L1274>) known cost + failed report 可将 A 结算为 failed/finished。
- [local-agent.ts:860–898](<../../workmate/desktop/src/local-agent.ts#L860-L898>) send 无 session ledger pending 准入检查，record/grant 也只查身份/期限，[395–405](<../../workmate/desktop/src/local-agent.ts#L395-L405>)、[461–476](<../../workmate/desktop/src/local-agent.ts#L461-L476>)。

**可能结果而非 Native 复现结论**：B 可新建并付费启动，但 A 旧 pending 仍在 ledger；B 无法报告真实 completed，也无法拿 B candidate 修 A。全 session gate 与 candidate 是防假成功的既有安全防线，不应放宽。若产品 invariant 是“A未解 failed 绝不准同 session 新 task”，这是一条现有静态准入 guard gap / 必须先跑的阻断负例（controller+PG 足以先确认，不需 Native E2E）；不是在 requested A-success 路径发现的 seal/budget bypass。已提前发 lead。

## qualification 清单（本 reviewer 未运行）

- 正例：真实 controller 生命周期 A succeeded/settled → B 新 task、startup=1 → B 自己 seal 与 repair，B 原 reservation id/amount、attempt/input+output累计/已知 charge/原 deadline 不变；A 无更新。
- 隔离负例：A checkpoint/seal/contract/continuation/turn key 混入 B；B seal 中 source turn/thread/task/grant/hash 任一不符；同 checkpoint 不同 key/digest；ACK 丢失后重复 launch/turn；均不得启动 paid native turn。
- 上述 A correction 再失败后新 B 准入负例；A首次失败尚 repair_pending/uncertain 时普通 send 已拒绝，不能将这个已阻断更短序列当漏洞。
- unknown cost、provider in-flight、company child/media/device effects、ledger coverage/storage fault、partial/performed failure、撤销/超时/换 grant、startup recovery2；全部保持 fail-closed。

历史结论资格已被顶部真实 caller 复核取代：真实同 session B 有 parent_id，当前 repair scope 拒绝；若只补 mock root tests 不能完成真实路径 qualification。报告不证明 Native E2E。unresolved-A admission 仅交 lead 作为产品策略/负例 qualification，不默认安全缺陷。
