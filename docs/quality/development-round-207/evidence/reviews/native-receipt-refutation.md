# 207 · Native receipt 独立反证

## 范围与结论

日期：2026-12-01。仅静态读源码；加载 spec-to-code-compliance、security-review、fp-check。没有修改源码、运行测试/构建/服务/API/浏览器/虚拟化或推送。仅写本报告及[机器报告](<native-receipt-refutation.json>)。下述回归均未执行，行号为本次读取快照，不冒充冻结提交或现网。

| 候选 | 判定 | 实际影响 |
|---|---|---|
| NATIVE01 unknown 后精确原 receipt status | **qualified** | 普通控制器入口确实不可达；但人工 review 明示只记声明、不补成功，因此不能把有意 unknown/no-replay 保守策略当漏洞。DEV-01 的原记录对账闭环仍需限定说明。 |
| NATIVE02 terminal 重复忽略若干字段 | **refuted** | 不完整比较属实，但返回原记录、不采纳新含义；实际 kernel 完整 item hash 又保护 exit/status 等。未证明最终状态误报。 |
| NATIVE03 跨客户 turn 的精确 repair | **confirmed（有界工程缺口）** | 原 turn 结算清 operation，下一 send 新 task；同 task 安全约束拒 oldref，session-global gate 却永久保留旧 failed，缺原 task continuation。 |
| NATIVE04 durable unresolved UI | **confirmed（有界可核对性缺口）** | controller 已返回 pending/ref；renderer 不消费。日志裁剪/换当前 task 后，阻断结算的具体原项无法从通用 UI 核对。 |

不定级权限绕过、不授予 unknown 重试权。不得放宽 owner/epoch/tenant/project/workspace/grant/budget 或把人工核对当权威完成。

## NATIVE01 — qualified

1. [精确对账](<../../workmate/desktop/src/local-codex.ts#L564-L574>)仅接受 status 的权威终态、同 task/session/grant 和精确 key/id 原 unknown run。[unknown 分支](<../../workmate/desktop/src/local-codex.ts#L636-L670>)则 fatal、markUncertain、fail、stop。
2. [send](<../../workmate/desktop/src/local-agent.ts#L832-L844>)拒 uncertain；[finish](<../../workmate/desktop/src/local-agent.ts#L1437-L1444>)保留 uncertain 并清 operation；[retry](<../../workmate/desktop/src/local-agent.ts#L874-L885>)要求 operation。[outcomePort](<../../workmate/desktop/src/local-agent.ts#L303-L331>)也绑定原 operation 对象；[list/刷新](<../../workmate/desktop/src/local-agent.ts#L662-L687>)只返回 view。
3. [status](<../../workmate/desktop/src/local-programs.ts#L162-L167>)仅在同任务动态程序工具可达。实际 [IPC](<../../workmate/desktop/src/main.ts#L748-L799>)只提供 list/approve/revoke/review，[preload](<../../workmate/desktop/src/preload.cts#L250-L255>)不提供额外权威。[review](<../../workmate/desktop/src/local-programs.ts#L136-L143>)只写 reviewedAt，[UI](<../../workmate/desktop/renderer/src/local-programs.tsx#L61-L64>)明确原结果仍 unknown。

**反证：** [程序启动等待原 done](<../../workmate/desktop/src/local-programs.ts#L200-L210>)，正常终态本来已返回；[重启 prepared/running](<../../workmate/desktop/src/local-programs.ts#L71-L79>)有意变 unknown。review 不能凭空制造丢失的 OS 权威回执。因此“保守停止且允许人工处理”符合不重放，不是成功/重试漏洞。但[DEV-01](<../../workmate/main/docs/requirements/206-development-gap-closure.md#L17>)精确原记录对账的对外能力应有边界或独立只读入口。

**最小方向：** 若必须终结旧 unknown，只允许独立受权的原 trusted terminal receipt 对账，核原 owner/task/session/key/grant lineage，绝不 run/model，不授新 effect 权限；无权威终态则保持 unknown。不能用 reviewedAt 清 ledger/uncertain 或改费用。

**回归建议：** fatal unknown→finish→重启/刷新不重跑且保留原账；人工 review 只变 reviewedAt；有独立可信终态时只能更新其精确旧 ref，错 owner/task/key 拒绝。

## NATIVE02 — refuted

[reducer](<../../workmate/desktop/src/native-tool-outcomes.ts#L179-L188>)确实只比较 state/effect/code/resultHash，但 failed/succeeded 重复直接返回原 clone；receiptId/key、exitCode、partial、repairable、outputBytes **不写回**。unknown 不在这个终态 no-op 分支。[gate/repair](<../../workmate/desktop/src/native-tool-outcomes.ts#L127-L146>)始终读旧记录，不会因重复包传 repairable=true 而增权。

实际 [kernel metadata](<../../workmate/desktop/src/local-codex.ts#L741-L755>)使用 nativeInputHash(item)，包含原 exitCode/status/output；不同值会触发 resultHash 冲突。[dynamic](<../../workmate/desktop/src/local-codex.ts#L589-L600>)重复走原 cache 或拒 replay，原结果 JSON [整体 hash](<../../workmate/desktop/src/local-codex.ts#L634-L643>)包含程序 receipt；[dynamic 通知](<../../workmate/desktop/src/local-codex.ts#L695-L709>)不能另行宣布成功。

残留防御性点：[outcomeFinish](<../../workmate/desktop/src/local-codex.ts#L530-L535>)emit 输入 evidence 而非 reducer 返回旧行。人工构造同 hash/不同附属元数据的直接调用可造成诊断不一致，但没证实当前生产调用可制造，也不改 durable gate。不能仅“未拒冲突”升级为需求偏差。

**可选 hardening：** 完整规范化 evidence 比较，或发 stored receipt 并明确 first-receipt-wins；不是已证实漏洞修复。

**回归建议：** terminal 附属字段变动仍保留原 entry/revision/gate/repairability；kernel 改 exit 应因 hash 冲突失败；dynamic 重帧 handler 计数不增。

## NATIVE03 — confirmed：缺原 task continuation，而非应允许任意跨 task repair

规格：[205 第2/4/7项](<../../workmate/main/docs/requirements/205-call-scoped-delivery.md#L6-L17>)要求原任务、权限、预算与精确修正，后续 native turns/日志清理不丢义务；[206 DEV-01](<../../workmate/main/docs/requirements/206-development-gap-closure.md#L17>)和[原缺口](<../gap-review/native.json#L551-L555>)要求闭环，不只是无限保留失败。

**静态可达序列：**

1. T1 中 browser 参数错误，尚未 dispatch：[错误分类](<../../workmate/desktop/src/local-codex.ts#L653-L666>)保存 failed/not_performed/repairable/!partial，非 fatal。
2. 模型结束未修：native [seal/gate](<../../workmate/desktop/src/local-codex.ts#L878-L885>)返回 failed 但 checkpoint=ready；controller [只调用一个 turn 后 close](<../../workmate/desktop/src/local-agent.ts#L1766-L1788>)，[settle](<../../workmate/desktop/src/local-agent.ts#L1375-L1389>)后[清 operation](<../../workmate/desktop/src/local-agent.ts#L1437-L1444>)。这条分支不设 uncertain。
3. 同 session 下一 [send](<../../workmate/desktop/src/local-agent.ts#L832-L866>)产生新 createKey，[建立 T2](<../../workmate/desktop/src/local-agent.ts#L1452-L1471>)并[绑定 T2 runtime/port](<../../workmate/desktop/src/local-agent.ts#L1583-L1601>)。
4. 即使传正确旧 ref、同 tool/grant，[canRepair](<../../workmate/desktop/src/native-tool-outcomes.ts#L127-L131>)因 T1≠T2 拒绝；[global gate](<../../workmate/desktop/src/native-tool-outcomes.ts#L140-L146>)却始终包含 T1，T2 无关成功仍 failed。旧 port [拒 operation 变化](<../../workmate/desktop/src/local-agent.ts#L303-L331>)；[retry](<../../workmate/desktop/src/local-agent.ts#L874-L885>)无 operation 不可用，[view.retryable](<../../workmate/desktop/src/local-agent.ts#L494-L496>)也 false。

**最强反证已考虑：** 同 task 限制是正确边界，isolated LocalCodex 多 turn 能修原项，新 session 是显式独立工作；但生产 controller 每客户 turn 新 task，且没有旧 task continuation。因此确认的是安全恢复路径缺失，不是应削弱 task 身份；新会话不算原交付修复。

**最小安全修复：** 对确定未执行可修正项，在原任务终结前保留 repair_pending/受控 continuation，继续同 task/owner/session/grant/原预算；执行前重验服务端租约、阶段及余额，不能自动加预算。若旧任务已经终态，只能另立服务端权威 recovery lineage 与费用合同，不可仅删除 taskId 比较、重贴 old ref 或洗掉失败。

**回归建议：** controller send(T1)→真实参数失败→turn结束→客户修正→原 T1 continuation→精确成功，仅闭合对应原项；错 ref 后还能正确继续；跨 task/owner/epoch/project/workspace/grant 拒绝；unknown/performed/partial 禁止 repair；原费用/部分文件保持。

## NATIVE04 — confirmed：已有安全 metadata 未显示

[205 第4/6项](<../../workmate/main/docs/requirements/205-call-scoped-delivery.md#L8-L10>)要求逐项失败/安全支援号与清理后保留；这不是额外 UI 偏好。

- [controller view](<../../workmate/desktop/src/local-agent.ts#L479-L481>)已给 nativeOutcomes protocol/state/pending/coverage/storageFault。
- 全 renderer/src 搜索 nativeOutcomes、local.native-outcome、outcome_ref，无直接消费者；[LocalSession](<../../workmate/desktop/renderer/src/local-agent.tsx#L26-L36>)缺此字段。
- [活动区](<../../workmate/desktop/renderer/src/local-agent.tsx#L341-L343>)只有最后40 events/通用 unknown 文案；[主进程](<../../workmate/desktop/src/local-agent.ts#L1737-L1741>)500条后 shift。
- [成果页](<../../workmate/desktop/renderer/src/local-agent.tsx#L362>)只传 events/current task；[NativeExecutionView](<../../workmate/desktop/renderer/src/native-execution.tsx#L5-L21>)同样由事件派生，[records](<../../workmate/desktop/renderer/src/native-execution-state.ts#L5-L30>)过滤当前任务、只留100项，不读 durable ledger。
- [程序历史](<../../workmate/desktop/renderer/src/local-programs.tsx#L61-L64>)是部分反证：该类 receipt 可看；不能覆盖 browser/company/command/file 的通用待处理 ref。

**最小修复：** renderer-only 组件消费 session.nativeOutcomes，分页/有界显示 pending kind/tool/state/effect/code、原 task/call、安全 ref、coverage/storage fault及 unknown 禁重放说明；不新增 IPC/auth，不增加重试授权，不展示原参数/密钥，不将 reviewedAt 当完成。

**回归建议：** >500无关事件后刷新仍能查精确 tool/ref；换当前 task 旧未解决项仍可见；无关成功不清；unknown没有执行重试按钮；大量列表保留准确总数，权限/脱敏保持。

## 限制

本报告是独立静态反证，不是产品运行通过、全安全保证或全 native 验收。

## 末次父级授权补读：NATIVE05 — confirmed

[child 准入](<../../workmate/desktop/src/local-agent.ts#L1924-L1933>)要求 child local_session_id != root r.id；[开放程序工具](<../../workmate/desktop/src/local-agent.ts#L2040-L2048>)和[child runtime binding](<../../workmate/desktop/src/local-agent.ts#L2061-L2062>)证实这不是不可达模拟分支。[createPrograms](<../../workmate/desktop/src/local-agent.ts#L1883-L1891>)同时传执行 sessionId=child 与 approvalSessionId=root，但[main 接线](<../../workmate/desktop/src/main.ts#L246>)丢掉 child、仅以 root 创建 ProgramInvocation。[程序 receipt](<../../workmate/desktop/src/local-programs.ts#L185-L191>)因此 sessionId=root；即使实际 exit0，[programEvidence](<../../workmate/desktop/src/local-codex.ts#L547-L553>)也因 root != child 返回 unknown，[fatal stop](<../../workmate/desktop/src/local-codex.ts#L636-L670>)把真实成功误作未知。已独立逐行读回，confirmed 静态归属错误；不是运行通过。

最小方向：在 ProgramInvocation 明确分开 approval lookup session 与 execution receipt session；批准和执行身份分别核验，receipt/status固定 child/task。不可删除 programEvidence session 校验或把 review/unknown改成功。回归：真实 main/controller 接线、不同 root/child、获准程序真实exit0，必须得到 child-bound succeeded、不得再次执行；跨task/session/owner/epoch/grant仍拒绝。
