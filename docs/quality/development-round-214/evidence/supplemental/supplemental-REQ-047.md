# REQ-047 独立静态规格补充检查（FINAL）

结论：**partial，0 个候选，whole_requirement_accepted: false**。本报告仅核对 REQ-047，未执行 tests/build/DB/API/host/browser/network/Docker/WSL，未更改产品、测试、依赖及旧证据；静态源码结论不能充当 runtime 验收。

## 权威规格与原范围

[01-srs.md:169](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L169>)：商业权益：M1 提供人工开通方案、VIP、席位、额度及可追踪调整，记录主体、生效时间、来源和版本；自动收款与正式订阅扩展另行验收，客户端形态不直接决定媒体额度。

仅绑定 [current-scope.json:15833](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L15833>) 中 requirements 的 REQ-047 整条，嵌套 acceptance/current 保留；不从 priority 或新 SRS 条目重新确认。[03-client-execution-amendment.md:40](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L40>) 的 CLIENT01 优先于旧云端 Desktop：Desktop 客户本机 Agent，Extension 云端 Agent；推理继续公司网关。

实际 owner：**财务＋供应商＋计费QA**。原 102 项／32 组／89 mandatory、未定建议 061–072、optional059 与 REQ095 原十二条件 accepted 保持；本检查不改变任何其它 REQ。自动收款和正式订阅是后续独立验收，本轮不列为 mandatory absent。

## 实际 caller → callee → enforcement

真实 Admin caller 为 [plans.tsx:657](<D:/dev/copypaste/企业agent/workmate/admin/src/plans.tsx#L657>)：固定版本与 reason 创建 publication preview，读取 frozen comparison，确认后带 X-Admin-Preview-ID 和幂等 key POST publications。对应 [admin-plans.ts:583](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-plans.ts#L583>) 复核预览主体、session/auth、hash、有效期、policy 和 before，再 [admin-plans.ts:204](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-plans.ts#L204>) 写版本发布、head 与 audit。UI 明示 publication 不开 VIP、不入余额、不收款（[plans.tsx:159](<D:/dev/copypaste/企业agent/workmate/admin/src/plans.tsx#L159>)）；这是方案发布 caller，不能代替未读的 grant UI。

人工 grant 的实际公共 POST 入口与复用的撤销入口在 [admin-vip.ts:1205](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L1205>)。其 preview/commit → inspect → execute 已定向实读：[admin-vip.ts:218](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L218>) 在主体锁下比较主体 revision、已发布 plan_version、有效时间、来源和 overlap；[admin-vip.ts:1073](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L1073>) 在提交时重新查验授权、预览有效期、hash、session/auth/data mode、policy 及事实快照。严格 schema [vip.ts:13](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L13>) 要求 auto_renew:false、主体、时间、来源、固定方案和 expected_subject_version。

有界合法顺序是：活动授权主体＋已发布方案＋当前主体 revision → manual/reject/明确时间/auto_renew:false preview → 相同内容和当前 preview commit → 不需独立批准时直接 execute，需要时保留 pending_approval → grant/事件写入 → 生效读取 → 原 grant 版本预览撤销 → revoked/事件。[admin-vip.ts:493](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L493>) 写主体、方案、时间、source、actor、operation；[admin-vip.ts:466](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L466>) 写带 before/after/version 的事件和通知 outbox；普通 grant 结果 creates_credit:false、creates_charge:false（[admin-vip.ts:590](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L590>)）。该顺序是源码推导，未发请求、未操作数据库。

[user-entitlements.ts:63](<D:/dev/copypaste/企业agent/workmate/backend/src/user-entitlements.ts#L63>) 的 effective-entitlements GET 实际调用 [vip.ts:122](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L122>) effectiveVip。resolver 只取 entitlement_access 中 state=active 且 starts_at<=now()/ends_at>now() 的记录，输出主体/版本/边界/来源，合并功能与角色并取最大任务限制。[admin-vip.ts:577](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L577>) 的 revoke 写 revoked 并递增版本；resolver 的 expiry 过滤已读。**entitlement_access 视图定义和实际 task/tool/output 执行 gating caller 未读**，因此 grant→projection→expiry/revoke→execution 的最后两处连接仍是 unknown；注释“same live evaluation”不能当作已证明的调用。

拒绝路径：[admin-vip.ts:297](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L297>) 对 reject 策略的重叠 grant 返回 ENTITLEMENT_OVERLAP；[admin-vip.ts:1104](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L1104>) 拒绝过期／用过／hash或session变化的 preview，事实变化报 TARGET_CHANGED。[admin-vip.ts:619](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L619>) 的独立 review reject 写 cancelled 后直接返回，不执行 grant。授权 helper 的内部实现未读，报告不越过该依赖声称完整访问控制成立。

## 额度、席位与客户端边界

[plans.tsx:93](<D:/dev/copypaste/企业agent/workmate/admin/src/plans.tsx#L93>) 区分 seat_limit、并发、存储、included_credit 定义与 credit_policy。[user-entitlements.ts:49](<D:/dev/copypaste/企业agent/workmate/backend/src/user-entitlements.ts#L49>) 的计划列表也将 seats/included_credit 单列。普通 grant 与 publication 已读路径不会把权益定义当余额入账；独立 credit grant／wallet ledger／seat admission 尚未读，故仅 partial。resolver 未以客户端形态分支，但媒体执行 caller 未读，不能由此证明所有媒体额度路径无客户端歧视。

## Read/search 记录与 coverage

加载 spec-to-code-compliance、audit-context-building、security-review；本用户的单 REQ、单报告路径、禁执行和有界读取约束优先，未触发全仓审计工作流。共读 8 个不同实际源码／规格文件，同文件仅定向续读；详细行范围、证据数组与搜索记录见配套 JSON。

| 证据 | 实读文件与范围 | 作用 |
| --- | --- | --- |
| S1 | [01-srs.md:158](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L158>)；158–181 | 商业权益：M1 提供人工开通方案、VIP、席位、额度及可追踪调整，记录主体、生效时间、来源和版本；自动收款与正式订阅扩展另行验收，客户端形态不直接决定媒体额度。 |
| S2 | [current-scope.json:15832](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L15832>)；15832–16122 | Only REQ-047 row selected; current and acceptance nesting preserved verbatim. |
| S3 | [03-client-execution-amendment.md:1](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L1>)；1–98 | CLIENT01 prevails over historical cloud Desktop designs; local Agent and gateway inference are distinct. |
| C1 | [user-entitlements.ts:1](<D:/dev/copypaste/企业agent/workmate/backend/src/user-entitlements.ts#L1>)；1–248 | Authenticated effective-entitlements GET calls effectiveVip for merged or tenant scope and returns subject/as_of/version/plan IDs/expiry; resource and budget authorization remain separate. Notification dispatch is explicitly not the access authority. |
| C2 | [admin-plans.ts:1](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-plans.ts#L1>)；1–290，460–699 | Global plan authority, exact immutable version, frozen publication preview, expiry/session/auth/hash/policy/target checks; publication writes commercial_plan_publications, advances head and records audit; it does not itself grant access or credit a wallet. |
| C3 | [plans.tsx:1](<D:/dev/copypaste/企业agent/workmate/admin/src/plans.tsx#L1>)；1–250，657–791 | Real Admin plan UI shows seat/concurrency/storage/included-credit rules separately; publication caller sends fixed expected_version/reason with preview ID and idempotency key. Publication explicitly does not activate VIP, credit a balance or charge payment. |
| C4 | [admin-vip.ts:1](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L1>)；1–618，619–687，953–1218 | Canonical grant public POST registration→preview/commit→inspect→execute. Subject+data-mode lock, exact subject revision/published plan/time/source/overlap facts, audit and versioned grant events. Revoke sets revoked and increments version; reject cancels pending operation. Normal grant sets creates_credit:false and creates_charge:false. |
| C5 | [vip.ts:1](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L1>)；1–218 | Strict grant schema requires auto_renew:false, subject/time/source/plan version/revision/reason. effectiveVip queries entitlement_access for active records using server now, merges feature/role sets and max task limits, returns version/boundary/provenance. entitlement_access definition and execution callers are not read. |

定向查找记录：current-scope 精确 grep REQ-047 定位 15833；backend/src/*entitle*、admin-finance*、admin-plans*、admin-vip* 得实际 user-entitlements/admin-plans/admin-vip/admin-vip-credit；Admin 精确范围得 plans.tsx/vip.tsx，仅前者实读。最初旧名 entitlements.ts 读取路径不存在，递归 entitlement glob 单次超时；后续有界目录清单有分页截断，均不作 absence 证据。不存在的 backend/test 目录定位未提供任何测试断言；达到 8 文件边界后不再扩图，**existing test 断言未读，未运行，也未以存在测试当通过**。没有根 glob，没有全树 hash。

未读依赖：auth/admin authority、DB事务/RLS/视图、commercial plan schema helper、独立 credit grant、grant UI、真实执行/席位/媒体 gates、approval dispatcher、幂等 helper、existing assertions。读取不足均保留 unknown；未发现可以给出合法反例序列且缺失 enforcement 已证实的 strong candidate，所以候选数为 0。

## 原 owner / remaining / close criteria（原样）

owner: 财务＋供应商＋计费QA

current.status: 已有实现/证据；原完整验收未全部闭合

current.implemented: 预留/费用/VIP已实现；三笔历史unknown不占槽，仍需供应商凭据对账和全组合验收

current.remaining:

```text
取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0
完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵
历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
```

current.close_criteria:

1. 三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改
2. 财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验

external_open_item_ids: B08。原 acceptance.original_bounded.status=open；full_scope.status=open；closed_this_round=false；原 current.runtime_reverified_this_round=false 保留。三笔历史 unknown 不以新代码、假余额或零费用结清。完整原始 scope row 收入 JSON 的 authoritative_requirement，包含 mapping、historical remaining、updates 和 evidence 来源。

本报告只增加静态证据和明确的未读边界；不关闭全商业组合、供应商凭据或财务生产验收。
