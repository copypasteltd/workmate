# Development 226：lost receipt 候选反证

结论：**1 TP、3 FP、2 unknown**。TP 是 dispatcher 对既有 memberError 的检查发生在下一批 start 之后；它可以把新分配的 review 启动后立刻中止。具体最新失败是否正走此路径，因未读运行快照，仍须与静态结论分开。用户提供 before=2 已通过、resume 15 秒未 succeeded 的观察，本次未运行复现。

## 边界与方法

仅检查指定四份源码，现已达到 4-file source cap，立即停止源码读取。使用 fp-check 的候选反证与 audit-context-building 的前置条件/保证/调用关系方法；用户四文件、四分钟和禁止执行的限制优先于技能的扩展取证及子代理工作流。没有命令、测试、类型检查、DB、API、process、network 或 browser 调用；没有修改产品或测试。

## 候选判定

| 候选 | 判定 | 证据与原因 | 最小正确修复 |
|---|---|---|---|
| C1：普通 settling 没有 repair，被新 teamRecord 校验误拒 | FP | [teamRecord](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2716) 确实校验 teamRepair freeze；[assertTeamRepairRecord](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1343) 不要求 op.repair，1355 明确仅在 if(op.repair) 时检查 repair journal。 | 保留身份/freeze 校验；不伪造 repair。 |
| C2：loader 将保存的 completed settling 降为 unknown | FP | [loader](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L292) repair 恢复分支需要 repair；[通用恢复](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L309) 只匹配 native_running。普通 settling 不满足。 | 保留 durable completed report 和原 finishKey。 |
| C3：lost finish 的 catch 覆盖 completed 报告 | FP | [finish前持久化](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2078) 先变 settling；[catch](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2090) 只为 native_running 或 admitted starting/repair_starting 重写。settling 仅 persist。 | 不改报告恢复逻辑。 |
| C4：旧 memberError 迟于下一批启动才抛出 | **TP（静态控制流）** | [异步错误记录](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2766)、[循环开始](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2775)、[advance](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2788)、[start后查错](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2819)、[finally abort](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2835)。下文列出精确因果链。 | 在每轮开始和关键 await 后、任何新 teamRecord/start 前检查 memberError；至少将当前检查移到启动循环前。保留 finally 清理、原 finishKey 和权限边界。 |
| C5：最新失败是原 sibling 被 finally 中止并 unknown/reconciling | unknown | [finally](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2831) 会 abort 所有实际 active；[execute catch](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2094) 对 accepted native_running 形成 unknown。但 before=2 不能标识被中止者；它可能是新 review 的 starting。 | 先修 C4；若仍失败，由根代理现有 debug 记录各 task 的 phase/report/uncertain/status，区分原 sibling 与新 review。 |
| C6：普通 completed 的 repair preflight 因 sibling reconciling 阻断结算 | unknown | [普通结果路径](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2061) 在候选生成前执行 preflight；[freeze](D:/dev/copypaste/企业agent/workmate/desktop/src/local-team-repair.ts#L63) 拒绝其它 failed/cancelled/reconciling。最新 run 是否满足此条件未观察。 | 若现有 trace 证实，仅将 repair 预检限定于实际 repair 候选；不放宽 freeze，普通结算仍使用原 finishKey。本次不实施。 |

## C4 的有界因果链

1. [fixture finish](D:/dev/copypaste/企业agent/workmate/desktop/tests/local-team-139-v1.test.ts#L75) 先把 task 设为 succeeded，再在第 76 行丢失响应。因此 lost receipt 不等于服务器任务未完成。
2. [execute](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2078) 已保存 completed settling，finish 的失败由 [job catch](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2766) 异步写入 memberError。
3. 700ms 等待后，下一轮开头没有检查该错误，继续 GET/advance。[fixture advance](D:/dev/copypaste/企业agent/workmate/desktop/tests/local-team-139-v1.test.ts#L55) 会把 first/second 标为成功，并在第 61–64 行分配依赖已满足的 review。
4. [dispatcher](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2811) 为 review 创建原始 operation，[第 2819 行](D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2819) 调用 start(review)，第 2820 行才抛此前 memberError。
5. finally abort 所有 active。若 review 尚处 starting、尚未进入 turn，before 仍然严格为 2；该断言并不能排除此多余启动。它可能在取消/start/accepted 后失败路径中变 failed 或 reconciling。具体结果依时序，此处保留 unknown。
6. [fixture advance](D:/dev/copypaste/企业agent/workmate/desktop/tests/local-team-139-v1.test.ts#L56) 遇 failed/cancelled/reconciling 会结束成功推进；[terminal set](D:/dev/copypaste/企业agent/workmate/desktop/src/local-team.ts#L37) 将 failed/cancelled/reconciling 也视为 terminal。因此恢复后可能结束为非 succeeded，等待 succeeded 会超时。

## 最小修复边界

把 dispatcher 观察到 memberError 后的行为改为：**在调度任何新 assignment 前退出**。应在循环开始、GET/advance 返回后及 prepare 中相关 await 恢复处检查，并在 start 循环前做最终检查。启动循环是同步的，因此最后的前置检查阻断已记录错误下的新启动。不要仅依赖此前 wait 之前的检查。

本报告不建议移除 finally 对实际 active runtime 的 abort/interrupt，也不建议重启已接受的 native turn、清空 uncertain、放宽 repair freeze、增大 timeout 或修改原断言。

保持 [原测试](D:/dev/copypaste/企业agent/workmate/desktop/tests/local-team-139-v1.test.ts#L132)：before===2、恢复总 turns===4、四个唯一 start 且总 starts===4；保持 [wait deadline](D:/dev/copypaste/企业agent/workmate/desktop/tests/local-team-139-v1.test.ts#L12) 为 15000ms。

## 未决与覆盖

TP 表示给定既有 memberError 时可达的控制流错误，不表示已经证明它是用户所述最新失败的唯一实际根因。没有读取 DB、日志、API 或第五份源码；未复现测试。源码 cap 已满，停止扩查并交付 Markdown/JSON 两份实物报告。
