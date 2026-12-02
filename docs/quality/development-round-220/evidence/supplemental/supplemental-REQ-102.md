# REQ-102 补充静态核查（221）

**FINAL：partial / 0 confirmed / unknown actual。候选 0；完整 qualification 与原完整验收仍 open。**

## 权威绑定与硬边界
- 完整 authority row 使用准确行指针：[authority-bindings.json:1869–2159](<D:/dev/copypaste/企业agent/analysis/development-221/authority-bindings.json#L1869-L2159>)，对象唯一 id 位于 L1870，等于 REQ-102；完整行对象已程序提取读取，未手工复写长 row，也不冒称 RFC6901 pointer。已将绑定交 lead。
- 中央规范：[01-srs.md:224](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L224>)。服务端应在新请求、任务启动及工具前计算当前有效方案/时间；最终能力为多门交集；到期不得延长后续调度 VIP，在途预留/计费保持冻结规则。
- 6 个实际 spec/source 文件上限于 2026-12-02T13:18:15.823Z 达到，随即停止源码检查（不晚于 13:13:18Z 开始，5min 内）。仅静态；未执行 tests/build/app/DB/API/process/network/browser/virtual，也未全树 hash、root glob。源码发现仅在 backend/src 作一次授权符号搜索；其他返回路径不是已审计文件。

## 已读的正向 caller → callee 链（不是 candidate）
1. **新任务入口**：[task-service.ts:242–251](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L242-L251>) 调实际 authorizeTaskPlan；[plans.ts:81–90](<D:/dev/copypaste/企业agent/workmate/backend/src/plans.ts#L81-L90>) 串行配额锁、调用 authorizeExecutionPlan 并检查当前预算上限。[task-service.ts:267–312](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L267-L312>) 保存获准 plan 到 plan_snapshot。
2. **实时方案**：[plans.ts:69–70](<D:/dev/copypaste/企业agent/workmate/backend/src/plans.ts#L69-L70>) → [plans.ts:129–155](<D:/dev/copypaste/企业agent/workmate/backend/src/plans.ts#L129-L155>) → [vip.ts:122–147](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L122-L147>)。实际 SQL 只取 state=active、starts_at<=数据库 now()、ends_at>now() 的当前行；无定义时拒绝，零当前行使用发布的 starter。[vip.ts:157–178](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L157-L178>)、[vip.ts:204–216](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L204-L216>) 返回方案版本 ID、权益版本、边界和 provenance。所需能力/角色缺失在 plans.ts146–154 拒绝。
3. **任务启动**：[worker.ts:478–509](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L478-L509>) 检查 queued/cloud、项目/角色/来源及实时方案；[worker.ts:526–556](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L526-L556>) 失败先进入 cancelled/reconciling 并返回，只有通过后才 claimCapacity/task.started。旧 snapshot 并非此处当前授权来源。
4. **本轮最强付费请求入口**：[worker.ts:740–750](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L740-L750>) 将 runtime requestAuthority 接到 authorizeInference；[worker.ts:1131–1176](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L1131-L1176>) 调当前方案/资源/能力/租约门；[worker.ts:1178–1239](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L1178-L1239>) 校验具体 task/tenant/project/actor/capability/model/attempt/fencing 和 reserved 后准入，并将第二次 authorize 闭包传给 permit。[provider-request-control.ts:118–128](<D:/dev/copypaste/企业agent/workmate/backend/src/provider-request-control.ts#L118-L128>) 已读实际 permit 接口与 admission/nonce 拒绝门。**不把 callback 接线等同已证明 transport 在实际发送前调用它；此处保留 unknown。**

## 负向 / 撤销边界
- 合法顺序：有效时创建 → 排队 → 到期后的新事务启动。[vip.ts:131–147](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L131-L147>) 排除旧到期 grant；若其余/默认方案没有所需能力/角色，[plans.ts:146–154](<D:/dev/copypaste/企业agent/workmate/backend/src/plans.ts#L146-L154>) 拒绝，[worker.ts:503–543](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L503-L543>) 不能进入后续容量领取。到期不等于全部拒绝：其他有效 grant 或 starter 可能合法放行，不能把这个事实当缺陷。
- 保留旧 plan_snapshot/预留 → grant 被撤销/暂停且视图投影为非 active → 后续所读请求重算当前方案。[worker.ts:1142–1148](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L1142-L1148>)、[worker.ts:1184–1239](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L1184-L1239>) 中 reserved 仅是必要条件，不覆盖实时授权；当前方案不足时准入抛错，permit 还接了再次重验闭包。行政 mutation/视图投影和最终 dispatch 的调用行为未闭合。
- 未来 starts_at 不满足当前行过滤；历史 plan_body 缺失触发 PLAN_RECONCILIATION_REQUIRED（[vip.ts:131–147](<D:/dev/copypaste/企业agent/workmate/backend/src/vip.ts#L131-L147>)），非默认放宽。

## 未闭合（不是新缺陷）
- entitlement_access 视图、publishedLegacyDefinition 实际 callee 未读；因此原 granted plan_version/body 不可变绑定、撤销投影和具体 fallback 仍 unknown。
- 资源/已验证能力/预算/本地授权完整交集 callee、所有 kernel/native gate、全部 paid 工具、媒体团队和未来 schedule 未遍历。
- 冻结在途 reservation 的实际定价/扣费/退款/unknown 对账结算未闭合；仅保存 snapshot 与检查 reserved 不足以证明财务冻结正确。
- 无实际运行/并发/race/生产证据；unknown 不可当 0。没有候选，未启动双反证，confirmed=0。

## 保留状态
215 published54/20、220 privacy 独立开发、原102/32/89、061–072 未定、059 optional、REQ095 原12accepted 全部不变；完整 qualification open，原历史 unknown 及其外部凭据要求保留。唯一写入本补充 MD 与 [结构化报告](<D:/dev/copypaste/企业agent/analysis/development-221/supplemental-REQ-102.json>)。
