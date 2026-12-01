# NATIVE03 原 task 精确修正：最小续接设计（207 后续批次）

## 0. 结论与边界

- **建议 A**：native turn 明确完成且只剩原 task 的 failed/not_performed/repairable/!partial 项时，原 task **不调用 finish、不 settle、不清 operation**，改为 repair_pending / tasks.needs_input，用户显式“提交修正（原任务）”。继续原 task、原 reservation、原预算余额与原 deadline；只是新 native turn，不重放旧 turn。
- **B 只作受控备选**：后端签发最多一次 continuation permit；仍须在 finish/settle **之前**建立并保存同一 hold。若所谓 B 指已经 finished/settled 的旧 task 再开始付费，则 **拒绝此变体**；现有信息不足以安全复活，且违背本轮边界。A 与合法 B 都需新增后端 turn 边界协议，不能声称只是复用 resume。
- 207 其它六项修复批次保持冻结。本文件是静态设计、不是实现/验收/运行通过；目标仍 active。没有修改源码、运行测试/构建/服务/API/浏览器/虚拟化或推送。仅写本文件和[机器设计](<native-continuation-plan.json>)。
- 加载 security-review、spec-to-code-compliance。后者标准完整多代理核验受本次子代理深度和单缺口设计范围限制，未执行；此处只记录可回溯单链设计，不宣称完整 spec 合规。

## 1. 现状证据与接口可复用性

| 事实 | 读取位置 | 设计含义 |
|---|---|---|
| 已独立确认 NATIVE03 原因链 | [反证](<native-receipt-refutation.md#L40-L55>) | 不是删除 taskId 校验的问题 |
| send 新 createKey；retry 仅 accepting/starting/settling | [controller](<../../workmate/desktop/src/local-agent.ts#L832-L892>) | sendCorrection 应独立动作；普通 send 不能隐式续旧任务 |
| result 后 close，report、settling、finish | [turn 边界](<../../workmate/desktop/src/local-agent.ts#L1766-L1788>)、[finish 清 operation](<../../workmate/desktop/src/local-agent.ts#L1375-L1444>) | 在 settling 前分支，报告第一 turn 不可当最终 client_report |
| canRepair 要求同 session/task/grant/revision/mode，gate 含全 session 旧 fail | [ledger](<../../workmate/desktop/src/native-tool-outcomes.ts#L127-L146>) | 原判定保持，repairOf 精确关系保持 |
| runtime 将 native completed + gate failed 合并成 failed；ready 仍落盘 | [local-codex](<../../workmate/desktop/src/local-codex.ts#L870-L900>) | 必须分离 nativeTurnStatus 与 delivery gate，不能仅看 result.status=failed |
| checkpoint schema2 仅 ready/running/uncertain/revoked，缺 task/turn/contract 身份 | [结构](<../../workmate/desktop/src/local-codex.ts#L66-L87>)、[binding/恢复](<../../workmate/desktop/src/local-codex.ts#L303-L334>) | ready 本身不是原任务有权续接证明 |
| thread/resume 可恢复 clean thread，turn() 支持 ready 上新 turn | [resume](<../../workmate/desktop/src/local-codex.ts#L418-L419>)、[turn](<../../workmate/desktop/src/local-codex.ts#L905-L935>) | 可复用 provider resume 机制；不是重跑旧 provider turn |
| startup coordinator launchAttempt、turnKey 只消费一次 | [local-startup](<../../workmate/desktop/src/local-startup.ts#L129-L203>) | 不能把 launchAttempt 清空或伪装 startup-recovery |
| backend startup-recovery 只准未 turn admission、零调用证明 | [SQL133 proof](<../../workmate/backend/migrations/133-desktop-startup-recovery.sql#L48-L76>)、[route](<../../workmate/backend/src/desktop-startup-recovery.ts#L79-L154>) | 已经付费 first turn 不满足 startup repair |
| turn-admission preparing→turn_admitted 一次，immutable turnKey | [route](<../../workmate/backend/src/desktop-startup-recovery.ts#L163-L181>)、[SQL133](<../../workmate/backend/migrations/133-desktop-startup-recovery.sql#L98-L122>) | 新 continuation 表/route，不复位旧 startup_state，不借第二 startup_attempt |
| finish fence upstream 后 settle 原 hold、finished | [backend](<../../workmate/backend/src/desktop-executions.ts#L1154-L1230>) | 不能调用 finish 后再尝试原任务 continuation |
| 活跃 authorize 要 running、lease 与 credential 未过期、reserved | [backend](<../../workmate/backend/src/desktop-executions.ts#L368-L388>) | needs_input 不是现成可执行状态，要明确等待与恢复分支 |
| 云 paid input 需要 measured checkpoint+原 hold；consume 要 attempt+1 | [paid guard](<../../workmate/backend/src/paid-task-inputs.ts#L175-L242>)、[complete](<../../workmate/backend/src/paid-task-inputs.ts#L245-L306>) | 可借校验逻辑，不可直接调用云排队路径 |
| 泛 task resume 显式拒 desktop；输入完成会进云 outbox | [task-control](<../../workmate/backend/src/task-control.ts#L110-L151>)、[dependencies](<../../workmate/backend/src/task-dependencies.ts#L397-L415>) | 不接 generic resume/inputs-ready，避免错派 cloud worker |
| 原 role/model/skills/tools/source contract hash 已冻结 | [contract](<../../workmate/backend/src/desktop-executions.ts#L580-L619>) | correction 只追加用户修正，不替换原 prompt/role/source |

补充检索：backend 未找到名为 currentTaskTurn 的函数；实际读取到 [runtime currentTurn 的 turn/completed 分支](<../../workmate/backend/src/runtime.ts#L562-L565>)和上述 paid checkpoints。不能把云 runtime 的线程当前 turn 判定，当 desktop controller 已存在的原 task 续接口。backend paid checkpoint 也是 native thread/turn 精确相等，而非任何 failed status 都能 needs_input。

## 2. 资格谓词（两案共有，默认拒绝）

主进程冻结一次 candidate，服务端在锁内复核费用与权限；renderer/model 文本不是授权源。

1. 有权威 native **turn/completed status=completed**，精确 threadId/turnId、durable seal 已成功；delivery gate=failed 的唯一原因是未修项，不是 native failed/interrupted/disconnect。LocalTurnResult 新增 nativeTurnStatus、sealedTurnId、ledgerRevision；不要以错误码或 ready 推断。
2. 全 session ledger 无 storageFault/coverage gap/pending/unknown；本 task 待修集非空，且每项 state=failed/effect=not_performed/repairable=true/partial=false；其 binding/task/session/owner/epoch/grant/revision/mode 全匹配原 operation。其它 task 的 unresolved fail 禁止借本 task 续接。
3. 后端 taskProviderBudgetReceipt 无 uncertain/violation；所有 provider 请求/计数和 company writes 已确定关闭，无 accepted/reconciling/inflight；原 reservation 仍 reserved 且金额等于原 budget、已知累计费用 < budget，续接严格使用原余额，不新 reserve。
4. 原 task/execution 尚未 stopping/finished/reconciling，未 cancel；同 actor/epoch/tenant/project/device/localSession/workspaceHash/runtime hash；任务角色版本、skills/model/tool/source/project config 固定；所有依赖当前仍授权。任何撤权/到期/删除/身份切换拒付费，不升级新 grant 修旧项。
5. 原 lease 在 suspend 与 continue **都未过期**，startup_deadline/credential 原截止不延长。pending 等待允许原 owner heartbeat 在截止前续原 lease（沿现有45秒模型），不允许过期后新造 lease。掉线超时只可终结/对账；UI 明确等待上限。
6. 第一版只开放交互式 standalone root；team/workflow child/handoff/GEO/schedule/solution 若未明确支持一律 capability 拒绝，不扩执行框架。旧任务已有失败不自动标为 repairable。

## 3. A：保留原任务，显式 needs_input（推荐）

### 状态与操作顺序

1. running native turn seal → 主进程写 operation.repair={state:suspending, checkpointId, sourceTurn, refs, ledgerRevision, requestKey}，**先落盘**；关闭该 turn runtime/browser/program handles，不能重发原模型 prompt。
2. 新 POST desktop-executions/:id/repair-checkpoint（建议独立模块 desktop-repair-continuation.ts）：锁顺序沿现有 parent→task→execution→reservation/continuation。先将 execution 标记 repair_suspending，拒所有新 inference/company admission；再等公司 gateway/调用关闭。关闭不确定则走 reconciling，不能进等待。核费用、原 lease、合同；最终写 checkpoint waiting、execution.repair_pending、tasks.needs_input。仅更新累计 cost/usage，不调用 settle、不写最终 client_report。
3. checkpoint 记录原 task/thread/turn/fence、owner/device/session/workspace/grant 摘要、originalBudget/reservation、contractSha、ledgerRevision+refsHash、已知费用、原 deadline。返回明确 repair_pending/剩余额度/截止。op.phase=repair_pending 留原 keys/taskId；用户消息提示“尚未交付，可原任务修正或结束”。此时通用 send 拒 LOCAL_REPAIR_PENDING；不能创建 T2。
4. UI 最小两动作：**提交修正（原任务）** 与 **结束本任务**。sendCorrection(id,{taskId,checkpointId,expectedRevision,refs,correction,requestKey})；不传新 budget/role/source/grant。IPC 在 main allowlist 新增 correction，preload 现有 generic invoke 无需新权限域。view 添加 repairPending，禁止把 retry 当自动再次运行。
5. 新 POST :id/repair-continuation：同主进程 mutex + durable request key +后端事务/CAS。锁内重验谓词，checkpoint waiting→admitted 一次；服务端固定最多一个 correction provider turn（不是限制该 turn 内所有合规 provider requests 为1）。等待期间多次改参数不消费付费额度；一旦 admitted 不再分配第二 correction turn。
6. 轮换 credential 并旋转同一 task 的 fencing token，保存 source→target lineage；这是隔离已排队旧请求，不是新 task/新 hold/新 deadline。旧 credential 和旧 fence 都拒；返回新 scoped credential，expiresAt 不得超过原 deadline。保留 startup_state=turn_admitted 与原 startup_turn_key 不变；新的 continuation turnKey/launch 标记独立存储。
7. 使用本地 task-bound clean checkpoint thread/resume；恢复原冻结合同并只追加 correction + server-bound repair refs，不重新拼第一轮客户请求。执行前将 continuation launchAttempt/turn-admitted 写盘，provider 新 turn/start **仅一次**。未知启动/响应丢失绝不自动补发；只查同 requestKey 状态，不能再耗一次新 turn。
8. 新 repair call 仍走原 canRepair，成功 descendant 只闭合对应链；无关成功不闭合旧 fail。下一 turn 再 failed 或仍有待修 → 因一次额度已用，明确 failed 结束或用户终止，不自动 loop，不生成新 correction allowance。completed 且全 gate closed 才 finish succeeded。用户结束可 finish failed/cancelled，ledger 历史不动。

### lease 与恢复不是自动“复活”

waiting 保留原 lease lineage，由受权 heartbeat 续活到原绝对 deadline；heartbeat 路由只允许验证 owner/device/fence、无执行的 pending 分支，绝不在 lease 已过期后补活。continue 时原 lease 过期即拒（即使本地 ready）；超时收尾按费用确定性选择 failed/cancelled 或 reconciling。若产品要数小时等待并释放 lease，必须另立受控 suspension lease 合同；**不是本最小批次**。不能把 tasks.needs_input 的现成云语义直接套上。

### 取消、并发与持久性

- local send/correction/stop/revoke 共用 session admission mutex；先 CAS/记录 request，再 await 网络，避免 busy 标记之前双 send。backend continuation/cancel/finish 相同锁序；cancel 优先或先 admitted 后立即 fence stop，二者不可获得两次 model dispatch。
- stop 在 waiting 允许只结账不执行。stop 与 correction 竞态：先 committed stop 后拒 correction；先 admitted 后 stop 关闭新 credential/gateway，未知 provider effect 保持 reconciling。
- checkpoint suspend ACK 丢失只用同 key GET/read-replay；本地重启 repair_pending 不自动 turn；launch-marked 后崩溃不自动重发。清 operation 仅在最终收据确认后。credential 不落盘。
- 原 grant 变 revision/mode（哪怕升权）应拒该 correction；用户可结束再新 work。原角色/source 被撤回拒继续；不偷换最新版；只撤销可见性也需按现有 assertTaskContentSources 复核。

## 4. B：后端一次性新 provider turn permit（备选）

与 A 相同资格与费用/owner/lease约束，但由后端 desktop_turn_continuations 持有受控 continuation lineage，controller 当前 turn 可收为独立非最终 turn receipt；旧 operation 转为保存 resume handle 的待用户操作对象（不可无状态清掉）。后端 permit 字段含 originalTaskId/reservationId/sourceTurn/sourceFence/targetFence/contractSha/refsHash/deadline/consumedAt；一次性消费后新 provider turn 使用原 task。

**可复用与不可复用：** provider thread/resume 可复用；现有 /start、/startup-recovery、/turn-admission 和泛 task /resume 都不能原样复用。需新增 turn-bound checkpoint、permit、credential轮换与 replay-safe controller journal。B 不得把 finished/settled task 改 running，不得重新 reserve，不可把 SQL133 zero-admission 证明改为“已有调用但允许”。只能在 first turn 最终 settle 前创建有效 hold-preserving permit；未创建则永久拒绝。

| 比较 | A | B |
|---|---|---|
| 最小 controller 改动 | 保留原 op，多一个 phase/显式动作 | 清 turn 但仍须持久 resume handle、重新绑定 outcomePort，较多 |
| 后端变更 | checkpoint + pending 状态 +一次 admit | turn receipt/permit/状态重建同样必要，通常更多 |
| 防 settled 复活 | 直接不 finish | 强制未终态且 reserved；不能兼容已 settle 旧任务 |
| lease | 原未过期 lease，截止不延 | 完全相同，permit 不是新租约 |
| 故障解释 | 原任务等待修正，清楚 | 必须区分“turn已收据”与“task未结算”，容易被误称 finished |
| 推荐 | **下一批次采用** | 未来若多种受控 input continuation 统一时再做，不为本轮扩框架 |

## 5. Schema / API / 路径改动清单（未来实现，不是本轮已改）

1. [local-agent.ts](<../../workmate/desktop/src/local-agent.ts#L50-L85>)：Operation 新 repair_pending/repair_suspending/repair_starting 与 correction journal；[journal schema1](<../../workmate/desktop/src/local-agent.ts#L129-L133>)升级 schema2（显式可识别，旧 reader 必须拒新 schema），保存旧 op、原 budget、checkpoint/refsHash/ledgerRevision、contract、sourceTurn/permit consumption；[turn结束](<../../workmate/desktop/src/local-agent.ts#L1766-L1788>)资格分支在 settling 前；[view](<../../workmate/desktop/src/local-agent.ts#L470-L496>)给最小 pending 状态。
2. [local-codex.ts](<../../workmate/desktop/src/local-codex.ts#L66-L87>)：LocalTurnResult 分离原 native status 与 gate；checkpoint schema3 增 taskId/lastCompletedTurnId/native status/contract hash/ledger revision/continuation id，纳入恢复匹配。现有 schema2 只可原有 legacy 行为，不能用于新 correction 授权；拒 running/uncertain/revoked。ledger native protocol1 与 canRepair 不改。
3. [local-startup.ts](<../../workmate/desktop/src/local-startup.ts#L129-L203>)保持 v1 startup 一次性语义；新增薄 continuation coordinator，不能重置 launchAttempt/turnKey。原 clean provider thread/resume 本身可复用。
4. [main.ts](<../../workmate/desktop/src/main.ts#L791-L795>)新增 correction allowlist/冻结 payload 校验；[preload.cts](<../../workmate/desktop/src/preload.cts#L250-L255>)现有通道可载新动作；[renderer local-agent](<../../workmate/desktop/renderer/src/local-agent.tsx#L341-L362>)只加状态、原task修正输入/结束按钮、deadline/余额/ref说明，不扩全 UI。
5. 新后端 desktop-repair-continuation.ts 注册 repair-checkpoint（可幂等读回）与 repair-continuation 两 POST；现有 execution GET 返回 checkpoint。禁止客户端提交/覆盖 budget、settlement、角色/source。参数严格 schema、request body bounded、hash canonical；不输出原工具敏感参数。
6. [desktop-executions.ts](<../../workmate/backend/src/desktop-executions.ts#L368-L441>)仍 active running-only；新增 pending heartbeat（[现路由](<../../workmate/backend/src/desktop-executions.ts#L1082-L1120>)）、pending stop/finish 与 timeout sweep（[现收尾](<../../workmate/backend/src/desktop-executions.ts#L1417-L1484>)）；inference 与 company request 必须拒旧 fence/旧凭据。finish 仍只最终结账，client_report 不混存 checkpoint report。
7. 新 SQL **168-desktop-repair-continuation.sql（拟名，实施前确认下一空号）**：execution.state 添加 repair_suspending/repair_pending；新 desktop_turn_continuations 以 task+sequence(本版仅1)唯一，checkpoint/owner/source turn与合同/原预算字段 immutable、waiting→admitted→closed/invalid 单向，requestKey/hash唯一；owner+tenant RLS FORCE，fk tenant/task，服务端生成 refsHash/验证主进程摘要。active-session unique index纳入两状态，避免同session T2并发；pending绝不让云 worker claim。原 startup authority 列与 SQL133 guard保持，不 reset。
8. 新迁移必须补 execution capacity/撤权/erasure/cancel/timeout 对 pending 状态的有界分支，沿既有事务锁序，不允许只改 TS enum 而漏 SQL CHECK/index/reaper。task status needs_input 已有，不加 task enum；不挪用 task_input_checkpoints requested/waiting/queued/consumed 的 cloud attempt+1 约束。[SQL091](<../../workmate/backend/migrations/091-paid-checkpoint-turn-boundaries.sql#L12-L49>)与[SQL133](<../../workmate/backend/migrations/133-desktop-startup-recovery.sql#L98-L122>)不原地改写。

## 6. 最小回归矩阵（均未执行）

| 编号 | 用例与必须断言 | 建议位置 |
|---|---|---|
| C01 | 真 controller T1 参数错误not_performed→native completed→repair_pending→显式纠正→同T1精确成功；create/reserve仅1，finish仅最终1 | desktop/tests/local-agent.test.ts +新 native-continuation.test.ts |
| C02 | provider status failed/interrupted/disconnect、pending/unknown/performed/partial/coverage/storageFault分别拒 needs_input，保持原 unknown/reconciling | desktop runtime/controller fixtures |
| C03 | 同tool不同ref、错task/session/grant/revision/mode/owner/epoch/tenant/project/workspace/device/runtime各拒；无关成功不清旧fail | native-tool-outcomes 与 controller tests |
| C04 | 两个修正/修正+send/修正+stop 并发，最多1 permit+1 turn；stop后新/旧credential均无新请求 | controller + backend desktop-executions tests |
| C05 | 原预算累计 first+second，恰好余额/不足、uncertain/violation、已settled/无reserved分别；不新reserve、原deadline不延 | backend/tests 新 desktop-repair-continuation.test.ts |
| C06 | suspend前lease过期、waiting heartbeat到期、continue到期、grant/source撤回分别拒；不得reacquire过期lease | backend authority tests |
| C07 | 一次修正仍失败，不自动第三turn；重复同key读同回执，换key拒再消费；循环/branch repair拒 | local-startup风格 coordinator + ledger |
| C08 | suspend请求/ACK丢失、continue ACK丢失、launch前后崩溃、terminal本地落盘失败；重启不重跑，必要时unknown | desktop journal/receipt-sync fixtures |
| C09 | thread/resume同clean task成功；schema2缺原task/turn证明禁correction；schema3 running/uncertain禁；错contract拒 | desktop local-codex tests |
| C10 | 结束原任务后新work不清旧fail，原session不能伪装completed；显式新session独立但旧历史可核对 | renderer/controller tests |
| C11 | SQL禁止逆向state、改owner/task/budget/contract/ref、跨tenant读写、已finished插入permit；SQL133 zero-admission与turnKey immutable回归 | backend migration/integration tests |
| C12 | 未协商老client、GEO/team/child/schedule/handoff/solution fail closed，不改变207冻结批次行为 | compatibility/startup fixtures |

实际落测试前先读现有文件。此设计没有把未执行测试写成通过，也没有对完整运行框架作安全保证。

## 7. 版本迁移与发布顺序

- 当前[schema兼容门](<../../workmate/backend/src/schema-compatibility.ts#L5-L29>)requiredSchemaVersion=167。增加新 migration，不改 SQL001–167；升级 compatibility门及迁移校验名单，先以feature disabled发布后端，再受控migrate/新desktop协商 desktop-repair-continuation-v1。旧客户端继续旧fail-closed路径，不读写新pending；服务端仅对协商新版本的初始task开放。
- 不回填历史 finished/settled T1；不将已有未知/旧schema2 ready伪造可修checkpoint。新schema只对启用后、还未settle的原task建立；旧 ledger 原样保留。schema1 journal可读入新schema2但 continuationEligible默认false；更新前备份，不降级静默丢 pending。
- 后端先支持 dormant schema/state，desktop后启用。回滚先关新 admission，再等待有效pending终结/过期结账；保留新schema只读和取消/对账能力，不回旧binary让其忽略pending。不得down migration删有live permit记录。预算/费用事实仍由公司server receipts，Native token observations不作结账权威。
- 实施拆成一个专门后续batch：controller+checkpoint→server checkpoint/admit+SQL→最小UI→上述矩阵/独立反证。其它207冻结六项不混改；达到验证标准前目标不complete。
