# REQ-034 补充只读审计（development-222）

## 结论

- **partial；strong candidate = 0；完整需求覆盖 unknown。** 所选发布 worker 链已有实际 caller→callee→enforcement 与负向/撤权源码证据，正向链不是 candidate。不能把开放验收、未读路径或六文件上限解释为 absence。
- 原始标题与原文已实际读取：[SRS:156](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L156>)。REQ-034 为 P0「外部写入幂等」：调用前落库执行意图，结果未知时查询或交人工处理；不自动重放不确定的发布/预算变更。
- 已完整读取 [authority 原行:11076–11452](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L11076-L11452>)，不是从 summary 猜题；原 owner/current.remaining/close_criteria/acceptance 原样保存在配套 JSON，不改原 authority。

## 单一真实入口链

1. [worker:398–403](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L398-L403>)：实际 maintenance caller 在非 stopping 且无 publicationRun 时调用 advancePublications。
2. [publication-worker:97–128](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-worker.ts#L97-L128>) → [nextPublicationStep:35–49](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-plan.ts#L35-L49>)：读取既有 effects，规划下一步；写入 prepared intent、request digest 与加密命令。
3. [publication-worker:159–190](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-worker.ts#L159-L190>)：最终 admission 再核当前权限与冻结 identity，核对 prepared 原命令及 digest，写 dispatched，然后在 awaited db.tx 返回后调用 executePublicationWrite。
4. [executePublicationWrite:184–193](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-provider.ts#L184-L193>) → [publicationJSON:55–103](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-provider.ts#L55-L103>)：单次 POST/单次 fetch；传输、残缺响应及不明确失败为 unknown，无本地重试循环。

这里能确认调用顺序与源码中的意图/dispatch 写入；Database.tx 的 commit 实现与 DB 约束未在六文件配额内独立读取，**不声称实测持久化或崩溃安全**。

## 正向、负向与撤权

|检查点|实际源码证据|界限|
|---|---|---|
|预览绑定与建操作|[service:151–183](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-service.ts#L151-L183>)：精确 preview/hash/actor/task 绑定，未解决重复操作阻断，落库 awaiting_confirmation|不是此轮客户发布验收|
|原作者确认|[service:185–208](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-service.ts#L185-L208>)：非原作者拒绝，检查 state/version/hash/expiry，previous unknown 需明确承认|不扩成全业务确认审计|
|未知不重放|[planner:43–49](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-plan.ts#L43-L49>)：存在 dispatched/unknown 即返回 unknown|正向防护，不是缺陷|
|中断恢复|[worker:39–60](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-worker.ts#L39-L60>)：失租 dispatched→unknown；claim 状态集合不含 unknown|非真实崩溃/断电实验|
|写后提交失败|[worker:204–209](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-worker.ts#L204-L209>)：networkWriteDispatched 后不以第二次 write 替代|outbox 实现未读|
|撤权/失效阻断|[authority:58–92](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-authority.ts#L58-L92>)：connection、secret、credential expiry、enabled、冻结 auth/policy 版本变更拒绝；[worker:159–169](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-worker.ts#L159-L169>) 最终 admission 再调用|撤销 mutation 与竞态实机矩阵未验|
|取消负向|[service:210–224](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-service.ts#L210-L224>)：已 dispatched/applied/unknown 发布不能冒充取消；尚未发送时撤销媒体 grants|不声称取消能撤回已发内容|

## 未知和不外推

- 未读 receipt outbox、reconciliation/manual resolution、HTTP route 注册、撤销写入逻辑、DB transaction helper/DDL；均 **unknown，不是 absence**。
- 只选 publication worker 单入口；预算变更及其他连接器/工作流未扩大审计。不能用发布链证据泛化所有外部写入。
- 原 remaining 中的正式 publication app/权限 targets 客户授权、真实预览/审批/发布/媒体/回执、unknown 原结果对账、撤权与异常恢复、专业/生产和跨机恢复矩阵继续开放。

## 范围与不变量

实际源码文件 **6/6**：[publication-service](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-service.ts>)、[publication-worker](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-worker.ts>)、[publication-plan](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-plan.ts>)、[publication-authority](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-authority.ts>)、[worker](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts>)、[publication-provider](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-provider.ts>)；其中 worker 只读365–429，provider 只读1–220。另读中央 SRS 与 authority 完整 REQ-034 行两份文档。开始时间 2026-12-02 21:48:49+08:00；完成即停止，无需耗满六分钟。

原 owner 为「Meta发布管理员＋客户；工作流负责人＋客户系统管理员」；原 bounded/full acceptance 均 open、此轮不重执行、不关闭/撤销任何原接受。102/32/89、061–072未定、059optional、095的12 accepted 不变。220 native privacy 执行冻结保留。此报告仅为 REQ-034 的 bounded source 增补，global coverage 不重算。

未运行 tests/build/app/DB/API/process/network/browser/virtual；未修改产品/tests/QA，未全树 hash。写入仅为本报告及 [配套JSON](<D:/dev/copypaste/企业agent/analysis/development-222/supplemental-REQ-034.json>)。
