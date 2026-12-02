# Development 224 settlement fix review

**结论：正常 workflow-repair 收尾路径的两阶段修复窄化正确，可作有条件静态认可；尚不能无条件确认“NULL 全部 fail-closed”。** SQL 的 completed-report 条件存在一个三值逻辑缺口；TypeScript 对“冻结来源本身缺失”的行为仍依赖存储不变量。两者均未在本轮证明为外部可触发漏洞，不应升级成新安全漏洞计数。

本轮仅 fresh 读取 2 个文件的指定范围：[desktop-executions.ts:317](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L317>) 的 317–394、1209–1310，以及 [171-desktop-workflow-child-repair.sql:1](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L1>) 的 1–104、130–154（文件实际到 144）。沿用已加载 security-review / fp-check。没有运行命令、测试、type/build、DB、PoC、浏览器或网络，没有改产品或测试，只写此报告及 [JSON 报告](<D:/dev/copypaste/企业agent/analysis/development-224/settlement-fix-review.json>)。不再读取其它源码。

## 已确认的静态路径

1. [desktop-executions.ts:1219](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1219>)：首个 completed workflow-repair report 在 close 前调用完整 authorize；原 report hash 冲突检查、turn_admitted 要求与已终态重放路径保留。首阶段拒绝新成功报告时尚未写 client_report，允许之后以诚实 cleanup 报告收尾。
2. [desktop-executions.ts:1255](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1255>)：第二事务在关闭 company/gateway 后，通过 SAVEPOINT 调用 authorize(...,active=false,...,finalizingWorkflowRepair=true)，再查询 finish-source；异常 rollback/release 后保持事务可结算。[desktop-executions.ts:317](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L317>) 中 finalizing flag 只跳过 closed repair 无法通过的普通 live scope 检查；parent 递归调用没有继承 flag，仍走默认完整 active 检查。project write、native session/federation、role digest、skills、plan、task content sources、capabilities、reserved hold 仍执行。
3. [171-desktop-workflow-child-repair.sql:6](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L6>)：共用 private core；普通 source wrapper 明确传 false，scope 仍调用普通 source；finish wrapper 单独传 true。core 与 finish wrapper 对 PUBLIC/cp_app/cp_queue 撤销 EXECUTE，仅 cp_control 可用（[171-desktop-workflow-child-repair.sql:72](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L72>)、[171-desktop-workflow-child-repair.sql:82](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L82>)）。在所读 SQL 范围内，finalization 例外未放宽 inference/live scope。
4. [171-desktop-workflow-child-repair.sql:19](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L19>)：最终证明仍检查 child/root 当前 lease、child credential/startup deadline、root credential、run/cursor/revision/source、owner/family/device/workspace/runtime、role/budget 与双方原 hold。hash 材料保持原 source、contract/fence、input、results、session、budget/deadline 等绑定。closed repair 与 completed report 是 stopping 例外的前提，另有 NULL 边界如下。
5. [desktop-executions.ts:1258](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1258>)：finishSource 缺失/NULL 或 canonical 与冻结 repairSource 不等时，sourceWithdrawn=true；known usage 时写 failed + TASK_SOURCE_REVOKED，output=null，仍以 cost.knownChargeMicros settle。usage uncertain 时保留 reconciling 优先级，sourceWithdrawn 的 output 仍清空（[desktop-executions.ts:1265](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1265>)、[desktop-executions.ts:1281](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1281>)）。没有新增推理、重放 provider 工作或以新 key 接受结果的代码。
6. [desktop-executions.ts:1211](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1211>)：既有 report canonical hash 不变；第二阶段成功/失败终态提交后重试返回既有 publicExecution，保留原 report 的终态一致性。所读范围没有完整扫描其他 call sites，也没有执行重放验证。

## SF224-N1：SQL completed status 的 NULL 拒绝条件不完整

[171-desktop-workflow-child-repair.sql:26](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L26>) 的正条件包含 d.client_report->>'status'='completed'，但 28 行只额外拒绝 client_report IS NULL。若 report 是非 NULL 对象却缺 status，或 status 是 JSON null，则该比较为 SQL NULL。

静态反例仅用于解释布尔运算，未写 DB 或运行 PoC：p_finalizing=true、d.state='stopping'、d.repair_state='closed'、client_report={}，并存在 closed saved record/non-NULL workflow_source，其余 authority 条件均有效。

- d.state NOT IN(live states) = TRUE。
- p_finalizing AND stopping AND closed AND completed-status AND saved-record = NULL。
- TRUE AND NOT(NULL) = NULL。
- 28 行的 stopping/closed/client_report 非 NULL 额外拒绝项 = FALSE。
- 其余拒绝项均 FALSE 时，整个 IF = NULL；PL/pgSQL IF 不进入拒绝分支，因此这组状态没有被当前 guard 拒绝。

正常路由 [desktop-executions.ts:1228](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1228>) 总写入经过 DTO 验证的 report.status，因此当前合法 API 路径不产生此反例。本轮没有证明攻击者可以制造异常持久化 client_report，也不声称一条已可利用授权绕过。但“finish wrapper 要求 completed report，NULL 一律拒绝”的绝对声明目前不成立。

建议将 finalization 必要条件写成 NULL-safe 的显式拒绝，例如 report status IS DISTINCT FROM 'completed'；或只在整个正条件 IS TRUE 时允许例外。保留 live wrapper=false 与原 source/hash/lease/identity/hold 条件，不能为了 repair finalization 放宽普通推理。

## SF224-N2：冻结来源本身 NULL 时，TypeScript 仍依赖存储不变量

[desktop-executions.ts:1219](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1219>) 与 [desktop-executions.ts:1254](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1254>) 都以 repairSource 真值决定是否进入授权/证明；[desktop-executions.ts:1265](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1265>) 同样要求 repairSource 真值才判 sourceWithdrawn。因此，若一个实际 workflow repair 的持久化/DTO 冻结来源缺失或 NULL，finish-source 根本不调用，NULL proof 也不会触发失败，completed 的通用 fallback 仍可 succeeded。

这不是“普通没有 repair 的 workflow child 必须失败”的建议：正常未 repair 的 workflow execution 合法 source 为空，应保持其契约。需要区分已有 workflow repair record/repair state 的情形，对这类成功交付明确要求非 NULL frozen source。

SQL171 [171-desktop-workflow-child-repair.sql:133](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L133>) 的 INSERT guard 已拒绝 workflow repair 缺失 source；正常路径有此存储保护。本轮没有 fresh 读取继承的 SQL001–170 guard 或 DTO 定义，也未证明客户端能删改 source。因此仅列为局部 NULL-fail-closed 依赖，不能计为新外部漏洞。若需求是 handler 本身 fail closed，应依据“实际 workflow repair”身份判定并拒绝其缺失冻结证明，而不是单靠 proof 真值控制验证。

## 保留意见

lead 所报 v3 客户端 233 pass、type 0、原生 38 pass/0 fail 仍运行，仅是 lead 消息提供的背景；本轮未读取这些执行结果，更未独立验证，**不作为本修复 runtime pass**。原 case45 notSucceeded 断言应保留。建议处理上述两项 NULL 边界后，由 lead 收集其已授权 v3 的真实最终结果；本审查到此停止，不扩全仓、不执行新 PoC。
