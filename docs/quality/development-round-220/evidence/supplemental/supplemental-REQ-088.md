# REQ-088 supplemental — FINAL partial

本轮为有界静态补充审计：**partial，candidate_count=0，不能 wholepass**。7/7 个实际源/规格文件已达上限，立即终止进一步代码阅读并落盘。没有将正向实现链计作 candidate；没有把未读、失败检索或未运行项目记为 absence。

依据 [01-srs.md:210](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L210>)。原 authority 的 REQ-088 整 row（5–295，/requirements/0）已从 [authority-bindings.json:5](<D:/dev/copypaste/企业agent/analysis/development-219/authority-bindings.json#L5>) 的 read 返回程序解析，完整保存于 [supplemental-REQ-088.json](<D:/dev/copypaste/企业agent/analysis/development-219/supplemental-REQ-088.json>) 的 authority_binding.original_row；其 owner、current.remaining、current.close_criteria 与 acceptance 未手抄、未改写，原验收继续 open。供应商真实凭据与完整财务矩阵不因本报告关闭。

## 一条 caller → callee → enforcement 链

1. **实际 caller**：[vip.tsx:660](<D:/dev/copypaste/企业agent/workmate/admin/src/vip.tsx#L660>) 构造主体、固定方案、ISO 生效时段、来源、auto_renew=false 及原因，POST preview 后取冻结 facts；[vip.tsx:899](<D:/dev/copypaste/企业agent/workmate/admin/src/vip.tsx#L899>) 用原 command、preview ID、幂等键 commit。[vip.tsx:70](<D:/dev/copypaste/企业agent/workmate/admin/src/vip.tsx#L70>) 展示来源、授予者及生效时段，[vip.tsx:111](<D:/dev/copypaste/企业agent/workmate/admin/src/vip.tsx#L111>) 展示预览原因与重叠效果。
2. **callee / mutation**：[admin-vip.ts:965](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L965>) preview 与 [admin-vip.ts:1073](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L1073>) commit 共用 [admin-vip.ts:218](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L218>) inspect。它检查 subject lock/version、服务端 now、结束时刻、固定方案与 canonical/legacy overlap；同方案延期必须同版本、同来源、同付款记录（305–322）。commit 再校验预览所有者、session/auth version、模式、命令 hash、有效期/消费状态、当前 policy 与 before（1102–1152），才进入 [admin-vip.ts:493](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L493>) execute。普通授予只写 VIP 变更，结果在 590–599 明确 creates_credit=false、creates_charge=false，原因写入 audit（603–617）；[vip.ts:13](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L13>) schema 要求 auto_renew 字面 false。显式 VIP+gift 组合并非普通授予，本轮未展开其后端。
3. **server enforcement**：[plans.ts:129](<D:/dev/copypaste/企业agent/workmate/backend/src/plans.ts#L129>) authorizeExecutionPlan → effectivePlan（69–70）→ [vip.ts:122](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L122>) effectiveVip；后者以数据库 state='active'、starts_at<=now()、ends_at>now() 选行（129–135），缺有效绑定定义时拒绝（136–141）。调用方根据当前 capability/role_keys 拒绝（146–154）；task budget 门在 84–90。到期检查位于 server，并非仅 UI。

**连接限制**：execute 写 vip_grants，live resolver 读 entitlement_access。该 VIEW/迁移定义未读，跨投影同来源连接为 **unknown**，不能声称已完整闭合；也不能反向声称 VIEW 缺失或错误。

## 负向与撤销证据

- 预览命令/会话/权限版本/模式/有效期等不匹配，在 [admin-vip.ts:1102](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L1102>) 抛 PREVIEW_INVALID；policy 或 before 改变则 POLICY_CHANGED / TARGET_CHANGED（1141–1152），在 execute 前停止。
- 重叠默认 reject 返回 ENTITLEMENT_OVERLAP（296–304），非法同源延期返回 EXTEND_SAME_PLAN_INVALID（305–322）；revoked/replaced grant 进入 terminal（367–372），直接延期须推进截止且无其他重叠（391–418）。
- 撤销在 [admin-vip.ts:575](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L575>) 把 grant.state 置 revoked，递增 version 并记录 revision；[vip.ts:129](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L129>) live reader 排除 non-active/过期/未开始行。写者→VIEW→读者边仍为 unknown。[vip.ts:63](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L63>) 的 DTO effective_state 也在数据库 now() 下判定 revoked/replaced/expired 等状态。
- [access.ts:99](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L99>) replay 对同幂等键不同输入返回冲突；[db.ts:24](<D:/dev/copypaste/企业agent/workmate/backend/src/db.ts#L24>) tx 在错误时 rollback。外部权限 helper 和审批外围未展开，不能因此认证完整 auth/revocation 矩阵。

## Candidate 与反证

无强 candidate。当前看到的反证包括：server schema 固定 auto_renew=false；普通授予不自动产生 credit/charge；预览、提交和审批决定复用 inspect；server current time 有效期过滤；同源延期显式比对 source/payment/version。未读的 VIEW 不能成为缺门证据。页面预览已展示 reason，因此没有把“revision 展示细节未完全阅读”升级为缺陷。没有可同时给出 exact 合法序列、缺失 enforcement 与经检查反证的发现。已向 lead 汇报 candidate_count=0、partial 与这些 unknown。

## 保留边界

- U088-1：entitlement_access 定义、canonical/legacy 时段及 replacement/revoke 投影同源性未核实。
- U088-2：仅看到一条 authorizeExecutionPlan 门；所有 request/claim/tool/output 路径及生产并发矩阵未全覆盖。
- U088-3：被调用的权限 helper、独立审批外围、中间件与数据库约束未展开。
- U088-4：原供应商凭据、历史 unknown 对账与完整财务矩阵依 authority 仍 open，REQ-047 旧片段不能代替本 REQ 的原 close criteria。
- U088-5：未作运行验证、旧授予迁移或完整个人/企业重叠状态组合验收。

实际源/规格文件共 7 个：SRS、admin-vip、vip、管理端 vip、access、db、plans（精确绝对路径及 read/claim ranges 见 [supplemental-REQ-088.json](<D:/dev/copypaste/企业agent/analysis/development-219/supplemental-REQ-088.json>)）。三项指定技能已加载；用户的单 REQ、文件 cap、只写两份输出及禁止执行约束优先于技能的扩大分派/测试建议。仅静态读取；未运行 tests/build/app/DB/API/process/network/browser/virtual；未修改产品、tests、QA；未作全树 hash。初始批读部分显示被截断，结论仅使用后续明确读到的范围，不宣称完整文件审计。

原102/32/89、061–072未定、059 optional、095 12 accepted 均保持；215 readiness gate 的既有54 cases/六端20仅沿用用户提供状态，保持冻结，未重验或改动。
