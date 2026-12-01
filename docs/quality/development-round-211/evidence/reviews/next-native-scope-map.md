# 211 下一批 native 专用范围前提矩阵（只读工程路径，不是 full audit）

## 边界与结论
- 仅映射四个候选：workflowchild、team、GEO、task-local handoff。solution 只见独立 desktop-trials 入口，不列第五范围、不纳本批实现。
- 当前 211 ordinary sequential followup 已实现；本记录不改 scope、不重新评价该实现，也不触碰另一代理独占的 PG21 第二批。
- 加载 audit-context-building / security-review；当前代理不能再分派。仅静态 read/grep，未运行任何测试、DB、API、服务、浏览器、虚拟化、构建或 push。未修改产品/测试源码、迁移或 catalog。
- 既有排除是 fail-closed 边界，不是漏洞。未取得足够明确旧契约矛盾以新增 finding；下面是另批需先立契约的工程 close criteria。

## 1. 当前父状态：不要只把 child needs_input 加进 allowlist
| 范围 | 当前 child B=needs_input 时的父行为（静态） | 已有 exclusion | 最短 caller/callee |
|---|---|---|---|
| workflowchild | advance 仅 running/queued 等待；needs_input 进入非 succeeded 分支，不能被当成功。未满足 reviewable failure 时 run=failed/WORKFLOW_STEP_FAILED。不要把失败父复活成 running。 | 本地 op.workflow / workflowRunId；后端 task/execution/input_context 的 workflow marker。 | runLocalWorkflow → child 回调 executeWorkflowChild；后端 advance → own/authorize → lockNativeWorkflowParent → authorize(root)。 |
| team | advance 的失败集是 failed/cancelled/reconciling，而非 needs_input；active 节点不变 succeeded，run 通常仍 running，依赖节点不能因其成功而启动。独立无依赖分支仍可获 slots；并非团队全部暂停。 | 本地 r.team / teamMember；后端 agent_group_run_id、conversation 与 group/team marker。 | controller team 调度 → native advance → validateFrozenGroup / stopAgentGroupRun；paid authorize → lockNativeWorkflowParent → lockNativeTeam。 |
| GEO | 是固定实验/样本集合，不应虚构 workflow parent cursor 或 running/failed 状态机。create 为每问题独立 task/session/预算；所读入口未见 B=needs_input 自动改 geo_runs 父状态。后续读取/封存需等真实成功，另行确认。 | 本地 r.geo / op.geo；后端 input_context.geo_sample_id。 | prepareGeo/admitGeo → desktop-runs → enqueueTask；geoOwn 限 owner/active/retention。 |
| handoff | source task 本来必须 needs_input、dependency=pending；handoff 从 waiting→working。B needs_input 不使 source 自动 failed，也不满足 ready_to_return；不能把 handoff 的 working 等同 source=running。 | r.handoff / op.localHandoff；input_context.local_handoff_id。 | prepare/startHandoff → create/admitLocalHandoff → waiting；paid path → lockLocalHandoffParent；return 另验成功与结算。 |

### 直接证据
- [workflow parent lock:51–68](<../../workmate/backend/src/desktop-workflows.ts#L51-L68>)：team 锁先行；root task/execution → workflow run → child；active 检查 active_task、cursor、run=running、authorized/content active、root running/lease/credential、workflow active。
- [workflow advance:255–289](<../../workmate/backend/src/desktop-workflows.ts#L255-L289>)：expected_revision、contract/role hashes；非成功 child 的失败路径；成功后媒体仍须交付再 capture。
- [workflow create child:314–324](<../../workmate/backend/src/desktop-workflows.ts#L314-L324>)：每步独立 reservation，公司 root 对话费用不含 child。参照 [本地 runner:150–177](<../../workmate/desktop/src/local-workflow.ts#L150-L177>)：每步单独 reserve/settle；25 分钟本地 deadline；seenChildren 禁重放。
- [team lock:35–68](<../../workmate/backend/src/native-agent-groups.ts#L35-L68>) 与 [advance:244–312](<../../workmate/backend/src/native-agent-groups.ts#L244-L312>)：run deadline、frozen group、node 依赖/slots、失败停止全队；coordinator 未成功不完成。
- [GEO admission:49–99](<../../workmate/backend/src/desktop-geo.ts#L49-L99>)：experiment sha、原顺序 question_key、整批 quota、pinned harness、fresh_thread、tools=[]、每问题未用 session；无普通 parent 预算共用。
- [GEO ownership:42–51](<../../workmate/backend/src/geo-observations.ts#L42-L51>)：private owner、active、retention；[answer provenance:75–82](<../../workmate/backend/src/geo-observations.ts#L75-L82>)：native_client_reported_output 不能改称独立客观观测。
- [handoff load/waiting:41–55](<../../workmate/backend/src/task-local-handoffs.ts#L41-L55>)、[ready:58–70](<../../workmate/backend/src/task-local-handoffs.ts#L58-L70>)、[parent lock/admit:96–130](<../../workmate/backend/src/task-local-handoffs.ts#L96-L130>)：source/dependency hashes 与版本；parent→request→child；用户 authVersion；已有 create replay 仍复核 waiting/native binding。
- [paid authorize:317–353](<../../workmate/backend/src/desktop-executions.ts#L317-L353>)：workflow root 递归 authorize；当前 session/federation、role、skills、plan、content sources 复核。
- [local candidate gate:1954–1963](<../../workmate/desktop/src/local-agent.ts#L1954-L1963>)；[ordinary-only gate:5–18](<../../workmate/backend/src/desktop-repair-scope.ts#L5-L18>)；[candidate proof:52–71](<../../workmate/desktop/src/local-repair-continuation.ts#L52-L71>)。不得移除这些门就宣称 child correction 已支持。

## 2. 下一批专用协议：必要前提 / child proof binding
共通：B 原 task_id/attempt/reservation_id、累计费用/tokens、startup_turn_key、原绝对 deadline 不变；一次显式 correction/permit/repair turn；不自动重放未知操作；不拿父余额替 B hold。seal 必须 native completed + durable schema3/checkpoint/ledger hash；全 session 无 unknown/pending/partial/coverage/storageFault；待修 refs 全属 B、同 thread/source turn、contract sha、grant id/revision/mode 与 owner。每次 checkpoint/continue/turn/provider/company admission 重读授权，不以旧 permit 代替锁。原 parent stop/revoke/erase 只能关，不可让 repair 重新运行。

| 范围 | 父 cursor/revision/plan/hold/deadline/drain/owner 必要条件（待契约，不是现有支持） | proof 额外 bind | 最小下一批路径 / close criteria |
|---|---|---|---|
| workflowchild | root 仍 running 且 auth/lease/credential/原 reserved hold 可用；run running、active_task=B、cursor 不推进、revision CAS；definition/input/contract/role hashes 不变；原 root 与 B 双 deadline 取更早；先 drain B 与 root 的在途公司/媒体付费操作；禁止 on_failure review/skip 与 repair 竞争。 | root task/execution、run id/revision、cursor、active child、definition/input/contract hash、原 root hold/deadline + B own hold。 | runner 必须等待专用 repair checkpoint 而非调用 advance 导致父 failed；后端 parent lock 与 paid authorize 每次重验。B waiting 时无 cursor/result 变化；成功只 capture 一次；cancel/review/revision race 后无新 paid turn，未知只 reconciliation。 |
| team | run running/deadline 未到、revision CAS、frozen plan/definition/approved budget、native binding 不变；node key/task/active/dependencies 精确相同；B 保留 active slot，不重复 enqueue 或重复 reserve；coordinator 不能提前 queued/succeeded。只 drain 受 B 影响域，不伪称无关兄弟已暂停。 | group/run/version/revision/definition_hash、node key/task、coordinator id、依赖输出 hashes、approved total、B 分配预算、native binding/owner/authVersion。 | teamLoop/advance/result active parse 与专用 correction 协调；member、coordinator 分别立契约，别一次开放两类。父 stop/deadline/plan change 与并发 advance 单点拒，B correction 不增 slots/预算、不触发依赖。 |
| GEO | 先决定 correction 后样本还是否满足 fresh_thread/单次固定 harness 测量契约；默认保持排除。不可给既有实验悄悄加提示、工具、history；每问题原 hold/deadline 与 owner/experiment retention 固定；输出未 capture 前才可能讨论。 | experiment id/sha、run/config_hash、sample/question_key+原题 hash、harness/model/capability/gateway/runtime hashes、local session、capture version/provenance。 | 先产品/测量契约，再独立 scope protocol；未定义前 close=仍拒绝，不能以 repair 成功计观测等价。新 contract 应证明不污染旧已封存 answer/analysis，比对修前后 provenance，未知不能自动新 run 替换。 |
| handoff | source 仍 needs_input、pending file dependency 同 id/version；source auth/content/retention、prompt/description hashes；handoff working/native_task=B/revision CAS；源 paidInputCheckpoint 与原 budget/lease 单独复核，不要求无关 cloud parent running；B own hold/deadline 保持；return/upload/cancel 与修复互斥。 | source task/authVersion、dependency id/version、handoff id/revision/definition_hash、parent/native prompt hashes、native binding、output selection/version 与 B proof。 | 专用 checkpoint 在 load/waiting 及 parent→request→child 顺序下再验；cancel 能停 B，但不自动取消/续费 cloud source；B 成功前 ready_to_return=false，成功后仍需显式选输出/return，不能直接唤醒 parent。 |

## 3. 既有 test 断言：只读，不等于已运行
- [GEO controller 断言:63–70](<../../workmate/desktop/tests/local-geo.test.ts#L63-L70>)明确普通 send 改题抛 GEO_NEW_RUN_REQUIRED；同文件另列 lost batch admission / unknown accepted 不重启的测试标题。本记录不把标题当执行通过。
- [team controller 现有 fixture:50–63](<../../workmate/desktop/tests/local-team-139-v1.test.ts#L50-L63>)校验 advance expected_revision，失败集与依赖推进；这是模拟 API 的断言，不代替 PG。
- [workflow 既有断言:168–184](<../../workmate/backend/tests/desktop-workflows.test.ts#L168-L184>)：停止 consultant 后 run cancelled、child cancel_requested=true；unknown/reconciling child 后 WORKFLOW_STEP_RECONCILIATION_REQUIRED。当前只读这些 matched assertion lines，不声称 needs_input correction 已有用例。
- [handoff 既有断言:19–53](<../../workmate/backend/tests/task-local-handoff-147-v1.test.ts#L19-L53>)：same native task 幂等、替换 local session 拒绝；返回前未成功结算抛409且 source 保持 needs_input；成功显式 complete 后原 source queued、attempt0、相同 conversation、一次 outbox。
- [team withdrawal 断言:126–145](<../../workmate/desktop/tests/local-team-139-v1.test.ts#L126-L145>)：member revoke 后全队 revoked/cancelled，无追加 turn，authorize/resume 拒绝；普通 send/权限变更/dispatch 拒。
- [GEO 既有断言:87–94](<../../workmate/desktop/tests/local-geo.test.ts#L87-L94>)：unknown→reconciling 不重放，停止 prepared question 不增 inference；[GEO backend matched assertions:156–159](<../../workmate/backend/tests/desktop-geo.test.ts#L156-L159>)：cancelled 与 requires_reconciliation 成本口径。所有仅源码断言，不是本次执行结果。

### 原取消路径及剩余明确 unknown
- [workflow child control:2090–2157](<../../workmate/desktop/src/local-agent.ts#L2090-L2157>)：checkpoint 固定 run/cursor/task，先 assertOwner/authorizeParent；child heartbeat 仍要求 running，故只放行 backend scope 不足以支持 needs_input。专用 repair 应另设等待控制，不能修改普通 heartbeat 含义。
- [handoff cancel/complete:209–247](<../../workmate/backend/src/task-local-handoffs.ts#L209-L247>)：load 先 parent/request，cancel 锁 child 后 requestTaskCancellation，revision++；complete 必须 succeeded/finished/settled(released)并显式 resolveInputSelections。
- team advance 已见 stopAgentGroupRun 调用，但本次未展开该 helper 和 task-control 的全部 drain 实现；workflow reviewableWorkflowFailure helper 未展开。后续实现前须定点验证这些 callee，不能把调用名称当已证实 drain。当前 workflow needs_input 结论保留为“非成功、非等待；review helper 不准则 failed”，未推断其全部内部分支。

## 4. 关闭条件与计数
本产物只交真实下一批路径/待资格断言；所有范围仍 unsupported，没有实施授权。新增 mandatory_complete=0，catalog 冻结。source25 切片另记配套 JSON 的 source_slice_ledger，属于 source-only coverage，不增加 mandatory_complete，不等 full audit；不导入其他代理正在运行的 PG 结果。本次无新强 finding。
