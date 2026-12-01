# M210 审批修复 final review（qualified / static-only）

- Reviewer：r210-final-approval-review；2026-12-02（+08:00）。已加载 security-review。
- **限定结论：在本次实际读取的审批绑定、GET/decision、双端实际调用与相关静态测试范围内，未发现新的具体可达发布 blocker。不是全仓、全会话、全功能安全验收，也不是动态 all-pass 签收。**
- 原始 M210 旧请求跨审批 step 的缺陷为此前已 confirmed 的问题；当前源码加入绑定/重放，不能把修前结论当成修后仍然可利用。
- 仅阅读源文件/测试/既有反证报告及写本 md/json；未修改 source/tests，未运行 tests、服务、API、浏览器、虚拟化或 push。根目录实际仓库位于 workmate 下。

## 已读证据与限定判断

| 项目 | 当前静态判断及证据 |
|---|---|
| mandatory wire binding | [backend helper:5–46](<D:/dev/copypaste/企业agent/workmate/backend/src/shared-workflow-approval.ts#L5-L46>) strict schema 要求 protocol、revision、cursor、definition hash、nullable frozen version；缺字段 409，不从当前 run 补字段。hash 来源为持久化 definition，NULL legacy version 原样保留。 |
| GET 只投影当前审批 | [GET:388–406](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L388-L406>) 每个返回 run 使用 helper；[helper:17–24](<D:/dev/copypaste/企业agent/workmate/backend/src/shared-workflow-approval.ts#L17-L24>) 只对 shared/cloud/active/awaiting 且当前 cursor 为 approval 返回 binding；其他可见 run 为 null，而被 RLS 隐藏的 run 不会出现。 |
| private legacy route / current ACL | [decision:511–528](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L511-L528>) 先 project approve，锁定同 tenant/project、cloud、private_owner IS NULL、active 行，再 parse/replay；私有 ID（含其 owner 的 ID）不能借旧路由通过。 [ACL:7–78](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L7-L78>) 当前用户/tenant/auth version/project/role 持续复核，在缓存 receipt 前执行。 |
| same key/body 与 old binding/new key | [decision:523–538](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L523-L538>) replay namespace 绑定 actor + run；[replay:99–137](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L99-L137>) 对 body 做 canonical digest，same-key/same-body 只返回旧 receipt，不进入 effect；不同 body 409。新 key 仍经锁内 assert 比较当前 step/revision/hash/version，旧 binding 409；有效 effect cursor/revision 各 +1。 |
| tombstone / active content | [replay:117–149](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L117-L149>) revoked receipt 410、保留唯一记录；route 在 replay 前要求当前 active 行，quarantined/deleted 行不再提供旧内容。 |
| cancel real child chain | [decision:529–534](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L529-L534>) 调用真正 cancelWorkflowRun；[cancel chain:7–54](<D:/dev/copypaste/企业agent/workmate/backend/src/workflow-control.ts#L7-L54>) 锁 child，running 标 cancel_requested，idle child settle 后 cancelled/reconciling，发 event/audit，再取消 run。本次仅静态追链，不冒称 child runtime 已验证。 |
| Web/Desktop helper | [Web helper:24–57](<D:/dev/copypaste/企业agent/workmate/web/src/shared-workflow-approval.ts#L24-L57>) / [Desktop helper:24–57](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/shared-workflow-approval.ts#L24-L57>) 检查 owner/tenant/project/session generation 及 run 状态与 binding 一致；只复制观察到的六个 POST 字段，不计算新 hash 或将旧点击升级成新 step。 |
| 双端 actual callers / pending | [Web:2354–2392](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L2354-L2392>) / [Desktop:2422–2460](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/main.tsx#L2422-L2460>) scope 改变先封锁旧 data，session generation 驱动重新取数；发送前再比较当前 session/data/binding。同步 Set 按 scope+run 阻止并发 POST；old promise 仅在 scope/data/refresh/session/binding 均不变时更新 UI；finally 删除自己的 runKey。Set 未在中途清空，因此同 key 不会先开新请求再被旧 finally 清除。该判断限定已读代码，不是所有 session hook 的完整证明。 |
| per-step 展示 | [Web:2489–2501](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L2489-L2501>) / [Desktop:2554–2566](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/main.tsx#L2554-L2566>) 标明 step/version/hash 摘要，missing/pending/refresh 时禁用。 |

## tests / quarantine 失败的正确解释

- 静态完整读取 [210 v1 cases:72–217](<D:/dev/copypaste/企业agent/workmate/backend/tests/shared-workflow-approval-210-v1.test.ts#L72-L217>) 与 [legacy207v2:1–217](<D:/dev/copypaste/企业agent/workmate/backend/tests/workflow-manual-snapshot-207-v2.test.ts#L1-L217>)。210 覆盖旧 receipt/新 step、新 key 旧 binding、并发、严格字段/key/CSRF、当前 ACL、cancel、tombstone/private route；207v2 从 GET 获取 binding，原角色冻结、下游治理等断言仍可见。仅阅读，不宣称本人执行。
- 读取时的 210:179 断言对 quarantined 行解引用 .approval。listed helper 在 [210:56–58](<D:/dev/copypaste/企业agent/workmate/backend/tests/shared-workflow-approval-210-v1.test.ts#L56-L58>) 用 find；行隐藏时结果为 undefined，不能要求返回一个 approval:null 的隐藏行。
- 正向源码证据：[content policy:2–6](<D:/dev/copypaste/企业agent/workmate/backend/migrations/002-content-and-financial-guards.sql#L2-L6>) 将 workflow_runs 纳入 cp_app restrictive active-only RLS；[tx:24–40](<D:/dev/copypaste/企业agent/workmate/backend/src/db.ts#L24-L40>) 默认 app pool，GET 未选择 control。已读迁移搜索未发现将该 workflow_runs policy 放宽的后续覆盖。**因此该失败与正确隐藏 quarantined 行相容；不要为使断言通过降低 RLS。**
- Lead 最新通知：owner 已获授权只修断言为 listed undefined / GET 不含 run；本报告不声称已读其修订版本或已运行修后测试。
- Web [210 helper/SSR tests:1–73](<D:/dev/copypaste/企业agent/workmate/web/tests/shared-workflow-approval-210.test.ts#L1-L73>) 静态读取；合成 SSR 不能替代真实生命周期、浏览器交互或生产 API 验证。

## 运行结果归属和未覆盖范围

- 首 19 跨 process、14+domain、UI10 的已通过结果均为 lead 提供，**不是本 reviewer 执行或独立复验**。
- 首轮 PG23 为他 agent 实跑，23 中 22 pass / 1 fail（new tombstone/test179 断言），原始失败记录保留。Lead 已通知仅纠正断言：quarantined 行应为 undefined，公开 GET 不含该 run ID，生产 source 未改；修后原 23 完整重跑结果待返回。本 reviewer 未执行、未独立复验，不签 all-pass，也不把该测试错误当成 source 安全门缺陷。
- 未做全量 large-feature、所有 migrations/runtime policy inventory、完整 session hook、所有 callers 或下游敏感工具审计；未读部分一律不推定为 absence。没有新具体可达 blocker 可上报；限定静态 non-blocking 不代替 lead 的动态结果和最终集成签收。
