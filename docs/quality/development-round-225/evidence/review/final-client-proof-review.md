# 225 client proof review — FINAL

结论：**INCOMPLETE / unknown**。TP 0、FP 0、unknown 4；本轮没有成功读取任何产品或测试源码，不能判断新的恢复检查是否正确，也不能宣称测试通过。

## 边界与实际覆盖

- 根目录：D:/dev/copypaste/企业agent，已由工作目录工具确认。
- 已加载 security-review、fp-check；按限定静态复核应用，缺证不强制判 FP。
- 限额：最多 4 source files / 240 秒；成功读入 **0/4**，尝试 3 个不同源码路径；测试文件未读，未达到 4-file cap。
- 起始参考：2026-12-03T07:51:42+08:00；报告准备：2026-12-02T23:55:17.938Z；参考耗时 **216 秒**（墙钟估算，非精确工具计时）。停止时接近4分钟上限；按 lead 指令停止。
- 收到 lead 停读指令后停止新增源码读取、glob 和重跑，只写授权双报告。

## 获取证据的限制

1. 指定 repair 路径的相对 read 明确返回 not found，解析绝对路径为 D:/dev/copypaste/企业agent/desktop/src/local-workflow-repair.ts。对 repair、agent、startup 的初次绝对路径读取均失败（ToolCallError）；不能将未展示具体消息的两项归因成源码不存在。
2. 一次递归 glob 和两次限定层级 glob 均出现 30 秒超时；一次 OPS 限定路径查询返回 TIMEOUT / effectState=none。没有取得匹配源码内容。
3. 源码 freeze、246 client tests 真实 pass 为委托方提供的上下文；本轮没有执行或读取测试结果，**未独立验证 pass**。

## 仅处理已指定候选

| ID | 具体候选 | 判定 | 反证状态 |
|---|---|---|---|
| 225-C1 | startup 的 fencing B 修正后被 C 覆盖，导致合法恢复误拒 | **unknown** | 未成功读入 local-startup.ts，无法证明 B/C 赋值顺序、覆盖条件或最终传入断言的值。 |
| 225-C2 | 断言要求 launchAttempt=2，但真实 coordinator 未写入 2，导致误拒 | **unknown** | 未成功读入 local-agent.ts/local-startup.ts，未验证 producer 到 assertion 的完整赋值链；不能从数字约束推定 producer 不兼容。 |
| 225-C3 | recovery body.stage 与 initialize/threadstart/resume 枚举不兼容 | **unknown** | 未成功读入恢复请求 body producer 和新断言，未证明可到达的 stage 值。 |
| 225-C4 | 旧 caller 将 sourceStartupAttempt=1 与 startup 一同传入，新的恢复检查误拒 | **unknown** | 未成功读入 caller 与断言，无法确认旧 caller 的参数形态、兼容分支和可达性。 |

请求 key/body、turnKey、原 source B、contract、deadline 的检查也均为 **unknown**：断言实现与调用链未成功读入。不能因存在候选就认定漏洞，也不能因没有取得反例就判 FP。

## 验证与写入声明

未执行 runtime、tests、shell commands、DB、browser、network；未读旧 SQL；未改产品或测试。fp-check 所需调用链可达性、具体输入、正负反例与门审查均缺少源码依据，本轮无法完成。没有形成任何可上报的安全漏洞 TP 或排除性 FP。

只写本 Markdown 和同名 JSON。结论仅代表证据获取受阻，不能作为该集成通过认证。

## 最终路径更正与截止

lead 在双报告初次写成后补充了实际源码根 D:/dev/copypaste/企业agent/workmate/desktop/。此前把 desktop 直接拼到企业agent根造成路径偏差。预算已耗，未再读取源码或 glob：实际正确路径读取覆盖仍为 0/4；最后允许的 repair/startup 两文件窗口也为 0/2。不得把路径更正、246 client pass 或85 native来源算成本轮静态证据。

最终报告更新时间 2026-12-02T23:55:42.443Z，参考累计 240 秒；未续读，立即结束。
