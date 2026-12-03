# DEV225 SQL fix bounded static review

结论：本轮六个实现文件内未确认可成立的修复回归。最强候选是 recovered startup2 在 repair.source B 转到 current fence C 后，workflow hash 改用 C，导致原 child 无法继续或 finish；现有代码有明确反证，见 C3。此结论仅为有界静态审查，不代表运行通过，也不认证未读取的完整 hooks、DDL 或客户端实际 ready 来源。

## 边界与方法

唯一根为 D:/dev/copypaste/企业agent；控制契约为 [implementation-contract.json:8](<D:/dev/copypaste/企业agent/analysis/development-225/implementation-contract.json#L8>)、[implementation-contract.json:23](<D:/dev/copypaste/企业agent/analysis/development-225/implementation-contract.json#L23>)。加载 security-review 与 audit-context-building，先建立函数假设和调用关系，再反证候选。因用户只授权两个输出且本代理禁止再派生子代理，未使用 skill 的额外 dossier/分派流程。六个实现 actual files 已达 cap：[172-desktop-workflow-recovered-repair.sql:1](<D:/dev/copypaste/企业agent/workmate/backend/migrations/172-desktop-workflow-recovered-repair.sql#L1>)、[171-desktop-workflow-child-repair.sql:1](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L1>)、[170-desktop-recovered-first-turn-repair.sql:1](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L1>)、[169-desktop-repair-sequential-scope.sql:1](<D:/dev/copypaste/企业agent/workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L1>)、[desktop-repair-scope.ts:1](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L1>)、[desktop-repair-continuation.ts:1](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L1>)。控制文件和两项 skill 为显式授权的控制输入，不算额外实现文件。首次 read 的 limit=10000 被参数校验拒绝，改为合法 limit 后读取；没有额外文件兜底。

未执行 tests/types/build、DB/API、进程/命令、网络、浏览器或虚拟化；未写产品或测试。本报告不宣称检查了 git 差异或基线文件摘要。达到六文件上限即停止读取并落报告。

## 调用上下文

repair 的三类写入口分段调用 assertDesktopRepairScope：checkpoint 首次/授权后/close 后见 [desktop-repair-continuation.ts:106](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L106>)、[desktop-repair-continuation.ts:113](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L113>)、[desktop-repair-continuation.ts:137](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L137>)；continuation 见 [desktop-repair-continuation.ts:160](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L160>)、[desktop-repair-continuation.ts:163](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L163>)；turn admission 见 [desktop-repair-continuation.ts:186](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L186>)。scope 首先要求 startup source 的 SQL 返回值严格为 true，workflow 分支还要求 matches 严格为 true，见 [desktop-repair-scope.ts:58](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L58>)。workflow matches224 → scope224 → live source224 → core225(false)；finish source224 → core225(true)。core225 的 startup2 → source223 → recovery_digest223；digest 直接读取 task/execution/recovery 行，不回调 workflow core，见 [170-desktop-recovered-first-turn-repair.sql:10](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L10>)、[170-desktop-recovered-first-turn-repair.sql:66](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L66>)、[171-desktop-workflow-child-repair.sql:89](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L89>)、[172-desktop-workflow-recovered-repair.sql:30](<D:/dev/copypaste/企业agent/workmate/backend/migrations/172-desktop-workflow-recovered-repair.sql#L30>)。

## 候选与反证

### C1 — startup2 仅靠 attempt=2 或 helper=true 放行（反证成立）

候选：新 core 扩到 1|2 会绕过 actual ready 或其余 workflow 约束。

证据与反证：[172-desktop-workflow-recovered-repair.sql:11](<D:/dev/copypaste/企业agent/workmate/backend/migrations/172-desktop-workflow-recovered-repair.sql#L11>) 的唯一 startup anchor 被替换为 attempt 非 1|2 拒绝，且 attempt2 时 source223 IS NOT TRUE 拒绝（14 行）。source223 不是单纯返回 attempt：[170-desktop-recovered-first-turn-repair.sql:65](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L65>) 调用 recovery_digest；[170-desktop-recovered-first-turn-repair.sql:17](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L17>) 至 33 行要求原 attempt1/task、无 parent、同 owner/actor/tenant/project、startup2、turn_admitted、非空 contract/turn/deadline、recovery.state=ready、finished_at 非空、target B 匹配且 source 不等于 B、safe=true、task/worker/fence 精确一致、turn_admitted=false，以及六类操作计数严格为 JSON 0。core 保留 child/root/run/version、双 hold、session/native identity 与排除特殊 lineage 的约束，见 [171-desktop-workflow-child-repair.sql:19](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L19>) 至 62 行。单个 helper=true 不足以取得 repair 或付费授权。

限制：持久化 ready 的原始写入 guard、main-process actual ready、完整 admission/revalidation hooks 不在本轮六文件内；不据此声称缺少它们，也不宣称完成全链验证。

### C2 — source223 因 parent 拦住普通 workflow child（明确否定）

[171-desktop-workflow-child-repair.sql:20](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L20>) 的普通 native workflow child 自身要求 parent_id IS NULL；它通过 desktop_workflow_run_id 关联父 run/root，而非 parent_id。[170-desktop-recovered-first-turn-repair.sql:18](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L18>)、[170-desktop-recovered-first-turn-repair.sql:65](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L65>) 只排除非空 parent。source223/digest 没有扫描或排除 workflow 列；workflow 全面排除位于旧 sequential scope211 的 [169-desktop-repair-sequential-scope.sql:17](<D:/dev/copypaste/企业agent/workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L17>)，SQL171 的 [171-desktop-workflow-child-repair.sql:95](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L95>) 已将 workflow 分流到新 core。因此不能把原170描述为“step2 被 parent 阻塞”。

### C3 — B→C 后 recovery hash 漂移（最强候选，反证成立）

before record：source223 使用 t.fencing_token B；after record：[170-desktop-recovered-first-turn-repair.sql:66](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L66>) 固定 r.source_fencing_token B。core225 私有 payload 的 recovery_digest 同样 coalesce(saved.source_fencing_token,t.fencing_token)，见 [172-desktop-workflow-recovered-repair.sql:21](<D:/dev/copypaste/企业agent/workmate/backend/migrations/172-desktop-workflow-recovered-repair.sql#L21>)。[desktop-repair-continuation.ts:129](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L129>) 将 checkpoint 当时 fence B 存入 source；[desktop-repair-continuation.ts:170](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L170>) 仅在 waiting 的 source B 仍等于当前 fence 时准备；[desktop-repair-continuation.ts:173](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L173>) 先保存唯一 target C，再交给 capacity hook；[desktop-repair-continuation.ts:188](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L188>) 要求修复 turn 使用同一个 target C/current C。source223 在 preparing 接受 B 或 C、turn_admitted 只接受 C、closed 接受 target 或未转移时 source，见 [170-desktop-recovered-first-turn-repair.sql:72](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L72>)。摘要输入没有 current task fence，见 [170-desktop-recovered-first-turn-repair.sql:36](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L36>)。C 的旋转不会因这次修复把 startup recovery 身份改为 C。

假设：capacity hook 实际 fence 更新行为属于未读依赖；这里仅证明已读代码的 B 选择和 C 校验，无运行断言。

### C4 — startup1 hash 或 outward7 字段改变（反证成立）

outward source 原六字段由 [171-desktop-workflow-child-repair.sql:63](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L63>) 构造，最后追加 source_sha256 成七字段。SQL172 仅替换私有 jsonb_build_object('source',source, 的 source 值；startup1 的 CASE 分支逐字返回 source，既不增加 null recovery 键，也不拼接对象，见 [172-desktop-workflow-recovered-repair.sql:18](<D:/dev/copypaste/企业agent/workmate/backend/migrations/172-desktop-workflow-recovered-repair.sql#L18>) 至 23 行。后续 role_hash 至 root_budget 以及 ::text → UTF8 → sha256 → hex 外层均由已安装 core224 原样继承。故对同一合法 startup1 行，private JSONB 值及其 hash 输入文本与原171相同；这里没有计算/运行实际 hash。

原171 hash 输入保留表达式（原 source 分支下）：

```sql
jsonb_build_object('source',source,
  'role_hash',t.role_hash,'input_context',t.input_context,'results',r.results,'root_fence',root.fencing_token,
  'root_contract',rd.startup_contract_sha256,'child_contract',d.startup_contract_sha256,'child_startup_turn',d.startup_turn_key,
  'child_session',d.local_session_id,'root_session',rd.local_session_id,'family',d.native_family_id,'device',d.device_id,
  'workspace',d.workspace_hash,'runtime',d.runtime_sha256,'child_budget',t.budget_micros,
  'child_deadline_epoch',extract(epoch FROM d.startup_deadline_at),'root_budget',root.budget_micros)::text
```

七个 outward keys 仍为 run_id、root_task_id、cursor、run_revision、definition_sha256、input_hash、source_sha256；新增 startup_recovery_sha256 只进入私有 hash 中的 source，不被 RETURN 的 source||hash 带出。公有投影类型与原数据投影见 [desktop-repair-continuation.ts:41](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L41>)、[desktop-repair-continuation.ts:49](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L49>)；没有把 recovery.proof 导出。

### C5 — finish closed 私有证明放宽 inference，或 closed 无法完成（反证成立；完整 finish hook 未评）

core224 的 terminal 例外只在 p_finalizing 且 execution stopping、repair closed、client_report.status completed、存在 closed workflow source 时生效；finalizing 还额外拒绝非 stopping/非 closed/缺 report，见 [171-desktop-workflow-child-repair.sql:26](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L26>)。SQL172 的两个 wrapper 分别固定 false/true，见 [172-desktop-workflow-recovered-repair.sql:30](<D:/dev/copypaste/企业agent/workmate/backend/migrations/172-desktop-workflow-recovered-repair.sql#L30>)、[172-desktop-workflow-recovered-repair.sql:36](<D:/dev/copypaste/企业agent/workmate/backend/migrations/172-desktop-workflow-recovered-repair.sql#L36>)，所以 live source 在 stopping/closed 仍拒绝。source223 对 closed 保留 target/source fence 验证，且 digest 不要求 execution.state=running，见 [170-desktop-recovered-first-turn-repair.sql:17](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L17>) 至 33 行与 [170-desktop-recovered-first-turn-repair.sql:75](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L75>)；因此增加 recovered2 检查本身不导致 terminal 状态必死。[desktop-repair-continuation.ts:59](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L59>) 的 repair authority 只接受 none/turn_admitted，closed 被拒绝。已有 finish helper 的存在不能当作 paid inference 许可。

限制：实际 finish route 是否只在对应事务状态调用私有 helper 未读取；该问题保留为 coverage boundary，不构造缺失结论。

### C6 — NULL/privilege/循环调用回归（本轮有直接反证）

新增 SQL172 用 IS NOT TRUE 防 NULL，不是 NOT helper。TS [desktop-repair-scope.ts:61](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L61>)、[desktop-repair-scope.ts:63](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L63>) 对 startup/workflow helpers 都用 !== true，false/null/undefined 均拒绝，祖先 content helper [desktop-repair-scope.ts:69](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L69>) 同理。source223 中存在旧的普通比较/返回表达式，不能孤立将其 true 当作充分条件；workflow 路径必须继续通过完整 core，并与已存 source 比较（[171-desktop-workflow-child-repair.sql:96](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L96>) 至 99 行）。本轮不凭未读 schema 假造 NULL 可达状态，也不认证所有未读 hooks 的 NULL 行为。

SQL172 的 core225、live/finish wrappers 均 SECURITY DEFINER、search_path=pg_catalog,public、row_security=on，并设 owner cp_control，REVOKE PUBLIC/cp_app/cp_queue，仅 GRANT cp_control，见 [172-desktop-workflow-recovered-repair.sql:26](<D:/dev/copypaste/企业agent/workmate/backend/migrations/172-desktop-workflow-recovered-repair.sql#L26>) 至 41 行及继承 core 的 [171-desktop-workflow-child-repair.sql:6](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L6>)。保留给 cp_app 的只有既有 scoped 布尔 source223/matches224，分别受 tenant+actor/private/content 检查（[170-desktop-recovered-first-turn-repair.sql:59](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L59>)、[171-desktop-workflow-child-repair.sql:112](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L112>)），未新增 cp_app 私有 source/digest 权限。静态调用图如上没有 source223→workflow→source223 的回边；未知外部依赖不等于确认无循环。

## SQL172 派生与发布历史

[172-desktop-workflow-recovered-repair.sql:6](<D:/dev/copypaste/企业agent/workmate/backend/migrations/172-desktop-workflow-recovered-repair.sql#L6>) 从原 core224 读取定义；函数名、startup predicate、private hash payload 三个锚点各要求恰好出现一次（8、12、19 行），失败抛异常，替换后只执行新 core225。旧 core224 未被替换；公开224 live/finish wrapper 按控制契约显式转指新 core。SQL172 文本不 UPDATE/ALTER 表、不重写 SQL001–171、不修改 startup recovery helper 或收费 reservation 函数。该结论是文本作用域事实，不是已部署 DB 状态、完整基线字节或 migration transaction 的运行证明。

## 判定与后续边界

confirmed findings: 0。strong candidates: 6，均有定位和具体反证，未把未知当作缺陷。没有给出 runtime pass、完整 suite pass、客户端 actual ready 已证实、或全 hooks 审查完成的结论。若后续需要认证完整目标，应由 lead 在已有授权范围内将实际 main-process ready、全部 paid admission/revalidation、finish route 的调用证据及真实迁移/HTTP结果与本报告对应；本轮 cap 到达后不继续扩读。
