# REQ-078 补充静态审查 — FINAL

结论：**partial_unknown**。7个实际规格/源码文件内，选择营销数据分析师 R17 `marketing-analyst@1.1.0`，追踪绑定交付→runtime上下文→实际工具/文件构造→局部交付门与部分失败。**candidate 0，confirmed finding 0**；正向证据不登记为candidate。

## 权威原文与开放条件

先读 [authority完整row:881–1345](authority-bindings.json#L881) 与 [SRS:200](../../workmate/main/docs/requirements/01-srs.md#L200)。完整row字段原样复制在 [JSON报告](supplemental-REQ-078.json) 的 `authority.requirement_row`；以下字段不改写。

`owner`：

客户专业签收人＋产品/角色负责人；设计业务负责人＋客户；产品研究＋真实marketing客户

`acceptance`：

```json
{
  "original_bounded": {
    "status": "open",
    "scope": "original_requirement",
    "reexecuted_this_round": false,
    "revoked": false
  },
  "full_scope": {
    "status": "open",
    "closed_this_round": false,
    "original_TC095_acceptance_retained": false,
    "scope": "original_full_acceptance_or_conditional_scope_not_signed_off"
  }
}
```

`current.remaining` 原文：

```text
至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。
19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。；按真实客户brief完成成套设计、品牌一致性、至少一次真实修改及可恢复源工程的客户签收。
明确‘全部生产格式/全部专业输入’的承诺清单后进行跨机器恢复、字体、Office编辑器与导出质量验收；不能从宽泛remaining倒推出某一格式必然缺实现。；由真实客户/现有marketing团队选开发、设计、分析各10个代表任务（固定brief/原文件/权限/预算/服务/版本）建立人工基线、盲评及返工、耗时、完整费用和持续复用记录。
至少12个角色需按原专业范围完成真实任务、修改、依赖异常/越权、实际产物和版本/费用签收；目录/样例数不自动合格。
同题WorkBuddy比较要有可比输入/能力/费用边界和盲评裁定；若需调整目标由产品明确裁定，不能用功能样例替代或宣称优于竞品。
代码与指标管道存在；目前缺客户评价与专业签收证据，不应写成业务评价模块absent或新开发bug。
```

`current.close_criteria` 原文：

```json
[
  "至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。",
  "验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。",
  "真实configured_services任务绑定固定角色/Skills/runtime及不可变交付hash；客户接受成套文件与修改，工程在约定目标机器可恢复重导出，按角色验收记录签收。",
  "原目标的真实任务样本、人工基线、独立盲审、返工/耗时/费用/复用全链证据与角色资格签收齐全；技术成功/业务接受分母分开，未知费用不得当0；WorkBuddy同题结论可复核或有明确产品范围变更。"
]
```

SRS第200行原文：

> | REQ-078 | P0 | 角色工作与交付约定：逐角色明确输入、步骤、工具、实际文件、编辑范围、继续修改及异常；Web、扩展、Desktop 复用同一模板版本和业务约定，本地依赖按端能力准确显示。 |

固定Codex pin、至少12不同角色客户专业签收、完整19角色/50 Skills、真实brief/修改/费用/源工程恢复及人工基线/盲评/WorkBuddy原目标继续open。历史证据不当本轮重跑，客户评价缺口不写成业务模块absent。

## 七文件证据清单

| ID | 文件与行段 | 观察 |
|---|---|---|
| E01 | [E01 01-srs.md](../../workmate/main/docs/requirements/01-srs.md#L200) · 200–200 | REQ-078要求逐角色输入、步骤、工具、实际文件、编辑范围、修改、异常，以及三端同模板版本/业务约定和按端依赖显示。 |
| E02 | [E02 role-preset-catalog.json](../../workmate/backend/catalog/role-preset-catalog.json#L1) · 1–20, 2733–2840 | marketing-analyst R17@1.1.0，输入data_source/date_range/currency/conversion_definition，四步流程，sheet.calculate/chart.render，HTML/CSV/MD交付及修订/依赖异常条件；status=design_only、execution_status=not_run；目录runtime pin=null/unverified仅为本目录声明。 |
| E03 | [E03 worker.ts](../../workmate/backend/src/worker.ts#L496) · 496–524, 683–760, 764–779, 835–880, 996–1021, 1057–1074, 1131–1176, 1241–1257 | 检查role_hash/skills/权限/依赖；boundSkills版本和sha记录后连同context.instructions、effectiveRole工具交集及runtimeSelection送进runtime.start；调用未读TaskBusinessTools.build；最终重核上下文和持久outstanding，未解决交付阻止succeeded。 |
| E04 | [E04 runtime.ts](../../workmate/backend/src/runtime.ts#L94) · 94–106, 137–182, 195–267, 479–516, 637–685, 694–723, 832–854 | 配置Codex版本/selection检查，恢复fingerprint含skills/tools；typed skill input；当前thread/turn/call下tool.run后assertDeliveredToolResult，失败记账；unresolved把completed降failed；未知usage不当作已知0。ledger/validator内部未读。 |
| E05 | [E05 analysis-role-tools.ts](../../workmate/backend/src/analysis-role-tools.ts#L170) · 170–222, 254–348, 350–424, 427–526 | 固定version/sha和storage字节hash后计算，重算后render文件；revision_of exact version/hash，复用回执时查输出可用性，失效报错不自动重生；saveAsset后返回版本/hash与editable_source。tool注册、receipt INSERT和saveAsset内部未读。 |
| E06 | [E06 analysis-role-delivery.ts](../../workmate/backend/src/analysis-role-delivery.ts#L17) · 17–79, 96–139, 160–186, 347–405, 451–508, 603–696 | schema/calculation_sha256/重复越界scope与metrics检查；调用未读validatedNarrative；构造SVG/PNG/HTML/metrics CSV/source-facts CSV/brief/analysis source/manifest/ZIP字节及hash；24MiB总包、4MiB源限制，null显示N/A。 |
| E07 | [E07 delivery-package.ts](../../workmate/backend/src/delivery-package.ts#L37) · 37–95, 98–139, 142–180 | 终态task version/delivery hash/资产版本sha比对；failed/cancelled允许已有成果导出但complete_task=false且明确partial；大小/hash流核验及发送前再检查。deliveryTaskAccess/deliverySnapshot内部未读。 |

authority为管理元数据，不计actual spec/source。产品只读来自workmate/backend，未读main/backend，未rootglob，未读或改产品tests/QA。文件发现出现测试文件名仅为路径清单。本轮没有tests/build/app/DB/API/process/network/browser/virtualization；唯一写入为本报告和配套JSON。

## 单链核验

1. **绑定交付**：[E02 role-preset-catalog.json](../../workmate/backend/catalog/role-preset-catalog.json#L1)。具体输入、步骤、工具、HTML/CSV/MD和修订/依赖失败条款均有声明；design_only/not_run不证明已发布资格或专业语义。
2. **runtime上下文**：[E03 worker.ts](../../workmate/backend/src/worker.ts#L496)；[E04 runtime.ts](../../workmate/backend/src/runtime.ts#L94)。worker核role_hash和依赖，boundSkills带version/sha，effectiveRole取工具交集并传context.instructions、skills、runtimeSelection；adapter生成typed skill input并将skills/tools纳入恢复fingerprint。Catalog/context生成器未读，条款完整传递unknown。
3. **actualtool/output**：[E05 analysis-role-tools.ts](../../workmate/backend/src/analysis-role-tools.ts#L170)；[E06 analysis-role-delivery.ts](../../workmate/backend/src/analysis-role-delivery.ts#L17)。calculateTaskAnalysis→taskAnalysis；deliverTaskAnalysis→重算→renderAnalysisDelivery→真实文件字节构造→saveAsset→返回version/hash/editable_source。SVG/PNG/HTML/两类CSV/brief/source/manifest/ZIP均有源码构造。未执行这些产品工具；TaskBusinessTools注册映射未读，dispatch不能补推。
4. **局部contract与修订门**：schema、calculation_sha256、重复/越界scope/metrics与24MiB/4MiB上限有执行检查；固定源version/sha和storage字节hash，revision_of读取旧source，复用回执失效报COMPLETED_TOOL_OUTPUT_UNAVAILABLE。validatedNarrative只见调用，semantic明确unknown。saveAsset/receipt写入/事务内部未读，注释不当原子性证明。
5. **部分失败**：[E04 runtime.ts](../../workmate/backend/src/runtime.ts#L94)；[E03 worker.ts](../../workmate/backend/src/worker.ts#L496)；[E07 delivery-package.ts](../../workmate/backend/src/delivery-package.ts#L37)。runtime unresolved将completed降failed；worker最终再核durable outstanding；failed/cancelled导出complete_task=false且明确现有部分成果，不是完整成功。导出核task version、snapshot hash、资产version/sha与stream大小/hash并发送前重核。这是局部终态/快照保护，非全角色semantic contract验收。

## 反证与candidate控制

- “metadata/prompt=专业合格”：design_only/not_run及未读语义callee排除此推论。
- “失败静默完整成功”：runtime/worker完成门和partial标记为已读反证，未形成candidate；ledger匹配内部仍unknown。
- “修订无来源或覆盖”：exact revision_of/hash及新存储调用为已读反证，存储内部仍unknown。
- “客户评价缺口=业务模块absent”：authority原文明确排除。

没有exact legal sequence、callee与反证均齐全的新缺陷；candidate=[]，没有将positive chain当candidate。

## 达cap停止与cut edges

1. `worker.ts:683/684 → Catalog.forTask / boundSkills / digest / ensureEnabled`：**unknown**。未读Catalog实现，不证明目录样本已发布或所有冻结版本/撤销分支。
2. `worker.ts:703/717 → resolveWorkContext / inputDependencyContext`：**unknown**。未读上下文构造；角色条款是否完整进入runtime未知。
3. `worker.ts:1251-1257 → TaskBusinessTools.build → sheet_calculate/chart_render → analyst function`：**unknown**。未读注册/授权/参数/事务封装；点号tool id和下划线runtime name映射不推定。
4. `analysis-role-tools.ts:274/318; analysis-role-delivery.ts:385 → analysisDatasets / calculateAnalysis / validatedNarrative`：**unknown**。计算与叙述semantic callee未读；metadata/prompt/函数名不证semantic。
5. `analysis-role-tools.ts:405/482 → checkedAnalysisSource / saveAsset / taskPrivateAssetScopeSQL`：**unknown**。caller SQL/hash调用可见；源工程校验、隐私、原子性和receipt写入内部未审。
6. `runtime.ts:492-510/685; worker.ts:1060 → RuntimeToolLedger / assertDeliveredToolResult / readUnresolvedDeliveryToolNames`：**unknown**。完成失败门调用可见，failure matching、持久化和repair全部语义未知。
7. `delivery-package.ts:38/41 → deliveryTaskAccess / deliverySnapshot`：**unknown**。snapshot一致性检查可见；角色级完整交付contract与授权callee未读。
8. `SRS:200 → Web / Extension / Desktop 共用模板及按端依赖显示`：**not_checked**。7文件上限内没有客户端源码；不外推三端一致/global coverage。

这些是已读caller出现的callee名称，不代表读过其实现。Web/Extension/Desktop没有本轮source coverage；按端依赖显示和同版本复用unknown。局部SQL tenant/project/private-owner限定、输出escaping/CSP、导出hash核验可见，完整权限/存储/安全性不据此确证。

## 收口记录

开始 2026-12-02T12:19:13.098Z；结束 2026-12-02T12:26:56.183Z；elapsed 463.085秒。父代理明确“已达7actualfile请现在收口actual双reportFINAL，不需要工作至>=6min，这应是上限不是最少时长”。如实记录即时收口，不声称满足6分钟下限。cap后未打开新规格/源码文件；父代理收口后未读新源码片段。

**FINAL：partial_unknown；7 actual spec/source；0 candidate / 0 confirmed。owner/current.remaining/current.close_criteria/acceptance保持原样，固定Codex pin与至少12角色客户专业验收继续open。**
