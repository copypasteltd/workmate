# 223 Backend 恢复后原任务首 turn repair 静态审查

结论：**最小有条件可行，属于原 DEV-01 的精确 repair 与重启义务闭合，不是新功能。当前不能只把一个 `startup_attempt!==1` 改成允许 2。** 本次读取恰好 7 个实际文件，达到 cap 后停止读取并写本报告；没有运行 tests/build/DB/API/process/browser/network/virtualization，没有产品、测试或 QA 文件修改。用户给定 220 published/八 clone clean 状态仅作背景，没有独立核验。

已加载 spec-to-code-compliance、audit-context-building、security-review；按用户更高优先级的七文件/只读/五分钟限制执行有界静态核对，未运行技能的脚本或再委派。

## 来源与当前拒绝链

- [原 DEV-01](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/206-development-gap-closure.md#L17>)要求本机逐调用持久 outcome、精确 repair/原记录对账，且新 turn、等待、重启不能丢义务，unknown 不重做。它支持恢复既有原任务义务，但不授权特殊 parent/team/workflow、新预算、未知副作用重放或自动修正。
- [startup recovery](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-startup-recovery.ts#L79>)仅允许 preparing、startup 1、未有 runtime turn；先 A→B 更换 fence 并清原 credential，关闭旧 work，再读取 persisted admission proof.safe，成功后设 startup_attempt=2，credential expiry 取原 startup deadline。
- [turn admission](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-startup-recovery.ts#L163>)验证当前 B/H，以原 task 幂等地 preparing→turn_admitted；没有 attempt=1 条件，故恢复 2 后的首 turn 可以准入。
- [scope helper](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L58>)先拒绝 startup_attempt!=1；即使修此处，[checkpoint 本体](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L110>)仍拒绝 2；即使两处都修，[SQL168 原始 INSERT guard](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L48>)也要求 startup_attempt=1。所以现状是 partial，恢复2不自动赋予 repair 权限。
- [真实注册 caller](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L636>)把 own/authorize/startReceipt/close 交给两协议，[authorize](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L353>)在 repair_state 非 none 后持续重验 scope；这也是 recovered proof 不能只在 checkpoint 检查一次的原因。

## 合法序列与三个不同计数/凭据

1. 初启：同 task 的 tasks.attempt=1、startup_attempt=1；fence A、credential K1、contract H、原 deadline D 与 reservation R。
2. 首 turn 准入前启动失败，执行一次 startup recovery：A→B，K1失效；关闭旧调用后持久 proof.safe=true，ready 与 startup_attempt=2，取 K2，expiry仍为 D。恢复不是第二个 task attempt。
3. B/H 完成 turn admission；可信 desktop 首个 completed native turn 留下确切 failed + not_performed + nonpartial + repairable refs 与 ledger digest。
4. 新增受限 checkpoint 分支验证 ready recovery 确实指向 B；冻结 source_startup_attempt=2、repair.attempt=tasks.attempt=1、source_fence=B；先废原 credential 后 close，known-idle证明成立才 waiting/revision1，保留累计收费 C1。
5. 用户对该 checkpoint 的原失败作一次 explicit correction，grant identity/revision/mode 完全相同；取得唯一 permit，capacity B→C，不新 reserve/attempt/deadline；K3沿用原expiry，preparing/revision2。
6. C/H 取得唯一 repair-turn admission/revision3。inference raw request 的 attempt 仍为 task attempt=1、fence=C；最终按原 task 累计实际usage结算一次。第二修正、第三次startup或unknown重做均不允许。

**关键 fencing 反证：** recovery.target_fence=B。repair continuation 会把当前 tasks.fencing_token 换成 C（[continuation](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L161>)、[capacity](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L128>)）。如果共享 scope 在每次 authorize 中始终比较 recovery.target=t.fence，合法 repair receipt 就会自拒绝。正确锚点是：未有 repair record 时用当前 B；有 record 后用不可变 repair.source_fencing_token=B，再按阶段检查 current t.fence 是 B（suspending/waiting）或 C（preparing/admitted）。不得通过删除后续 scope revalidation 来绕开。

**raw attempt/token 不是 startup attempt：** [inference scope](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L434>)单独校验 request.attempt===tasks.attempt 与 request.fencingToken===当前task fence。不能给 raw request 写 attempt=2，不能把恢复/修正换凭据解释为新收费尝试或清空既有provider token usage。这里没有读取 raw provider-budget 实现，故不声称已验证所有供应商原始token账目。

## 最小需改 TS 与 forward migration（仅提案）

- [desktop-repair-scope.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L14>)：保留普通scope识别、既有 ordinary sequential ancestry 与先祖锁链。startup 1保留现状；仅 ordinary root、tasks.attempt=1、startup 2新增 durable ready recovery proof 分支：同task/tenant/actor，proof.safe严格true，source/target fence合法且target锚定B，contract一致，首turn admitted。特殊parent/team/workflow/geo/solution/handoff/schedule/revision不新增准入。应将共用proof重验实现于此或受控SQL helper，不只改checkpoint。
- [desktop-repair-continuation.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L109>)：改硬编码checkpoint判断为共享受限proof；插入不可变source_startup_attempt快照。保留repair.attempt=t.attempt、exact ledger/grant、同key同digest、once permit/turn、known-idle、close失败后stopping、不恢复旧credential等现有逻辑。
- 新增 backend/migrations/&lt;next-unused&gt;-desktop-recovered-first-turn-repair.sql（提案，未创建）：新增source_startup_attempt=1/2的不可变快照，既有记录只在来源核实后回填；CREATE OR REPLACE当前有效record guard，只增加上述root recovered-2分支，保留原identity/RLS/privileges/hold/deadline/monotonic/revision/idempotency所有条件。record.attempt继续为1，capacity继续要求t.attempt=r.attempt。无需修改startup recovery最大2或把repair协议重新协商。

**迁移边界：** 168是已发布历史源定义，不等于当前数据库最终函数。当前 [scope源码](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L37>)已含普通 sequential ancestry，而168原始INSERT还禁parent。本次七文件cap未读后续迁移，因此不能机械复制168覆盖当前trigger；新增migration必须建立在当前有效函数上，保留已发布的普通sequential支持。next-unused编号与现行完整定义留给后续授权实现核实；本报告不猜编号，不原地改168。

## 不重置的 authority / budget

- [startReceipt合同](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L600>)重算相同contract digest；已存digest变化即拒绝，不以恢复重新生成H。[session schema](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-startup-recovery.ts#L13>)固定runtime version/hash，绑定device/local_session/workspace；native family和owner由[own](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L310>)验证。pin mismatch必须fail closed；本次未探测本机pin，没有exec或fake证明。
- [live检查](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L58>)保留原deadline、credential expiry、lease、running/needs_input、cancel/content；[等待heartbeat](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1125>)以原deadline为上限续lease，不复活过期owner。
- [known-idle](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L63>)取原task累计provider receipt，同时拒绝uncertain/violation、admitted/dispatched/unknown pending费用、tool/media/device未定状态；必须是原tenant、原amount的reserved hold并有余额。unknown仅对账。
- [checkpoint记录](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L117>)冻结original_budget与min(startup_deadline,credential_expiry)；[continuation](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L163>)只增加revision/permit/累计known charge并换credential，不更新expiry；[capacity合同](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L115>)验证原hold、attempt、source fence、deadline，不产生新reserve。预算余额是原budget减累计charge，不能用新credential/fence归零。
- [SQL不可变guard](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L61>)冻结identity/hold/proof，known charge单调不减；唯一task record、不可变continuation_key和turn_key保证once，不增加repair机会。

## 测试矩阵（全部仅设计，未运行）

| ID | 输入/序列 | 应有结果 |
| --- | --- | --- |
| P1 | 合法startup 1→recovery 2→首turn admitted→明确not_performed失败→checkpoint→explicit correction→repair admission | 同task/hold/budget/contract/deadline，task attempt=1、startup attempt=2，收费累计 |
| P2 | checkpoint、continuation、repair-turn各同key同body ACK丢失重取 | 读同record/permit/token；不新增turn、reservation或charge |
| N1 | startup_attempt=2但无ready recovery、proof.safe不为true、proof task/tenant/actor/target fence不匹配 | scope/SQL均拒绝，零dispatch |
| N2 | 恢复前A fence/旧credential/旧body，恢复后B current fence，repair后C current fence | A拒绝；checkpoint只B；repair admission只C；旧permit不得复用 |
| N3 | 第二次startup recovery、startup_attempt>2、tasks.attempt!=1、第二repair checkpoint/不同continuation key | 拒绝；不能把repair记作第三次startup或重置task attempt |
| N4 | unknown/pending/performed/partial/非repairable/重复ref、ledger改变、额外预算字段 | schema/ledger binding拒绝；unknown仅对账，不执行repair |
| N5 | provider admitted/dispatched/unknown或tool/media/device未settled、费用uncertain/violation/耗尽 | close后也拒绝到stopping/reconcile；不恢复旧credential |
| N6 | 期限/lease过期、hold取消/金额变化、项目权限/内容撤销、credential expiry过期 | 拒绝；heartbeat/repair均不得延长原deadline/credential |
| N7 | runtime version/hash、device/local-session/native-family/workspace/contract/grant改变 | 拒绝；不以模型文字或新授权覆盖旧边界 |
| N8 | 特殊parent/team/workflow/geo/solution/handoff/schedule/revision或未证明ancestor | 恢复2分支拒绝；既有attempt1 ordinary sequential行为单列回归 |
| N9 | repair已preparing或turn_admitted时再次authorize/receipt检查recovery proof | 以repair.source_fencing_token=B验证recovery target；不能误拿当前C造成合法续跑自拒绝 |
| N10 | cp_app直接插入/改identity、proof、budget、startup snapshot，倒退repair state/revision | SQL immutable/RLS/privileges守卫拒绝 |
| N11 | 固定Codex pin不匹配/本机无同pin runtime | fail closed；不exec、不fake、不用synthetic测试充当真实native验收 |

既有 [208 positive测试](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-repair-continuation-208.test.ts#L104>)只展示startup 1保留hold/费用/attempt/contract/turn和一次permit；[严格负向测试](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-repair-continuation-208.test.ts#L143>)展示unknown/pending/partial/performed拒绝；[已admitted请求反证](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-repair-continuation-208.test.ts#L218>)要求停下且旧credential失效。它们是源码证据，不是已执行结果，也没有覆盖本提案的recovered2路径。后续需补测试源码而本次不改。

## 未证明与审查范围

恰读七文件：[206-development-gap-closure.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/206-development-gap-closure.md>)、[desktop-startup-recovery.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-startup-recovery.ts>)、[desktop-repair-continuation.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts>)、[168-desktop-repair-continuation.sql](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql>)、[desktop-repair-continuation-208.test.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-repair-continuation-208.test.ts>)、[desktop-repair-scope.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts>)、[desktop-executions.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts>)。未读取desktop trusted caller、startup admission proof SQL定义、后续有效迁移、raw provider-budget实现；没有整体扫描、无限切片或root glob。

后端checkpoint schema只接收严格failure形态与ledger digest，不能仅据此证明每个ref来自可信原始失败或用户明确选择了该修正。原first-turn/raw token attestation、explicit correction UI和跨重启ledger持久义务必须由desktop审查补证；不能在本报告冒充已核验。后端已有非空correction和grant等值检查可沿用，但不是新增授权来源。若上游无法证明用户对原失败的明确修正意图，应继续hold/对账并保持原DEV-01开放，不扩成自动repair功能。

产物只为静态审查，不宣称真实native通过、产品全量验收、当前DB触发器已验证或原DEV-01完全关闭。

## 父审查补充证据（非本子审查新增读取）

父审查在本报告落盘后确认：SQL169 的 guard_scope 也要求 startup_attempt=1，SQL168 的 guard checkpoint 要求同值，故存在两道 SQL 门，不能只改 API 或仅改一处 SQL。上述事实由父审查提供，本子审查未读取第八个源文件。

父审查指定的 SQL170 前向迁移方案应保留旧函数，并以唯一锚点派生新的 scope/guard 定义；不要覆盖或削弱已有 SQL168/169 的身份、ordinary ancestry、hold、deadline、attempt 与 once 约束。startup_attempt=2 分支额外要求同 task 的 ready recovery、safe proof、原 source/target fence 链、同 contract 与首次 turn，保留累计预算及原期限。具体函数全文和唯一替换锚点由父审查已读证据核实，本子审查不猜测定义。

父审查另提供：客户 local agent 当前 capture 没有 attempt1 检查；这不能代替 context validator 已读证据的核对。本子审查没有读取 desktop caller，不据此宣称客户端恢复2路径完整通过，也不扩展 unknown 调用图。
