# REQ-007 — 211补充只读局部slice

**结论：0 finding / partial；0 candidate；非完整REQ验收，无absent结论。**

- 独立上下文：r211-req007；起始 2026-12-02 03:34:29 +08:00，收口 2026-12-01T19:39:38.029Z；8分钟内有界停止。
- 已加载 spec-to-code-compliance / audit-context-building / security-review。仅静态读代码和现存断言，没有执行测试、DB/API、服务、浏览器、虚拟化、push或启动进程；没有写产品/测试/脚本/catalog。另agent独占nativePG复验，其结果不纳入本报告。
- 权威原文：[01-srs.md:129](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L129>)；与 [current-scope.json](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) 的 requirements[id=REQ-007] 单条对照，未整dump。
- 保留owner：Runtime/Worker/Desktop＋故障QA；工作区负责人＋产品研究/QA。映射原组：18、30；身份 confirmed_mandatory；original/full acceptance 均保持 open。原102/32/89身份、owner、closecriteria全部不变；本报告不修改任何目录台账或coverage统计。

## 原关闭条件（原样保留）
- 每类native工具稳定持久身份/结果分类；仅确认未执行可修正原项可精确解除，unknown只核对原回执；权限/重启/日志清理不丢项不重复副作用。
- 各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。

## 静态链及局部判断

1. request_input模型工具的caller先锁工具/校验authority及pause边界、解析body，再经replay进入requestPaidInputs。只问阻塞信息、允许自由回答、不把业务回答视为权限/预算，是工具描述的要求；**专业理解质量与实际只问必要字段未验，不把模型质量开放当absent**。
2. 完成计量native turn后建立waiting checkpoint和needs_input，保持原task；checkpoint复核原runtime thread/turn、tokens/accrued、同一reserved hold金额和预算。存在未确定工具/设备结果或计量异常则不作为可续接checkpoint。
3. canonical POST /inputs把tenant/task/body传入replay，要求task version、pending step_key、附件集合一致。直接dependency POST解析answer body后，权限检查和task行锁接入同一resolveInputSelections。GET resources对q/cursor/limit做schema检查；question返回空资源候选不代表问题不存在。
4. 共享callee先验证整批再更新；同version+内容重放不再更新，question note按dependency id ON CONFLICT去重；全ready后更新原task，outbox未派发项去重，不新建任务或hold。Worker在重新claim前复核依赖/authority、queued paid checkpoint并一次consume，设置原resume_thread。
5. 测试文件已有单hold/单charge、同thread、新turn、重复answer、并发worker、批次原子、stale/越权失败等断言。**只读断言，不是本次通过收据，更不是完整收费/恢复验收。**

## 有界proof（共8条；actualfile与testassert合计）

### S1 · actualfile
[01-srs.md:129](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L129>)

- 片段：`自然语言委派：用户输入目标、附件、渠道、预算与交付要求；缺少必要信息时只收集阻塞执行的字段。`
- 支持：原文权威，不是验收证据。

### A1 · actualfile
[task-business-tools.ts:501–519](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L501-L519>)

- 片段：`request_input -> lockTaskTools -> authority.authorize -> assertTaskToolNotPausing -> parseToolArguments(paidInputRequest,args) -> replay(...body...) -> requestPaidInputs`
- 支持：模型工具caller；只询问实际阻塞业务信息、自由回答及答案不授予访问/预算写入工具描述。语义正确性未验。

### A2 · actualfile
[canonical-tasks.ts:605–705](<D:/dev/copypaste/企业agent/workmate/backend/src/canonical-tasks.ts#L605-L705>)

- 片段：`validate("TaskInput",req.body); inputAnswer.parse; authorizedTask(...,"write",true); replay(...,{tenant,task_id:id,...b},...); expected_version; only pending step_key; exact attachment-set match; resolveInputSelections`
- 支持：canonical答案body与tenant/task identity绑定，任务锁、版本、批次附件一致性校验。

### A3 · actualfile
[task-dependencies.ts:291–566](<D:/dev/copypaste/企业agent/workmate/backend/src/task-dependencies.ts#L291-L566>)

- 片段：`SELECT task_dependencies WHERE task_id=$1 FOR UPDATE; version/content equality replay; UPDATE original dependency; note ON CONFLICT DO NOTHING; same task queued + dedup outbox; direct answer parses req.body then authorizedTask(write); GET resources validates q/cursor/limit; questions return items:[]`
- 支持：共享callee/SQL、直接answer入口与资源query边界；先校验整批再更新，待全部ready后原task接续；不创建新task/hold。候选目录的RLS/全部资源可见性不在本结论内。

### A4 · actualfile
[paid-task-inputs.ts:170–325](<D:/dev/copypaste/企业agent/workmate/backend/src/paid-task-inputs.ts#L170-L325>)

- 片段：`checkpoint state/thread/turn/tokens/accrued must match; reservation reserved + amount==budget; uncertain operations or measured violation reject; consume queued once with attempt+1; native completed turn writes waiting + needs_input on same task`
- 支持：付费checkpoint与原hold/已计量成本/原线程绑定、一次consume；不等于完整财务或多worker/崩溃矩阵验收。

### A5 · actualfile
[worker.ts:495–555](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L495-L555>)

- 片段：`projectAccess(write), execution plan and frozen context recheck; checkInputDependencies; queuedPaidContinuation; claimCapacity; consumePaidContinuation; started.resume_thread=continuation.runtime_thread`
- 支持：Worker caller实际接上原付费checkpoint并设置原线程接续；不把函数名当恢复正确性证明。

### A6 · actualfile
[access.ts:99–137](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L99-L137>)

- 片段：`pg_advisory_xact_lock(actor:action:key); digest=hash(canonical(input)); revoked replay rejected; different digest -> IDEMPOTENCY_CONFLICT; otherwise retained response; new effect then INSERT request_replays`
- 支持：被canonical/tool调用的body绑定和同键防重callee已读。

### T1 · testassert
[business-inputs-136-v3.test.ts:193–268](<D:/dev/copypaste/企业agent/workmate/backend/tests/business-inputs-136-v3.test.ts#L193-L268>)

- 片段：`193-210: repeated answer + concurrent worker.run -> attempt=2, charge=300, runtime.calls=2, one reservation, one ledger charge total=-300, two user notes; 211-241: wrong answer kinds/stale/edit reject, mixed invalid batch leaves all pending, same-key replay one note, outsider/viewer reject; 258-268: pinned Codex path asserts same runtime_thread, new runtime_turn, provider request count=4, charged=600, one charge`
- 支持：只确认现存测试断言，未执行；真实模型专业理解并未由fixture脚本断言证明。

## 未验与结论限制

- 测试未运行；不消费或宣称另agent本轮nativePG复验结果
- 专业理解质量、真实业务字段是否必要/是否只问阻塞字段未验；开放不是absent
- 完整REQ-007（所有目标/附件/渠道/预算/交付、全部角色及端）未验
- Web/Desktop/Extension界面caller、真实用户输入/展示和附件交互未验
- provider预算SQL实现、billing.settle内部和全部迁移/RLS约束未重审；仅读checkpoint SQL及测试断言
- 全部工具副作用重放、长期运行、断电/网络分区/多worker/取消竞争矩阵未验
- resource候选列表的全部可见性/分页/保留期/RLS矩阵未验
- query/bodybinding不扩展为全API输入验证审计

没有形成可交另一agent反证的最强合法sequence，因此本次没有candidate handoff，也不虚构“缺失guard”。0 finding仅指上述局部静态slice，不能推广为无漏洞、完整REQ-007通过，不能缩小原owner/关闭条件。

结构化同伴：[supplemental-REQ-007.json](<D:/dev/copypaste/企业agent/analysis/development-211/supplemental-REQ-007.json>)。
