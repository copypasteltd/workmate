# REQ-011 — 211轮补充只读核查

## 结论

**0 finding / 0 new candidate；partial 静态局部覆盖，不是完整 REQ-011 验收。**

已加载 spec-to-code-compliance、audit-context-building、security-review；单REQ独立上下文。未执行测试、DB/API/服务/浏览器/虚拟化/push，未启动进程，未触碰catalog及冻结后端；仅写本补充md/json。时限内收口：起始 2026-12-02 03:34:29 +08:00，完成 2026-12-01T19:40:06.968Z。

## 权威与身份保持

- 原文：[01-srs.md:133](<../../workmate/main/docs/requirements/01-srs.md#L133>)「可追踪执行：任务关联工具调用、执行身份、输入版本、产物与费用；日志脱敏，用户能够查明失败步骤。」。
- 对照：[current-scope.json](<../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) 的 requirements[id=REQ-011]；仅FS读取、JSON.parse并挑此id，不dump整份40k行。原组18/32，owner「Runtime/Worker/Desktop＋故障QA；SRE＋支持运营」，原bounded/full均open，保持不变。
- 原102/32/89身份、owner、closecriteria不改。REQ095原十二条件accepted原样保留，不扩展、不重判。原记录的native、监控、SLA等开放验收不是本轮新代码缺失。

## 实际caller → callee/SQL

1. TaskWorkbench真实读取workspace、调用useTaskEvents，并将outcome摘要送诊断UI，usage展示预算、已结算、已记用量与tokens（P01）。
2. workspace路由requireUser，private/no-store，调用deliveryTaskAccess与deliverySnapshot；按固定产物version join，再显式投影task费用/tokens/outcome（P02）。
3. deliveryTaskAccess检验tenant/task/project/source；snapshot调用business_delivery_snapshot SQL函数，其函数体未纳入本slice（P03）。
4. publicToolOutcomeSummary按tenant/task读unresolved outcome，只返回工具名、opaque refs、code/category，上限64并保留总数和event水位，不读args/result/provider prose（P04）。
5. canonicalEvent对runtime.tool.*做受限白名单projection；web诊断reference只取合法16hex失败/调用引用，不将任意payload变成支持引用（P05–P06）。
6. 既存断言分别覆盖canonical任意私有body排除，以及逐调用义务、pruning后保留、跨tenant拒绝和失败时保留partial产物/用量（P07–P08）。**只读断言存在，不声称本次通过。**

## Proof（8项，封顶）

### P01 · actualfile

[task-workbench.tsx:24–52](<../../workmate/web/src/task-workbench.tsx#L24-L52>)

真实UI调用workspace与activity，并使用摘要以及charged/accrued/budget/tokens。

```text
const result=useData(w.base+"/tasks/"+taskId+"/workspace",refresh+revision,5000,"",{retainOnRefresh:true}); ownedActivity=useTaskEvents(...); TaskToolFeedback(...summary={task?.tool_outcomes}); usage shows budget_micros, charged_micros, accrued_micros, input_tokens/output_tokens.
```

### P02 · actualfile

[task-workspace.ts:14–27](<../../workmate/backend/src/task-workspace.ts#L14-L27>)

实际授权工作区入口no-store；按产物版本join；费用、tokens及outcome显式字段投影。

```text
app.get(base,{preHandler:requireUser(db)},...); reply.header("Cache-Control","private, no-store"); task=await deliveryTaskAccess(...); SELECT a.id,a.name,v.id AS version_id,v.version,v.mime_type,v.bytes,v.sha256 ...; tool_outcomes:await publicToolOutcomeSummary(tx,p.tenant,p.task).
```

### P03 · actualfile

[business-quality.ts:28–44](<../../workmate/backend/src/business-quality.ts#L28-L44>)

workspace实际callee对租户、任务、project和source执行校验；deliverySnapshot调用DB函数。

```text
await tenantAccess(tx,p,tenant); SELECT * FROM tasks WHERE tenant_id=$1 AND id=$2 FOR UPDATE; projectAccess(...,"read"); assertReportSources(tx,t,false); assertTaskContentSources(tx,t); SELECT business_delivery_snapshot($1) AS snapshot; export { taskAccess as deliveryTaskAccess, snapshot as deliverySnapshot };
```

### P04 · actualfile

[tool-outcome-ledger.ts:120–128](<../../workmate/backend/src/tool-outcome-ledger.ts#L120-L128>)

用户outcome摘要只选择工具、failure_ref、call_ref、code、category；不选择arguments/result/provider prose；上限64并保留总数及水位。

```text
SELECT tool,failure_ref,call_ref,code,category,created_at FROM task_tool_outcomes WHERE tenant_id=$1 AND task_id=$2 AND resolved_by IS NULL; jsonb_agg(to_jsonb(p)-'created_at') ... LIMIT 64; max(id)::text FROM task_events WHERE tenant_id=$1 AND task_id=$2.
```

### P05 · actualfile

[task-events.ts:83–93](<../../workmate/backend/src/task-events.ts#L83-L93>)

canonical runtime.tool.*仅白名单tool/call_ref/code/category/outcome_version/failure_ref/repair_of，不透传任意事件body。

```text
payload={}; tool matches ^[a-z][a-z0-9_]{0,63}$; call_ref/failure_ref/repair_of match ^[a-f0-9]{16}$; code matches ^[A-Z][A-Z0-9_]{2,79}$; category uses validation/source/permission/execution.
```

### P06 · actualfile

[task-tool-state.ts:23–32](<../../workmate/web/src/task-tool-state.ts#L23-L32>)

用户诊断支持引用只取16hex失败/调用reference；不展示任意body为reference；摘要也限定工具名和failure_ref。

```text
safeFailure: {tool:String(body.tool),category:enum-or-execution,code:bounded-uppercase-or-TOOL_EXECUTION_FAILED,reference:validRef(body.failure_ref)?body.failure_ref:validRef(body.call_ref)?body.call_ref:""}; summary.items.slice(0,64) checks tool and failure_ref.
```

### P07 · testassert

[runtime-tool-feedback-204-v1.test.ts:44–47](<../../workmate/backend/tests/runtime-tool-feedback-204-v1.test.ts#L44-L47>)

存在canonical投影排除private body的精确断言。

```text
canonicalEvent({kind:"runtime.tool.failed",seq:7,...body:{tool:"chart_render",call_ref:"a".repeat(16),code:"TOOL_INPUT_INVALID",category:"validation",guidance:"private prose",arguments:{secret:"never"}}}); assert.deepEqual(value.payload,{tool:"chart_render",call_ref:"a".repeat(16),code:"TOOL_INPUT_INVALID",category:"validation"});
```

### P08 · testassert

[tool-outcome-persistence-205-v2.test.ts:42–47](<../../workmate/backend/tests/tool-outcome-persistence-205-v2.test.ts#L42-L47>)

存在逐调用纠正、pruning后摘要、不暴露arguments_sha256、跨tenant拒绝及失败仍保留partial产物/tokens/budget断言；不等同此次执行通过。

```text
independent failures remain two until exact repair_of; pruning retains pending & summary.total=1 and !summary.includes("arguments_sha256"); other-tenant pending=[] and task GET denied 403/404; worker status="failed", error_code="TOOL_DELIVERY_INCOMPLETE", input_tokens=100, output_tokens=50, budget_micros=1000000 and asset_versions count=1.
```

## 范围限制 / 未查

- 工作区与outcome摘要有字段边界及private/no-store；本slice不是所有日志writer、tool receipt/cache或所有支线的保密证明。
- SSE canonicalEvent与native JSON历史events不是同一projection；已只读看到差异，但未建立合法输入至secret泄露的完整sequence，故不是finding、不是absence。
- 已读useData同scope刷新/失败清理逻辑与task-tool-reuse入口，但未形成跨身份缓存、所有复用caller和所有结果类型的完整审查，不作cache全安全结论。

- 未查：native shell/file/browser/program统一协议及Windows真实执行
- 未查：执行身份与输入版本在全部业务的写入、RLS/trigger/迁移全链
- 未查：business_delivery_snapshot SQL函数体及task_tool_outcomes所有trigger约束
- 未查：所有task_events写入点、原生轮询payload全清单、服务日志输出和全量cache复用
- 未查：费用未知/取消/多worker/崩溃网络分区对账全矩阵
- 未查：客服限时支持会话REQ095原12条件重验
- 未查：生产监控告警触达、值班升级、SLA长期观察

未得到可移交反证的合法secret泄露sequence；不宣称漏洞、absence或全安全。此结论仅覆盖以上8项proof关联slice；不重写原验收、覆盖身份或closecriteria。完整机器记录见[本补充JSON](<supplemental-REQ-011.json>)。
