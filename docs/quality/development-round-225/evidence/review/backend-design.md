# Development 225 后端设计与反证 — FINAL

结论：支持仅新增未来 SQL172 的窄设计。保留 SQL001–171、223 helpers 与 old core224；由 core224 派生新 core225，仅允许普通 native workflow codex child 的 startup2 在真实 ready recovery、历史零 admission 证明及原 turn admission 后进入同 task 的一次 exact repair。这里只完成源码阅读、设计和反证，不声称实现、SQL执行、测试通过或 native E2E。

本轮实际读取六个产品文件；所有产品路径均为完整绝对路径。baseline backend 588a3aba、desktop c67ebe0a、main docs 63d3be05、8 clones pushed clean 为父提供上下文，未额外执行 Git 核查。未改产品、types/tests/build，未调用 DB/API/process/browser/network/virtualization；未 root glob。仅写本报告及同目录 JSON。

## Actual 证据

|证据|实际文件及关键位置|事实与保证|
|---|---|---|
|E1|[SQL170](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L10>)；18、24–42、49–79|private digest223 要求 task attempt1、parent_id NULL、ready且finished recovery、正确tenant/actor与A→B、safe=true、worker_attempt=1、turn_admitted=false；六类admission均为JSON数字0。source223在有repair记录后使用 immutable source B；不调用workflow helper。|
|E2|[SQL171](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L6>)；20–70、75–119、121–144|普通workflow child真实parent_id=NULL，靠desktop_workflow_run_id绑定；core224第23行明确限制startup1。保留parent/run/revision/cursor/active_task、角色/输入、父子hold、deadline/source核验；live与finalizing两只private wrapper，matches224仅公开scoped boolean。|
|E3|[repair scope](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L57>)；58–64、82–112|startup为1/2、task attempt1；startup2排除真实parent_id。先source223，workflow再matches224，不会落入普通sequential的special-key过滤；不需要为本目标放宽TS。|
|E4|[repair continuation](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L103>)；18–32、67–73、117–130、157–198|严格failed/not_performed/repairable/nonpartial；server取recovery digest与workflow source。checkpoint/permit/turn各自幂等与一次限制，保留同task、hold、known charge、revision、grant及deadline。|
|E5|[startup recovery](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-startup-recovery.ts#L79>)；108–118、123–159、163–181|A→B先durable fence再close；真实safe proof才ready；不安全则denied/stopping。startup2原turn admission仍须完成；不能伪造ready或用本次repair重算历史zero。|
|E6|[workflow repair assertions](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L16>)；94–167、226–319、323–460、463–544|现有startup1、source/hash/hold/privilege/withdrawal/两阶段finish断言。16–20明确native identity/turn/ledger是synthetic且不启动Codex；本轮只读，未执行。|

## SQL172 最小设计

1. 以 pg_get_functiondef(core224(uuid,boolean)) 派生 core225。函数名、startup gate、必要局部变量声明和完整return/hash block各用完整literal anchor；每个被替换anchor必须恰好出现1次，非1立即抛错并使迁移事务回滚。不是宽泛replace函数名substring，也不重写原迁移。
2. 唯一startup gate由 d.startup_attempt<>1 改为“不是startup1，也不是startup2且source223=true时拒绝”的完整括号表达式，等价于只接纳startup1 OR (startup2 AND desktop_repair_startup_source_223(p_task))。core224其余拒绝、角色/预算/父hold及source检查原样保留。其余special包括team/group/geo/solution/handoff/schedule/revision/dispatch/event_trigger继续排除；不放宽真实parent_id。
3. startup1执行原224 return/hash表达式逐字保留，不能给它增加null键、startup_attempt键、版本前缀、重编码步骤或重写保存的workflow_source。startup2使用相同private payload，额外加入 child_startup_recovery_sha256。digest来自private223：有repair row时取其source_fencing_token B，无row时取当前B；digest为NULL直接拒绝。增加局部变量时也要独一声明anchor并fail closed。外部source仍恰好七键：run_id、root_task_id、cursor、run_revision、definition_sha256、input_hash、source_sha256；private digest不以第八键外泄。
4. 两只现存wrapper都用CREATE OR REPLACE：source_224(uuid) → core225(p_task,false)，finish_source_224(uuid) → core225(p_task,true)。保留签名、owner cp_control、SECURITY DEFINER、固定search_path与row_security及原ACL；newcore225显式REVOKE PUBLIC,cp_app,cp_queue并仅GRANT cp_control。oldcore224定义及ACL保留，scope224/matches224/guard224调用入口不变。
5. SQL223 helpers完全不改。不回填、不清空或重签active startup1 repair rows。新wrapper在相同状态下返回与oldcore224一致的startup1 source，因此waiting/preparing/turn_admitted及已接受但中断的finish均保持有效。

调用图为 matches224 → scope224 → source224 → core225 → startup_source223 → private digest223 → rows；finish_source224 → core225(finalizing=true)。没有core225回调matches224，也没有source223进入workflow scope的回边。

TS六文件证据中已经具备组合所需的分支和双proof采集。ordinary workflow child有业务父root但t.parent_id=NULL，因此“startup2且parent_id不为NULL”的保护无需删除。预期child仍是当前run的exact active_task，root/run不因repair推进；父现有锁/授权链必须沿用。未读额外lock实现/推理handler/finish handler，不对其全部调用覆盖作运行时保证。

## 具体反证与拒绝结果

|反证|具体状态与错误方案|必须保持的结果|
|---|---|---|
|C1 旧行hash升级失效|升级前startup1 waiting行保存H224；给所有payload追加recovery:null后重算H225。scope224第99行因source不等而拒绝原行；preparing/admitted同样受影响。|startup1原表达式逐字且hash相同；不靠rewrite旧行“修复”。旧accepted finish也必须保持。|
|C2 B/C混用|recovery A→B且proof.fence=B；checkpoint.source=B，repair permit旋到C。以current C取digest223会因recovery.target≠C返回NULL。|始终对immutable source B取digest；startup_source223按阶段核对current B/C。不能把C写回source。|
|C3 cyclic SQL|若把source223“补强”为matches224，形成core225→source223→matches224→scope224→source224→core225。|223不改，调用终止于private digest与行读取；不递归。|
|C4 仅改IN(1,2)|无ready row、denied/fenced recovery、safe为文本true、任一count为文本0/NULL/非0也能进入宽松private source，即使后续TS再挡仍不自洽。|core225 startup2同时要求source223；沿用JSON类型精确0、false、true及任务/epoch/actor绑定。|
|C5 历史zero与当前idle混淆|ready发生在原startup2 turn前，之后原turn可以有已知费用并发生exact未执行工具失败。修复时重新要求admission全0会误拒；只信历史zero则会漏掉当前unknown/partial。|历史真实ready proof固定不变；当前仍检查receipt已知、无pending、原reserved hold、剩余budget和非partial失败。unknown/partial不可重放。|
|C6 cp_app权限退化|开放core225/digest给app泄露private来源；反过来撤掉matches224/source223会令cp_app paid inference revalidation无法工作。|private helper仅control；app只调用按tenant/actor/content过滤的boolean，foreign=false。继承cp_queue/PUBLIC拒绝。|
|C7 finish phase混用|已接受report把repair closed、execution stopping，此时normal source故意NULL。只retarget live wrapper会令startup2中断finish失败；把normal放宽为stopping又可能恢复authority；status NULL用<>比较存在三值问题。|两wrapper都retarget，保留finalizing=true、closed original record、exact completed的IS NOT DISTINCT FROM与parent/source约束。finish proof不能授予inference或新turn。|
|C8 只有recovery无父/来源证明|等待或finish两阶段之间撤销固定输入/workflow、父cancel、run revision/cursor/active_task/results改变、role/input/budget/hold/deadline不符；历史ready仍存在。|continuation/admission/inference/成功capture必须失败；保留known charge，不产出成功output、replacement task或重放。来源撤销后可诚实failed收尾。|

## 后续验收规格（仅设计，未执行/未新增tests）

- 原startup2 child通过真实recovery入口得到ready proof与B，再原turn admission，原失败ledger创建checkpoint，waiting→preparing→turn_admitted→finish；task attempt1、parent run/revision/cursor/pending、role/input/budget/hold/deadline保持，permit/turn各一次，拒绝第二repair或未知/partial重放。
- 迁移前startup1 active rows与accepted interrupted finish横跨172，比较oldcore224和core225结果及已保存source，不更新行。startup2新增内部recoverydigest，外部七键不变。
- 无ready、错误原task/fence/actor、任意零proof缺键/错类型、已承认turn后再recovery、过期lease/credential/deadline、撤销source均拒绝；现有immutability guard先拒绝亦为正确反证结果。
- app owner boolean可用、foreign不可枚举，private source/core/digest的app/queue执行权限为拒绝。普通finish与finalizing隔离，malformed/null completed不能得到成功证明；中断finish保持原report hash与known charge、无重复输出/capture。

DEV01由父提供二手实际摘录：[206需求](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/206-development-gap-closure.md#L17>)要求逐调用持久outcome/精确repair原记录对账，新turn等待重启日志清理不丢项，独立成功不清他项，unknown不重做，费用partial保留。此处未读取第七文件；本设计用原记录、once permit/turn、immutable source和known/unknown账务约束承接，不能以成功一次清空其它outcome，也不宣称该需求已实现验收。

最终边界：有条件认可窄SQL172设计；没有产品变更、数据库迁移、运行测试或native执行证明。不扩展new team/native E2E。
