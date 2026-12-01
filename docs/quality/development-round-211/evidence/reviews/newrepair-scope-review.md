# 211 新 sequential repair scope — 独立静态复核

## 历史 pre-fix 结论（已由最后增量 fixed-static 取代）

**当前最终判断见 [repair-scope-review.md](<repair-scope-review.md>)：祖先source锁及SQL检查已补，本节保留修复前具体遗漏，不再是active blocker。**

## 修复前结论

**STATIC-QUALIFIED / NEEDS-FIX：普通 sequential ancestry 的锁序、同 identity/special 排除、B own hold 与 SQL168 proof/one-shot 约束总体保持；但新 scope 对祖先的动态内容源撤销没有闭合验证。** 这是本次最强、具体的静态准入阻断项：不能以祖先 task 仍 active/succeeded/finished 代替其已消费 asset/dataset 仍有权使用。未执行测试、API、服务、build、native runtime；**不声称已复现真实泄露或 Native E2E**。

本次只复核作者 ready 后的新 helper/SQL169、execution 接线及 repair transitions，按 lead 追加要求定点追内容源 callee；不审第二个全系统。旧报告的初稿 existing-root 判定已撤回且保留审计痕迹，见 [原报告当前结论](<repair-boundary-review.md#L3-L19>)。真实普通同 session B 仍保留 parent_id=A，本报告不将其改称 standalone root。

## 1. 最强静态 blocker：A 已消费动态 source 撤销后，B repair 仍可通过新 scope

### 可达序列（需要 controller/PG fixture 验证，不是 Native 实测）

1. A 是普通 desktop task，同 identity/session，原生 turn 完成并真实 succeeded/finished，费用已 settled/released。A 运行时通过公司工具读取数据集 D（或 asset V），在 **A.task_source_reads** 留 provenance；它不是 A 的声明式 task_dependencies，也不是继承的 agent context。
2. 普通 send 创建 B，真实 backend caller 写 B.parent_id=A，继续同一个 native thread。B 第一次 native turn 有已证 not_performed 的可修复失败，生成 B 自己的 seal/checkpoint。
3. B waiting 后撤销 D.source_state 或让 D retention 过期（也可让 A 已读 asset V 不可用）；不修改 A 自身 active/succeeded/finished 与账务事实。无需篡改 A/B seal、parent 或 request key。
4. 提交 B correction，或在 B turn_admitted 后发一次 provider/company admission/revalidation。新 helper 校验 A 的 task/execution/reservation，但不读取其 source manifest；authorize 仅调用 B 的 assertTaskContentSources。D 不在 B 的动态 reads/dependencies/context，B 的源检查仍可通过。
5. B correction 的付费 inference 可继续加载含 A 历史的相同 thread；祖先 source 撤销应在这一步 fail-closed，但目前所读源码没有建立这条约束。**结果限于静态 authority gap，不推断模型实际输出已撤销数据。**

### 直接证据及排除已有防线

- [desktop-repair-scope.ts:36–53](<../../workmate/backend/src/desktop-repair-scope.ts#L36-L53>) collect 读取每个祖先 task/execution/reservation，只校验 ordinary、same identity、succeeded/active/非cancel、finished、settled；没有祖先 source 可用性检查。
- [desktop-repair-scope.ts:70–92](<../../workmate/backend/src/desktop-repair-scope.ts#L70-L92>) 锁定祖先 task/execution FOR SHARE 后重读，但没有锁定 A 的 asset/dataset 等源资源。持 A task/execution SHARE 并不等于持 D 的 SHARE。
- [SQL169:29–40](<../../workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L29-L40>) SQL predicate 同样仅验父 task/execution/reservation；没有 task_content_sources_available(ancestor) 或对应 source manifest 检查。
- [desktop-executions.ts:352–353](<../../workmate/backend/src/desktop-executions.ts#L352-L353>) authorize 只 assertTaskContentSources(tx,t)，这里 t=B；随后 scope 也没有补 A。五处 ancestry prelock 与 inference 的 [check/revalidate](<../../workmate/backend/src/desktop-executions.ts#L397-L467>)、[company callback](<../../workmate/backend/src/desktop-executions.ts#L507-L529>) 都重复了同样缺口，不是一次性 permit 能修复。
- [SQL082:167–174](<../../workmate/backend/migrations/082-task-content-source-lineage.sql#L167-L174>) task_content_source_manifest 从 ARRAY[t.id] 起步；[69–119](<../../workmate/backend/migrations/082-task-content-source-lineage.sql#L69-L119>) 遍历 history/approved plan/plan_source/dependencies，未展开普通 parent_id；[122–128](<../../workmate/backend/migrations/082-task-content-source-lineage.sql#L122-L128>) 动态 dataset reads 仅按当前 t.id，且会检查 source_state/retention。因此查 A 会失败，但单查 B 不会自然包含 A。
- [task-service.ts:291–310](<../../workmate/backend/src/task-service.ts#L291-L310>) 普通 followup 未自动把 parent 写成 plan_source_task_id；[task-dependencies.ts:77–102](<../../workmate/backend/src/task-dependencies.ts#L77-L102>) 只继承声明式 task_dependencies，不复制 A.task_source_reads。**本负例专选动态 read，不能拿声明式 dependency 继承反驳。**
- [SQL100:241–249](<../../workmate/backend/migrations/100-reproducible-geo-observations.sql#L241-L249>) 现有 lock_task_content_sources 可持 asset/dataset 等 FOR SHARE 后再验；应复用这个实质防线，而非仅持 A 的 task row。
- [local-codex.ts:350–365](<../../workmate/desktop/src/local-codex.ts#L350-L365>) 复用有 turns 的旧 thread，是需要祖先 source 再验的实际上下文边界；seal task-bound 并不会抹除 thread 历史。

### 最小修复边界

在已有 root→leaf 祖先 task/execution SHARE 序列内，为每个祖先调用既有 source-lock/availability 机制，取得并持有实际 source 资源 SHARE，再重验。每次新事务 paid admission/revalidation 均做，不只 checkpoint 一次。SQL169 predicate 增加祖先 source 可用性检查作为 DB defense；SQL predicate 自身仍只读，不在 child-trigger 后倒取父锁。不要改旧 source ACL 或放宽 coverage/unknown/partial，也不要求已 settled A 有 live reservation/lease/credential。B 仍使用原 B hold/deadline/attempt/预算。

## 2. 已读锁序及 WeakMap 资格

本次读到 helper 由最初82行更新为92行，新增 lockedChains 的 PoolClient-keyed proof。**它不是天然 transaction-local**；下面结论只基于已逐个读到的实际 paid caller，不将 WeakMap 自身当锁证据。

| 入口 | 实际顺序 | 判断 |
|---|---|---|
| route own(lock=true) | [289](<../../workmate/backend/src/desktop-executions.ts#L281-L307>) prelock → B task UPDATE → B execution UPDATE | 非closure paid路径每事务重置 proof |
| 原生 inference 入口 | [1341–1364](<../../workmate/backend/src/desktop-executions.ts#L1341-L1364>) prelock → B task/exe UPDATE → authorize | 已接线 |
| provider admission | [397–417](<../../workmate/backend/src/desktop-executions.ts#L397-L417>) check 内 prelock → B task/exe UPDATE | 已接线 |
| provider revalidation | [452–466](<../../workmate/backend/src/desktop-executions.ts#L452-L466>) permit 复用 check，新事务再 prelock | 已接线，不复用旧事务锁 |
| company tools authorize | [507–529](<../../workmate/backend/src/desktop-executions.ts#L507-L529>) prelock → B task/exe UPDATE → authorize | 已接线 |

- helper prelock 每次先把当前 task proof 重置为 null（有parent）或 []（root），[70–81](<../../workmate/backend/src/desktop-repair-scope.ts#L70-L81>)；初次 collect 无效返回不锁父，proof 保持 null。后续 [assert:56–61](<../../workmate/backend/src/desktop-repair-scope.ts#L56-L61>) 必须拒绝，不能把“跳过父锁”单独报成绕过。
- 有效父链 reverse 为 root→leaf，各父 task/exe SHARE 后完整重读比较链，最终保存 proof，见 [82–91](<../../workmate/backend/src/desktop-repair-scope.ts#L82-L91>)。父 task 的并发擦除/状态更新不能越过持有的 SHARE；**这只保护父行，不闭合上述 source 资源撤销。**
- own closureOnly 现在跳过该 prelock，所读 cancel/finish 路径不再给 paid permit；SQL169 closed 例外有意允许终止。未发现本次限定 paid 路径绕过新事务 proof reset 的具体 caller，因此不报 WeakMap 漏洞。未来新增 assert 入口必须先 reset/prelock，不能只查 PoolClient 上残留 proof。

## 3. scope、transitions、原 B 账务保持

- helper 与 SQL169 遍历最多64祖先，拒绝循环、缺祖先、跨 tenant/project/private owner/creator/role/hash 或 desktop actor/family/device/session/workspace/runtime。祖先必须 succeeded/active/未cancel、finished 和有效 settled/released 账务；不拿 A 已settled 当 B reserved。special 检查覆盖所有 task/execution 匹配 lineage字段及 input_context顶层 marker，普通外观 child-of-special 被祖先遍历拒绝。本次不重开 team/workflow/GEO/solution/handoff。
- [repair-checkpoint:102–109](<../../workmate/backend/src/desktop-repair-continuation.ts#L102-L109>) 在 prior replay 前 assertScope；[close后127–134](<../../workmate/backend/src/desktop-repair-continuation.ts#L127-L134>) 进 waiting 前再验；[continuation150–163](<../../workmate/backend/src/desktop-repair-continuation.ts#L150-L163>) 包含同key replay分支前再验；[turn-admission176–185](<../../workmate/backend/src/desktop-repair-continuation.ts#L176-L185>) 新turn与重放均再验。
- [authorize352–353](<../../workmate/backend/src/desktop-executions.ts#L352-L353>) 非none repair state 的 inference/company授权再验scope；但祖先source缺口同时存在，如第1节。
- [SQL169:49–74](<../../workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L49-L74>) 从已安装SQL168定义派生新guard，唯一anchor断言后只替换 parent scope并为非closed transition附加scope；原SQL168函数及 identity/proof/budget/expiry/monotonicity/one-permit/one-turn逻辑保留，SQL133未改。未运行迁移，不冒充PG执行验证。
- 新scope不改 [KnownIdle](<../../workmate/backend/src/desktop-repair-continuation.ts#L61-L68>)、[B checkpoint冻结](<../../workmate/backend/src/desktop-repair-continuation.ts#L110-L120>)、[continuation只轮换](<../../workmate/backend/src/desktop-repair-continuation.ts#L158-L168>) 或 SQL168 claim capacity；未见B attempt/预算/累计tokens重置或deadline延长。全session pending/unknown/coverage既有防线保持。

## 4. 交付给 lead 的定点 qualification（本reviewer不运行）

1. ordinary真实create A→B，B.parent=A，不mockroot；A动态读取 D 成功后已settled，B自己的repair成功；A无 mutation、B 原 hold/attempt/token累计/deadline不变。
2. D仅在A.task_source_reads而非声明式dependency；B waiting后撤销/过期 D，B continuation/turn/provider dispatch与company revalidation均拒绝。asset等效负例；父task仍active避免测错层。
3. 与source删除并发：持资源SHARE后撤销等待；已撤销则scope拒绝；不得只证明A.task行SHARE。
4. 同PoolClient跨两事务，事务一有效父链→事务二父链变化/失效；prelock reset后必须拒绝。closure只关不launch；invalid collect不锁父但非closed必须scope拒绝。

## 5. Provenance / 限制

源码在review期间由作者并发更新；本结论绑定所读92行helper与75行SQL169，SHA见JSON。报告不声称覆盖之后的补丁。只写本review两份新文件，没有改source/tests/package/migration、没运行任何目标代码。旧报告保留正确的顶部撤回，不更改历史。最强问题分类为 static-qualified needs-fix，不是实际泄露报告；lead可通过定点controller/PG反例确定并关闭它。
