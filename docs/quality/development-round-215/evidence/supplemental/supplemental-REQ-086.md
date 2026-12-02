# REQ-086 supplemental — FINAL

结论：partial；新增可确认缺陷 0，legal candidate 0。仅有界静态证据，未关闭原始或完整验收。已到 7 个 spec/source 文件上限，立即停止读取并写出此结果。

## Authority 原始绑定与保留

完整 REQ-086 authority row 已读取，来源为 [authority-bindings.json:587](<D:/dev/copypaste/企业agent/analysis/development-218/authority-bindings.json#L587>)，第 587–877 行；以 id=REQ-086 选择。完整长 row 不手工重建，lead 应从原来源精确绑定；本 supplemental 仅复制以下指定字段以便复核，不能替代 raw row。

owner：财务＋供应商＋计费QA。

current.remaining 原文：

> 取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0
> 完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵
> 历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验

current.close_criteria 原文：

1. 三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改
2. 财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验

acceptance 原值：original_bounded={status:open,scope:original_requirement,reexecuted_this_round:false,revoked:false}；full_scope={status:open,closed_this_round:false,original_TC095_acceptance_retained:false,scope:original_full_acceptance_or_conditional_scope_not_signed_off}。这些值原样保留，JSON 同载。原要求为 [01-srs.md:208](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L208>)。

## 一条 actual selected projection

1. Caller：[admin-usage-reports.ts:30](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-reports.ts#L30>) 第 30–39 行验证 filters、读取 usage scope，并在 user_id 过滤时要求用户目录权限及目标范围，然后调用 captureUsageReport。第 49–56 行对 selected works 做汇总，再分页；groups 仍来自完整快照，用于组间导航，不能误判成 selected summary 漏过滤。
2. Callee：[admin-usage-report-query.ts:14](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-report-query.ts#L14>) 第 14–26、31–48、65–89 行把 work 限在 usage scope，user_id 另交集目录 scope；payer 以原 billing_account 和钱包 user/tenant 标识归属。charge 同时匹配 work kind/id、付款账户和 data_mode。refund 从 source_entry_id 追至原 consume journal/raw charge，并验证账户与 billing.refund 操作。
3. Enforcement/sum：[admin-usage-report-model.ts:40](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-report-model.ts#L40>) 第 40–72 行 BigInt 汇总；posting-day 先过滤当日实际 ledger/refund 再计费。能力维度先对 capability id 去重，金额置 null，不把整笔费用分给每个能力。null 用量另计 unknown_operations；内部成本 null/not_recorded 保留。
4. Actual UI：[usage-reports.tsx:55](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L55>) 第 55、65、82–87、96、100–108、114–122 行实际调用同一路径，携带同一 selected group 访问详情，分开展示扣费/退款/净额/预留/对账，内部成本显式 Unknown。原退款扣费显示“仅供追溯，不再次计入”。[financial-money.ts:14](<D:/dev/copypaste/企业agent/workmate/admin/src/financial-money.ts#L14>) 第 14–23 行用 BigInt 除法/余数格式化六位微额，支持负净额，不将钱转换为 Number。

## Negative / revocation 静态分支

- [admin-usage-reports.ts:35](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-reports.ts#L35>)：user 过滤缺目录权限则 403，目录范围外则 404；第 65–66 行所选组外 work 为 404；第 74–75 行任一 export 权限或逐 work 范围不覆盖则 403。
- [admin-directory.ts:46](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L46>)：第 46–98 行 ReadScope 对参数使用绑定变量；scope 由 allow 与全局/企业/项目 deny 条件组合，userField 额外控制名字可见性。只据已见正文说明，不把未见 binding loader 或 readScope 正文推定为已核验。
- [admin-usage-reports.ts:14](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-reports.ts#L14>)：第 14–22 行每次读取按 principal/session 查快照，auth_version 或 access hash 变化拒绝 409，到期 410，payload hash 或 mode 不符拒绝。[admin-usage-report-model.ts:28](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-report-model.ts#L28>) 第 28–29 行权限指纹包含 scope/effect/limits/expires/permissions。当前 binding 装载、会话失效和并发撤权实现仍未独立核验。
- [admin-usage-report-query.ts:90](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-report-query.ts#L90>)：超过工作/操作上限返回 413，不截断总额；第 93–98 行保留 unresolved，入账期间将当前 hold 与 period amount 分开，并将未知内部成本设 null/not_recorded。

## 反证、缺门与 unknown

已读 SQL 不是把 charges 与所有 operations 做笛卡尔累加；确认扣费、退款分别在 work 下求和。退款原始扣费字段只是元数据，summary/net 和 UI 不再加一次。能力组不分配整笔钱，跨 posting-day 先投影实际条目。这反驳“仅因多操作或退款原引用就必定重复计费”的猜测，但不证明全库去重。

缺少 schema/约束：未读取 task_runtime_bindings、cloud_runtime_holds、journal raw/source 唯一性、ledger 幂等和并发账务写入约束。sum 本身并不对重复输入行去重；不能凭现有 reduce/SQL 证明全局不重复。没有构造已证实重复行的 legal sequence，故不报确认缺陷；legal candidate=0，partial/unknown 保留。

三笔历史 unknown 真实供应商凭据、审核人和最终账务结清仍 open；本轮未取外部凭据。完整退款/修订/差额/预留/方案变更/权益叠加/媒体团队/生产并发财务矩阵与历史授信对账仍 open。214 时间修复只保留既有上下文，不新增对独立时区 helper 的复验声称。

## 边界和执行记录

已加载 spec-to-code-compliance、audit-context-building、security-review；按本次单 REQ 子委派和静态限制执行，不另扇出。仅 1 份 SRS 加 6 份源码，共 7 个 spec/source 文件；authority 完整 row 读取单独计。一个 locator 正则语法失败，不产生证据；后续已读 ReadScope 正文提供可见证据。已到 cap，不再读取。没有运行 tests/build/DB/API/app/process/network/browser/virtual，没有全树 hash，没有改产品/tests/QA。

原 102/32/89、REQ-061–072 未定、REQ-059 optional、REQ-095 12 accepted 均保持；215 readiness gate 继续由 lead 统一运行。唯一输出是本 Markdown 与同名 JSON。
