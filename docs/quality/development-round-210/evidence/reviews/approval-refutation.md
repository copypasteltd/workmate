# M210-WORKFLOW-APPROVAL01 独立反证

- **结论：confirmed，static-only；安全影响与需求映射有边界限定。** 当前合法共享项目 workflow 的第一审批旧 POST，在 worker 到达第二审批后仍能批准第二步骤。不是同一 awaiting 状态下并发 UPDATE 双加，不是无权限用户绕过权限，也不是已经证明绕过下游外部写工具的所有授权。
- 审查人：r210-approval-refuter；开始时间样本 2026-12-02 00:38 +08:00。仅静态读取；没有调用服务 API、运行测试/服务、浏览器、Docker/WSL/虚拟化、修改源码或 push。仅新增本报告和 JSON。
- baseline HEAD：backend 37f70c9dbcdd6a864f1647251eef03161fa8a6b1；web 3832132b26af39e81651a86022230b5369bd5456；desktop 2368ff3de829b448681b60b9bbb16d6741b3ec14；admin c1f9b106a9dd4222eb9e36b6d1d3a860480e239a；extension adda54512a66f91bc754242cfabc27795ea9c119；main ce6e2cc63ccf45931dbb3c6d7ca5561a8b9698bb。均为当前独立仓库（209后源码），不是旧工作树。

## 1. 可达路径与根因

1. [server.ts:552](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L552>) 注册 business 路由；项目 base 在 [business.ts:219](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L219>)。
2. [business.ts:197-212](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L197-L212>)：合法 definition 为 1–8 个 step 的数组，approval 的 message 长度 3–2000，**没有限制只能一个 approval**；两个相邻 approval 完全合法，不需要数据库直写。
3. [business.ts:407-426](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L407-L426>)：拥有 manage 的用户可创建 workflow；[business.ts:429-500](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L429-L500>) 可 publish/run，run 已复制 definition、workflow_version、role_hashes 与 actor_auth_version。**不能误报“run 没有冻结任何 definition/version”。** 缺失的是决策请求绑定到所审查的冻结版本和当前步骤。
4. [business.ts:504-535](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L504-L535>)：strict schema 仅 decision=approve|cancel；每次 projectAccess(...,approve) 后，UPDATE 只匹配 id/project/state=awaiting_approval/execution_location=cloud。approve 把 state 改 running、cursor+1。没有 key(req)、replay、expected_cursor/revision/hash/version；即使客户端发 Idempotency-Key，处理端不读取它。额外 binding 字段在现行 strict schema 下反而不被接受。
5. [business.ts:918-1004](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L918-L1004>)：worker claim running cloud run，加行锁，复核发起人 write 及 workflow active/published，按 r.definition.steps[cursor] 判定。**每次遇到 approval 都重新写 awaiting_approval，不增加 cursor**；旧 decision 恢复 running 后会自然到达下一审批。真实 worker 调度入口见 [worker.ts:419-422](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L419-L422>)。
6. 旧 D1 是针对 cursor=0 的同一意图，但在第二次 awaiting（cursor=1）处理时，所有现有 SQL 条件再次成立，所以把 cursor=1 改为2。事务/行锁只排除同一时刻双加，不能排除跨状态周期的旧意图重放。

## 2. 用户 approve 的范围：当前审批 step，不是整 run 的所有审批

- Web 显示 cursor/steps.length、仅 awaiting_approval 时显示 **“核准繼續 / Approve & continue”**；不是“批准本次运行中的全部后续审批”。见 [main.tsx:2433-2467](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L2433-L2467>)。
- Desktop renderer 相同展示与 label，见 [main.tsx:2500-2532](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/main.tsx#L2500-L2532>)。
- worker 在后续每个 approval 再停一次，是最直接的可执行语义反证。若批准是整 run 永久授权，下一 approval 仍会阻塞这一行为就无法解释。
- 现 UI **不显示当前 approval 的 message 或单独 binding 摘要**，只有 run ID/进度/state，存在展示不足；这不能把未绑定的旧点击升级为未来所有 step 的同意。相邻 approval 的最小场景不要求模板修改、权限变化、Codex 成功或外部网络写入。

## 3. 实际调用端清单（不是只凭 backend 猜测）

| 范围 | 静态观察 | 处置 |
|---|---|---|
| Web | [main.tsx:2455-2466](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L2455-L2466>) 直接 POST /workflow-runs/:id/decision，body 只有 decision | 必须同批升级 |
| Desktop renderer | [main.tsx:2520-2531](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/main.tsx#L2520-L2531>) 同一路由、同一裸 body | 必须同批升级，不能只补 Web |
| Web request wrapper | [api.ts:205-218](<D:/dev/copypaste/企业agent/workmate/web/src/api.ts#L205-L218>) 一般会生成 Idempotency-Key，仍因 backend 不消费而无效 | 不应把“有 header”等同有 replay |
| Admin src | 搜索 workflow-runs/、workflow-runs.*decision、cloud-workflows/runs：0 命中 | 本次未发现 direct legacy caller；不是证明外部/动态构造调用不存在 |
| Extension src | 相同搜索：0 命中 | 本次未发现 direct legacy caller；其事件审批不是本 route |
| Desktop native workflow controller | [local-workflow.ts:78](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-workflow.ts#L78>) 使用 io.base 下 execution-scoped workflow-runs 子路径；其服务端在 [desktop-workflows.ts:216-250](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-workflows.ts#L216-L250>) | 另一路径，有 revision/hash/stage/replay/ownership；不能当作 legacy 同类缺口混改 |

搜索范围为上述实际 src/renderer/src，不用 dist、历史 docs、测试 fixture 冒充实际 caller。没有运行 UI，也不声称已观测用户实际点击或网络自动重传。legacy 两个按钮均无 pending disable，可产生重复/陈旧点击，但无需依赖 UI 自动 retry 才成立；合法已授权请求重放已足够。

## 4. 数据库/权限/新路径反证

### 数据库并没有绑定审批意图

- [001-foundation.sql:147-152](<D:/dev/copypaste/企业agent/workmate/backend/migrations/001-foundation.sql#L147-L152>)：初始 state/cursor 定义；没有审批请求主键或 step 绑定。
- [094-desktop-workflow-origin.sql:90-125](<D:/dev/copypaste/企业agent/workmate/backend/migrations/094-desktop-workflow-origin.sql#L90-L125>)：origin/privacy 不可变与 desktop 版本冻结，不比较 HTTP expected cursor；共享 cloud 更新不触发 desktop-only 条件。
- [105-private-cloud-workflows.sql:75-106](<D:/dev/copypaste/企业agent/workmate/backend/migrations/105-private-cloud-workflows.sql#L75-L106>)：非 cloud 或 private_owner IS NULL 提前返回；private run 的 immutable definition 也不等于审批请求绑定。
- [120-private-cloud-schedules.sql:131-175](<D:/dev/copypaste/企业agent/workmate/backend/migrations/120-private-cloud-schedules.sql#L131-L175>)：private_owner IS NULL 提前返回，INSERT 约束 schedule/consultant 及固定版本；UPDATE 只保护 immutable snapshot 等，不阻挡共享 cursor 正常推进。
- [126-private-cloud-events.sql:167-201](<D:/dev/copypaste/企业agent/workmate/backend/migrations/126-private-cloud-events.sql#L167-L201>) 复制 SQL120 guard，增加 event immutable tuple，NULL→NULL 不变不阻挡共享 run。
- [142-workflow-contracts.sql:8-32](<D:/dev/copypaste/企业agent/workmate/backend/migrations/142-workflow-contracts.sql#L8-L32>)：保护 input values/files/hash 不可变，既不读取本 HTTP decision 的 expected binding，也不禁止合法 awaiting→running/cursor+1。
- migration 搜索“ON workflow_runs / FUNCTION check_private_cloud_run / FUNCTION guard_.*workflow_run”及上述具体函数未发现能区分“旧 D1”与“对第二步的新 D2”的 guard；这是源码覆盖结论，不是运行数据库 trigger inventory。

### 当前授权复核是真的，应保留而非夸大

- [auth.ts:69-136](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L69-L136>) 检查 session/user active、auth version、native-vs-cookie audience；cookie mutation 必须有效 X-CSRF-Token。
- [access.ts:44-78](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L44-L78>) 每次复核 project 当前角色（owner/admin 或 approver/editor），因此撤权/失效请求会被既有路径拦截。
- [business.ts:929-956](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L929-L956>) worker 再复核发起人 write 与 workflow 可用状态。攻击前提是请求处理时仍有有效审批权限，而不是过期凭据。
- 行锁、RLS、snapshot 不可变不会区分同一有权用户的旧 step 同意和新 step 同意，故不足以反证。

### 新 private-cloud 路径显著更强，但不是共享路径的上游 wrapper

[cloud-workflows.ts:736-821](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L736-L821>) 的 /cloud-workflows/runs/:run/decision 要求 expected_revision、expected_cursor、definition_hash、stage、max_budget_micros，结合 private_owner、active content、runInputs/service.validate，并经 body-bound replay。旧共享 route 没有调用此 handler，不能借其安全性为旧 route 背书。

**额外防回归建议（不在本候选中扩证影响）：** legacy UPDATE 只限定 cloud，未显式 private_owner IS NULL。修复时明确共享/私有路由边界并持续现查 owner；不要让较弱旧入口成为新 private-cloud 强绑定的旁路。本报告不把这一点单独升级为已实证私有审批绕过。

## 5. 具体合法 HTTP 序列（仅纸面 PoC，未执行）

前提：有效 owner/admin 用户 U，tenant T、project P 均有效；同一 cookie + CSRF 在整个短序列中有效。每个 mutation 使用下列头；S/C 是用户自己合法会话的占位符，不读取或输出任何真实凭据。Origin 使用部署实际允许的 UI origin；不假设固定服务地址。

```http
POST /v1/tenants/T/projects/P/workflows HTTP/1.1
Cookie: cp_session=S
X-CSRF-Token: C
Content-Type: application/json
Idempotency-Key: m210-create-workflow-01

{"name":"M210 two approval review","definition":{"steps":[{"kind":"approval","message":"Review checkpoint A"},{"kind":"approval","message":"Review checkpoint B"}]}}
```

取得 W 后：POST /v1/tenants/T/projects/P/workflows/W/publish，body {}；POST 同路径 /run，body {}，Idempotency-Key: m210-run-workflow-0001。run 得到 R，默认 running,cursor=0。正常 worker tick 后：awaiting_approval,cursor=0。GET /v1/tenants/T/projects/P/workflows 可核对该 run。

```http
POST /v1/tenants/T/projects/P/workflow-runs/R/decision HTTP/1.1
Cookie: cp_session=S
X-CSRF-Token: C
Content-Type: application/json
Idempotency-Key: m210-first-approval-01

{"decision":"approve"}
```

将上述针对 A 的旧意图记为 D1：

| 顺序 | 事件 | 当前静态结果 |
|---|---|---|
| 1 | D1 首次到达 | awaiting,cursor0 → running,cursor1；200，返回 row |
| 2 | 正常 worker tick（无任何新同意） | 读取 B approval，写 awaiting,cursor1 |
| 3 | D1 的同一原 HTTP 内容/同一 Idempotency-Key 被延迟副本或人工 retry 再次送达 | awaiting,cursor1 → running,cursor2；200；B 未经新 step 同意已被放行 |
| 4 | 后续 worker tick | steps[2] 不存在，run succeeded |

必要时可用两个来自旧 UI 状态的点击构成两个不同 key、相同 body；问题依然存在。**单独一份 D1 若从未处理，最多批准它到达时的一个审批，不会凭空完成两个审批。** 可行序列需要 D1 的一次成功及一个旧副本/第二个旧点击，或另一个有权人批准 A 后陈旧 D1 才到达。网络本身不会凭空重复 HTTP，不能在报告中省略这项前提。

负例：副本在 worker 第二次 awaiting 前到达时返回409；只有一个 approval 时不存在下一 gate 可误批；权限/session/CSRF失效时拦截；native desktop execution 被 cloud 条件挡住；这些限制不否定上述跨周期序列。

## 6. REQ010/032 与影响限定

- [01-srs.md:132](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L132>) REQ-010：外部发布/预算修改/敏感覆盖授权须绑定具体参数、对象、版本。这里有同类“意图对象错误”原语，但两纯审批最小 PoC **没有证明真实外部发布、改预算或敏感覆盖已执行**；不能直接等同这些操作全部授权绕过。
- [01-srs.md:154](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L154>) REQ-032：版本化 input/output、steps、tool scope、budget/failure 与每 run freeze。已有 definition/version snapshot；此候选证明的是在同一冻结 run 内审批 step 不绑定，而非所有 freeze 缺失。
- [01-srs.md:131](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L131>) REQ-009 重复消息不应重复提交已完成结果，对已完成 A 的重复意图重新改变 B 的执行结果是最直接的语义冲突。
- 建议级别 **medium / approval integrity**；若特定部署把审批 B 作为重大敏感动作最后一道门，可按可证实下游后果再升高。没有此下游证据不报任意外部写或无鉴权严重漏洞。

## 7. 最小修复契约（建议，不改源码）

1. legacy decision 改为 mandatory frozen binding：expected_cursor、expected_revision、workflow_version、definition_hash（可用服务端生成 opaque approval_context 代替），均绑定 immutable run definition；不要从请求到达时的 current row 自动填充缺失值。
2. 在同事务中锁 run、现查 active content/workflow、project approve、共享/私有 owner 边界，验证 awaiting + 当前 step.kind=approval + 所有 binding，才允许 compare-and-set。每次 state/cursor 变化递增 revision；不存在现成“revision字段有值就自动安全”，shared worker 当前不为每步递增它。
3. 使用现有 [access.ts:89-137](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L89-L137>) body-digest replay；key 作用域至少 actor + operation + run，输入包括 decision 与全部 binding。同 key/same body 返回原 outcome，不再执行；同 key/different body 409；**换新 key 的旧 cursor 仍必须被 expected binding 拦截**。权限/当前owner应在 replay 前持续复核，不能用缓存响应替代授权。
4. 旧客户端只提交 {decision} 时显式拒绝（版本冲突/升级所需，可用409/426；现 schema若用400也须清楚指出绑定缺失）。不可兼容性 fallback 成“批准现在的下一步”。迁移在途请求同样 fail closed。
5. Web + Desktop renderer 同批从 GET 的 frozen run 获取 context；确认 UI 显示当前 step index/message/version；一个用户意图固定 key，重试同 key；不要为旧意图重新取新 context；pending disable 仅辅助，不是服务器修复。
6. 未来验证清单（本次未运行）：两相邻approval、A和B间有任务、同 key原body、不同key旧binding、definition/version/hash变更、失效权限、旧裸body、native/privatecloud路由边界及跨端UI payload。修复负责人应整批审 diff 后再按用户权限统一测试。

## 8. 反证结论与未核验项

**反证未成立：confirmed。** 已查 current route → schema → auth/ACL → migrations/trigger → worker → Web/Desktop实际caller → 新privatecloud差异。确认的是源代码上可达的 stale/replayed authorized approval 跨 step，未做动态 HTTP 重现，未证明服务部署/DB应用版本，也未检查第三方外部客户端或所有下游工具授权。
