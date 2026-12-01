# 211V2 failure3 / case11 取消只读复核

## 结论
**产品取消/授权漏洞：FALSE POSITIVE；测试 stage oracle/lifecycle 错误：TRUE POSITIVE。** 不是 HTTP status / public status 读错字段：`ok()` 已断言 HTTP 200 并返回 body，`public.status = tasks.status`、`public.state = desktop_executions.state`；不存在独立公有 `task_status` 字段。真正问题是 prepared 阶段任务已 running，取消只记录意图，不能被当成 terminal。

证据：[raw failure:585–601](<qa-host/newr211-batch-v2/resume-newr211-batch-v2-tests.stdout.log#L585-L601>)；[case11:213–240](<../../workmate/backend/tests/desktop-repair-second-root-211.test.ts#L213-L240>)；[ok helper:47–57](<../../workmate/backend/tests/desktop-repair-second-root-211.fixture.ts#L47-L57>)；[公有投影:565–584](<../../workmate/backend/src/desktop-executions.ts#L565-L584>)。

## 严格 stage oracle（非放宽所有 status）
下表 task_status 是对 public.status 的说明别名。均要求 provider delta = 0，A 历史账与 B 原 2,000,000 hold identity/budget 不重建。

| stage | public.state / task_status | cancel_requested | repair / credential fence | B hold |
|---|---|---|---|---|
| waiting checkpoint | repair_pending / needs_input | false | waiting；原 token 已换成未公开 fence secret | reserved |
| waiting 撤源、continuation denied | repair_pending / needs_input | false | waiting；祖先来源检查拒绝，无 provider effect | reserved 原行不变 |
| waiting cancel 完成 | finished / cancelled | true | durable closed；cipher/hash/expiry NULL | released，charge=0 |
| prepared continuation 成功 | running / running | false | preparing revision2；新 epoch/token，未 turn_admitted | reserved |
| prepared 撤源、turn/inference denied | running / running | false | preparing；来源 guard 先拒；未 admission guard 后置，本请求未到 | reserved 原行不变 |
| prepared cancel 响应 | running / running | true | durable closed；token hash 可仍存在；本场景来源 guard 先拒推理，repair authority/cancel 为后置独立 fence；close gateway/company calls | reserved；非结账 |
| prepared 合法 finish interrupted（lease live/receipt known） | finished / cancelled | true | durable closed + terminal state；不要求 hash 清零 | released，charge=0 |

理由：[checkpoint/known-idle/fence:63–80](<../../workmate/backend/src/desktop-repair-continuation.ts#L63-L80>)、[prepared 迁移:158–188](<../../workmate/backend/src/desktop-repair-continuation.ts#L158-L188>)、[capacity 确实 promotes task running:105–128](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L105-L128>)、[cancel:1157–1196](<../../workmate/backend/src/desktop-executions.ts#L1157-L1196>)、[running cancel 只意图:16–49](<../../workmate/backend/src/task-control.ts#L16-L49>)。

当前 fixture 是 `waiting(b,false)`，无 B inference，A 也未设 aPaid；严格期望 B 已知费用 0、最后 released，不应笼统允许 settled。正费用泛化时才为 settled 并按服务器累计 C 结账。cancel 的 public body 重新查 d 未重挂 repair_public，body.repair 可能 null，closed 必须从 durable repair proof 验证，勿误报。

## 来源撤销与 closureOnly 安全链
撤销 A 的实际 source 后，正常 continuation/turn/inference 仍检查祖先 source availability；[scope:57–66](<../../workmate/backend/src/desktop-repair-scope.ts#L57-L66>)、[inference 锁链/凭据/repair guard:1323–1364](<../../workmate/backend/src/desktop-executions.ts#L1323-L1364>)。关闭端点调用 own(...closureOnly=true)，只跳过祖先业务来源重新授权，不跳过 requireUser、当前 native session/family、项目/tenant、created_by/private_owner/actor 检查；见 [own:268–314](<../../workmate/backend/src/desktop-executions.ts#L268-L314>)。因此来源失效不应阻塞收口，也不能恢复执行授权。

### post-cancel inference 的精确入口拒绝顺序补充

在本场景 A source 仍 deleted、prepared token 仍能命中 credential_hash 的前提下，post-cancel inference 先进入 [祖先 prelock:1341–1345](<../../workmate/backend/src/desktop-executions.ts#L1341-L1345>)，再由 [祖先 source assert 与错误映射:91–96](<../../workmate/backend/src/desktop-repair-scope.ts#L91-L96>) 返回 **HTTP 409 / `DESKTOP_REPAIR_SCOPE_UNSUPPORTED`**。后面的 [repair authority guard:1362–1364](<../../workmate/backend/src/desktop-executions.ts#L1362-L1364>) 尚未执行，不能把此请求的错误码固定为 `DESKTOP_REPAIR_TURN_NOT_ADMITTED`，也不能由这个响应声称已经触发 repair-closed guard。

因此应分别严格断言：post-cancel inference 的 409/SCOPE_UNSUPPORTED；provider delta=0；durable repair closed；d/task 仍 running/running 且 cancel_requested=true；原 B hold reserved 不变。closed/cancel 是独立的后置安全不变量，不是此响应的实际首拒原因。合法 finish interrupted 及 terminal/账务 oracle 不变。本补充基于上轮已读入口/helper 与 lead 的顺序核对，不新增源读取、不改源/tests、不运行。

prepared cancel 后应由有效 owner 提交原观测 thread/turn 的 `finish` report：`{status:'interrupted',output:'',thread_id:'synthetic-native-thread',turn_id:'first-native-turn'}`。这仅是取消闭环，不是伪造 correction/native 成功。不能发 completed（closed/preparing 不是完成证明），不能把 running 接受成最终成功；[report schema:98–107](<../../workmate/backend/src/desktop-executions.ts#L98-L107>)、[finish:1207–1279](<../../workmate/backend/src/desktop-executions.ts#L1207-L1279>)。

## unknown cost / lease 边界
- waiting cancel 只有 independent known-idle 检查全部成立才 cancelled/finished；有 pending/accepted/reconciling operation、unknown usage/cost、预算异常等必须 reconciling 且 hold reconciling，不能凭 no-new-provider-call 释放。
- prepared finish 的 uncertain = cost.uncertain OR violation OR（无 unstartedProof 且 report unknown / task reconciling / lease<=now）。当前 startup turn 已 admit，不能把 repair preparing 或零费用误当“从未开始”；[unstarted proof:4–20](<../../workmate/backend/src/desktop-unstarted-settlement.ts#L4-L20>)。
- interrupted report 必须在存储的 lease 有效期内提交；不改/不延长原 startup absolute deadline/credential expiry。过期/unknown 分支 d/task/hold 均 reconciling，保留已知 accrued 与原 charged，不凭空零结算。真正未知外部 effect 不等于免费。
- [settle:173–205](<../../workmate/backend/src/billing.ts#L173-L205>) 对 uncertainty 保留 reservation、拒绝 final charge；已知 C=0 released，C>0 settled，[287–293](<../../workmate/backend/src/billing.ts#L287-L293>)。A 的账、charged/hold/ledger 保持原值，B 独立累计结账且重试不重复扣。

## 最小后续方案（本次未实施）
仅将未来修复拆成 waiting 严格 terminal oracle 与 prepared cancel-intent + interrupted finish 两段；各段明确 public state/status/cancel_requested、durable repair closed、credential fence、原 hold，分别验证 provider no-effect、A 原费用不变、B 最终结账。unknown/expired 独立负例严格 reconciling，不扩大 allowed status 集合。

## 限制与反证
原日志未打印 closed body 或 stage；prepared running 是由已读 deterministic 源码及第一段应通过推导，非新增运行观测。没有重新检查 DB；21/18/3 settled、DB stop confirmed 是委托输入，不是本次 live probe。未运行 DB/API/tests/服务/虚拟化；未修改源或 tests。完整 receipt SQL/view 与所有异步 operation 聚合未在此短复核重审，不能由此扩展成全系统无漏洞结论。对当前 fixture 的 alleged security impact 没有可达授权绕过；反证为 prepared 尚未 turn admitted + repair closed/cancel guard + closure-only owner checks，因此本断言失败不足以证明产品 bug。
