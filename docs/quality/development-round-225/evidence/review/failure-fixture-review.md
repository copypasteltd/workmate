# Development 225：两项已观察失败的 fixture 复核

审查日期：2026-12-03（Asia/Taipei）。仅复核指定两项，不 hunt。只读仓库根 D:/dev/copypaste/企业agent；实际源码位于 workmate 子目录。读取了 6 个不同源码/测试文件，达到文件上限后停止扩展；未执行任何 shell 命令、checks、数据库或 HTTP 请求。仅创建本报告及 JSON。已加载 audit-context-building 与 fp-check；子代理深度和用户限定禁止继续委派、运行 PoC、扩大 callee，因此按有界静态证据记录 unknown，不声称完成完整安全验证。

结论计数针对“本次失败是否证明真实产品 bug”这一具体主张：**TP 0；FP 1；unknown 1**。这不是整套产品正确性或 runtime pass 结论。

## 42：多 variant 容量 429

**产品 bug 判定：unknown；fixture 累积占用解释有支持，但 global text_slots 细节未证实。**

- 精确失败是 fixture 构造期间的 HTTP 200 断言拿到 DESKTOP_CAPACITY_WAIT/429，堆栈停在 workflowFixture；并非已经完成 withdrawal/expired-owner 授权断言后发现绕过。证据：[失败 42](<D:/dev/copypaste/企业agent/analysis/development-225/native-v1-ddccd9c5-9b27-4331-b962-ad3b4724884b/tests.stdout.log#L1110>)，[fixture 堆栈](<D:/dev/copypaste/企业agent/analysis/development-225/native-v1-ddccd9c5-9b27-4331-b962-ad3b4724884b/tests.stdout.log#L1127>)。
- 每个 workflowFixture 创建一个独立 root，再创建同一工作流的 child，并执行 start/recovery/admission；root 被加入 owned 集合。证据：[rootFixture](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-recovered-repair-225.test.ts#L79>)，[workflowFixture](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-recovered-repair-225.test.ts#L94>)。prepared corrective continuation 通过 capacity hook 后把 execution 置为 running/preparing，不能把“尚未 turn-admitted、尚未付费”自动当作“不占执行容量”：[continuation 容量与状态转换](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L168>)。
- 指定 089 migration 明确只定义 **claim_execution_capacity**；其统计范围为同 data_mode 的 running/reconciling、attempt>0 的 tasks，并检查 agent/tenant/user/image/media 限额。它既没有 claim_desktop_capacity 定义，也没有 text_slots 字段。证据：[函数身份](<D:/dev/copypaste/企业agent/workmate/backend/migrations/089-paid-checkpoint-capacity.sql#L3>)，[锁、全局计数与限额](<D:/dev/copypaste/企业agent/workmate/backend/migrations/089-paid-checkpoint-capacity.sql#L28>)。因此不能用该迁移替代 desktop claim 的真实语义，也不能据此断言具体 global text_slots 值、prepared 是否计入、是哪一类上限先耗尽或发生容量泄漏。
- 当前读到的测试已在四个 withdrawal variant 和两个 owner-expiry variant 后分别调用 closeOwnedFixtures；afterEach 另兜底。证据：[逐 variant 清理](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-recovered-repair-225.test.ts#L426>)，[清理实现](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-recovered-repair-225.test.ts#L216>)。清理先停止并 drain heartbeat，通过 cancel/finish 收尾，再使残留 lease 过期并调用 recover。产品 cancel 对 prepared 且已 cancelled/failed 的 execution 写 finished；finish 最终写 finished/reconciling：[prepared cancel 终态](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1176>)，[finish 终态](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1300>)。

反证/决策：容量保护正常拒绝和真实容量泄漏都可能产生同一 429，单凭失败码不能定产品缺陷。按 root 既定方案每个 variant 用真实 cancel/finish/recover 释放、保持容量政策和既有断言，是合理 fixture 修复方向。**本审查没有证明清理实际释放了所有槽位**：desktop claim 的定义、当次 policy/占用行和清理返回值未在本次范围内取得；当前清理调用对部分返回码也不作成功断言。须由 root 的后续实际运行核实，不能通过调大容量掩盖。

## 44：accepted finish 前 accrued=30，而断言 60

**产品最终少计费主张：FP；fixture 对快照刷新时点的依赖成立。最终 receipt 是否已达 60 在本次审查中仍为 unknown。**

- 日志只显示 accrued 前置相等断言 '30' !== '60'，没有最终 finish 返回 charged_micros=30 的证据。当前对应断言位于 acceptedFinishPhase 返回后、quarantine 与公开 finish 之前。证据：[失败 44](<D:/dev/copypaste/企业agent/analysis/development-225/native-v1-ddccd9c5-9b27-4331-b962-ad3b4724884b/tests.stdout.log#L1140>)，[断言阶段](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-recovered-repair-225.test.ts#L502>)。因此该失败尚未执行/验证 source withdrawal 后的最终收费路径。
- 计费真值入口 taskProviderBudgetReceipt 调用 task_ai_budget_receipt(taskId)，从 numerator 做一次累计向上取整；它不读取 tasks.accrued_micros：[累计 receipt 实现](<D:/dev/copypaste/企业agent/workmate/backend/src/provider-budgets.ts#L101>)。
- checkpoint 在已知 idle 后从真实累计 receipt 写 known_charge_micros 和 tasks.accrued_micros；repair continuation/turn-admission 本身不把后续 paid 使用同步写回 accrued。证据：[checkpoint 快照写入](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L143>)，[continuation 检查](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L171>)，[turn admission 检查](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L193>)。心跳对 running task 重新取 receipt 并写 accrued；repair-waiting 也独立刷新：[heartbeat 刷新](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1124>)。严格说 accrued 还会在 cancel/final finish 更新，不能泛称“只有 heartbeat/checkpoint 写入”。
- finish 第一事务只封住 admission、关闭 repair、固化原报告 hash，并置 stopping；关闭 gateway 后第二事务重新取 taskProviderBudgetReceipt，再以 cost.knownChargeMicros 写 accrued、settle 与 charged event：[两阶段 finish](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1207>)，[重算 receipt](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1245>)，[快照和 settlement](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1278>)。最终结算不以旧 accrued=30 为收费真值。
- 数学前提：本 fixture 的每次 completed SSE usage 是 input 10/output 20，配置每百万 token 各 1,000,000 micros，因此每次 30，两次应为 60。证据：[synthetic usage](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-recovered-repair-225.test.ts#L42>)，[显式单价](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-recovered-repair-225.test.ts#L54>)。但是 HTTP 200/paidCalls 计数不是直接的 settled receipt 证明；task_ai_budget_receipt 的 SQL 定义和当次真实 receipt 未在限定读取内取得。
- 当前 acceptedFinishPhase 已在第二次 inference 返回后、手工建立 durable first finish 状态前，通过原用户认证 HTTP /heartbeat 同步刷新 accrued：[显式 heartbeat 刷新](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-recovered-repair-225.test.ts#L253>)。8 秒 interval pump 不保证恰在 paid 完成后与 assertion 前运行；stop 会 await 在途请求，terminal calls 会先停 pump：[pump drain](<D:/dev/copypaste/企业agent/workmate/backend/tests/native-test-heartbeats-224.ts#L8>)，[8 秒 pump 与 terminal 行为](<D:/dev/copypaste/企业agent/workmate/backend/tests/native-test-heartbeats-224.ts#L22>)。显式 await HTTP heartbeat 能保留原 60 断言并消除对此随机刷新时刻的依赖。

反证/决策：**保留原 60 与最终 charged=60 等断言**；不要把已有相等断言改成 30，也不要直接 SQL 写 accrued。应先用真实 HTTP heartbeat 刷新，再保留 snapshot=60。若 root 需要区分“快照未刷新”与“权威累计确有少计”，可在自己的获授权运行中观察同一 task 的真实 receipt/公开收费回执，确认 2 次、knownCharge=60、uncertain=false、violation=false；本审查没有执行这些操作，也没有改测试。当前源码已有的 heartbeat 修补尚未经本审查 runtime 复验。即使快照变成 60，也仍须让既有 source-revoked finish、hash 固定、单 ledger charge、零工作流输出等后续断言真实执行。

## 证据边界

原日志来自 compiled-tests-225-v1，当前源码已出现逐 variant 清理和显式 heartbeat。未读取历史编译文件、diff 或提交，因此不将当前文本直接宣称为日志运行时的完整源码，也不宣称这些 fixture 改动已通过。日志中案例 39 的 30→60 正常 finish 成功仅为同批正向证据，不能替代案例 42/44 的后续重跑：[同批正向案例 39](<D:/dev/copypaste/企业agent/analysis/development-225/native-v1-ddccd9c5-9b27-4331-b962-ad3b4724884b/tests.stdout.log#L1091>)。

技能的安全影响/可利用性门槛在这两个 operational/test-stage 问题上不适用；未发现可据此报告的安全 TP。未检查完整 SQL 定义、容量策略、账务视图、所有 authorize/cancel/recover callee，均为明确范围限制，不据“未读”推断“没有问题”。达到 6 文件上限后停止源码读取；只交付本复核，不扩大搜索、不运行 checks。
