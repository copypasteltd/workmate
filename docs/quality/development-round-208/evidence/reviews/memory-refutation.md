# M208-MEM-01 独立反证

## 结论：qualified（安全泄漏主张 refuted；跨项目幂等正确性成立）

**不能确认“P1撤权后的项目受限成员从P2泄P1正文”。** 反证不是仍以 owner 操作：当前实现根本没有 project-limited manage 角色。

- [memoryWriteAccess](<../../workmate/backend/src/persistent-work.ts#L1579-L1582>) 要求 project/brand 记忆具备 manage；[projectAccess](<../../workmate/backend/src/access.ts#L44-L78>) 仅 tenant owner/admin 放行，其他角色 action=manage 无条件403。
- [POST](<../../workmate/backend/src/persistent-work.ts#L1627-L1638>) 在 replay **之前**做当前项目 read 与 memoryWriteAccess。A降为 member 且只获P2 editor后，P2 read可过，但manage403，不能读缓存；若仍owner/admin，则[全项目override](<../../workmate/backend/src/access.ts#L59>)仍允许P1，删P1 project_members不是真撤权。
- 可达状态构造：[owner-only membership PATCH](<../../workmate/backend/src/membership.ts#L188-L251>) 把A改 active member/project_ids=[P2]；[projectGrants](<../../workmate/backend/src/membership.ts#L105-L130>)只产生editor/approver/viewer，无project manage。此状态真实可达，但项目记忆POST在缓存前拒绝，不能把“projectlimitedmember仍manage”当已证明前提。

## 确实存在的较窄问题

[body schema](<../../workmate/backend/src/persistent-work.ts#L1556-L1565>)无project；[replay调用](<../../workmate/backend/src/persistent-work.ts#L1633-L1674>)使用actor、memory.create:tenant、K、b。相同owner/admin对P1成功后，在P2同K/b会[直接返回previous.response](<../../workmate/backend/src/access.ts#L99-L137>)，不建P2记忆。因此错误项目响应／幂等范围碰撞成立，但不是已证明的越权泄露。

完整链：requireUser→principal(会话、active、auth_version、audience、federation、CSRF)→参数与strict body→db.tx(tenant)→projectAccess(read)→memoryWriteAccess(manage)→key→replay→cached JSON/创建+audit。已读[auth](<../../workmate/backend/src/auth.ts#L68-L136>)、[federation](<../../workmate/backend/src/federation-session.ts#L3-L12>)、[tenantAccess](<../../workmate/backend/src/access.ts#L7-L42>)、[ownConversation](<../../workmate/backend/src/persistent-work.ts#L368-L385>)、[canonical/hash](<../../workmate/backend/src/lib.ts#L21-L60>)、[db.tx](<../../workmate/backend/src/db.ts#L24-L60>)。不同actor不能拿A缓存；不同tenant的action不同；不同body会409。brand需manage且brand属于URL项目；conversation带conversation_id且ownConversation绑定当前项目；personal为project_id=null的本人记忆，不能证明P1项目对象泄漏。

## 最大数据与response JSON guard

缓存最多一个原始create快照：[return {...m,content:b.content}](<../../workmate/backend/src/persistent-work.ts#L1640-L1671>)，含memory行ID/tenant/project/brand/conversation/private_owner/scope/name/created_by/version/moderation/content_state/时间/过期字段和最初正文。正文上限8000 JS string code units，name160；不是之后编辑正文、其他记忆或任意历史。攻击者还必须提交**相同原正文**才能匹配hash，因此该缓存不揭示其从未提交的新版正文。候选模型下没有证明新增未授权数据。

replay确无原对象read reauth或response结构guard；[server onSend](<../../workmate/backend/src/server.ts#L283-L293>)仅HTML header处理，POST未定义响应schema；db.tx返回原结果。底层[memory RLS](<../../workmate/backend/migrations/005-persistent-work.sql#L73-L93>)只保护实际memory查询，不能追入[request_replays JSON](<../../workmate/backend/migrations/001-foundation.sql#L222-L232>)；但是前置manage检查已经阻断本候选越权。

## 撤权／删除／erasure反证

- 普通membership修改未见自动撤request_replays，但现查membership与manage已先执行；冻结、撤会话、removed／authVersion过期更早被auth／tenantAccess拒绝。
- [DELETE](<../../workmate/backend/src/persistent-work.ts#L1730-L1780>)在清正文前调用eraseReplayContent(id)。创建快照含id，[helper](<../../workmate/backend/src/access.ts#L139-L150>)会置response={}、revoked_at，保留唯一墓碑。
- [ErasureService.scrub](<../../workmate/backend/src/erasure.ts#L256-L259>)普遍先撤目标缓存，再[memory正文scrub](<../../workmate/backend/src/erasure.ts#L431-L439>)。[scope清理目标](<../../workmate/backend/src/scope-erasure-cleanup.ts#L7-L10>)包括memories，并[批次撤缓存](<../../workmate/backend/src/scope-erasure-cleanup.ts#L155-L159>)。
- [replay](<../../workmate/backend/src/access.ts#L117-L130>)先检查revoked_at后hash，410 REQUEST_RESULT_REMOVED且不重跑；[7天retention](<../../workmate/backend/src/retention.ts#L139-L147>)同样保留唯一键。故“删除必留正文缓存”不成立。未验证所有并发删除／恢复矩阵，不冒称全覆盖。

## 原规范对应（不关闭全部需求）

| 原规范 | 本候选判断 |
|---|---|
| [REQ-002 项目成员权限](<../../workmate/main/docs/requirements/01-srs.md#L124>) | 项目受限成员越权主张被前置manage反证；不是该条完整验收通过。 |
| [REQ-006 分层记忆](<../../workmate/main/docs/requirements/01-srs.md#L128>) | qualified：P2同键返回P1对象且不建P2，范围／正确性缺口；删除泄漏未证实。 |
| [REQ-100 缓存不是授权依据](<../../workmate/main/docs/requirements/01-srs.md#L222>) | 本候选撤权绕过被现查manage阻断；不能仅因previous.response可疑定漏洞。 |

## 最小修复建议（本轮未修改）

1. project纳入replay namespace或input，如memory.create:tenant:project／{tenant,project,body:b}；tenant/personal全域scope需明确产品语义。
2. 历史命中验证response形状、tenant、scope、project、id，并对原对象做当前read reauth与active/erased复核。跨URL项目同键必须明确409或隔离为独立请求，不得静默返回P1。
3. **不能直接改namespace再fallback创建**：先读原legacy(actor,memory.create:tenant,K)包括墓碑；有revoked_at保留410；已清成{}无法推原project，保守拒绝或迁移同等墓碑。保持不recreate，不删除唯一记录。仅对可证实来源迁移新键。

## 真实PG回归规范（未执行）

沿用[现有测试入口](<../../workmate/backend/tests/persistent-work.test.ts#L1-L45>)的native隔离环境、全部migration、真实cp_app/control与Fastify inject，禁止mock replay／模拟RLS代替数据库：

1. O owner创P1/P2；A tenant admin在P1以K/b(scope=project)创M1；P2同K/b当前应返回M1/P1，PG确认P2 count=0。修后按约定隔离新建或409，绝不P1错响应。
2. O通过真实membership PATCH把A降active member、仅P2；PG确认member/P2 editor/noP1。必要时重新登录。P1 GET404、P2相同K/b POST403且不建记录。**必须有此负控，不能拿仍owner充当撤权。**
3. 仍owner/admin只删P1 project_members时P1仍200，显式证明该反例无效。
4. P1重复同K/b仅一memory/version/audit；变body409；他actor/tenant不命中A缓存。
5. 实际DELETE后PG看response={}与revoked_at；旧K410不新增memory。尤其修后新namespace+legacy墓碑{}仍不可recreate。
6. scope erasure/7天retention同样保墓碑；removed/freeze/session revoke先拒绝。对malformed legacy JSON和tenant/project/id不匹配fail closed。

## 边界

仅写本报告及[JSON记录](<memory-refutation.json>)；源码、测试、服务、API、虚拟化、提交均未变／未运行。无真实PG实测，属于静态独立反证与回归方案。只检查M208-MEM-01链，不声称其它需求或全权限矩阵覆盖。证据收集超过5min目标，未伪称按时完成。
