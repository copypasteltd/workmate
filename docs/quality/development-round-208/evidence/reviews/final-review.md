# R208 独立 finalcheck（限域、只读）

## 结论

**本轮限定范围内，未确认新增发布阻断项；不构成全局安全证明。** 已有 R1–R3 在当前源文件中均有修复证据，未重复列为未修。另有一项明确的 terminal revision 契约不一致，但追踪当前调用者后，未证成绕过授权、重复启动、误报成功或取消失败；列作非阻断观察 O1。

- 方法：加载 security-review，静态读取并追踪请求/回执/SQL guard/本地 coordinator 调用者。
- 权限边界：未改源码、测试或配置；仅新增本 Markdown 与对应 JSON 报告。未执行测试、类型检查、构建、服务、API、SQL、虚拟化、push。未启动浏览器或后台 job。
- 时间预算：按委托约六分钟 finalcheck 收口；不是全面审计。
- 外部结果：148 focused + 14 layout passed、main 类型 code 0 仅作为 lead 报告，**本 reviewer 未独立执行或认证**。lead 最新另报 native PG 首轮 19/18/1：waiting heartbeat 的 app-role 读取 control-only provider view 返回 42501；lead 正以保留 own/auth、仅调整该事务 control role 的最小修复处理。本 reviewer 未独立执行、验证此运行时发现或回读这次在途修复；本报告不代表 native SQL 已全通过，也不代替 lead 的最终验证门禁。

## 已修项的独立静态回读

| 既有项 | 当前事实 | 证据 |
|---|---|---|
| R1 close 二次 seal 改 hash | close 仅对本 task 的真实 pending entry 再 seal；completed seal 不被无操作增 revision | [local-codex.ts:1073–1083](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L1073-L1083>) |
| R2 JSONB key order | exact 8 字段检查、固定键序投影、ref 去重及排序后 hash；parser 使用同一规则 | [local-repair-continuation.ts:36–50](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L36-L50>)；[同文件:78–99](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L78-L99>) |
| R3 finish 重试 | 初次 completed 需 repair turn admitted；已经提交并同 hash 的 client_report 不被 closed repair 再次阻断 | [desktop-executions.ts:1204–1226](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1204-L1226>) |

## O1：closed revision 并非恒为 4（非阻断观察）

**事实：** [本地 parser:79–81](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L79-L81>) 将 closed 映射为固定 revision 4。但 [closeDesktopRepair:77–79](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L77-L79>)、[SQL guard:70–81](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L70-L81>) 与 [SQL cancel:173–176](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L173-L176>) 均按旧 revision + 1 关闭：waiting@1 提前 cancel 得 closed@2；preparing@2 取消得 closed@3；只有 admitted@3 正常 close 才是 closed@4。

**为什么未列 blocker：** 当前停止路径按 execution state 为 finished/reconciling 收口，不把取消回执交给 parseRepairPublic（[stopSingle:2704–2729](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2704-L2729>)）。waiting heartbeat / correct 对任何 closed 本来就应拒绝，而不是继续执行（[pending lease:1371–1387](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1371-L1387>)；[correct:1412–1418](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1412-L1418>)）。本轮未找到将 closed@2/3 持久化为必须经该 parser 恢复、或由此重新启动/误报成功的当前调用链。

**限域建议：** 后续统一 terminal revision 语义，并显式覆盖 waiting/preparing 提前关闭；不要据此把服务器 terminal revision 改成 4 而违反 SQL 的单步递增约束。本轮不修改实现、不运行该用例。

## 重点核对结果

| 关注点 | 静态结论与证据 |
|---|---|
| proof schema 3 与同 task seal | continuation 需 schema3、同 task/thread/turn/contract/grant/ledger、无已消耗 permit；启动前保存 consumed ID。[local-codex.ts:367–388](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L367-L388>) |
| 新 task 不继承 consumed | save 只在旧 checkpoint.taskId 等于当前 taskId 时继承 consumed；旧 completedSeal 同样受 task+contract 条件限制。[local-codex.ts:213–222](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L213-L222>) |
| 同 key 已 admitted 不重 launch | 后端同 key 可返回 preparing/turn_admitted 原回执；本地 accept 只接受 preparing，start 前持久化 launchConsumed，turn 请求前持久化 turnConsumed。[backend:153–169](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L153-L169>)；[coordinator:126–170](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L126-L170>) |
| checkpoint ACK 丢失 | 仅 GET 当前 task 的 repair 并校验原 proof；只能 waiting 收口，不创造新 key/task。continuation ACK 丢失不 launch，turn ACK 丢失不调用 runtime.turn。[local-agent.ts:1309–1355](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1309-L1355>)；[coordinator:155–170](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L155-L170>) |
| waiting heartbeat deadline/预算 | waiting 必须有效原 lease/credential/startup deadline，保持原 hold 且 measured idle；续租为 min(now+45s, 原 startup deadline)，不加预算/attempt。[live+idle:57–68](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L57-L68>)；[heartbeat:1119–1125](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1119-L1125>) |
| stop / invalidate / close | correct 每次 await 后复核 op.stopped、owner、grant/deadline；invalidate/close 先同步设置 stopped，再异步清 lease。[correct:1401–1424](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1401-L1424>)；[invalidate:2762–2779](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2762-L2779>)；[close:2795–2809](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2795-L2809>) |
| RLS / 参数 auth | repair routes 使用 tenant + actor 的 control tx，own 校验 tenant/project/created_by/private_owner/actor/family，body 参数 SQL 占位绑定；cp_app 只有 repair SELECT。heartbeat 的普通 tx 也经 projectAccess→tenantAccess 设置 app.actor_id，不能仅因未传 db.tx 第四参而认定 RLS auth 缺失。[repair scoped:90–96](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L90-L96>)；[own:267–311](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L267-L311>)；[access:7–18](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L7-L18>)；[SQL policy:33–41](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L33-L41>) |
| unknown budget guard / actual admission | checkpoint、continuation、turn admission 复用 measured cost+unknown/in-flight guard；SQL admission 保护 task/execution/fence/actor/tenant/deadline/原 hold，dispatch 仅 none/turn_admitted 可进；early completed finish 未 admitted 被拒。[idle:62–68](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L62-L68>)；[SQL capacity+dispatch:105–145](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L105-L145>)；[finish:1206–1214](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1206-L1214>) |
| generic cancel 未把 unknown 当零成本 | SQL terminal-only boundary 独立检查 cumulative receipt/in-flight，未知转 reconciling；上层用 measured usage settle。[SQL cancel:148–180](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L148-L180>)；[settleIdleTask:330–342](<D:/dev/copypaste/企业agent/workmate/backend/src/paid-task-inputs.ts#L330-L342>) |

## 仍未独立验证

真实 PostgreSQL 执行/权限/trigger 行为、并发 cancel/admit races、真实 Codex 进程恢复与 ACK-loss、真实 provider 计费、端到端支付/能力闭环均未在本轮执行。静态控制成立不等于这些运行时断言已通过，也不关闭全局 NATIVE03。
