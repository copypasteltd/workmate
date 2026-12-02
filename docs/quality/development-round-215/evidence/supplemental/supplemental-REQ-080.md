# REQ-080 supplemental static review — FINAL

结论：**partial，0 个确认新增缺陷；unknown 保留，原完整专业验收开放。** 这不是 whole-pass，也不代表 0 个真实成功任务。达到 7 个实际源码/规格文件上限后停止读取；未运行 tests/build/app/DB/API/process/network/browser/virtualization，未改产品、tests 或 QA。

本报告使用 spec-to-code-compliance、audit-context-building 和 security-review；当前即为 lead 委派的单需求有界审查，不额外派生或运行技能工作流。

## Authority 与需求口径

权威来源 [authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-217/authority-bindings.json>) 中 requirements.find(id===REQ-080)。完整 JSON 文件经 read 收集并 JSON.parse，完整 row 已程序构建嵌入 [supplemental-REQ-080.json](<D:/dev/copypaste/企业agent/analysis/development-217/supplemental-REQ-080.json>) 的 authority_row；owner、current.remaining、current.close_criteria、acceptance 等值未手工重抄，保留解析后的原值。未宣称原文件排版/空白逐字相同。

[SRS:202](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L202>) 要求每个可用角色有完整任务、产物修改、依赖/越权异常，绑定版本、实际交付及费用；首版至少 12 个合格角色且包含开发、设计及指定设计师。authority 允许人工专业签收，不要求专用 qualified API；19 角色/50 Skills、12/12 代表样例、readiness、可创建/可试用数都不自动计入专业合格。

## 已追到的实际链与反证

- [Admin 表单:29](<D:/dev/copypaste/企业agent/workmate/admin/src/role-acceptance.tsx#L29>) 获取当前快照并提交 template/task、expected_task_version、expected_delivery_hash、案例类型和人工决定 → [role-acceptance:44](<D:/dev/copypaste/企业agent/workmate/backend/src/role-acceptance.ts#L44>) 检查独立 Admin publish 权限、幂等、active task、精确 task version、role hash/key/Codex、runtime profile、交付 hash；正常/修订必须 configured_services、execute/succeeded、客户 accepted，修订有父任务或 delivery_revision，boundary 必须实际 failed 且错误码显式匹配。
- [deliverySnapshot:37](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L37>) 锁当前 asset head → [SQL095:38](<D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql#L38>) 冻结 output hash 与有效产物 id/version_id/version/sha256；[SQL095:46](<D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql#L46>) 以当前 snapshot 和全部目标计算 customer review state。[role proof:68](<D:/dev/copypaste/企业agent/workmate/backend/src/role-acceptance.ts#L68>) 存 task/template version、definition hash、runtime/capability ids、skill version/hash、delivery/hash、canonical proof hash 和审计。
- [agent-templates:217](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L217>) 读取 role_acceptance_counts → [SQL163:26](<D:/dev/copypaste/企业agent/workmate/backend/migrations/163-role-acceptance-evidence.sql#L26>) 按模板版本返回 passed/failed、通过的 case_kinds → [agent-templates:295](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L295>) 的 qualification_evidence。[API:30](<D:/dev/copypaste/企业agent/workmate/backend/src/role-acceptance.ts#L30>) 明示 manual_acceptance_required；[Admin:16](<D:/dev/copypaste/企业agent/workmate/admin/src/role-acceptance.tsx#L16>) 明示案例数不等于专业认证，technical success 不替代人工签收。由 unverified 或 available/create 数直接推导漏洞的候选被反证，不计 finding。
- [Admin revoke:26](<D:/dev/copypaste/企业agent/workmate/admin/src/role-acceptance.tsx#L26>) → [backend revoke:78](<D:/dev/copypaste/企业agent/workmate/backend/src/role-acceptance.ts#L78>) 检查完整 ids、publish 权限、幂等、锁行、版本冲突并写撤回人与原因、逐条 audit → [SQL163:14](<D:/dev/copypaste/企业agent/workmate/backend/migrations/163-role-acceptance-evidence.sql#L14>) 禁止改 proof/删除/重改已撤回记录、限制可更新字段 → counts 排除 revoked_at 非空记录。此显式撤回链有静态执行证据。

## 未晋级候选与 unknown

**实际费用冻结：INCONCLUSIVE，非确认缺陷。** 合法序列为 configured-services 正常/修订任务成功、客户接受当前交付、管理员读取快照并记 passed，历史案例数随之增加。所读 proof 对象及 SQL095 delivery snapshot 没有直接冻结 charged_micros 或结算状态。这是本对象里的缺项，不足以证明费用证据整体缺失：[business-quality:84](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L84>) 已独立统计 greatest(charged,accrued)、失败/取消费用、incomplete/uncertain cost；完整单位成本在费用未齐时返回 null。proof 的 task_id 与人工评语可关联外部不可变账目/专业包。未读计费 producer、账目版本或专业签收包，无法排除这些反证；不把“没有本字段”写成 confirmed absent-cost bug。

**客户/能力撤回后的旧计数：INCONCLUSIVE，非确认缺陷。** SQL163 有效数仅依据 evidence.revoked_at，不动态重算 customer review 或 capability ready。它返回历史案例数，并未宣告专业资格；显式证据撤回链存在。没有完整 withdrawal caller→callee→enforcement 与自动失效语义，不得把保留历史 passed 案例说成已证明 stale-qualified。

其余 unknown：runtime profile 中 kernel/model 精确版本内容与实际计费生产链；SQL095/163 是否被后续 migration 重定义及 live schema；至少 12 个不同角色逐一正常/修改/异常真实运行、客户 review、人工专业签收；原 19/50、人工基线/独立盲评/返工/耗时/完整费用/复用及 WorkBuddy 同题范围。以上保持 authority owner 与原关闭条件，不由静态结果关闭，不重分类为新开发 bug。

## 读取边界

实际源码/规格文件共 7 个：

- [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)
- [role-acceptance.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/role-acceptance.ts>)
- [agent-templates.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts>)
- [role-acceptance.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/role-acceptance.tsx>)
- [business-quality.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts>)
- [163-role-acceptance-evidence.sql](<D:/dev/copypaste/企业agent/workmate/backend/migrations/163-role-acceptance-evidence.sql>)
- [095-business-delivery-quality.sql](<D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql>)

只写本 Markdown 和同名 JSON。backend 范围 *163* 搜索出现超时，错误目录 backend/sql 不存在，之后直接读准确 migrations 路径；不把搜索失败当不存在。初次大量工具输出有交付截断，决定性 consumer/SQL/UI 范围已单独读取。未读取其他产品文件或扩大范围。lead 在最终写盘前已收到实际链、合法序列、反证及不可晋级原因。
