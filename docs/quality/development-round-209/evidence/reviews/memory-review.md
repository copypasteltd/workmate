# M209 memory replay 独立反证与最终静态 readback

## 结论

**qualified_range / no open confirmed finding（仅本最小方案，不是 complete audit）**。

- 保留 M208-MEM-01 的原定性：跨 URL 项目幂等响应正确性缺口，不升级为已证明越权。现有 project/brand 写入前置 manage 只让 tenant owner/admin 通过，不能伪造“project-limited member 仍有 manage”的前提。见[前置授权](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1579-L1604>)、[projectAccess](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L44-L78>)和[上一轮独立反证](<D:/dev/copypaste/企业agent/analysis/development-208/memory-refutation.md>)。
- 初次实际 helper readback 确有一个可构造的 conversation 锁等待环，以及一个 current moderation generation 漏校验；均已提交 lead/实现者，**最终 115 行 helper 已分别改为 parent-first 与 moderation mismatch → 410，静态关闭**。不把修前中间版本问题写成修后仍 open。
- 最终 readback 的证据锚点：[shape / global / owner](<D:/dev/copypaste/企业agent/workmate/backend/src/memory-create-replay.ts#L6-L66>)、[parent → M / current authority](<D:/dev/copypaste/企业agent/workmate/backend/src/memory-create-replay.ts#L81-L114>)、[POST 同事务接线](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1628-L1676>)。
- 未执行源码、测试、API、服务、数据库或虚拟化；本报告不签收 native PG 的 RLS/EPQ/等待行为、完整权限矩阵或并发压力。真实 PG 回归由 lead 统一负责。

## 审查契约与快照

本次直接人类指令即最小修复规格：不换 actor / memory.create:tenant / key namespace，不改 legacy body hash；await 原 replay 后同事务验证新结果及旧 JSON；project-scoped 错 URL 项目拒绝，不返回 P1、不创建 P2；旧 revoked 唯一墓碑不迁移、不删除、不 fallback recreate；tenant/personal 仍 project_id=null 的原全局范围。

源 HEAD 采样为 1c4c145bbaed57ff463b8eac01e33b5f27964dfa，工作树有并行实现的修改与未跟踪文件。最终 helper 已读 1–115 行；POST 定向 diff 只有 import、await replay、同 tx validate 接线，原[replay](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L99-L150>)无变更。此快照不是之后任意工作树的背书。报告生成时间（UTC）：2026-12-01T16:00:00.691Z。

加载 security-review、spec-to-code-compliance，并使用 audit-context-building/security-audit/fp-check 的调用链与反证约束；这是父代理委派的单一链独立复核，不运行全仓审计脚本或额外 fan-out。只写本报告及[机器可读记录](<D:/dev/copypaste/企业agent/analysis/development-209/memory-review.json>)。

## 修前具体问题及最终状态

### R209-MEM-R1：conversation parent 反序锁环 — fixed_static

初次 113 行 helper 先锁 M（旧 L90 FOR SHARE），随后锁 C（旧 L108 FOR SHARE）。缓存 SELECT 没有 row lock，**问题不是臆造的 cache→memory 反序**。

可达前提：同一 active 用户有项目 write、自己的 active conversation C，C 无 active task，已有 conversation-scoped memory M 和成功原 create replay K。两个经真实路由接受的并发事务：

| 步骤 | Tpost：同 K / body retry | Tdelete：删除自己的 C |
|---|---|---|
| 1 | memoryWriteAccess 的 ownConversation 默认不带锁，已通过；原 replay 取得 K advisory，普通 SELECT R | 尚未开始 |
| 2 | 旧 helper 取得 S(M)，在取 C 前暂停 | DELETE 取得 conversationMutation advisory（POST 并未持此 key），再 U(C) |
| 3 | 暂停 | eraseConversation 撤 R（POST 未锁 R）、清 v，执行 UPDATE M 等待 S(M) |
| 4 | 旧 helper 取 S(C)，等待 U(C) | 仍等 M；形成 Tpost→C→Tdelete→M→Tpost |

证据：[ownConversation 默认/带锁](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L369-L385>)；[DELETE C 调用](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1146-L1167>)；[擦除 C 下的 replay/version/M](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L617-L675>)；[conversationMutation try key](<D:/dev/copypaste/企业agent/workmate/backend/src/conversation-mutation.ts#L8-L12>)。[db.tx](<D:/dev/copypaste/企业agent/workmate/backend/src/db.ts#L35-L60>)仅 commit/rollback，无 deadlock retry。预期 PG 40P01 中断一个事务，属于有界请求/删除失败，不是无限占用或越权泄露；本 review 未执行该调度。

**最终反证**：[helper parent-first](<D:/dev/copypaste/企业agent/workmate/backend/src/memory-create-replay.ts#L82-L99>)先 S(C)/S(B)，后 S(M)。若 POST 先拿 S(C)，DELETE 卡在 U(C)且未持 M；若 DELETE 先 U(C)，POST 尚无 S(M)，DELETE 能完成 M 擦除。这个具体等待环不再成立。不得以原 precheck 无锁当作修复证明。

Brand 同样先 S(B)→S(M)；现有管理员 memory revision 的 M→S(B/C)与 helper 的父 S 锁兼容，不构成该二事务环。仅对此已读路径作静态判定，不证明所有后台多资源锁序无环。

### R209-MEM-R2：仅 current 非空不足以阻止管理员覆盖前快照 — fixed_static

修前顺序（非并发亦可）：用户 A create M(v1, moderation=1, 原正文 X)成功并留 K；管理员经合法 preview/apply 将 M 改为 v2、moderation=2、正文 sanitized Y，M 仍 active、v1 未 scrub；A 同 K/原 body X retry。旧 helper 只要求 accepted v1==X 且 current v2 非空，故仍回 X。

[admin apply](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content-revisions.ts#L712-L784>)先按当前 source 锁定并执行[commitProfileRevision](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-profile-content.ts#L370-L379>)，明确 version++、moderation_version++ 并插 v2；[旧 version 不可变，除显式擦除](<D:/dev/copypaste/企业agent/workmate/backend/migrations/131-admin-profile-revisions.sql#L47-L57>)说明不能把 v2 非空等同于 v1 可重放。此为管理内容代际的契约缺口，**X 本就是 A 必须重新提交的正文，不证明新增未知内容泄露或越权**。

**最终反证**：[current moderation mismatch → 410](<D:/dev/copypaste/企业agent/workmate/backend/src/memory-create-replay.ts#L102-L105>)要求 current.moderation_version===saved.moderation_version。管理员覆盖、隔离再恢复均改变 moderation generation，旧 X 返回被阻断。普通用户 PATCH 只 version++、不改 moderation；允许原 accepted v1 返回是本最小方案的明确快照语义，不强行要求 current.version===1，也不改返 v2。

## 六组最终范围判断

| 检查面 | readback 结论与边界 |
|---|---|
| namespace / legacy / 新结果 | [POST](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1634-L1676>)仍原 tenant action、K、body；fresh effect 之后也走相同 helper。验证失败发生在 db.tx commit 前，可 rollback memory/version/audit/replay insert，不另建替代对象。 |
| tombstones / malformed | [replay revoked-before-hash](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L117-L137>)已有 revoked 先 410，完全不执行 effect/helper；空但未 revoked 的 malformed JSON 由 strict shape 409，均不 fallback；[清 cache 保唯一](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L139-L150>)与[7日 retention](<D:/dev/copypaste/企业agent/workmate/backend/src/retention.ts#L139-L147>)未改。 |
| global 与 project key 混用 | [identify](<D:/dev/copypaste/企业agent/workmate/backend/src/memory-create-replay.ts#L54-L65>)对 project-scoped saved.project_id≠URL project 明确 409 IDEMPOTENCY_SCOPE_CONFLICT；tenant/personal 必须 null，合法跨 URL retry 仍同一全局 M。改 scope/body 先触发原 input_hash 409；不会把全局 memory 凭空绑定旧 URL。brand/conversation 的前置 parent 校验可能更早 404，不能承诺所有错误路径都到 helper 的 409。 |
| wrong private owner / cross-scope | saved.private_owner 必须为本人（personal/conversation）或 null（shared）；actual M scope/project/brand/C/private_owner/created_by、accepted v1 creator/content 与 saved 再比对。默认 app tx + projectAccess 设置 app.actor_id，[tenant/private/content RLS](<D:/dev/copypaste/企业agent/workmate/backend/migrations/005-persistent-work.sql#L73-L93>)和[C parent RLS](<D:/dev/copypaste/企业agent/workmate/backend/migrations/006-private-context-guards.sql#L1-L11>)再次控制实际行。未见可构造的另 owner/cache JSON 跨 scope 返回路径。 |
| M 当前 row lock 与 erasure | final helper 的 S(M)与 user DELETE、generic deletion/admin find、erasure 的 U(M)冲突；擦除先提交则实际查询不可用而拒绝；helper 先拿锁则擦除等待该响应事务提交。C 擦除先清版本的路径以 parent S(C)/U(C)序列化。原 replay 只有 K advisory + 普通 R SELECT，不给 R 加 rowlock，未发现原 R/M 二事务环。 |
| current version / moderation / expiry | accepted v1 content必须非空且等于提交正文，当前 version content 非空，current active、expiry>clock_timestamp、mod generation相等；所有 current identity 再匹配。管理员 sanitized v2 由 modguard拦截；普通 PATCH v2 按授权快照可回 v1。M/JOIN 等待后的 RLS、EPQ 和 expiry clock 实际结果仍需 PG 回归，不以静态推理代替运行。 |

## 不越界的并发与状态说明

1. **锁 M 不等于锁 membership / projects / tenant**。现有 authorization 查询与新 helper 的资源锁不是“直到 HTTP 发包仍有效”的全局撤权线性化证明。一次已受理事务与之后撤权/erasure fence 重叠，不能仅因在撤权提交后才发包就定义为本修越权；也不能由此声称所有异步撤权边界已审完。
2. scope erasure 是先提交不可逆 root fence，再异步扫描/擦内容；[scope request](<D:/dev/copypaste/企业agent/workmate/backend/src/scope-erasure.ts#L53-L68>)没有一笔事务同步清所有 M。fresh INSERT 另受[permanent admission trigger](<D:/dev/copypaste/企业agent/workmate/backend/migrations/146-scope-erasure.sql#L49-L69>)保护。缓存 replay 同实际 memory可读性检查的边界不能冒充“scope请求成功瞬时全数据物理清零”。
3. **旧 tombstone 的 410 有现有前置条件**：[memoryWriteAccess](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1573-L1577>)会先拒绝过去 expires_at 的原输入（400），权限冻结/项目不可读也可能更早 401/403/404。通过原有前置验证且命中 revoked 时仍410、绝不recreate；本修未改变此既有状态码优先级。
4. 源读取并发期间实现正在改；本报告保留修前阻断序列供验证，但最终状态锚定父锁前移+modguard的最终 helper。未读、未执行实现者新测试，不称测试缺失、不称通过。

## 必须由真实 PG 统一收尾的回归门槛（不是已执行结果）

- P1/P2 的 owner/admin 同 K/body project memory：P1重试一次对象，P2明确409且不回P1、不创建P2；真实降 active member/P2editor 后先 manage403作为负控，仍 owner删project binding不是有效撤权。
- legacy JSON + fresh结果 + malformed/wrongtenant/id/privateowner/scope；global tenant/personal跨URL仍同一M，mixed scope/body409；任何 revoked{}均不得fallback。
- POST retry 取得父 S 之前/之后并发 C DELETE，以及 M DELETE/admin delete/erasure；有界等待、rollback、确认无40P01环，PG验证当前owner/content/expiry过滤。
- 普通 PATCH current v2保留原 accepted v1；管理员sanitized v2/隔离恢复mod++旧K410；v1或current scrub均拒绝。

这些仅界定本单链验证；REQ-002/006/091/100 的其余全链、所有治理/恢复路径及完整权限模型均未被本报告关闭。
