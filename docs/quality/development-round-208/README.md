# 208 · 原任务精确修正接续与当前测试布局 / Original-task repair and test layout

## 状态 / Status

Backend **0.5.15 / schema168**、Desktop **0.7.21** 为本轮源码候选。只对本页具名范围给出工程证据，**总目标仍 active，full_acceptance=false**；不代表已迁移生产、更新安装包或全部原生设备验证。全部102需求/32组、89确认必需/12未确认建议/1可选，以及REQ095原有界accepted，通过[207剩余范围](<../development-round-207/remaining-work.md>)和[206当前台账](<../development-round-206/verified-audio/current-scope.md>)完整保留。

## 实现

| 编号 | 修项 | 明确边界 |
|---|---|---|
| NATIVE03-A | 首次独立root原任务一次显式修正 | 原生completed与交付gate分离；持久账本仅原任务明确not_performed/repairable/非partial，原reservation/累计费用/原deadline保留，不finish后重开预算 |
| NATIVE03-B | 后端检查点及独立turn准入 | 原凭据先围栏、关闭实际上游和公司调用，费用/inflight/权限/来源/容量重验；同task/attempt，独立one-shot permit，startup原turn key不重置 |
| NATIVE03-C | 本机持久等待和UI | journal2、task-bound schema3，thread/turn/contract/ledger hash和原grant精确匹配；只提交一次原任务修正或结束，禁新预算、附件和权限切换，lostACK/unknown不自动重放 |
| TEST-LAYOUT | 独立分支当前测试入口v18 | 原33音频case全文仅替换一处受控harness import，逐case摘要/断言机器映射，原suite及失败保留；最后真实内核case不skip、不mock |

仅首次独立root任务符合本版续接资格；有parent、team、workflow、GEO、handoff、solution等仍明确拒绝，不以缩小范围宣称NATIVE03全场景完成。旧已结算任务不复活；旧schema2/checkpoint或未协商协议不获得新权限。

English: one explicitly requested corrective turn preserves the original task, reservation, cumulative charges and absolute deadline. Current authority and all original source/budget gates remain mandatory. It is not automatic recovery, a new task/budget, a reset startup allowance or an upgrade of historical settled work. The implemented qualification is first standalone root executions only.

## 实际验证

- 初轮main类型检查暴露SQL字符串和TypeScript窄化错误，集中修后两端类型通过；renderer发现type-only import牵入主进程Node模块，改为browser-only安全DTO后通过。全部失败原文保留。
- 聚焦控制器/协议/SSR及保留回归 **148/148**；当前测试布局与原33case映射 **14/14**；这些是synthetic protocol/真实本机文件与Git测试，不是真实CodexE2E。
- 原生PG三完整文件初轮 **19项18通过1失败**，唯一失败为waiting heartbeat使用cp_app读取control-only accounting view。最小修复仅将已核own/currentfamily/权限/源/hold的心跳事务改control池并绑定tenant+actor，未grant应用角色任何跨租户视图。
- 同scope完整复验 **19/19、0fail/skip/cancel**，原task/hold/累计费用、一次admit、旧凭据拒绝、expiry、取消、结算重试、schema167→168及原startup恢复全部通过。exactPGstop与3个fixture清理confirmed，fsync/full_page_writes/synchronous_commit全on；原19/18/1失败不改写。
- 最终六端类型／源码构建实际 **20步骤通过**，完整Desktop当前54文件 **430/430、0fail/skip/cancel**。本批不重复限定通过数为 **463＝430＋14＋19**；148聚焦、初轮18通过和类型复跑不额外叠加。这里只取本批实测，不沿用207数量。

## 反证与保留问题

R1正常close重复seal改hash、R2 JSONB键序改变refs摘要、R3已接受finish在closed状态不能续结算，均保留修前独立报告及修后对应回归。不删除hash/task/grant约束或降低交付门。独立finalcheck只在已读范围未见新blocker，不是全局安全证明。closed的提前取消revision契约差异记为后续观察。

[M208-MEM-01](<remaining-work.json>)独立反证将“撤权越权泄漏”推翻：项目记忆写要求tenant owner/admin，受限member在replay前403。仍存在同tenant跨项目同key/body响应碰撞的qualified正确性问题，后续修复须兼容旧墓碑，不能直接改namespace后重新创建已删除对象。

## 未完成的验证 / Not completed

- 固定Codex同版本官方产物与公司锁定SHA仍不符，严格fail closed，未执行真实内核case、不更换pin，不把33case映射通过当成音频全套通过。
- browser bridge扩展protocol2.0与CLI1.9不兼容，未建立任何208浏览器会话；本次foreground daemon与synthetic fixture已关闭，不换后端、不擅自升级，不冒画面签收。UI类型/SSR回归不替代实图/真实账户/Electron测试。
- 不覆盖非首次root续接、任意断电自动继续、完整设备/性能/灾备/外部专业矩阵。

[剩余工程与验收边界](<remaining-work.json>) · [证据清单](<evidence/manifest.json>) · [精确限定计数](<evidence/summary.json>) · [组件源码身份](<component-sources.json>)
