# REQ-089 静态补充取证（219）

结论：**partial；强 candidate 0；不作 whole pass，不关闭原完整验收。** 达到 7 个源码／规格文件上限即停止扩展，未运行 tests/build/app/DB/API/process/network/browser/virtual。只写本报告与配套 JSON。

权威已首读：[authority-bindings.json:296](<D:/dev/copypaste/企业agent/analysis/development-219/authority-bindings.json#L296>) 的完整 REQ-089 row（296–586，JSON Pointer /requirements/1）。owner、current.remaining、current.close_criteria、acceptance 均由 lead 从该 authority 整 row 程序精确绑定；本补充报告不手抄或替代其长原文。SRS 对应 [01-srs.md:211](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L211>)。三个指定技能均已加载；本次为单 REQ 有界审查，不另启委派或运行技能脚本。

唯一链路是发布 POST → inspect / publish → grant inspect / execute 的实际版本存储 → effectiveVip → authorizeExecutionPlan / authorizeTaskPlan。此链在 entitlement_access 视图定义处存在未读边界，因此整体只是 partial。

- [admin-plans.ts:583](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-plans.ts#L583>)：发布请求先重检当前权限、预览、策略、版本与目标；inspect 拒绝非 draft、版本不符或不前进（119–158）。draft INSERT 保存 allowances/runtime_body（415–426）；publish 追加发布事实并只推进 commercial_plans.published_version_id（204–239）。没有把函数名中的 immutable 当作数据库保证。
- [commercial-plans.ts:21](<D:/dev/copypaste/企业agent/workmate/backend/src/commercial-plans.ts#L21>)：允许量 schema 明确功能、角色、席位、并发、存储、额度政策；runtimeDefinition 转换运行时功能／角色／并发（85–93）。legacy binding INSERT 保留 grant snapshot 或带 provenance 的升级时 fallback，且已有 binding 不重插（202–207）。未读取 DDL/trigger，不能判定全局不可变性。
- [admin-vip.ts:260](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L260>)：新授予选取 published 版本，曾发布的旧版本仅允许 pinned renewal；实际存储 callee 的 INSERT 把 c.plan_version_id 写入 vip_grants（514–531），不是只看 schema 或 DTO。延期仅改 ends_at；撤销／暂停修改 state、版本和 operation（559–588）。本路径结果明确 creates_credit=false、creates_charge=false（590–599），不能据此认定全部财务维度均已验收。
- [vip.ts:63](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L63>)：vipSelect 联接 v.id=g.plan_version_id；effectiveVip 从 entitlement_access 取 active 且服务端当前时窗内的授予（122–147）。缺 plan_body 拒绝；有授予用其 plan_body，无授予才 fallback starter；能力／角色并集、quota 取最大（148–216）。未读 entitlement_access 定义，不能推断其 body/state 的实际存储映射。
- [plans.ts:72](<D:/dev/copypaste/企业agent/workmate/backend/src/plans.ts#L72>)：authorizeTaskPlan → authorizeExecutionPlan → effectivePlan → effectiveVip。缺 text/image 或角色权益抛 PLAN_CAPABILITY_REQUIRED（129–155）；预算超限抛 PLAN_BUDGET_LIMIT（85–90），并发达限抛 PLAN_TASK_LIMIT（114–125）。其上层产品任务路由／worker 未读，不声称全部真实准入入口覆盖。
- [user-entitlements.ts:63](<D:/dev/copypaste/企业agent/workmate/backend/src/user-entitlements.ts#L63>)：用户有效权益接口调用同一 effectiveVip，投影 plan_version_ids、entitlement_version；requires_resource_authorization/budget_check 只是返回标记，不是独立执行证据。

负向／撤销静态路径：发布预览失效、版本冲突、非 draft、策略／目标变化均会拒绝；准入缺能力／角色、超预算、超并发均有明确拒绝分支。撤销实际写入 revoked（[admin-vip.ts:575](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-vip.ts#L575>)），vipSelect 将其投影为 revoked，effectiveVip 只取 active（[vip.ts:131](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L131>)）；但中间视图未读，不能把撤销传播判为已完全闭合。无有效 grant 后 starter fallback 是明确逻辑，不凭此认定绕过。

没有强 candidate：已读到版本标识落库、按 grant 版本联接、缺历史 body 拒绝、既有 legacy binding 不重新绑定等反证；未读边界不构成“缺门”。没有 exact 合法 seq＋已读缺门＋排除反证的偏离可先报 lead，故 candidate 数为 0。

保留三个 unknown：entitlement_access 的 canonical／legacy 固定版本与撤销映射；数据库防修改约束及所有历史交易快照；生产 caller 全覆盖和席位／存储／余额／促销／信用／预算交集。它们均是未读／未执行，不是 absence。

原 full 财务矩阵、B08 与原验收开放范围继续开放。原102/32/89、061–072未定、059optional、095 12 accepted不变；215 readiness gate 既有54cases／六端20按指令冻结保留，本次不重跑、不修改。

文件覆盖为 SRS 1 份与 backend 源码 6 份（7/7），精确读取区间及结构化证据见 [supplemental-REQ-089.json](<D:/dev/copypaste/企业agent/analysis/development-219/supplemental-REQ-089.json>)。
