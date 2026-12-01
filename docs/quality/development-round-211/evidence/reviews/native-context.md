# 211 · NATIVE03“非首次独立 root”只读上下文记录

## 0. 结论（context，不作漏洞或修复判定）

**必须区分“设备上第 2 个独立 root”“同 local_session 的第 2 个 task”“同 task startup_attempt=2”和“第 2 次 repair”。它们不是同一条准入路径。**

- **没有读到 session 执行次数计数器限制 repair；startup_attempt===1 是每个 desktop_execution 的首次启动，不是客户/设备的首次任务。** 新的独立 root B 可有自己的 task、startup_attempt=1、reservation 和一次 repair，不得借 A 的余额/credential/seal。
- **但真实 create caller 将同 local_session 后续 task B 传成 parent=A，并非独立 root。** 后端读取该 session 的 previous，要求绑定一致且 previous.state=finished，然后调用 enqueueTask 时明确传 previous ? parent_id:previous.task_id。因此只用“第二 task + startup_attempt=1”不能证明真实同 session 独立 root 被支持；若测试 fake create 把 B.parent_id 置 null，会绕过这里的重要事实。
- 这个 B 的具体阻门是 assertDesktopRepairStandalone(t) 的 t.parent_id，以及 SQL168 INSERT guard 的 t.parent_id IS NOT NULL；**不是 startup_attempt 这个字段的“first”语义**。不得取消 parent 门把既有 child 当 root。
- 严格最小允许范围：另一个明确独立 local_session 的 root B，在 A 已结账、B 自己保留有效 hold、B 无 parent/框架上下文、B 的 native completed seal 与未解 refs 全属于 B 时，源码门可准入一次 B 原任务 repair。是否真实通过 controller/PG 联合资格验证，本 context 不执行、不声称。
- startup 零效果恢复到 startup_attempt=2 后的实际首 turn 失败，是另一条边界。repair 路由与 SQL168 仍显式拒绝它；t.attempt 仍可能为1，不能混同 desktop startup_attempt。此记录不将该范围 claim covered。

## 1. 规范来源与范围

1. [208 原规范](<../../workmate/docs/docs/development/208-original-task-repair.md#L5-L11>)：“仅首次独立root”，native completed + task-bound schema3/hash/原grant；显式 correction 最多一次，原 task/attempt/reservation 不变，startup turn key 不重置。
2. [207 NATIVE03 原任务设计](<../../workmate/main/docs/quality/development-round-207/evidence/reviews/native-continuation-plan.md#L32-L41>)：全 session 无不确定/覆盖缺口；待修 refs 属当前 task；未知/旧终态不能复活；当前授权、原 hold 和绝对截止复核。它是历史设计，不当运行证据。
3. [210 剩余清单](<../../workmate/main/docs/quality/development-round-210/remaining-work.json#L53-L61>)仍将 NATIVE03-EXTENDED（non-first-root、parent-bound、team/workflowchild、GEO/handoff/solution）列 open，固定内核认证/E2E另列 open_fail_closed。两类分别保留：**未运行固定 Codex 不是 source 缺失的证据**。
4. 此次没有检索到名为 REQNATIVE03 的独立 requirements 条目；实际读取的是上述明确标 NATIVE03 的208规范、207设计和210剩余清单，不发明其要求编号。

已加载 audit-context-building、spec-to-code-compliance。当前是已委派的单链 context，深度不允许再分代理；未运行完整多代理合规/反证流程，不输出六类合规最终 verdict。限写本记录与配套 JSON；未改 source/tests，未执行测试、构建、服务、API、浏览器、Docker/WSL/虚拟化或 push。

## 2. Caller → callee 证据映射

| 调用/持久边界 | 已强制事实 | 证据 |
|---|---|---|
| LocalAgentController.send → execute | repair_* operation 禁普通 send；busy/operation/uncertain 禁新任务；允许时新 create/start/finish/cancel keys、新 budget operation；无 session 第几次计数条件 | [local-agent:860–899](<../../workmate/desktop/src/local-agent.ts#L860-L899>) |
| execute → POST desktop-executions | 向服务器发送当前 session binding、prompt、role、op.budget；返回 task_id 写入当前 operation；不是复用旧 task id | [local-agent:1604–1627](<../../workmate/desktop/src/local-agent.ts#L1604-L1627>) |
| POST create → previous → enqueueTask | previous 按 local_session_id 查询；previous 必须 finished 且 owner/device/runtime/role 等相同；同 session 新 task 的调用参数带 parent_id=previous.task_id | [desktop-executions:734–759](<../../workmate/backend/src/desktop-executions.ts#L734-L759>)、[800–837](<../../workmate/backend/src/desktop-executions.ts#L800-L837>) |
| POST start → claim_desktop_capacity | t 必须 queued/attempt0；按当前 t.id claim；当前 execution 从prepared启动，startup_attempt设1，协商repair protocol。不是按session累计运行次数 | [desktop-executions:862–923](<../../workmate/backend/src/desktop-executions.ts#L862-L923>) |
| startup turn admission | replay scope 是 desktop.turn:+t.id；startup_state preparing→turn_admitted并写startup_turn_key；不同turnKey拒绝 | [desktop-startup-recovery:163–181](<../../workmate/backend/src/desktop-startup-recovery.ts#L163-L181>) |
| runtime result → localRepairCandidate | !op.repair只准首个repair；排除team/member/GEO/handoff/solution/dispatch/workflow；native completed/durable seal/当前task-session-thread-turn-contract/grant必须一致 | [local-agent:1952–1963](<../../workmate/desktop/src/local-agent.ts#L1952-L1963>)、[candidate:52–71](<../../workmate/desktop/src/local-repair-continuation.ts#L52-L71>) |
| candidate → checkpoint | 服务端own/bound/authorize后检查standalone/live、repair none、running、startup协议、startup_attempt1、turn_admitted、contract、fence、无最终client_report；先围栏旧credential，后close | [repair:98–124](<../../workmate/backend/src/desktop-repair-continuation.ts#L98-L124>) |
| checkpoint → known idle → waiting | 聚合当前task费用；provider/audio/tool/video/device无inflight/unknown；原reservation必须reserved、tenant/amount匹配，known charge<budget；保持同task/hold进入needs_input | [repair:61–68](<../../workmate/backend/src/desktop-repair-continuation.ts#L61-L68>)、[125–136](<../../workmate/backend/src/desktop-repair-continuation.ts#L125-L136>) |
| continuation → capacity → repair turn | checkpoint/task/grant/revision/source fence合同复核；不新reserve、不加attempt、不延deadline；一次permit、旋转同task fence；新的repair-turn-admission与旧startup key分开 | [repair:146–187](<../../workmate/backend/src/desktop-repair-continuation.ts#L146-L187>)、[SQL168:105–129](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L105-L129>) |

### 精确阻门摘录

- [create:812](<../../workmate/backend/src/desktop-executions.ts#L800-L818>)：
  ```ts
  ...(previous ? { parent_id: previous.task_id } : {})
  ```
- [standalone:73–75](<../../workmate/backend/src/desktop-repair-continuation.ts#L73-L75>)：t.parent_id / conversation / cloud workflow / group / workflow / schedule 或 input_context 中workflow/group/team/geo/solution/handoff/schedule/revision等即 DESKTOP_REPAIR_SCOPE_UNSUPPORTED。
- [repair checkpoint:109–111](<../../workmate/backend/src/desktop-repair-continuation.ts#L109-L111>)：startup_attempt!==1 或 startup_state!==turn_admitted 等即 DESKTOP_REPAIR_PROOF_INVALID。
- [SQL168:49–58](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L49-L58>)：t.attempt<>1、t.parent_id IS NOT NULL、startup_attempt<>1、原hold/lease/deadline不满足即拒；新 execution 插入不得继承repair authority；repair protocol只在该execution prepared/startup0→running/startup1协商 [SQL168:88–96](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L88-L96>)。

## 3. Ledger、checkpoint、grant 与同 session 历史

### 已强制

- [nativeOutcomePending:133–138](<../../workmate/desktop/src/native-tool-outcomes.ts#L133-L138>)收整个ledger所有未成功/未被成功后代闭合的ref；[nativeOutcomeGate:140–146](<../../workmate/desktop/src/native-tool-outcomes.ts#L140-L146>)不按task过滤。注释明确：本session失败跨独立turn仍pending；新获权独立session是独立工作的路径。
- [candidate:64–68](<../../workmate/desktop/src/local-repair-continuation.ts#L64-L68>)要求无storageFault/coverage、整个ledger hash匹配seal、全部pending属于当前 task/session/thread/grant id/revision/mode且failed/not_performed/repairable/!partial。因此A unresolved failed会阻止B借自己的预算修A。A unknown/pending或覆盖不确定同样不能伪装B可修。
- [canRepair关系:128–131](<../../workmate/desktop/src/native-tool-outcomes.ts#L128-L131>)要求原失败可修、无partial、同kind/tool，以及session/task/grant/revision/mode完全一致；不同task B的成功不是A的修复。
- [checkpointBinding:335–365](<../../workmate/desktop/src/local-codex.ts#L335-L365>)绑定session/actor/tenant/project/workspace/runtime/model/skills/tools；没有task计数。只ready可恢复，running/uncertain拒，旧coverage不足不升级成成功；clean thread可resume，**不是保证新thread**。
- [save:213–221](<../../workmate/desktop/src/local-codex.ts#L213-L221>) schema3带当前task/contract；只保留同task+同contract completedSeal，同task consumedContinuationId。A的seal/消费标记不会自动变成B的repair authority。
- [repairContinuation:367–388](<../../workmate/desktop/src/local-codex.ts#L367-L388>)复核task/session/thread/turn/contract/ledger/grant，消费标记先落盘，再启动；不确定ACK不能自动第二付费turn。
- [backend:57–59](<../../workmate/backend/src/desktop-repair-continuation.ts#L57-L59>)与[SQL168:56–58/74–79](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L56-L79>)保持原lease/credential/startup绝对截止；repair deadline取两原截止min [119](<../../workmate/backend/src/desktop-repair-continuation.ts#L116-L119>)。repair旋转credential/fence不新延expiresAt。
- [SQL168:61–81](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L61-L81>)原身份/hold/proof不可变；known charge单调；closed终态；一次permit和一次turn；revision严格0→1→2→3或终结。修复仍是B原task和B原hold，不是A余额，也不是B2新预算补B旧ref。

### 有界假设/未证实点（不当漏洞）

1. 本context没有读取 enqueueTask 的全部callee及claim_desktop_capacity原SQL实现。create caller明确传parent_id，新任务创建/hold由该callee负责；其真实持久结果与两execution/两reservation隔离应由既定PG资格测试测量，而非mock推断。
2. 没有发现现成same-session“显式新独立root”请求字段；实际读取范围仅ordinary send/create和repair链，不对全部local-agent作不存在证明。
3. 新session root B是否已经有真实controller+PG qualification，不在本记录执行；静态准入与运行验收分开。
4. 固定Codex认证/真实原件E2E仍是210已记录的外部资格范围，不因本次源码映射而完成或变成source missing。

## 4. 最小允许范围与后续资格断言

| 场景 | context所见门的含义 |
|---|---|
| A已settled；独立新local_session root B；B自己的task/hold/startup1；B native completed、只有B可修refs | 无sessionfirst计数门；可做一次B原任务repair的有界qualification，不需删除first-startup门 |
| 同local_session A→B普通send/create | caller给B parent=A；在现standalone/SQL parent门外，不应以root fixture替代真实路径 |
| A还在repair_pending/未知、旧失败未解 | 不建立“修B即可顺便闭A”路径；本地busy/operation/uncertain及全session ledger保持fail-closed |
| B startup恢复attempt2后首次实际turn失败 | 与“第2个独立root”不同，仍被startup1门拒；未来需独立协议/权限契约，不claim本轮覆盖 |
| B的第2次correction、oldA ref+newB hold、B grant升版修旧ref | 一次permit/turn、task与grant绑定继续拒 |
| team/workflow/GEO/handoff/solution/parent-bound child | 保持原parent治理、源合同和子账本边界；不一键开放 |

## 5. 变更设计建议（仅分析推断，未实现，不是context漏洞结论）

**优先先把语义与资格收敛，不为错误的sessionfirst假设放宽安全门。**

- 若产品所指“非首次独立root”是客户在完成A后开始真正独立工作B，最小路径是显式新建独立local_session B（可沿当前绑定/本机工作区与客户授权规则），B拥有全新task和budgethold；不继承A ledger、checkpoint seal或旧credential。B自己的correction继续原B task/hold/refs/grant/deadline。A历史不清空、也不因B成功闭合。
- 若要求**同一local_session**也能声明独立root，当前create自动parent链需要先明确新root意图、历史上下文来源、ledger分域与parent关系的新契约。不能直接删parent_id、改repairStandalone忽略parent，或把既有child重标root。这属于另一个有界设计决策，非本context授权实现。
- 对现有门做资格测试时，必须经过真实create caller；至少观测B.parent_id、B.execution/local_session、各task reservation/累计cost、A旧credential/fence/repair proof不可迁移，B correction前后task/hold/startup_turn_key/绝对deadline不变、grant revision变更拒、repair第2次拒。既有parent-bound场景应断言拒绝，不应用mock让它通过。
- 上述只是待执行资格矩阵；本子代理不运行或增改测试。parent/框架扩support不能更改待修child的parent governance，仍需相应原parent/子ledger授权证明。

## 6. 覆盖/留存

本次只读指定链和现存规范，有界停止；不无限审计整个local-agent。只产出本文件与[机器记录](<native-context.json>)。未执行任何产品运行验证，未把static gate map写成“通过”。
