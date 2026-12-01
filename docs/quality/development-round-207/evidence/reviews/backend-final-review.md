# Development 207 backend independent final review

## 结论

**qualified — 本次限定范围静态复核未确认可复现的新增实现缺陷；不等于运行测试通过或生产签收。** 已加载 security-review。没有修改源码、运行构建/测试、启动服务、调用业务 API、使用虚拟化、提交或 push。唯一写入为本报告及[结构化结果](<backend-final-review.json>)。

本次按实际源码读取了[公平性反证](<fairness-refutation.md>)、[迁移167](<../../workmate/backend/migrations/167-workflow-advance-cursor.sql>)、[claim helper](<../../workmate/backend/src/workflow-advance-cursor.ts>)、[业务入口与推进](<../../workmate/backend/src/business.ts>)、[私有推进](<../../workmate/backend/src/cloud-workflows.ts>)、[角色快照 helper](<../../workmate/backend/src/workflow-role-snapshot.ts>)及三份相关207测试。各文件逐次读取，非并发修改的原子仓库快照；没有以测试文件存在或其标题断言 passed。

## 核查结果与证据

1. **独立 control metadata / RLS / control transaction：静态符合，运行权限保留待证。** [迁移167:3–11](<../../workmate/backend/migrations/167-workflow-advance-cursor.sql#L3-L11>)只新增带 FK cascade 的 maintenance 表，ENABLE/FORCE RLS，仅 cp_control policy、CRUD grant，并撤销 PUBLIC/cp_app/cp_queue。 [claim:26–47](<../../workmate/backend/src/workflow-advance-cursor.ts#L26-L47>)在 control tx 内先选行再 upsert checked_at；[Database:31–57](<../../workmate/backend/src/db.ts#L31-L57>)确实选 control pool、BEGIN/COMMIT。没有发现本段回落 app tx 或直接更新业务行。未完整追踪所有外部部署/bootstrap 的 controlOnly allow/deny list，不能据此宣布部署后的有效角色权限已实证。
2. **排序与持续新流：静态解除 NULLS FIRST 反例。** [claim:29–35](<../../workmate/backend/src/workflow-advance-cursor.ts#L29-L35>)使用 coalesce(checked_at,created_at)、created_at、id。某老 run 在时刻 T 被检查后，T 以后正常创建的 run 的虚拟时间不会永远压在它前面；在有限较旧 backlog、持续 polling、非永久锁住条件下可以再次轮到。不是过载硬 SLO、企业配额公平或任意长事务/回拨时间的保证。
3. **锁跳过、补位、业务不 touch：静态符合。** SKIP LOCKED 位于全池 LIMIT 查询，而非先固定20后逐行跳过；只更新 maintenance checked_at。run 的 created_at/revision/state 没有被 claim 写入。不是执行 lease。
4. **claim 后 crash 与重复 child / 费用：业务保护仍在，未运行故障验证。** 共享[推进:922–975](<../../workmate/backend/src/business.ts#L922-L975>)重新锁 run、检查权限/发布状态，并在已有等待 child 时退出；[enqueue/active_task:1075–1095](<../../workmate/backend/src/business.ts#L1075-L1095>)处于同一业务 tx，并使用 run+cursor 请求键。私有[推进:888–938](<../../workmate/backend/src/cloud-workflows.ts#L888-L938>)重新锁 run、校验 authorized_at/runInputs/validate、锁已有 child；[创建和绑定:1047–1086](<../../workmate/backend/src/cloud-workflows.ts#L1047-L1086>)仍在 tenant+actor tx。claim 本身不调用 enqueue/reserve。并行重复 claim 不可被当作授权或已有 active_task 的替代。不能将这些静态结构当成真实 crash/双 worker/预留次数已测证明。
5. **手动 replay 顺序与原子 as-of 接受快照：静态符合。** [手动入口:460–499](<../../workmate/backend/src/business.ts#L460-L499>)先 projectAccess、再 replay，workflow锁定/新freeze只在 effect 中；[replay:107–135](<../../workmate/backend/src/access.ts#L107-L135>)先锁请求键并返回旧 response，再执行 effect。新接受锁定 published/active workflow 后解析定义，单 INSERT 写 definition/workflow_version/role_hashes。这里的 as-of 是本次接受时的已安装角色版本，不是自动采用 workflow 最初发布时的角色。
6. **assistant 历史 hash 与 legacy fail-closed：静态符合。** [freeze:14–30](<../../workmate/backend/src/workflow-role-snapshot.ts#L14-L30>)对每个唯一 codex role（含 assistant）验证 boundSkills/enabled/availability 并存digest；[resolve:41–66](<../../workmate/backend/src/workflow-role-snapshot.ts#L41-L66>)要求已有有效64位hash、不回填 current。 [Catalog:651–669](<../../workmate/backend/src/catalog.ts#L651-L669>)assistant 与普通角色都支持历史digest；[业务推进:1052–1089](<../../workmate/backend/src/business.ts#L1052-L1089>)缺hash或缺历史版本显式失败，并把hash传给 child。
7. **availability/auth 没有因冻结被移除。** 共享[权限/定义重验:941–956](<../../workmate/backend/src/business.ts#L941-L956>)及[角色启用/可用性:1065–1073](<../../workmate/backend/src/business.ts#L1065-L1073>)保留；私有[重验:907–917](<../../workmate/backend/src/cloud-workflows.ts#L907-L917>)继续走原 runInputs 与 validate，而不是以 claim 结果直接执行。

## 新207测试：只读覆盖评价，全部执行状态 not_run

- [fairness测试](<../../workmate/backend/tests/workflow-advance-fairness-207-v1.test.ts>)包含两池21条、等待child、撤权、metadata重建Database、行锁补位、业务列不变、tie-break、6轮持续新流、RLS/grant断言。
- [upgrade测试](<../../workmate/backend/tests/workflow-advance-upgrade-207-v1.test.ts>)包含166→167、历史checksum、迁移重放、FK cascade及业务行不变断言。
- [manual snapshot测试](<../../workmate/backend/tests/workflow-manual-snapshot-207-v1.test.ts>)包含接受freeze、部署/重建catalog后hash保留、replay、assistant历史、legacy空/不全hash、缺历史、无codex、技能/启用/availability与授权撤销断言。

**有限验证缺口（不是已确认实现bug）：** fairness中“post-claim crash”断言只是再次调用 claim 并检查排序；未见两个独立 worker 的重叠业务推进、真实进程在 claim commit 后退出再恢复、实际 reservation 数量不增的直接并发/故障用例。manual快照没有直接并发定义更新的锁序验证。这些应由主agent结合实际执行证据判定，不能用本静态报告补作 passed。

## 上报

已向 lead 即时发送“无 confirmed finding、静态限定、测试未运行与故障/并发覆盖缺口”。没有具体可复现缺陷，因此未把推测性风险作为 blocker 发给实现者。本报告不扩展全库审计，也不复核音频/原生/UI实现。
