# 独立只读反证：TRACE01 / TRACE02

- 审查者：r207-fairness-refuter；2026-12-01，10分钟收口。
- 已加载 spec-to-code-compliance。本轮只读源码，唯一写入是本目录两份报告。没有运行测试、构建、服务、生产API、浏览器、Docker/WSL/虚拟化。
- 行号为本轮实际读取时的源码，不是并发修改后的原子快照。详见[结构化证据](<fairness-refutation.json>)。

## 判定

| 候选 | 结论 | 范围 |
| --- | --- | --- |
| TRACE01 | **qualified** | private/shared 固定前20条造成持续无推进的机制均成立；“run21永远不启动”必须限定旧20仍running且通过权限/定义/保留期等门。私有origin过期可使旧run失败出队，不接受无条件永久论断。 |
| TRACE02 | **confirmed（静态条件证明）** | 共享手动run未冻结workflow_version与role_hashes；后续child按当时installed current取角色。升级/重启发生在两个步骤之间可漂移。未实测。 |

## TRACE01：不以 LIMIT 独断

### 真实调用和数据库状态

- [worker.ts:217–243](<../../workmate/backend/src/worker.ts#L217-L243>)创建1秒dispatch定时器并有进程实例内防重入；[405–443](<../../workmate/backend/src/worker.ts#L405-L443>)明确await advanceWorkflows。
- [business.ts:905–925](<../../workmate/backend/src/business.ts#L905-L925>)先私有、再共享两独立池。共享running/cloud/private_owner IS NULL按created_at全局取20；[958–973](<../../workmate/backend/src/business.ts#L958-L973>)active child queued/running/awaiting_approval/paused/needs_input直接return。
- 私有[cloud-workflows.ts:881–896](<../../workmate/backend/src/cloud-workflows.ts#L881-L896>)同型global前20；[923–939](<../../workmate/backend/src/cloud-workflows.ts#L923-L939>)等待child直接return，不改run state/created_at/revision。
- [基础schema:147–152](<../../workmate/backend/migrations/001-foundation.sql#L147-L152>)created_at默认now。推进代码不轮转created_at；基础run无updated_at。仅改无关updated_at也不影响现有ORDER BY。
- source query是control pool外部查询；后续[db.ts:24–62](<../../workmate/backend/src/db.ts#L24-L62>)每候选单独BEGIN并设tenant/actor。SKIP LOCKED只在已选20的逐ID查询生效：不会补第21。多个worker同样先读这20，不能以并发锁反证公平性。

### 合法可达路径

1. 以20个不同tenant/user配额范围或明确较高方案建立20个流程；权限、余额、角色都正常。
2. 每个流程先入一个codex child，再经正常控制暂停queued child，或在已计量回合进入needs_input；可顺序累积，完全不需要20个同时执行。
3. 此后创建/批准run21（codex步骤、无child），保证其自身额度资金正常。
4. 扫描一直选较旧20，均在child等待分支return。只要旧20的running和valid条件保持，run21没有enqueue入口。

暂停合法性见[task-control.ts:110–162](<../../workmate/backend/src/task-control.ts#L110-L162>)、[task-pause.ts:19–41](<../../workmate/backend/src/task-pause.ts#L19-L41>)；补输入状态见[paid-task-inputs.ts:272–302](<../../workmate/backend/src/paid-task-inputs.ts#L272-L302>)。这是静态固定点构造，不是已运行的21任务证据。

### 已尝试反证

- **全局10槽不构成反证。** [plans.ts:72–125](<../../workmate/backend/src/plans.ts#L72-L125>)是tenant+user持有任务配额，不是全局run上限；[SQL029:18–28](<../../workmate/backend/migrations/029-execution-capacity.sql#L18-L28>)是执行槽；最新[SQL162:5–25](<../../workmate/backend/migrations/162-terminated-desktop-execution-capacity.sql#L5-L25>)非reconciling仅running且attempt>0占槽，paused/needs_input不占。跨用户/企业可积累20合法等待run。
- **未找到child-done旁路。** backend/src全文检索onChildDone/onChild/childDone无结果；实际[worker finish:1057–1095](<../../workmate/backend/src/worker.ts#L1057-L1095>)写task结算/事件而不推进workflow。私有[child绑定/取消触发器:108–138](<../../workmate/backend/migrations/105-private-cloud-workflows.sql#L108-L138>)也不是child完成推进。outbox公平只在child已存在后生效，不能生成run21的child。
- **私有的“永远”过强。** [runInputs:640–673](<../../workmate/backend/src/cloud-workflows.ts#L640-L673>)要求origin succeeded、active、未过期，定义/role_hashes固定且项目权限正常；[910–920](<../../workmate/backend/src/cloud-workflows.ts#L910-L920>)每轮重验，异常[1091–1107](<../../workmate/backend/src/cloud-workflows.ts#L1091-L1107>)可fail移出。删除/撤权/过期/完成/取消都可破坏阻塞固定点。
- **不要混淆workflow approval与child approval。** workflow本身awaiting_approval不在running扫描池；阻塞者是run仍running而child等待。共享[939–955](<../../workmate/backend/src/business.ts#L939-L955>)仍会检查权限和published workflow，失败也可退出。
- **两池独立。** 20个私有blocker不直接占共享20的名额。没有证明所有部署或所有未来状态永久饥饿。

需求支撑：[NFR企业公平:21](<../../workmate/docs/docs/requirements/02-nonfunctional-and-service-levels.md#L21>)；现有[outbox有界交错:28–36](<../../workmate/docs/docs/technical/23-execution-capacity-and-fair-dispatch.md#L28-L36>)不是流程未创建child的补救。

## TRACE01 最小修审查（只读设计建议，不是verified）

建议独立、control-only持久maintenance表，以run_id保存checked_at。每池短control事务LEFT JOIN全running/cloud集合，按checked_at ASC NULLS FIRST,run.created_at,run.id选20，FOR UPDATE OF run SKIP LOCKED；同事务upsert checked_at后commit，再保留原tenant/actor业务事务及全部重验。

- 不touch业务created_at/revision；checked_at是巡检不是业务进展。历史迁移不能改，向前新增167。
- 必须保留waiting run轮询，以及时处理撤权/定义/来源过期；不能简单WHERE排除等待child。
- SKIP LOCKED应在global LIMIT选择处，使锁住的旧行可以真正让后面行补位。
- claim提交与业务处理之间不是执行租约，多worker可重领同ID。保留原run行锁、cursor绑定、child唯一及幂等预留。
- WeakMap keyset轮转足以解除稳定Database实例有限集合head-of-line，但重启丢位置，不能声称持久全局公平；本轮durable表更稳。
- **额外边界：NULLS FIRST在有限backlog足够，不证明持续过载公平。** 若永远有足额未巡检new行，已checked老run仍可能迟迟轮不到；要求持续新流量下也不饥饿时，应限制新 admission或新/旧通道交错。不要以本轮修冒充完整NFR/SLO。

### Required验证（全部not_run）

1. private/shared各20合法paused/needs_input + run21，有限completed sweeps内为21建child；同created_at和微秒时间戳、id稳定tie-break、>40轮转。
2. 两worker/两Database、锁住最老run后补位、claim后处理重叠、无重复child/预留；claim后崩溃最终重巡。
3. 重启后保留metadata；source/auth/role/definition/保留期撤销仍取消/失败；reconciling不重放、approval不绕过。
4. app/queue不能读写control-only metadata，private actor/RLS不变；166→167新旧数据库迁移，created_at/revision不因claim改变。
5. 若宣称持续新流量公平，另外测试NULLS FIRST过载反例，不能只测静态21条。

## TRACE02 快速独立反证

- 权威[REQ-032:154](<../../workmate/docs/docs/requirements/01-srs.md#L154>)明确每次运行冻结版本，涵盖版本化步骤/工具范围；不排除共享手动复用。
- [business.ts:451–491](<../../workmate/backend/src/business.ts#L451-L491>)手动run INSERT只复制definition，不写workflow_version/role_hashes；[SQL009:38–39](<../../workmate/backend/migrations/009-workflow-schedules.sql#L38-L39>)使它们NULL/{}。
- [business.ts:1050–1083](<../../workmate/backend/src/business.ts#L1050-L1083>)使用r.role_hashes[role]；缺项undefined时[Catalog:651–675](<../../workmate/backend/src/catalog.ts#L651-L675>)取installed current而非historical。
- [task-service.ts:193–204](<../../workmate/backend/src/task-service.ts#L193-L204>)再次按options hash或current解析；[267–276](<../../workmate/backend/src/task-service.ts#L267-L276>)仅每个child创建时冻结digest。
- scheduled[98–131](<../../workmate/backend/src/schedules.ts#L98-L131>)/[823–836](<../../workmate/backend/src/schedules.ts#L823-L836>)、private[211–255](<../../workmate/backend/src/cloud-workflows.ts#L211-L255>)明确冻结，不能反证手动遗漏。

最小可达构造：codex(A)→approval→codex(A)；手动创建run后先完成第一child，升级/重启worker使同key版本B成为current（A可仍被保留），再正常批准下一步；后续child取B。已创建child自己的hash固定只保护它，不保护后续child。目录本身在内存加载，**没有声称常驻进程自动热变**。没有codex步骤的run不存在该角色漂移后果。

最小修：同手动run事务读取/锁定published定义与w.version，解析每codex role并保存digest、校验精确boundSkills/enabled，然后一次INSERT definition/workflow_version/role_hashes；执行时权限/角色可用性/方案继续重验。旧空hash run不能悄悄填current并冒称历史freeze，需明确legacy停止/复核策略。

Required验证not_run：run接受后及approval间部署current B；后续仍A或旧版不可用时明确fail，不偷换B；assistant special case、技能绑定、禁用/撤权；幂等replay绑定不变；无codex、重复角色、并发定义更新；scheduled/private不退化。

## 调查限制

首次全树grep含node_modules超时，后改限定backend/src和migrations；猜测delegation.ts/task-state.ts不存在，未以该失败证明旁路不存在。只使用找到并读取的实际文件作肯定证据。未运行任何测试/服务，所有修复建议及验证项目均为提案。
