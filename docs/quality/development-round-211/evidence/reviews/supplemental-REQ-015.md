# REQ-015 supplemental bounded slice — 211

**0 confirmed / 0 candidate；partial / unknown。非全审、非完整REQ验收。**

## 原文与身份（仅自己ID）
[01-srs.md:137-137](<../../workmate/main/docs/requirements/01-srs.md#L137-L137>)：生图与限定编辑：通过内部媒体能力交付真实图片，支持选定编辑类型、参考素材及失败重试；只有提示词不算完成。

[current-scope.json](<../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) selector: requirements.find(r=>r.id==="REQ-015")

Owner: 设计业务负责人＋客户；原bounded/full acceptance均open。

Remaining原样：
按真实客户brief完成成套设计、品牌一致性、至少一次真实修改及可恢复源工程的客户签收。
明确‘全部生产格式/全部专业输入’的承诺清单后进行跨机器恢复、字体、Office编辑器与导出质量验收；不能从宽泛remaining倒推出某一格式必然缺实现。

Close criteria原样：
真实configured_services任务绑定固定角色/Skills/runtime及不可变交付hash；客户接受成套文件与修改，工程在约定目标机器可恢复重导出，按角色验收记录签收。

原102/32/89及REQ095 accepted保持不变，本上下文不审其他REQ，不更新catalog/身份。

## 最多8条实际proof（断言只读未执行）

### P1 [01-srs.md:137-137](<../../workmate/main/docs/requirements/01-srs.md#L137-L137>)
生图与限定编辑：通过内部媒体能力交付真实图片，支持选定编辑类型、参考素材及失败重试；只有提示词不算完成。

### P2 [current-scope.json](<../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>)
owner=设计业务负责人＋客户; original bounded/full open; professional brief/brand/revision/recoverable source/client acceptance remain open

### P3 [task-business-tools.ts:2057-2163](<../../workmate/backend/src/task-business-tools.ts#L2057-L2163>)
Reject unapproved workflow version/hash; authorized tenant/project/private scope; task_asset_version_sources_available; matching byte length/hash; recordTaskContentRead exact source.version/source.sha256.

### P4 [task-business-tools.ts:2169-2264](<../../workmate/backend/src/task-business-tools.ts#L2169-L2264>)
Input hash includes source version/hash; same task/call lookup; changed input conflict; succeeded output must remain active/unexpired; accepted/reconciling not automatically replayed.

### P5 [task-business-tools.ts:2267-2384](<../../workmate/backend/src/task-business-tools.ts#L2267-L2384>)
internalAIRequest images.edit/images.generate, operationId op.id, frozen capabilityVersionId/fencing; exactly one bounded canonical base64 PNG; normalizeGeneratedImagePNG; saveAsset records operation_id/capability_version_id and yields version; only then tool_operations succeeded,result=a.

### P6 [task-content-sources.ts:7-30](<../../workmate/backend/src/task-content-sources.ts#L7-L30>)
lock_task_content_sources(task.id) false -> TASK_SOURCE_REVOKED; lock conflict -> TASK_SOURCE_BUSY. Worker authority read separately calls this before inference and save.

### P7 [workflow-file-access-147-v2.test.ts:93-120](<../../workmate/backend/tests/workflow-file-access-147-v2.test.ts#L93-L120>)
Unapproved newer version, wrong hash, unrelated reference rejected before dispatch; exactly one multipart sends original bytes not latest; source_reads records only approved version. Simulated assertions READ ONLY, not executed.

### P8 [desktop-executions.test.ts:405-453](<../../workmate/backend/tests/desktop-executions.test.ts#L405-L453>)
Same call returns same asset/no additional imageCalls; exact version bytes assertion; edit new private output; cross-session source rejected without provider call; unknown image fences further calls and finish remains reconciling. Assertions READ ONLY, not executed.

## Caller/callee与受约束可达序列
1. Authorized designer with fixed image capability -> TaskBusinessTools.imageTool.
2. Edit selects approved exact source version/hash, consumes matching bytes and records source.
3. Same-call/input reuses succeeded operation; accepted unknown cannot auto-replay.
4. Internal media request uses op.id and frozen capability; validates returned real PNG bytes -> immutable asset/version -> operation succeeded.

辅助读取（context，不增加proof claim）：
- [worker.ts:1131-1257](<../../workmate/backend/src/worker.ts#L1131-L1257>) caller authority checks current task, content, capability, project, role, skills, dependencies, lease/fencing
- [generated-image-normalization.ts:1-39](<../../workmate/backend/src/generated-image-normalization.ts#L1-L39>) callee decodes bounded complete PNG, permits square 1024..2048, normalizes to1024; malformed throws
- [capability-bindings.test.ts:836-889](<../../workmate/backend/tests/capability-bindings.test.ts#L836-L889>) malformed/noncanonical/wrong-size/multiple response assertions: reconciling, one call, zero assets; not executed
- [worker.ts:995-1084](<../../workmate/backend/src/worker.ts#L995-L1084>) final task completion reads unresolved attempted delivery tool outcomes; not proof that never-attempted image operation is mandatory

## Unknown / 不外推
- CompanyImagePipeline symbol not located by narrow grep in backend/src, web/src, desktop/src or desktop/renderer/src; NOT absence claim.
- Selected edit-type UI, user failed-before-dispatch retry, exact result-selector operation/version binding not fully traced.
- Prompt-only without any image operation: tool-level PNG gate established, but full task-level mandatory image-call/success sequence unknown.
- lock_task_content_sources SQL body/concurrency and revocation races not fully reverified.
- No real configured provider or professional client brief/brand/revision/portable-source acceptance; external scope remains open.

## 收口
未建立满足spec/caller/callee/受约束可达序列的合法divergence候选；不硬造finding、不以专业/配置/外部open作为absent。Tool层“真实PNG→asset/version→succeeded”有静态支持，不上升为所有入口或完整REQ通过。没有候选故没有发独立refute；最终将零候选和未知边界交lead。

本次无tests/DB/API/provider/services/browser/虚拟化/push，未起第二nativePG。产品、测试、scripts、catalog与既有005/007/011/014报告均未修改。唯一输出本REQ的md/json。
