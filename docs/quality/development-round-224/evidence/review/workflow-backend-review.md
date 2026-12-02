# Development 224 — Workflow backend bounded review

结论：当前 failure review 不是同 child exact repair；本轮只给最小设计，未改产品或测试，未执行任何类型检查、测试、构建、应用、DB、进程、浏览器、网络或虚拟化操作。达到 8 个实际源文件上限后停止读取并输出本报告。baseline 由父代理提供：backend 8748c285 / desktop 13ce9782 / main/docs 7f77d99f，未自行验证 git 或 remote。

## 规范先反证

[205-call-scoped-delivery.md](../../workmate/main/docs/requirements/205-call-scoped-delivery.md#L6) 第2/3/4/7条及英文第13/17行要求：只允许同任务、同工具、server-confirmed not_performed 的显式关联修正，原权限与原预算不变；unknown 对账而不重放；等待、新turn及活动清理不能清除义务。它没有显式写明必须支持 native workflow child，因此现有排除不能直接判为需求违约或可利用漏洞。DEV01为父代理提供的二手依据：[206-development-gap-closure.md:17](../../workmate/main/docs/requirements/206-development-gap-closure.md#L17)，未作为第9文件读取。

## 当前控制流与反证

- [desktop-workflows.ts:49](../../workmate/backend/src/desktop-workflows.ts#L49)声明 root→run→child；[active parent guard:62](../../workmate/backend/src/desktop-workflows.ts#L62)要求精确 active_task/cursor、authorized running run、active root、root lease/credential 存活。[advance:269](../../workmate/backend/src/desktop-workflows.ts#L269)实际锁 child/task execution 后，只对 running/queued 返回 wait；needs_input 会落入非成功分支。
- [non-success:274](../../workmate/backend/src/desktop-workflows.ts#L274)调用 reviewableWorkflowFailure；返回 true 时清 active_task、cursor+1 并进入 awaiting_approval，false 时 fail run。[decision:247](../../workmate/backend/src/desktop-workflows.ts#L247)批准 failure_review 会写 skipped_failed_step / automatically_replayed:false，cursor不会退回原步骤。这是允许跳过已知失败的流程，不是同 child 修正。callee [workflow-handoffs.ts:121](../../workmate/backend/src/workflow-handoffs.ts#L121)函数体因输出截断未进入可见证据，不能推断其全部准入规则。
- [success path:282](../../workmate/backend/src/desktop-workflows.ts#L282)先等/核对视频，再调用 [captureWorkflowOutput:29](../../workmate/backend/src/workflow-handoffs.ts#L29)，之后才 [cursor+1:289](../../workmate/backend/src/desktop-workflows.ts#L289)。该 callee 真实检查来源并存储输出；[bindWorkflowInputs:59](../../workmate/backend/src/workflow-handoffs.ts#L59)只消费成功的 exact-version 前序文件。finish ledger 实现未读，不能用这些函数名代替其证明。
- [desktop-repair-scope.ts:5](../../workmate/backend/src/desktop-repair-scope.ts#L5)与[SQL169:17](../../workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L17)共同排除 workflow/team/GEO 等 special lineage。普通 sequential 仅允许 succeeded/finished/settled 同角色同会话祖先；原生 workflow root 是仍运行的治理任务，child具有独立 step reservation、[独立 local_session:323](../../workmate/backend/src/desktop-workflows.ts#L323)和输入绑定。直接删除 workflow 正则既不能建立 governance proof，也不能满足这些祖先前提。
- [SQL170:81](../../workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L81)由169派生，仅扩展 startup provenance，保留 special 排除；[startup2:65](../../workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L65)仍不允许 parent task。当前提议明确只 startup1 child，不借223 startup2能力扩大范围。
- [continuation schema:19](../../workmate/backend/src/desktop-repair-continuation.ts#L19)要求 failed/not_performed/repairable/partial:false；[known idle:65](../../workmate/backend/src/desktop-repair-continuation.ts#L65)要求原 reserved hold和累计用量安全；[checkpoint:118](../../workmate/backend/src/desktop-repair-continuation.ts#L118)在close之前失效旧凭证，[waiting:140](../../workmate/backend/src/desktop-repair-continuation.ts#L140)使同task needs_input，[one permit:163](../../workmate/backend/src/desktop-repair-continuation.ts#L163)保留任务/hold/deadline/attempt。这些可复用，但 hooks 的实际锁/授权/capacity及finish调用实现未读。

## 最小可评审 contract（未实施）

1. 只支持 ordinary desktop native workflow 中一个 codex child 的原始 startup1、task attempt1、首次 completed native turn。排除 startup2 child、newchild/retrylineage以及 team/group/GEO/solution/handoff/schedule/revision/dispatch，root也不能混入这些治理。只准精确既有 native workflow id/cursor/contract/predecessor metadata，不全局放宽special正则。
2. completed turn 不等于 tool未执行。必须由服务器核对持久逐调用ledger中同task、同registered tool、未解决、confirmed not_performed、repairable且无partial的精确失败参考号。unknown/accepted/partial只查原receipt，不产生新操作，不清成本/partial/其他失败义务。
3. 每个checkpoint、continuation、inference/company admission及其revalidation、finish/cancel都使用root task/execution→run→child task/execution→repair/hold的既有已验证锁顺序；禁止锁完child后再补父锁。固定root/run/child identity、run revision/cursor/active_task、workflow version/definition hash、role hash、input contract/hash及source authority。保留child自己的原local_session，不要求等于root session。
4. root保持running+active+未取消，run保持authorized/running/active，active_task精确等于child且cursor一致；root及child各自lease/credential/deadline有效，来源/权限/contract继续有效。child完成首turn发现exact failure后：先invalidate credential→safe close→known idle accounting→同child needs_input/repair_pending。suspending/waiting/preparing/admitted期间run state/revision/cursor/active_task/results冻结；advance只能返回wait/input，不能fail、skip、capture、enqueue或advance。
5. owning desktop使用具名 io.ask 或同等显式客户输入收一次 correction；模型批准、workflow failure-review批准都不算。一次持久revision-bound permit→新fence/token但不延原expiry→同child同thread/session修正turn。无新task、attempt、hold、budget或retry lineage。same-key/same-digest replay只返回同一permit，changed digest/grant/session/run binding和第二次permit拒绝。
6. child修正仍失败时保留原义务；unknown/partial停在原receipt对账，不自动再试。只有child successful finish、独立持久ledger未解决项为零、delivery/source/usage全部核对后，才能走已有capture output再advance一次。root/run/工作流来源撤销、取消、抹除、过期必须关闭permit并阻止后续dispatch/advance。
7. root原reservation与lease独立维持，不能借父hold支撑child。child原step reservation保持reserved，已知累计费用+剩余容量受原step budget限制；未知费用/inflight/missing或reconciling hold/额度耗尽一律拒绝。不延TTL、不改费用确认、不变grant revision/mode；failure ref不是权限。

## 必须补齐的负向、撤销与预算证明（仅设计，未写/跑测试）

- eligibility：startup2 child、mixed special lineage在TS及直接SQL都拒绝；wrong run/child/cursor/active_task/revision/hash/role/source拒绝；mistyped ref不制造phantom obligation，unknown/partial/changed-args duplicate不变成可重做。
- 状态与一次性：checkpoint之后同child needs_input、run四元组与results完全不变；advance在waiting/preparing只wait无新child/no capture/no cursor increment；显式owning customer correction恰好一permit；并发continuation、相同key replay、重复turn-admission不产生第二permit；失败义务保留，独立成功不清其他项，finish核对成功后只advance一次。
- revocation/race：root cancel/erasure/withdrawal、workflow deletion、source withdrawal、permission/role变更在checkpoint/close/wait/admission/finish各阶段阻止dispatch与advance；root或child lease/credential/deadline过期不刷新；close不确定时旧凭证不可恢复；root-stop与repair/advance并发没有child→root锁，媒体无迟到发布。
- budget/storage：前后root与child hold id/amount、step budget、attempt、deadline、lineage不变，无新reserve；limit reached/unknown spend/missing或settled/reconciling hold全部拒绝；direct SQL不能伪造workflow proof、身份、单次permit或单调状态，不能削弱ordinary guards。[现有workflow测试:184](../../workmate/backend/tests/desktop-workflows.test.ts#L184)仅可见reconciliation失败和hold仍reconciling断言，不代表新contract已获验证。

## actual证据范围与unknown

实际读取8文件：205需求、desktop-workflows、desktop-repair-scope、desktop-repair-continuation、SQL169、SQL170、desktop-workflows.test、workflow-handoffs。完整路径和可见行证据见同名JSON evidence。测试全文及部分source工具交付被截断，所有未可见body保持unknown。native workflow SQL exactmeta未读；定向*<native-workflow>*文件名搜索无匹配不是absence。SQL168/133、own/authorize/capacity/finish、全部inference/company admission caller以及desktop io.ask consumer未读。DEV01是父代理二手引用。不得凭本次报告批准产品改动或宣称完整安全证明。

最终裁决：不移除现有排除，不将failure-review当作exact repair。将增量限制为startup1 ordinary native workflow codex child、原失败精确修正、同child一次显式输入/permit、父run冻结到成功finish，原权限/来源/hold/lease始终有效。当前没有确认可利用安全漏洞；实现批准需补齐上述unknown及负向证明。
