# 208 原任务修正接续：设计与实现静态反证（最终读回版）

## 1. 审查范围与结论

- 审查者：r208-repair-review。已加载 security-review、spec-to-code-compliance。后者完整独立逐项 fan-out 受子代理深度/只读约束未执行；本报告不是完整 spec 合规认证。
- 依据：[207 续接设计](<D:/dev/copypaste/企业agent/analysis/development-207/native-continuation-plan.md#L32-L65>)。仅检查实际源码库 [backend](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts>)、[desktop](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts>) 相关有界路径，没有全 root glob。
- 第一版设计静态报告先行输出，后续已读回真实落盘的 helper/controller/迁移；没有把并行编写的空文件或尚未写测试记为 absent。代码仍在写、未冻结。
- 本次共找到 **3 个 confirmed 静态缺陷**，最终均已读回定点修复；R3 两阶段 finish 重试也已追加读回修正。本审查没有运行测试，所读范围未再确认新的开放缺陷。
- **不关闭全局 NATIVE03**。standalone root 是限定分阶段支持，不因旧 team/GEO 尚未覆盖而放松规则。
- 只修改本报告和[机器报告](<D:/dev/copypaste/企业agent/analysis/development-208/repair-review.json>)；未修改源码/测试，未执行测试/构建/API/service/浏览器/虚拟化/push。以下“修复”均仅静态读回，绝非 tests passed。

## 2. R208-R3 — completed 修正结果在 finish 第一事务后不可幂等重试

**原状态 confirmed；最后状态 fixed-static-readback，严重度 High（最终收据/结账阻断，不主张未授权支出），未运行验证。**

证据链：

1. [finish 第一事务](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1204-L1225>) 对 correction completed 在 repair_state=turn_admitted 时放行，随后调用 closeDesktopRepair 并提交 stopping/client_report hash。
2. [closeDesktopRepair](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L77-L80>) 将 repair record 与 execution repair_state 一并置 closed。
3. 事务提交后才 [closeCompanyCalls/closeGateway 与第二结账事务](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1226-L1275>)。cleanup 抛错或进程在这两阶段间中断时，必须可重试同一个最终 report。
4. 重试同 completed report、hash 与已存 client_report 相同、d.state=stopping/repair_state=closed 时，[新 completed gate](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1206-L1212>) 仍抛 DESKTOP_REPAIR_NOT_COMPLETED。前面的 hash 相同只避免冲突，并没有进入 receipt-only 重试分支；finished/reconciling 的短路也救不了 stopping。

最小静态路径：修正 turn 真 completed → POST finish 第一事务成功 → 服务在 cleanup/第二事务前退出 → 同 report 原样 retry → closed 被视为未完成，永远无法继续同一成功收据。若最终靠 reaper 处理，可能把已接受的成功结果降为 reconcile/cancel，不能代替正确重试。

修复要求：completed 资格 gate 只约束首次接受；仅在已有精确相同 client_report hash 且 state=stopping 的情况下允许重新执行 cleanup/第二事务。仍禁止首次在 waiting/preparing/closed 报 completed，也禁止改 report/新 native turn。已立即发 lead 与 backend implementation。追加[最终读回](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1204-L1214>)已见 `!d.client_report` 条件：先用 hash 拒不同 report；已接受的原 report 不再重新执行首次 completed 资格 gate，允许 stopping/closed 的 cleanup/第二事务收据重试。首次 waiting/preparing/closed 仍拒。R3 因此改 fixed-static-readback，未运行验证。

## 3. R208-R1 — 正常 close 改变已封存 ledger hash

**原状态 confirmed；最后状态 fixed-static-readback，未运行验证。**

- 原 [turn/completed](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L923-L946>) 先 durable seal，再 hash 整 ledger（含 revision）；close 曾无条件再 seal。
- [ledger reducer](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L190-L195>) 无 pending 仍 revision++；真实 main outcomePort 会持久化，下一 continuation 的 current ledger hash 必然不再等于 seal hash，全部合法 repair 被拒。
- [最终 close 修复](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L1070-L1081>) 先读 ledger，仅本 task 真存在 pending 时才 seal。已 completed/无变化路径不再增 revision；unfinished pending 仍会真实变 unknown。没有删 [精确 hash/grant/身份比较](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L365-L386>)。

## 4. R208-R2 — JSONB object-key 顺序破坏 failures refsHash

**原状态 confirmed；最后状态 fixed-static-readback，未运行验证。**

- [candidate/refsHash](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L36-L57>) 原用 JSON.stringify(failures)，对象建构顺序固定为 ref/tool/kind/code/state/effect/repairable/partial。
- [迁移 JSONB failures](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L16-L28>) 与 [helper INSERT](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L115-L119>) 把该对象写入 JSONB；[public row projection](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L44-L48>) 原样返回 pg 解析结果。JSONB 不保留对象键顺序，原 parser 直接 hash 网络对象会拒绝等价回执。
- [最终 parser 修复](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L78-L99>) 先严格验证每条字段/值与集合大小，再 exact projection 固定键顺序、按 ref 排序后 hash 比较。仍保留 refs/body 绑定、不接任意额外字段。已读回，不把新增测试存在当通过。

## 5. 已读回成立的窄边界与限制

| 要求 | 静态证据与判定 |
|---|---|
| 同原 task/原 reservation、累计费用，不新 budget | [KnownIdle](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L61-L68>) 用 taskProviderBudgetReceipt、原 reserved hold/budget，拒 uncertain/violation/inflight 与余额耗尽；[continue](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L146-L170>) 无 reserve、新 task、新 attempt、延 deadline；[最终 finish](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1233-L1275>) 同 task 累计 receipt 结账。成立于所读路径；R3 已修复静态读回，不代替真实累计费用验证。 |
| prepare credential fence + 调用 close | [prepare](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L98-L144>) 首事务先 repair_suspending/替换 credential hash；提交后真 hooks.close；再锁内核 known idle 才 needs_input。close 异常不恢复旧 credential，转 stopping/closed；[实际 hooks](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L635-L643>) 调用 company + gateway close。不是只写状态。 |
| 当前 startup immutable + 新 turn one-key | [新 turn admit](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L172-L187>) 独立 turn_key_hash/body hash，一次 preparing→turn_admitted；[migration168](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L60-L80>) permit/turn 单向 immutable；[SQL133](<D:/dev/copypaste/企业agent/workmate/backend/migrations/133-desktop-startup-recovery.sql#L99-L122>) startup_state/key/deadline 不复位。 |
| native strict completed proof / 未知绝不续 | [event scope](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L892-L946>) 要求当前 thread/turn，native completed 与 delivery failed 分离。native seal 只在 durable、无 coverage/storageFault/unknown 时产生；[candidate](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L52-L71>) 要求本 task 同 thread/grant 的 failed/not_performed/repairable/!partial。只是 main/client attestation，**不是 server independently verified OS proof**。 |
| runtime 同 task/thread/turn/contract/ledger/grant，checkpoint 一次消费 | [schema3 check](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L365-L386>) ready、same task/session/thread/sourceTurn/contract/hash、exact grant，spawn 前 consumedContinuationId 持久化；[turn](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L966-L1007>) running/one-turn flag 在 turn/start 前持久化；schema2/running/uncertain/revoked 不作续接授权。 |
| lost ACK 不重放 | [controller checkpoint/admission](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1309-L1354>) 用持久原 key/只读回；admission ACK 丢失绝不 launch。[coordinator](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L145-L170>) launch/turnConsumed 在网络前持久化。中断后最保守终结/对账，不自动继续。 |
| owner/family/path/permission/grant | [own/authorize](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L267-L389>) derive tenant/path task/device family、owner/private-owner、当前会话与 project/role/skills/source/plan；body strict，无 newBudget/角色/source。server 对 grant 只校前后相同 main attestation，不宣称知道 OS 实际 grant。main [correct](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1391-L1423>) 和 runtime 再核 exact local grant。 |
| expiry / waiting heartbeat / cancel / reaper | [Live](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L57-L59>) 禁过期 lease/credential/deadline；[pending heartbeat/cancel](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1119-L1190>) 禁过期续活，取消同锁关 permit、保留费用确定性；[reaper](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1459-L1524>) 包含 pending/suspending。未做竞态/真实 SQL 验证。 |
| 原 callID/repairref 不放宽 | [ledger](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L123-L189>) 原 task/session/grant/revision/mode、同 kind/tool、一条 unbranched repair；无关成功不消旧失败，callID 冲突拒。 |
| 限定 standalone 阶段 | [backend standalone guard](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L73-L76>) 与 [controller candidate](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1952-L1959>) 显式排除非 standalone；不是全局 closing。 |

## 6. 尚需真实验证，不把未验证写成缺失

- R3 的精确 completed report 两阶段重试已修复/读回；仍需获授权后验证第一事务提交→cleanup失败→原report retry，不以简单成功mock代替（本审查不跑）。
- 真实 PostgreSQL 迁移/触发器/RLS/capacity 路径，包含 hold 已 settle、两轮累计边界、unknown provider/公司写关闭与 cancel/admit 同锁竞态。
- 真实 controller→runtime→close→checkpoint→correction→最终 finish 的完整链、进程重启/丢 ACK、权限/revision/source撤销、截止到期。静态 code 或 mock assert 不能代替这些运行事实。
- backend implementation 已消息声明 SourceFREEZE；本审查已追加读回其最终 guard/lifecycle/schema/取消边界。没有据此推定 desktop/整个批次也冻结，本报告仍仅覆盖所引有界路径，未作独立反证代理、全仓扫描、全能力 closing 或发布声明。
- 追加只读[新208测试](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-repair-continuation-208-v1.test.ts#L12-L214>)：已真实写出 synthetic company dispatcher/native peer + controller/journal/ledger 用例，断言 create/start各1、correct turn1、finish1/原key与budget、unknown/旧协议拒、取消/权限/revision/expiry、并发、重启、lost ACK，以及JSONB键/数组重排与语义变更拒绝。仅静态看到了这些断言，没有执行，不主张真实provider/SQL/hold累计已验证。共享[repairRefsHash](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L36-L50>)也已统一为 exact8fields、ref唯一、固定projection/refsort，不仅parser单点规范化。
- 追加读回 backend SourceFREEZE：[company revalidation guard](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L505-L525>) 与 [credential/inference guard](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1344-L1358>) 都重核 repair authority；[schema gate168](<D:/dev/copypaste/企业agent/workmate/backend/src/schema-compatibility.ts#L1-L34>)；[terminal-only generic cancel SQL](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L146-L180>) 仅关闭 waiting boundary、检查owner/cost/inflight并清credential，不提供 continuation写权限，[paid-task-inputs](<D:/dev/copypaste/企业agent/workmate/backend/src/paid-task-inputs.ts#L328-L342>) 同累计receipt结账。
- 后端新[continuation tests](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-repair-continuation-208.test.ts#L104-L230>) 9项与[schema test](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-repair-schema-208.test.ts#L10-L24>) 1项已静态检查，其中R3专例199–215行模拟第一事务已提交、拒不同report、原report retry后charge仅1。测试声明使用隔离DB/本地synthetic provider，**本审查没有执行任何一项**，没有把10个已写测试当10个通过。
