# 210 mandatory 只读核查：4个新source slice

## 结论与边界

**confirmed new=1（lead独立反证确认）；pending=0；absent=0。** lead收口通知：最强approval候选已独立confirmed并在本轮backend＋双UI实施。本代理只记录该协作回执，未复读修复、未运行测试；不将lead的实施或验证冒称本代理完成。本轮仅写本表及[机器台账](<D:/dev/copypaste/企业agent/analysis/development-210/inventory.json>)，不修改产品源码/测试/主文档；不运行测试、服务、API、浏览器、虚拟化或push。读源限定workmate分支窄grep/read，未做root glob或在非Git根运行Git。

- 时间限制如实记载：4个slice后停止源码核查；报告落盘00:42:36，总墙钟约10分54秒，超出10分钟约54秒，未启动第5个slice。
- 已加载spec-to-code-compliance/security-review；depth1和人类4-slice限制下未执行skill全量逐REQ fanout，不冒称完整审计。
- 基线先读[209 inventory](<D:/dev/copypaste/企业agent/analysis/development-209/inventory.md#L103-L109>)、[209 coverage](<D:/dev/copypaste/企业agent/analysis/development-209/inventory.json#L917-L1018>)、[209 remaining](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-209/remaining-work.json#L1-L73>)及[206 current scope](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L1-L100>)/[机器身份](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L1-L84>)。
- **原102条/32组/89 mandatory/12未确认建议/1 optional不变**；059 optional、061–072 unconfirmed、079 mandatory、095原十二条件bounded accepted保留。原owner/remaining/close_criteria按下列scope行号原样继承，不擅改收口条件；full open、外部未配置、未签收、not-run均不是缺代码。
- 本轮4条从209 source-not_assessed中选出：REQ010、004、032、013；避开memory/NATIVE03/root/033/037/019/048/059/061–072。此前未深读仅指208/209补充台账，不宣称历史无人看过。
- **209累计17个局部source slice，不是17条complete。本轮新增4，累计21局部slice；另034 spec-only，67 mandatory source-not_assessed。完整需求通过=0，完整组通过=0。** 85条mandatory本轮未评；全部89条仍not_assessed_as_whole_requirement，全32组not_assessed_as_whole_group。精确ID数组在机器台账。

> 证据时间边界：下列源码行号与序列记录本代理本轮实施前读取时的状态；lead后续并行实施可能改变当前行号/内容。本表不是修复后审查或测试报告，独立反证及实施证据由lead持有。

## 1. REQ-010 — workspace/project workflow审批具体阶段

> 操作授权绑定具体参数、对象和版本，变更后重新判定。— [SRS:132](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L132>)

身份existing_requirement/mandatory=true/confirmed_scope=true；原组06/13/20，原owner/remaining/close见[206:330–346](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L330-L346>)。

### 强保证实读，不把安全门禁缺席凭空推断

- 真实caller：[server:552](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L552>)注册legacy；[Web:2433–2468](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L2433-L2468>)显示run/cursor，按钮POST仅decision。后端[decision:504–535](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L504-L535>)确有requireUser和当前project approve校验；[auth:68–108](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L68-L108>)验证活会话/auth-version/CSRF；[access:7–78](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L7-L78>)验证当前企业/用户/项目动作。
- 对照的强实现确实存在，不当这里已无审批：[plan approve:1345–1549](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1345-L1549>)校验owner、task/plan版本、输入hash、源与上下文后enqueue；[计划页:1576–1612](<D:/dev/copypaste/企业agent/workmate/web/src/persistent-work.tsx#L1576-L1612>)发精确版本/hash/预算。新[private-cloud decision:741–816](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L741-L816>)有revision/cursor/definition/input/budget检查，**但不是legacy shared入口的wrapper**。
- callee：[worker maintenance:419–422](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L419-L422>)→[advanceWorkflows:911–1004](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L911-L1004>)按每个approval停为awaiting；后继[1052–1099](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L1052-L1099>)按保存role创建原run/cursor child；[enqueue:327–371](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L327-L371>)再冻结能力/技能、预留并outbox。

### M210-WORKFLOW-APPROVAL01 — lead已独立confirmed并实施

合法workflow可含多个approval：[schema:197–212](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L197-L212>)。静态序列（未运行）：[approval A, approval B, codex]；A获批后worker走到B；A的旧请求延迟重放/网络重试仍是相同run的{decision:approve}；[UPDATE:518–523](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L518-L523>)只要求当前awaiting并cursor+1，无法区分A和B，于是可能消费B的人工门禁并启动后继付费任务。

这不是未登录越权，不是同child重复收费，也不是“没有版本快照”。问题精确在**旧确认与当时所见审批阶段未绑定**。已read的SQL[094:90–125](<D:/dev/copypaste/企业agent/workmate/backend/migrations/094-desktop-workflow-origin.sql#L90-L125>)、[105:75–106](<D:/dev/copypaste/企业agent/workmate/backend/migrations/105-private-cloud-workflows.sql#L75-L106>)、[126:167–201](<D:/dev/copypaste/企业agent/workmate/backend/migrations/126-private-cloud-events.sql#L167-L201>)和[142:1–32](<D:/dev/copypaste/企业agent/workmate/backend/migrations/142-workflow-contracts.sql#L1-L32>)维护origin/private定义/input身份；未在这些guard看到shared审批阶段token，不能据此宣称已穷尽所有migration。

- **已有test，读断言但未运行：** [207手动snapshot:83–118](<D:/dev/copypaste/企业agent/workmate/backend/tests/workflow-manual-snapshot-207-v1.test.ts#L83-L118>)真实legacy调用保持角色/version，仅单个approval。不同入口的[private-cloud:312–419](<D:/dev/copypaste/企业agent/workmate/backend/tests/cloud-workflows.test.ts#L312-L419>)断言错误cursor/budget409及只有1child；[plan:790–901](<D:/dev/copypaste/企业agent/workmate/backend/tests/persistent-work.test.ts#L790-L901>)断言同plan并发一个execute、变更源后PLAN_STALE。它们不证明legacy跨审批重放安全。
- **searched：** backend/tests的*.test.ts窄grep workflow-runs/.*decision、replayed approval、stale approval；定位desktop拒绝、schedule单审批、207手动单审批，没有定位双approval旧请求重放用例。不把有限检索写成全局test不存在。
- **最小待验证：** A旧请求在B等待时不得推进B/预留/创建child；B新精确cursor/revision/hash只通过一次；同key变body冲突；withdrawn/current权限继续拒绝；native/private不能借shared入口绕行。
- 最初提交反证的最小修复建议为必需expected cursor/revision或独立approval-step ID，加definition hash和持久幂等，并更新真实Web caller；不能仅新增“可选”字段仍让旧空scope通过。先保留合法连续新审批。**本代理未改源码；lead现已通知实施，未由本代理复读或验证。**
- 未评：所有外部publish/budget/sensitive覆盖的完整合同、全部RBAC/生产并发；本slice不判whole REQ partial/implemented。

## 2. REQ-004 — 集成撤权/后续读取

> 撤销连接后禁止新调用。— [SRS:126](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L126>)

mandatory身份及原owner/remaining/close见[206:207–223](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L207-L223>)；原组03/05、Google/Meta管理员＋客户＋连接器QA，B03/B04仍开放。**读到门禁，不确认新缺口。**

- caller：[DELETE:1183–1222](<D:/dev/copypaste/企业agent/workmate/backend/src/connectors.ts#L1183-L1222>) requireUser/manage、锁connection/profile、replay/audit；[connection:82–98](<D:/dev/copypaste/企业agent/workmate/backend/src/connectors.ts#L82-L98>)按tenant/id及projectAccess。
- callee：[SQL072:101–114](<D:/dev/copypaste/企业agent/workmate/backend/migrations/072-marketing-connector-sync.sql#L101-L114>)撤销同事务清secret、递增auth/binding版本、取消queued/running、清lease/cursor、消费OAuth state。[Worker:366–380](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L366-L380>)→[guardedJob:1736–1817](<D:/dev/copypaste/企业agent/workmate/backend/src/connectors.ts#L1736-L1817>)重新检查当前principal/project、租约、连接状态/secret、原auth/binding/config/spec及scope和source。
- [advance:2057–2146](<D:/dev/copypaste/企业agent/workmate/backend/src/connectors.ts#L2057-L2146>)bounded claim、refresh前后与页前检查；[页返回:2212–2283](<D:/dev/copypaste/企业agent/workmate/backend/src/connectors.ts#L2212-L2283>)重验后才存资产。[provider:620–653](<D:/dev/copypaste/企业agent/workmate/backend/src/connector-provider.ts#L620-L653>)/[transport:33–94](<D:/dev/copypaste/企业agent/workmate/backend/src/connector-http.ts#L33-L94>)固定schema/API版本/HTTPS官方主机、拒redirect、timeout；未将客户端host作为权限。
- **已有test且read未运行：** [connectors:548–599](<D:/dev/copypaste/企业agent/workmate/backend/tests/connectors.test.ts#L548-L599>)过期只一request；在途撤权后cancelled、page_count0、secret=NULL、后续无request；[600–649](<D:/dev/copypaste/企业agent/workmate/backend/tests/connectors.test.ts#L600-L649>)scope变更fence旧job，显式retry新ID/新scope。
- 未评：guard事务提交到fetch之间并发窗口、全部OAuth callback/refresh竞争/Admin撤权/所有provider和migration全集。**不宣称原子即时撤权，也不把微小检查/dispatch间隙升成confirmed。** [合同:13–29](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/61-marketing-connector-synchronization.md#L13-L29>)区分每次读前后重验、在途页丢弃、已发布历史快照保留；真实供应商未配置不是缺代码。

## 3. REQ-032 — 长期workflow固定版本与复用

> 流程模板版本化输入输出/步骤/工具/预算/失败处理，每次运行冻结版本并可手动复用。— [SRS:154](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L154>)

mandatory身份、原工作流负责人＋客户系统管理员、remaining/close见[206:782–798](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L782-L798>)。**只审REQ032实际持久模板contract，不提升REQ071云计划建议为mandatory。**

- 手动caller [accept:453–501](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L453-L501>)保存parsed definition、workflow_version、全部role hashes；callee [role snapshot:1–67](<D:/dev/copypaste/企业agent/workmate/backend/src/workflow-role-snapshot.ts#L1-L67>)包含assistant，缺原digest/保留版本显式fail，绝不补current。实际[advance:1052–1099](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L1052-L1099>)向enqueue传原roleHash及run/cursor key。
- 私有路径[build:275–344](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L275-L344>)每tool先authorize，仅execute可写、replay+receipt；[save/publish:419–548](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L419-L548>)CAS新immutable版本，publish不启动收费；[request:206–272](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L206-L272>)绑定published exact version/hash、role与input，已有request不复制。
- [runInputs:641–675](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L641-L675>)校验当前权限、原owner/source、保存definition/role/hash；[worker:877–924](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L877-L924>)再次核对，child [1040–1087](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L1040-L1087>)用原角色/选定前驱/原付款主体及固定key。
- **已有test且read未运行：** [cloud:472–554](<D:/dev/copypaste/企业agent/workmate/backend/tests/cloud-workflows.test.ts#L472-L554>)v2不改v1、run仍v1、stale拒绝、别的私有会话不可读；[手动207:83–118](<D:/dev/copypaste/企业agent/workmate/backend/tests/workflow-manual-snapshot-207-v1.test.ts#L83-L118>)部署/重建catalog后child仍原digest，同key acceptance原run且无新增reservation。
- 未评：完整输入输出/失败策略、native扩展、schedule/DST/正式event、unknown补偿及跨端生产矩阵；REQ010候选不重复算第二finding。whole REQ仍not_assessed。

## 4. REQ-013 — 项目/Agent客户品牌固定版本

> 品牌资料管理Logo/颜色/字体/文案/产品和范围；生成任务引用固定版本。— [SRS:135](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L135>)

mandatory身份、原隐私/数据负责人＋DBA/QA与remaining/close见[206:391–407](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L391-L407>)。这是客户品牌实际contract，不升级REQ065共享配置建议。

- caller [brand create/PUT:399–497](<D:/dev/copypaste/企业agent/workmate/backend/src/brand-production.ts#L399-L497>)requireUser/project write、定义验证、CAS publication/audit；callee [SQL096:29–83](<D:/dev/copypaste/企业agent/workmate/backend/migrations/096-versioned-brand-production.sql#L29-L83>)历史immutable、连续版本、Logo/font固定shared asset版本及来源available。
- [Agent binding:124–165](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L124-L165>)创建时固定pair；[fixedBrand:9–18](<D:/dev/copypaste/企业agent/workmate/backend/src/brand-bindings.ts#L9-L18>)按exact versionId和project；[resolve:451–530](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L451-L530>)读取原Agent版再按brand.version取body；[brandVersion/context:188–248](<D:/dev/copypaste/企业agent/workmate/backend/src/brand-production.ts#L188-L248>)隔离/删除/源过期拒绝，事实按有效期过滤。
- 项目caller [enqueue:242–268](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L242-L268>)和[persist context:291–311](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L291-L311>)→[project freeze/resolve:101–140](<D:/dev/copypaste/企业agent/workmate/backend/src/project-configuration.ts#L101-L140>)冻结id/version/sha，continuation保留原版（原null不隐式采用新配置）；[worker:695–722](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L695-L722>)真实resolveWorkContext/来源复核。
- **已有test且read未运行：** [brand:273–334](<D:/dev/copypaste/企业agent/workmate/backend/tests/brand-production.test.ts#L273-L334>)同key一publication、改body409、历史immutable23514、并发publish200/409；[335–385](<D:/dev/copypaste/企业agent/workmate/backend/tests/brand-production.test.ts#L335-L385>)新发布后旧task仍原copy/version1并过滤expired facts。
- 未评：完整字体/颜色/Logo/locale/channel专业输出质量、全部衍生/缓存删除恢复、project config全route/SQL availability和浏览器UI；不把fullopen充当源码缺口。

## 收口

本次4条source slice均有spec→真实caller→callee→已存在test body→未覆盖。唯一强候选已发lead独立反证；**本代理初次静态核查confirmed new为0；现按lead独立确认更新为1（实施及验证未由本代理复核）**。未读项持续not_assessed，未创建源码、测试或服务执行计划。后续不得把21局部slice写成21条complete，也不得用这4项闭合原32组。
