# 207 · trace：已确认需求与实际调用链只读审查

## 结论

- **2项独立反证支持的产品开发缺口**：全局最早20个running工作流被等待child占满，后续合法run持续无推进（TRACE-01）。不是“尚无队列/持久化”。
- **TRACE-02已独立confirmed**：shared手动run角色hash未冻结；确认限定静态条件证明，未运行测试。
- **1项当前复建接线缺口**：旧兄弟目录测试路径（TRACE-03），不是产品功能bug，也不能只归外部账户。
- **absent = 0**。没有将验收open、账号、待签收或未确认建议当缺码。首个10分钟内已把最强候选发lead；未做动态复现。

## 基线与方法

八独立仓HEAD与[206远端清单](<D:/dev/copypaste/企业agent/analysis/development-206/remote-heads-final.txt>)一致；backend `ab3f59e7be6eeae07b648f13f053e6815eff1a8c`，main/docs `304d309fd4d8da8b59ffa369ab2b1300d68a3782`。已加载spec-to-code-compliance、security-review、audit-context-building、fp-check。只读源码/需求/测试文本；未运行服务、测试、模型API、虚拟化、生产数据，未改源码、提交、推送。仅写本报告和[机器记录](<D:/dev/copypaste/企业agent/analysis/development-207/trace-review.json>)。既有历史档案仅作入口，不作实时缺失证明。

## TRACE-01 · 全局固定最早20个running工作流可被等待子任务占满，后续合法run无推进

- **性质/判定**：product-development-gap；independently-qualified-static-confirmation；partial。
- **需求**：已确认REQ-008、REQ-009、REQ-032、REQ-033；不是把完整验收open推定为缺码。
- **规格证据**：[01-srs.md:130–131](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L130-L131>) — 接受任务仍执行、取消/暂停与恢复边界；[01-srs.md:154–155](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L154-L155>) — 流程可复用及定时/事件触发执行；[current-scope.md:288–320](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L288-L320>) — confirmed_scope=true，DEV-01仅有界工程闭合，full保留。

### 精确source与调用链

- [worker.ts:231–243](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L231-L243>) — 每秒dispatch；进程内dispatching只防重叠，不轮转候选。
- [worker.ts:405–443](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L405-L443>) — 真实maintenance调用advanceWorkflows。
- [business.ts:451–491](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L451-L491>) — shared手动run在当前授权下创建running工作流。
- [business.ts:905–973](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L905-L973>) — shared池全局ORDER BY created_at LIMIT20；waiting子状态return且不改候选资格。
- [business.ts:974–1002](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L974-L1002>) — terminal child需finalize、approval与完成状态都在同一推进入口。
- [cloud-workflows.ts:881–939](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L881-L939>) — private池同型全局LIMIT20，waiting子任务return。
- [cloud-workflows.ts:640–673](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L640-L673>) — private origin须仍成功/有效/未过期/有权，故不是无条件永久。
- [tasks.ts:231–282](<D:/dev/copypaste/企业agent/workmate/backend/src/tasks.ts#L231-L282>) — 用户可经当前项目权限和版本检查暂停任务。
- [task-control.ts:116–162](<D:/dev/copypaste/企业agent/workmate/backend/src/task-control.ts#L116-L162>) — queued可转paused，running可请求已计量完成轮次暂停。
- [paid-task-inputs.ts:295–302](<D:/dev/copypaste/企业agent/workmate/backend/src/paid-task-inputs.ts#L295-L302>) — 合法needs_input状态，无需人为改库。
- [plans.ts:114–125](<D:/dev/copypaste/企业agent/workmate/backend/src/plans.ts#L114-L125>) — 上限按tenant+user，不是全局20个workflow上限。
- [schedules.ts:821–837](<D:/dev/copypaste/企业agent/workmate/backend/src/schedules.ts#L821-L837>) — 自动触发生成shared run进入同一池。
- [cloud-schedules.ts:1063–1095](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-schedules.ts#L1063-L1095>) — private自动触发生成固定run进入同一池。

- `Worker.start -> 1s dispatch -> maintenance(workflows) -> advanceWorkflows -> advanceCloudWorkflows(private池)`
- `advanceWorkflows -> shared candidates LIMIT20 -> db.tx -> run FOR UPDATE SKIP LOCKED -> projectAccess -> workflow active/published -> waiting child return`
- `advanceCloudWorkflows -> private candidates LIMIT20 -> run FOR UPDATE SKIP LOCKED -> runInputs + validate -> waiting child return`

### 潜在破坏序列（未执行）

1. 用合法多用户/多企业创建20个较早shared（或private）run，各run已有一个active child。无需越权，无需全局高并发20个模型请求。
2. 在已计量边界暂停child，或由合法缺输入流程得到needs_input；父run仍state=running，created_at不变。
3. 另一个有权用户创建第21个run（可由定时/事件正常生成）。
4. 每次maintenance固定取最早20项，逐项合法return；第21项不被锁、不建首child、不finalize其terminal child，持续无推进。
5. shared阻塞在这些前项不退出running期间持续；private另受origin保留期限和权限有效性限制，失效后前项可被取消并让位，因此不得笼统称无条件永久饿死。

源码状态归纳：令S为最早20项；在其所有child均waiting且权限/来源持续有效时，一轮处理不改变S中任一run的state/created_at，故下一轮候选仍为S。LIMIT外run始终没有推进机会。此为只读静态证明与可执行回归设计，未运行复现。

### searched

- `workmate/backend/src` / `advanceWorkflows|advanceCloudWorkflows|workflow_runs.*state|requestTaskCancellation`：真实入口集中在worker maintenance和业务推进函数；同型shared/private两个池已读。
- `workmate/backend/src` / `UPDATE workflow_runs SET.*created_at|workflow_runs.*count[(]|count[(].*workflow_runs|workflow_runs.*deadline|workflow_runs.*expires`：本次grep无匹配；不以无匹配单独证明全仓absent。
- `workmate/backend/tests / *workflow*.ts` / `starv|fair|LIMIT 20|twenty|21.*workflow|workflow.*21`：无匹配；现有单run/并发去重源码已存在，不代表没有任何未搜同义测试。
- `workmate/backend/migrations` / `workflow_runs.*(CHECK|TRIGGER)|workflow.*(count|20)`：读SQL094/105/120/126等：owner/来源/版本守卫存在，未见全局run<20约束。

### 独立反证与边界

- qualified；r207-fairness-refuter。
- 确认shared机制成立，private需限定origin保留期/权限有效性；报告已采纳。
- plans.ts114–125为tenant+user持有任务数，不是全局run上限；跨用户/企业可合法达到20个waiting。
- task-control.ts116–162和paid-task-inputs.ts295–302使paused/needs_input可达。
- worker.ts231–243、405–443为实际定时入口；finish只结算任务/事件，没有onChildDone旁路推进或候选cursor。
- 安全修复不能仅过滤waiting，否则会跳过撤权、定义失效、过期治理。
- 只读静态独立反证；没有执行服务/测试/模型API，不声称已实测。

### 最小fix与回归

- **preferred**：独立耐久maintenance扫描元数据（专用advance_checked_at或scan cursor），对整个running池做有界公平轮询；不改created_at，不touch业务updated_at/revision来假轮转。
- **locking**：候选claim与扫描元数据提交须有原子性/有界锁；随后保留原run FOR UPDATE SKIP LOCKED及state/权限/来源/定义/child重验。waiting也推进扫描位置；terminal child仍入选finalize。
- **schema**：如新增167须新迁移及requiredSchemaVersion同步；不可改166历史。schema166旧服务拒绝新schema的兼容/回退边界必须明确，未授权不得迁移生产。
- **error_handling**：不能因业务tx rollback把坏run永久留在扫描头；扫描元数据claim应可独立于业务失败持久化，但绝不能把异常认成业务成功。
- **zero_migration_alternative**：每DB每池WeakMap keyset游标(created_at精确值,id)可低侵入轮转，但重启丢游标，仅作为设计备选，不冒充耐久公平保证。
- 回归：shared/private各20waiting + 第21ready，有限tick内第21前进；包括跨租户分布。
- 回归：混合terminal child/无child/approval/needs_input，terminal不能漏finalize；unknown/reconciling不重放。
- 回归：撤权、源失效、定义撤销、origin过期的waiting run仍在一轮有界巡检中取消或失败。
- 回归：多worker同选、锁竞争、tx rollback、重启后公平与原幂等键单child/单预留。
- 回归：若新migration：166->167前向与启动完整schema门；历史迁移checksum不改。

## TRACE-02 · shared手动run接受时未固定角色hash，后续步骤可采用部署后的current角色

- **性质/判定**：bounded-product-candidate；independently-confirmed-static；partial-candidate。
- **需求**：REQ-032明确工具范围及每run冻结版本；是否共享手动入口的角色绑定属于该合同，交独立反证，不先升级必修。
- **规格证据**：[01-srs.md:154](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L154>) — 流程版本、步骤、工具范围、预算和失败处理冻结。

### 精确source与调用链

- [business.ts:451–491](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L451-L491>) — 手动run INSERT未写workflow_version和role_hashes。
- [009-workflow-schedules.sql:35–40](<D:/dev/copypaste/企业agent/workmate/backend/migrations/009-workflow-schedules.sql#L35-L40>) — workflow_version nullable，role_hashes默认{}。
- [business.ts:1050–1088](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L1050-L1088>) — 按r.role_hashes[role]找角色；undefined不比较旧摘要。
- [catalog.ts:651–669](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L651-L669>) — 无definitionHash返回current；仅传hash时可找historical。
- [task-service.ts:193–204](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L193-L204>) — enqueueTask无hash/parent则固定当时current。
- [schedules.ts:115–134](<D:/dev/copypaste/企业agent/workmate/backend/src/schedules.ts#L115-L134>) — 反例：scheduled已冻结role hashes。
- [schedules.ts:821–837](<D:/dev/copypaste/企业agent/workmate/backend/src/schedules.ts#L821-L837>) — 反例：scheduled INSERT写明版本/hash。
- [cloud-workflows.ts:204–258](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-workflows.ts#L204-L258>) — 反例：private run固定版本和hash。
- [150-workflow-content-history-v2.sql:6–59](<D:/dev/copypaste/企业agent/workmate/backend/migrations/150-workflow-content-history-v2.sql#L6-L59>) — shared历史快照存在，但不补manual run role hashes。

- `POST workflows/:id/run -> replay -> INSERT workflow_runs(definition only)`
- `Worker maintenance -> advanceWorkflows -> catalog.role(s.role_key, r.role_hashes[s.role_key]) -> enqueueTask -> freezes current task role`

### 潜在破坏序列（未执行）

1. 保存并发布含两个Codex步骤和中间approval的shared流程。
2. 手动run受理，role_hashes默认{}。
3. 第一个子步骤按当前角色v1执行；approval时部署保留v1但current换成v2（工具或Skill变更）。
4. 批准继续；第二个子步骤因undefined hash用v2；同一run的角色/工具版本可能混用。

### searched

- `workmate/backend/migrations` / `NEW.role_hashes|NEW.workflow_version|workflow_runs.*role_hashes|NEW.definition`：SQL094/105/120/126保护private/native；SQL150保护shared definition history；未读到补manual hashes触发器。
- `workmate/backend/src` / `registerBusiness|role_hash|catalog.role|workflow_version`：server.ts552注册真实shared入口；catalog/task-service/current角色选择已跟调。

### 独立反证与边界

- confirmed-static-condition-proof；r207-fairness-refuter。
- 原REQ032冻结合同是否包括shared手动路径的role/tool/Skill摘要。
- SQL或未读调用是否在INSERT后、第一子步骤前补齐角色hash。
- 部署保留旧角色时同run是否仍可能跨版本。
- 作者反证：流程definition本身已经复制；不能报告全部模板未版本化。
- 作者反证：每个已创建task自身有role_hash；不是运行中单task自动改变工具。
- 作者反证：scheduled/private两条已冻结；不能推广为全工作流缺陷。
- 作者反证：无实际部署/模型执行证据，故不声称已影响生产。

### 最小fix与回归

如独立确认：manual run事务内锁定/核对published shared版本，冻结全部Codex角色hash与workflow_version，再沿原enqueueTask冻结绑定；保留当前撤销检查，不以旧hash绕过禁用。旧未冻结run如何处理须显式迁移/拒绝提示，不伪造历史。
- 回归：受理后current切换但旧角色仍保留，同run后续步骤必须用原hash或明确安全拒绝。
- 回归：scheduled/private既有冻结行为不退化；角色安全禁用仍阻断后续调用。
- 回归：重复run幂等、changed definition/版本冲突、旧run无hash的明确处理。

## TRACE-03 · 当前独立workmate布局下音频完整回归与默认测试入口仍引用旧copypaste-desktop目录

- **性质/判定**：development-rebuild-integration-gap-not-product-bug；static-confirmed-path-mismatch; independent-execution-not-performed；contradicted-current-layout。
- **需求**：用户指定当前根和八个独立仓；完整集成不能只归外部账号/待签收。本项不是新增产品需求。
- **规格证据**：[AGENTS.md:3–5](<D:/dev/copypaste/企业agent/workmate/main/AGENTS.md#L3-L5>) — 206起唯一根与独立workmate/<branch>布局；原路径只作历史。

### 精确source与调用链

- [audio-production.test.ts:545–591](<D:/dev/copypaste/企业agent/workmate/backend/tests/audio-production.test.ts#L545-L591>) — 33case中的真实本机Codex end-to-end case。
- [audio-production.test.ts:547](<D:/dev/copypaste/企业agent/workmate/backend/tests/audio-production.test.ts#L547>) — 动态import ../../copypaste-desktop/src/local-agent.ts 与当前布局不符。
- [run-current-tests-owned-v17.mjs:23–38](<D:/dev/copypaste/企业agent/workmate/backend/scripts/run-current-tests-owned-v17.mjs#L23-L38>) — 当前suite自动选取规则；audio-production不在superseded名单。
- [run-current-tests-owned-v17.mjs:44–53](<D:/dev/copypaste/企业agent/workmate/backend/scripts/run-current-tests-owned-v17.mjs#L44-L53>) — runner固定读../copypaste-desktop/contracts及默认binary，env只能换binary不能换contract路径。
- [package.json:15](<D:/dev/copypaste/企业agent/workmate/backend/package.json#L15>) — npm test实际指向v17入口。
- [local-agent.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts>) — 仅glob确认当前真实文件存在，未读此源码；该行非代码内容证据。
- [local-codex-runtime.json](<D:/dev/copypaste/企业agent/workmate/desktop/contracts/local-codex-runtime.json>) — 仅glob确认契约文件存在，未读其内容。

- `npm test -> run-current-tests-owned-v17.mjs -> fixed legacy sibling contract path before test groups`
- `audio-production.test.ts final case -> dynamic import legacy sibling LocalAgentController`

### 潜在破坏序列（未执行）

1. 按当前八独立仓克隆准备依赖和固定native binary。
2. 从backend启动当前测试入口；固定旧contract路径不随COPYPASTE_LOCAL_CODEX_TEST_BIN改变。
3. 即使单独选择audio-production suite并提供正确binary，最后真实本机链在547仍import旧目录，不能复建完整33case。

### searched

- `workmate/backend/tests/audio-production.test.ts` / `^test[(]`：33个top-level测试声明已枚举；不删除最后case或改断言。
- `workmate/desktop/src and contracts` / `local-agent.ts; local-codex-runtime.json`：glob确认当前两文件存在。
- `workmate/copypaste-desktop/src/local-agent.ts` / `exact glob`：无匹配；这是指向特定当前布局的缺接线判断，不外推仓外无任何兼容入口。
- `workmate/backend/scripts / *test*.mjs` / `copypaste-desktop|desktop.*COPYPASTE|COPYPASTE.*DESKTOP`：v17在49–50保留固定旧兄弟路径。

### 独立反证与边界

- parent-raised-and-author-inspected; no-independent-run。
- lead先提出547，trace读取原suite并枚举全部33case。
- 未执行测试；可能获授权构建器另行生成兼容布局，故结论限定当前原始独立仓直接复建。
- 外部真实服务未配置不是此路径错误的原因；native二进制存在性/版本等本次不核。

### 最小fix与回归

保留旧suite/runner及失败证据；新增当前layout helper和独立新version suite/runner，以实际../desktop为默认或显式绝对root，保持原33case名字/断言/fixture/native真实内核SHA约束不减。列逐case映射与独立可复建diff，不能skip最后case、mock LocalAgentController或把路径修复当专业音频验收。
- 回归：当前root直接默认发现/单独suite均可定位真实desktop contract/source。
- 回归：对原33case生成名字/断言映射，未降scope；原文本保留。
- 回归：真实固定native Codex hash/version仍强制校验；错误/缺失路径明确失败不静默skip。

## 后续可执行batch覆盖清单

| Batch | 状态 | 范围 |
|---|---|---|
| BATCH-TRACE-01 | ready-for-authorized-implementation | 公平推进shared/private完整running池；专用耐久扫描元数据+原授权/锁/未知不重放不变 |
| BATCH-TRACE-02 | ready-for-authorized-implementation | 只验证并界定manual run角色冻结合同，不扩大到scheduled/private |
| BATCH-TRACE-03 | ready-for-authorized-integration-fix | 新layout helper/版本化suite/runner，保持全部原33case，独立可复建差异 |

## 已查而没有强新候选

- REQ-005/REQ-006/REQ-049：读到agent/work context固定版本、memory范围及过期/删除重验、删除正文和回放擦除；没有强新候选，不判全量implemented。
  - [persistent-work.ts:386–448](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L386-L448>) — freeze上下文后resolve全部引用。
  - [persistent-work.ts:476–555](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L476-L555>) — 原agent版本、品牌、memory scope重验。
  - [persistent-work.ts:620–673](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L620-L673>) — 删会话阻止active task；删除正文/回放/私人衍生引用。
  - [persistent-work.ts:1740–1779](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1740-L1779>) — memory删除权限/CAS和全部正文擦除。

## 本次未检查与限制

- REQ-011全工具错误传播、费用outcome全链仅看既有dossier，未做本轮全量核验。
- REQ-014各端大文件/撤权/上传恢复；REQ-040/042原生操作及浏览器资源回收本次未跟调。
- REQ-054恢复/部署脚本及schema166生产演练；REQ-049索引/备份/外部副本/期限矩阵未查。
- REQ-079复制/升级和REQ-083–102管理员MFA/字段/异步/付款/权益全矩阵未独立审查，不能据文档open下结论。
- 不核真实外部账号、模型质量、专业签收、生产数据、签名/SMTP/macOS/商店/可选云电脑；未确认REQ061–072未升必修。
- 没有执行复现、编译、测试、服务、业务模型API；没有修复或部署。
- 单一作者跟调不能替代独立反证；TRACE-01已有独立qualified，TRACE-02已独立confirmed。
- 全仓AGENTS.md初次glob超时未完成；已收到并遵守main AGENTS及全局指令；不据此声称全路径穷尽。
- 源码为所列206 HEAD；后续授权实现可能改变工作树，本报告固定在审查基线。
- 本报告不以206工程closed等同总目标完成。

**本报告不是全目标关闭，也不是全产品安全/验收通过证明。**
## 最终独立反证补记

TRACE-02已由独立审查确认为静态条件成立，详见[独立反证JSON](<D:/dev/copypaste/企业agent/analysis/development-207/fairness-refutation.json>)和[独立反证报告](<D:/dev/copypaste/企业agent/analysis/development-207/fairness-refutation.md>)。该结果覆盖上文保存时的待反证措辞；不新增测试/执行声明。

