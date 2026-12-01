# 211 Repair scope — 最终增量静态复核

## 当前结论

**QUALIFIED / FIXED-STATIC；本次限定增量未发现仍可达的 confirmed blocker。** 已回读最终105行 helper 与76行 SQL169：此前具体提出的“祖先动态 source 撤销不进入 B repair 授权”静态缺口已被 source lock + availability 双层检查关闭。**这不是 Native E2E 或测试通过声明**；controller/PG动态source撤销及并发负例仍由 lead 运行。

scope 严格限定普通 sequential followup。真实同 session B 仍是 parent_id=A 的顺序任务，不是 standalone root；旧稿 existing-allowed-root 的错误已撤回，保留在 [原始边界报告](<repair-boundary-review.md#L3-L23>)。未删除parent、不取消SQL168、不开放team/workflow/GEO/solution/handoff或child-of-special。

## 修复前问题保留及当前关闭证据

**修复前具体序列**：A动态读 D 并留 A.task_source_reads → A succeeded/finished且费用settled → 真实创建 B.parent=A、复用thread → B有自己的not_performed failure/seal/waiting → D撤销/过期但A任务行仍active → 单查B内容源不会自然包含A动态reads，旧scope只看A task/exe/hold，因而可能继续付费修正。完整静态依据保留于 [pre-fix复核](<newrepair-scope-review.md#L9-L33>) 和 [pre-fix JSON](<newrepair-scope-review.json>)。未声称模型实际披露撤销数据。

**最终增量已对准同一根因：**

1. [helper:87–98](<../../workmate/backend/src/desktop-repair-scope.ts#L87-L98>) 先持有完整root→leaf父链 task/execution FOR SHARE，再逐祖先调用 assertTaskContentSources。它使用既有 [source-lock helper](<../../workmate/backend/src/task-content-sources.ts#L7-L30>)，底层 [SQL100:241–249](<../../workmate/backend/migrations/100-reproducible-geo-observations.sql#L241-L249>) 锁实际asset/dataset等资源再验证，**不是只锁A行冒充D锁**。整个调用在所有B子锁之前；409映射DESKTOP_REPAIR_SCOPE_UNSUPPORTED。
2. [helper:57–65](<../../workmate/backend/src/desktop-repair-scope.ts#L57-L65>) 后置scope断言逐祖先只读检查 task_content_sources_available，只有严格true才接受，不在B已锁后倒取父/source锁。checkpoint、waiting、continuation及其重放、turn admission、推理/company授权均经原接线再执行该断言。
3. [SQL169:29–41](<../../workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L29-L41>) 独立拒绝 NOT task_content_sources_available(a.id)，没有改root原来的source规则，也没有修改旧source ACL。DB guard仍只读scope，不引入trigger中child→ancestor锁序。
4. [helper:99–104](<../../workmate/backend/src/desktop-repair-scope.ts#L99-L104>) 完整锁定并验证sources后，再重读B与整链、核对身份/parent序列，最后记录proof。并发父任务删除/状态变更由父行SHARE保护；源撤销由资源SHARE保护；下一付费事务重新取锁并再验。保留的schema/source闭包语义直接覆盖先前反例的动态read，不要求它是声明式dependency。

## 五处接线及 transaction proof 资格（前一轮已读，最终检查无改动）

| 实际调用 | 付费准入锁顺序与重验 |
|---|---|
| [own非closure:281–307](<../../workmate/backend/src/desktop-executions.ts#L281-L307>) | ancestry/source prelock → B task UPDATE → B execution UPDATE |
| [原生inference入口:1341–1364](<../../workmate/backend/src/desktop-executions.ts#L1341-L1364>) | ancestry/source prelock → B task/exe UPDATE → authorize |
| [provider admission check:397–417](<../../workmate/backend/src/desktop-executions.ts#L397-L417>) | 同序；authorizer非none repair还做scope |
| [provider permit revalidation:452–466](<../../workmate/backend/src/desktop-executions.ts#L452-L466>) | 每新事务重新进入check，不复用上次锁 |
| [company authorize callback:507–529](<../../workmate/backend/src/desktop-executions.ts#L507-L529>) | 同序；不是只建立工具对象时验证 |

[WeakMap<PoolClient>](<../../workmate/backend/src/desktop-repair-scope.ts#L75-L85>) 本身不是transaction-local锁；每个已读付费入口prelock首先重置本task proof为null（seq）或[]（root）。初次collect不合法可返回、不锁治理父，但null proof让后续非closed断言拒绝；不能仅因“跳过锁”报绕过。所读paid caller未发现缺prelockreset的具体路径。未来新增caller必须遵守这一前置条件，不得依赖残留PoolClient proof。

[closureOnly](<../../workmate/backend/src/desktop-executions.ts#L281-L307>) 跳过ancestry prelock，是终止/结算路径，不赋paid authority；SQL closed例外保持可关闭。来源撤销后不应因范围拒绝而阻止终止结算。

## 保持的安全边界

- [identity/ordinary/settled](<../../workmate/backend/src/desktop-repair-scope.ts#L14-L54>) 检查子与全部祖先，最多64、无环、same tenant/project/private owner/creator/role/hash/native family/device/local session/workspace/runtime。祖先要succeeded/finished/active/非cancel；special lineage字段和input markers都拒绝，child-of-special不可因外观ordinary被接纳。
- A祖先的settled/released只证明其历史已结算，不成为B hold；不要求A仍reserved/lease有效。B继续 [KnownIdle](<../../workmate/backend/src/desktop-repair-continuation.ts#L61-L68>) 原reservation和累计费用、[原预算/期限冻结](<../../workmate/backend/src/desktop-repair-continuation.ts#L110-L120>) 及 [continuation轮换](<../../workmate/backend/src/desktop-repair-continuation.ts#L158-L168>)，未见新增B attempt/预算/token配额或刷新deadline。
- [全部repair非closed transitions](<../../workmate/backend/src/desktop-repair-continuation.ts#L99-L188>) 仍按原B checkpoint/grant/contract/fence/request key+digest/revision；[SQL169 guard派生](<../../workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L48-L76>) 保留SQL168 identity/proof/hold/expiry/monotonic/one-permit/one-turn，SQL133未改。
- 旧A checkpoint不能伪B seal，consumed/key分离与全sessionpending/unknown/partial/coverage不放宽；这次补的是scope ancestry，不是重开B paid turn次数。

## 未执行 / 交 lead 的有限 qualification

本reviewer不运行source/tests/API/services/build/migration/Native E2E/虚拟化/push。建议lead只关闭以下定点证据，不无限延审：
1. 真实A→B.parent=A成功repair，B ownhold/attempt/累计tokens/deadline保持；不mock null parent。
2. D只存在A动态reads，Bwaiting后D撤销/过期，continuation/turn/admission/revalidation均拒绝；asset与dataset分别测。
3. source删除与持SHARE并发；已撤销拒绝，已锁定撤销等待；不只验证A任务锁。
4. 同PoolClient两事务的proofreset与closure-only终止负例。

## Snapshot

- helper SHA256：9355a0a0f8802f9eb110b39a0a80c7dcd589e01da0b30079fb520b9f8be3be21（105行）。
- SQL169 SHA256：1422ed0f67b9add697fc3caf9cf5fa730314eb2c8d8f4f3c5e4c22deda81985a（76行）。
- 结论只对应所读最后增量；并发作者之后的修改不自动成为已审。pre-fix缺口为fixed-static，不再作为active blocker；动态qualification结果不由此报告代替。
