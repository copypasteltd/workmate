# REQ-041 — 独立静态规格补充检查（FINAL）

- **结论：partial，候选 0（partial0 / 未读边界 unknown）**。
- **whole_requirement_accepted: false**；本轮没有运行测试、build、DB、API、host、浏览器、网络或 Docker/WSL；没有全树 hash。
- 本任务是 REQ-041 的有界 spec 检查，不是全仓安全审计，也不以测试存在或历史通过记录作为本轮通过。

## 1. 权威规格与验收冻结

[01-srs.md:163](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L163>)：

> 三端接续：同一任务、设备与产物身份一致；设备离线进入等待，不把依赖本机的步骤误报完成。

完整 CLIENT01 已读：[03-client-execution-amendment.md:1-98](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L1-L98>)。40–75行优先于旧云端 Desktop 方案：Desktop Agent/进程/工具在客户本机执行，公司服务提供推理与控制面；DESK-L05/L08 要求停止、受支持检查点恢复和本地归属，不自动转云执行。本报告不要求把本机任务迁移云端。

原 scope 只取 [current-scope.json:13913-14324](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L13913-L14324>) 中 requirements.find(id===REQ-041)。所有原字段逐值完整保存在本报告配套 JSON 的 original_scope，不改历史证据，不推断缺字段。

- 原 owner：企业IdP管理员＋身份/客户端QA；工作区负责人＋产品研究/QA
- 原 priority/origin/optional/mandatory：P1 / existing_requirement / false / true（不以 priority 确认验收）。
- 原 original_bounded / full_scope：open / open，closed_this_round=false。
- 原分组：17、30；外部开放项：B05、B06、B07。
- 原102项／32组／89 mandatory、未定建议061–072、optional059及REQ095原十二条件accepted全部保持，不从后文新SRS条目静默确认或关闭。

### 原 current 原样保留

- status：已有实现/证据；原完整验收未全部闭合
- implemented：OTP/PKCE/会话代次已有；真实企业IdP及首次安装/换账号/多设备组合待验收；拖贴/@和七标签已实现，不再缺从零开发；全格式/三端恢复/成本语义仍需客户验证
- evidence_scope：repository_static_review_and_historical_receipts
- runtime_reverified_this_round：false

**remaining（原文）**

真实企业IdP/成员映射/登录与撤权验收。
首次安装/换账号/多设备/会话过期/迟到响应/上传期间换范围组合。；全部角色首单与成果修改、网页/终端/应用/本机依赖跨端语义，以及全部组件状态/键盘/读屏/缩放/对比/动画矩阵的用户验收。
与WorkBuddy按同一任务/素材/费用和成功标准做盲测，形成证据化交互差距；目前不能把‘全面对标开放’直接当具名代码缺陷。
维护current/status为194基线的展示解释或派生当前状态，避免历史文本在缺口表误导为最新。

**close_criteria（原文）**

1. IdP登录/映射/撤权可追溯，各端仅当前epoch/企业/项目有效，旧响应不跨身份生效。
2. 各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。

**historical_remaining_scope（原文）**

保留原remaining及完整验收范围；当前定向功能已落地，完整专业／生产／OS及跨端验收继续以原范围核对。

## 2. 一条最强实际链：caller → callee → enforcement

1. 原 cloud 任务 needs_input + pending file → 手工确认创建冻结 handoff → waiting_device 事件；未就绪期间原任务不写 succeeded。
2. Desktop prepareHandoff/startHandoff → 本机客户授权 → execute 的 POST desktop-executions（device/local_session/workspace/runtime）。
3. backend POST 实际调用 admitLocalHandoff → exact binding/revision 校验 → 本机任务入列；start 再比较绑定并 authorize。
4. 心跳丢失／进程重启 → 终止或 unknown/settling；显式 retry 复用 finishKey，不重新启动原 native 动作。
5. finish → own 的当前 native family/任务 scope + 行锁 + report hash 与终态短路 → 服务端费用回执 + settle；逾租约或未知不转 succeeded。
6. 客户明确确认成果版本 → handoff complete → 子任务成功/结算与来源检查 → resolveInputSelections → resources 检查精确 asset version/tenant/project/private scope → 原任务 queued/paused，而非宣称完成。

## 3. 实际证据数组

### E01

[task-local-handoffs.ts:29-55](<D:/dev/copypaste/企业agent/workmate/backend/src/task-local-handoffs.ts#L29-L55>)；[task-local-handoffs.ts:180-207](<D:/dev/copypaste/企业agent/workmate/backend/src/task-local-handoffs.ts#L180-L207>)

Cloud parent remains needs_input with pending file dependency; creates frozen handoff and waiting_device event. No code in this creation path sets the parent succeeded; local execution explicitly desktop.

**边界：** paidInputCheckpoint and external transaction/RLS implementation unread.

### E02

[local-agent.ts:781-829](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L781-L829>)；[local-agent.ts:1469-1486](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1469-L1486>)；[local-agent.ts:1602-1627](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1602-L1627>)

prepare/start recheck actor generation, handoff revision/hash/prompt/role/budget; local customer grant required; persist independent create/start/finish/cancel keys; native request includes device_id/local_session_id/workspace/runtime bindings and local_handoff.

**边界：** identity/grant/create/API transport and native runtime implementation not followed.

### E03

[desktop-executions.ts:707-764](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L707-L764>)；[desktop-executions.ts:805-848](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L805-L848>)；[desktop-executions.ts:867-882](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L867-L882>) → [task-local-handoffs.ts:113-131](<D:/dev/copypaste/企业agent/workmate/backend/src/task-local-handoffs.ts#L113-L131>)

Actual POST caller invokes admitLocalHandoff before create replay; frozen native binding includes device/session/family/workspace/runtime; working handoff reuses same native task only with exact binding and revision. New local session reuse is rejected; start compares device/session/workspace/runtime.

**边界：** enqueueTask, replay helper and database constraints not followed.

### E04

[local-agent.ts:280-303](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L280-L303>)；[local-agent.ts:533-565](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L533-L565>)；[local-agent.ts:907-925](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L907-L925>)；[local-agent.ts:1531-1548](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1531-L1548>)；[local-agent.ts:1630-1688](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1630-L1688>)；[local-agent.ts:1944-2016](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1944-L2016>)

Lost heartbeat has at most one transport retry within confirmed lease; heartbeat failure aborts native runtime. Saved native_running is converted to unknown/settling rather than replaying native actions. Receipt retry preserves finishKey; settling skips native startup and may report after local grant withdrawal.

**边界：** Connection transport and durable native outcome ledger helpers are unread; no runtime/crash experiment.

### E05

[desktop-executions.ts:242-314](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L242-L314>)；[desktop-executions.ts:317-394](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L317-L394>)；[desktop-executions.ts:1114-1141](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1114-L1141>)；[desktop-executions.ts:1200-1299](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1200-L1299>)；[desktop-executions.ts:1465-1552](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1465-L1552>)

Own checks tenant/project/task owner/private owner/desktop refresh-token family; authorize checks live session/federation and lease. Finish locks task/execution, rejects changed report hash, returns terminal state before settle on repeated finish, and uses server-observed cost. Expired lease/unknown outcome goes reconciling; owner-loss recovery never sets succeeded.

**边界：** settle/ledger SQL, closeCompanyCalls/closeGateway, taskProviderBudgetReceipt and federation helpers unread: at-most-once call-site guard observed, not independently proven ledger invariant.

### E06

[task-local-handoffs.ts:76-93](<D:/dev/copypaste/企业agent/workmate/backend/src/task-local-handoffs.ts#L76-L93>)；[task-local-handoffs.ts:209-247](<D:/dev/copypaste/企业agent/workmate/backend/src/task-local-handoffs.ts#L209-L247>) → [task-dependencies.ts:50-75](<D:/dev/copypaste/企业agent/workmate/backend/src/task-dependencies.ts#L50-L75>)；[task-dependencies.ts:291-427](<D:/dev/copypaste/企业agent/workmate/backend/src/task-dependencies.ts#L291-L427>)

Return requires explicit confirm, matching hash/revision, exact distinct asset IDs, succeeded+finished+settled/released native child and current source checks. resolveInputSelections rechecks even replays, only accepts current active non-erased asset versions within tenant/project and private owner scope; queues/pauses original task after full validation rather than declaring it complete.

**边界：** Asset transfer bytes, actual upload caller and checkInputDependencies body not followed; selection intentionally allows user-reviewed project resources and is not inferred to require auto-generated local-file hashes.

### E07

[task-content-sources.ts:7-31](<D:/dev/copypaste/企业agent/workmate/backend/src/task-content-sources.ts#L7-L31>)

Read/admit/return and ongoing authorize call assertTaskContentSources. Wrapper invokes lock_task_content_sources, returns TASK_SOURCE_REVOKED if false and TASK_SOURCE_BUSY on lock contention; cancel handler explicitly calls requestTaskCancellation for the local child; Desktop revoke/invalidate calls abort/revoke on owned runtimes (callee effects not verified).

**边界：** Underlying SQL definer, delivery source helper and requestTaskCancellation implementation unread. Cannot certify full withdrawal propagation or runtime stop solely from wrapper names.

本机撤权：[local-agent.ts:2738-2778](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2738-L2778>)。

## 4. read/search 记录与 coverage

共 **8 个源码/规格文件锚点**（3份spec/scope＋5份源码）；同文件仅定向行读取，不宣称未读区已覆盖。完整 read_records/search_records 见配套 JSON。

| 文件锚点 | 本轮读取行范围 |
|---|---|
| [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>) | 153–174 |
| [current-scope.json](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) | 13913–14324 |
| [03-client-execution-amendment.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md>) | 1–98 |
| [task-local-handoffs.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-local-handoffs.ts>) | 1–250 |
| [local-agent.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts>) | 250–304、510–565、781–830、907–926、1460–1719、1938–2019、2700–2779 |
| [desktop-executions.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts>) | 240–459、699–888、1114–1143、1200–1309、1462–1553 |
| [task-dependencies.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-dependencies.ts>) | 48–87、288–432 |
| [task-content-sources.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-content-sources.ts>) | 1–90 |

搜索只在已知spec文件、backend/src 与 desktop/src 的指定文件内进行。最初用户给的单数 handoff 文件名不存在；一次 backend 内定向文件 glob 超时，三次错误的重复嵌套路径已纠正；随后 src/*handoff* 找到复数文件。错误/超时只表示定位失败，不作不存在或无enforcement结论。未读 workflow-handoffs 或其他分支扩图。

## 5. 判定、反证边界与未读依赖

**candidate_count: 0；candidates: []；verdict: partial。** 未建立强candidate，不为找bug继续扩graph。

静态可见：绑定冻结、原任务等待、本机独立执行、异常未知而不误报成功、finish终态短路、明确成果确认与scope重检。finish 的重复请求在已锁行后先返回 finished/reconciling，不再次调用 settle；这只是调用点的防重复证据，不等于已核实 ledger SQL 并发不变量。

来源撤销：assertTaskContentSources 实现读到 SAVEPOINT + SQL锁定函数 + TASK_SOURCE_REVOKED/BUSY；SQL definer/触发器没有读，不能把函数名当完整撤销证明。finish 的closure-only费用同步与成果重新披露是不同边界；允许撤权后上报终态/未知费用不自动构成违规完成。未核实撤销传播的全图，故不报confirmed缺陷。

未读依赖与开放项：
- lock_task_content_sources SQL implementation and withdrawal triggers
- assertDeliveryRevisionSource implementation
- settle ledger implementation/constraints and database transaction semantics
- paidInputCheckpoint/checkInputDependencies/enqueueTask internals
- requestTaskCancellation propagation internals
- native runtime supervisor/localStartup/native outcome gate implementations
- UI/native IPC callers and upload transfer implementation
- real pinnedCodexE2E remains open; intentionally not checked
- IdP/multi-account/multi-device/private epoch full matrix

本机 native runtime、真正 pinnedCodexE2E、IdP/换账号/多设备/会话过期全组合仍开放。未搜索完或未读不推断 absence；无 runtime 证据，不提升 implemented/full acceptance。

## 6. 交付约束

仅新写本报告与 [supplemental-REQ-041.json](<D:/dev/copypaste/企业agent/analysis/development-214/supplemental-REQ-041.json>)；未改产品、测试、依赖或旧证据。FINAL 是有界静态检查完成，不是 REQ-041 完整验收完成。
