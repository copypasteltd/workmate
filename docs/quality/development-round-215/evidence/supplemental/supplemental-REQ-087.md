# REQ-087 · SRS209 · 218轮补充静态核查

结论：**partial；新增可行动候选 0，确认缺陷 0，完整验收增量 0**。7 个实际 spec/source 文件已达上限，立即停止读取并写此 FINAL；只核一条 UI→费用命令→权限/MFA→资金账本链及负向、撤销路径。代码存在、静态检查数与本报告均不等于完整验收。

## 原 authority 绑定

权威来源为 [authority-bindings.json:879](<D:/dev/copypaste/企业agent/analysis/development-218/authority-bindings.json#L879>) 的 REQ-087 完整对象，行 878–1168。复杂 raw row 不手工重建；JSON 以 source + id + 行区间交 lead 精确绑定，未声称复制了完整 raw。以下四项保持原值：

- owner：财务＋供应商＋计费QA
- current.remaining：

```text
取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0
完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵
历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
```

- current.close_criteria：

```json
[
  "三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改",
  "财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验"
]
```

- acceptance：

```json
{
  "original_bounded": {
    "status": "open",
    "scope": "original_requirement",
    "reexecuted_this_round": false,
    "revoked": false
  },
  "full_scope": {
    "status": "open",
    "closed_this_round": false,
    "original_TC095_acceptance_retained": false,
    "scope": "original_full_acceptance_or_conditional_scope_not_signed_off"
  }
}
```

## 规格与实际调用链

[01-srs.md:209](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L209>) 要求权限/限额内充值、限时赠额、授信、扣回和登记退款，以及正数最小单位、明确动作、幂等、账本/原来源追溯，禁止直接改余额。信用上限 0 是清除授信的状态值，不能据此误报零金额充值。

1. main.tsx BillingPage/BillingModal → fees.tsx CanonicalFeeModal
2. POST /v1/admin/billing/accounts/:account/{previews,top-up,gift,debit,credit-limit,refund} → admin-fees.ts registerAdminFees
3. financialAuthority → admin-access.ts requireSensitiveAdmin/requireRecentMfa/permit
4. apply → billing.ts fund/setBillingAccountLimit → ledger/funding_lots/delta wallet update in caller-supplied tx
5. FeeReview → generic approvals decisions caller (unread) → decideFeeOperation (read) → reviewer/original actor current authority + frozen sources → apply

## 静态证据

- E2 · [main.tsx:1890](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1890>)（读取证据至 1973 行）：BillingPage实例化AdminBilling；canonicalFeeAction转入CanonicalFeeModal。
- E3 · [fees.tsx:615](<D:/dev/copypaste/企业agent/workmate/admin/src/fees.tsx#L615>)（读取证据至 740 行）：UI冻结snapshot.command，携Idempotency-Key及X-Admin-Preview-ID提交action路由；预览以expected_version、明确action、amount_micros和原来源构造命令。
- E4 · [admin-fees.ts:31](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts#L31>)（读取证据至 82 行）：HKD整数micros字符串、数据库上界、top_up/gift/debit/refund严格正数，credit_limit允许0；原始交易或付款记录ID按动作明确绑定。
- E5 · [admin-fees.ts:157](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts#L157>)（读取证据至 201 行）：账户FOR NO KEY UPDATE；financialAuthority实际调用目标authority、requireSensitiveAdmin与permit，scope和amount传入callee。
- E6 · [admin-fees.ts:231](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts#L231>)（读取证据至 375 行）：版本、赠额有效期、信用债务/预留、扣回原账户journal→funding lot及可用额检查；daily按actor/action/data_mode累计并拒绝超额。refund在此调用inspectRefund，未读其实现。
- E7 · [admin-fees.ts:507](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts#L507>)（读取证据至 735 行）：预览与提交在db.tx内、lockAdminAccess后重新授权；preview核principal/action/到期/消耗/账户/hash/policy/before；replay包裹提交，operation记录原session/auth_version并根据policy执行或等待审批。
- E8 · [admin-fees.ts:786](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts#L786>)（读取证据至 864 行）：审批callee对reviewer检查admin.approvals.decide及具体费用权限/限额；approve再检查原actor授权、MFA、到期、policy/hash/source快照及每日限额；reject取消。独立reviewer身份比较入口不在本文件。
- E9 · [admin-access.ts:259](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259>)（读取证据至 315 行）：bindings要求active、enrolled、auth_version一致及binding未到期；permit匹配global/tenant/project，显式deny优先，max_amount限制且无allow即拒绝。
- E10 · [admin-access.ts:358](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L358>)（读取证据至 378 行）：requireSensitiveAdmin锁session/principal并调用requireRecentMfa；检查admin audience、原session/id、auth版本、active/enrolled、未撤销、未到期及10分钟MFA。
- E11 · [billing.ts:308](<D:/dev/copypaste/企业agent/workmate/backend/src/billing.ts#L308>)（读取证据至 430 行）：fund锁定账户，扣回来源ledger→funding lot FOR UPDATE，校验来源类型及可用额；INSERT ledger保留source/reference/expiry/idempotency/reason，增减funding_lots并差额更新wallet.balance_micros。
- E12 · [billing.ts:440](<D:/dev/copypaste/企业agent/workmate/backend/src/billing.ts#L440>)（读取证据至 479 行）：信用上限callee检查债务及预留，更新credit_limit并调用billingEvent；billingEvent实现未读。
- E13 · [admin-billing.ts:28](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-billing.ts#L28>)（读取证据至 67 行）：账户DTO从funding_lots合计paid/promotional并区分reserved、credit_limit、debt；读取端registerAdminBilling有requireAdmin入口。
- E14 · [fees.tsx:1008](<D:/dev/copypaste/企业agent/workmate/admin/src/fees.tsx#L1008>)（读取证据至 1055 行）：UI对普通actor显示需另一管理员审批；can_direct_execute允许政策直接执行，向/v1/admin/approvals/:id/decisions提交。UI本身不作为服务端独立审批强制证据。

## 负向与撤销

扣回在 [admin-fees.ts:303](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts#L303>) 校验同账户原 top_up/gift 来源及有效期、剩余与预留；[billing.ts:343](<D:/dev/copypaste/企业agent/workmate/backend/src/billing.ts#L343>) 再锁来源 lot 并拒绝 spent/reserved。不把调用函数名当作来源校验。

[admin-access.ts:259](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259>) 的 bindings/permit 实际查询有效主体、enrollment、auth_version、binding 到期、scope、显式 deny 和单次限额；[admin-access.ts:358](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L358>) 实际检查 admin session、session 撤销/到期、当前 auth_version 与 10 分钟内 MFA。[admin-fees.ts:817](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts#L817>) 审批时重建原 actor 并再次调用这一链，因此旧 session/授权撤销存在可定位静态拒绝门；未执行运行验证。

[admin-fees.ts:635](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts#L635>) 拒绝无预览、过期、已消耗、policy/hash/before 变更；[admin-fees.ts:804](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts#L804>) 审批再检查操作到期、原 actor、policy、冻结来源与每日限额。

“不直接改余额”的有界事实：[billing.ts:383](<D:/dev/copypaste/企业agent/workmate/backend/src/billing.ts#L383>) 先 INSERT ledger，保留 source_id/reference/expiry/idempotency/reason，再增减 funding_lots，最后按 sign×amount 差额更新 wallet。这里的内部差额 UPDATE 是账本交易实现的一部分，不能仅因存在 balance_micros UPDATE 就报违规。该结论仅限已读 fund 路径和调用者同一 tx 参数；DB transaction 实现、trigger/投影及退款 callee 仍未知。

## 未闭合范围

- U1 · ordinary_admin_independent_review：实际decideFeeOperation已核reviewer和原actor的MFA/scope/具体费用权限，但通用decisions入口及身份比较/审批状态/审批请求版本核验未读；UI隐藏自审批不是后端enforcement证据。 由lead在余量允许时读实际approvals decisions caller，确认普通管理员actor≠reviewer，保留最高管理员合法direct policy。
- U2 · refund_callee_and_external_finance：inspectRefund/applyRefund的caller可见，但billing-refunds.ts未读；退款限额、资金预留/实际付款核验、原来源恢复的callee不能由caller文案确认。历史unknown与vendorfinance仍open。
- U3 · durable_idempotency_and_ledger_projection：UI键、后端replay调用、frozen payload、ledger idempotency_key均可见；replay持久化实现、数据库唯一约束/trigger和billingEvent投影未读，不宣称重复/并发全组合已通过。
- U4 · highest_admin_direct_execution_policy：adminApprovalRequired/isHighestAdmin调用点可见，但policy实现未读。用户明确原superadmin可直执行合法，不将这一路径报告为bypass。
- U5 · full_financial_matrix：未运行测试/构建/DB/API/app/process/network/browser/virtual，未取得新供应商真实凭据；原完整财务、并发及生产矩阵保留开放。

没有满足“合法具体操作序列＋exact line＋缺门＋反证已排除”的新候选，不生成 speculative bypass。普通审批独立身份不能由 UI 代证；原 superadmin 合法直接执行政策保持，不报 bypass。

## 执行边界与保留项

实际读取 spec/source 恰为 7 个（详见 JSON budget.files），authority/技能不计；达到文件上限立即输出，未继续扩大财务审计。已加载 spec-to-code-compliance、audit-context-building、security-review；当前为 lead 委派的单 REQ 静态分析，按用户 scope/cap 不另启动技能工作流或子代理。

未修改产品/tests/QA；未运行 tests/build/DB/API/app/process/network/browser/virtual；未全树 hash。唯一写入为本 Markdown 与 [supplemental-REQ-087.json:1](<D:/dev/copypaste/企业agent/analysis/development-218/supplemental-REQ-087.json#L1>)。原 102/32/89、061–072 未定、optional059、REQ095 原 12 accepted 全部保留，215 readiness gate 仍由统一运行处理；历史 unknown 和 vendorfinance 保持 open，不当 0。
