# REQ098-COLUMNS — users 主流程静态反证报告

## 结论

**CONFIRMED_SCOPED_DIVERGENCE：已读 users 原生主流程缺少可操作的列配置；未被 PageHeader、筛选器、行选择或已读偏好上下文反证。**

- 对“users 主流程已接入列选择、列状态及列偏好保存”的主张：**不支持**。列定义是固定八字段，表头与单元格直接遍历该数组；已读工具栏/筛选器没有向该数组或可见列派生值提供输入。
- 对“整个产品、所有后台页面、CSS/外层注入/扩展均绝不存在列配置”的主张：**不作此结论，open**。这不是全站 absence，也不是运行态 DOM 观察。
- 分类为 **功能/需求一致性缺口**，不是安全漏洞。没有证明 RCE、越权或敏感信息泄漏，不套用 security TRUE POSITIVE 标签。REQ-098 整体不可据此标成完成或全量失败。
- persistence 仅为追踪到的实现事实：没有读到接入 users 列渲染的保存/恢复路径；SRS 第220行未规定跨会话持久化粒度，**不额外制造“必须跨会话保存”的规范义务**。

## 范围与硬停止

加载了 fp-check、spec-to-code-compliance、security-review。采用单候选静态链与反证方法；此 agent 是独立 code refuter，未启动额外 agent 或技能脚本。

只读 6 个 actual spec/source 文件（“actual”是实证形容词，不是目录）：

1. [中央 SRS](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L200-L239>)：200–239，规范锚点220。
2. [main.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx>)：通过分段 read 及仅此已读文件的 grep 核对；关键完整可见段90–229、300–642、790–1219、1190–1311、1310–1396、1390–1509、1559–1699、1690–1897；未将省略输出当作已检视。
3. [directory.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/directory.tsx#L1-L327>)：1–327，完整。
4. [ui.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L1-L378>)：1–378，完整。
5. [user-resources.ts](<D:/dev/copypaste/企业agent/workmate/admin/src/user-resources.ts#L1-L24>)：1–24，完整。
6. [directory-actions.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/directory-actions.tsx#L1-L108>)：1–108，完整。

**读到第6个目标文件即停止新增 actual source/spec 读取并写报告；未为填满额度增加其他调查。** 后续仅检查两份允许报告路径是否已存在（均不存在）及写入。未读取后台产品分册，故其细化解释保留 open。技能参考文档是方法，不是目标产品证据，也不计作 actual spec/source。

没有 rootglob、目录级源码搜索、测试、构建、应用启动、DB、API 调用、process、网络、浏览器或虚拟化。源码中的请求只是静态阅读，未执行。没有修改 prod/tests/QA。只写本报告与同名 JSON。

## 规范义务与解释边界

[中央 SRS:220](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L220>) 的 REQ-098/P0 写明：后台交互与视觉“表格分页、筛选、列配置、清晰异常与可访问表单支持真实运营”。本次只核对其中 users 表格的**列配置**子项，采用最低可检验语义：合法运营用户应有产品内操作入口改变所展示列或其配置，不能把代码作者编辑固定字段数组视作运营列配置。

[中央 SRS:206](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L206>) 将完整用户管理定位为主要分页、筛选、搜索列表；它不替代220的列配置子项。未擅自要求拖拽、固定列、任意敏感字段揭示或特定保存介质。

## 完整已读主链：授权用户 → 页面 → 控件 → 列渲染

| 环节 | actual 证据 | 观察与推导 |
|---|---|---|
| 身份/入口条件 | [main.tsx:139–193](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L139-L193>)、[main.tsx:364](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L364>)、[main.tsx:475–491](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L475-L491>) | Context 仅提供 me/refresh/has；has 检查 me.permissions。users 菜单键为 admin.users.read，菜单据权限过滤。此处仅证明 UI 路径，不声明服务端完整鉴权已审计。 |
| 路由 | [main.tsx:569–617](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L569-L617>) | /users 由 nav 映射，在未命中特殊分支时进入 Section(section=users)。不是未挂载样板。 |
| users 活跃分支 | [main.tsx:1042–1107](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1042-L1107>)、[user-resources.ts:4–8](<D:/dev/copypaste/企业agent/workmate/admin/src/user-resources.ts#L4-L8>) | SectionContent 的 active 在 users 为 users；resourceUser 仅对 execution/content 生效，users 不进入 subject 插件路径。directory=true。 |
| 数据与状态 | [main.tsx:1054–1143](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1054-L1143>) | 状态用于 cursors、行 selection、refresh、page、search、sub、operation、row、dialog、err；users filters 来自 URL。查询 limit/view=operations/q/cursor，非列 schema。响应 items 用于行，不提供列集合。 |
| 页头 | [main.tsx:1191–1290](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1191-L1290>)、[ui.tsx:218–239](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L218-L239>) | users 页头可按 create 权限出现创建按钮；其余动作属于 jobs/billing/entitlements/catalog/access/support。PageHeader 自身只渲染文本与传入 action，没有隐藏 chooser。 |
| 列表工具栏 | [main.tsx:1312–1421](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1312-L1421>) | users 分支显示本页记录数、搜索、刷新、权限允许时匯出；后接 AdminDirectoryFilters。不存在传到列数组的 setter/chooser 入口。不是把“用户要求列配置”当作已经存在的按钮。 |
| 行选择 | [main.tsx:1130–1135](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1130-L1135>)、[main.tsx:1423–1450](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1423-L1450>) | selection.ids 绑定 r.id；全选/选择当前页、清除、状态变更和删除操作的是行。checkbox 不是列选择。 |
| 列来源 | [main.tsx:796–806](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L796-L806>) | users 固定八项：display_name、masked_contact、state、tenant_ids、confirmed_customer_charges、vip_summary、registered_at、last_active_at。 |
| 渲染 sink | [main.tsx:1435–1472](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1435-L1472>)、[main.tsx:910–969](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L910-L969>) | 原生 table；th 与 td 都直接 columns[active].map，未经过 visibleColumns/偏好/过滤映射。Value 负责格式化值或显示破折号，不改变列集合。另有固定行勾选列及 Actions 列。 |
| 分页 | [main.tsx:1659–1691](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1659-L1691>) | Previous/Next 修改 page/cursors，limit 展示来源为 directoryQuery；没有列状态改变。 |

## 反证实际尝试及结果

1. **“筛选折叠区可能就是列选择”**：实际读完 [directory.tsx:1–281](<D:/dev/copypaste/企业agent/workmate/admin/src/directory.tsx#L1-L281>)。读/写 URL 的 allowlist 是 user/tenant/project/state/VIP/limit/时间/金额/role 等过滤项；form 的控件作用于行筛选、每页笔数及时间/扣费条件。Apply 交给 onApply，回到 [main.tsx:1405–1420](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1405-L1420>) 导航 URL；渲染仍用固定 columns.users。**不能抵消列配置缺口。**
2. **“外层 PageHeader 或 Preferences Context 注入 chooser”**：读完 [ui.tsx:28–88](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L28-L88>) 与 [ui.tsx:218–239](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L218-L239>)。Preferences 持久化的是 cp_locale/cp_theme，其 Context 只含 locale/setLocale/t；PageHeader 原样呈现 action。已读这些层没有列状态或列配置 UI。main 的管理员 Context 是 me/refresh/has，不含列配置。
3. **“selection 是列状态，或者创建/批次对话框可选列”**：行 IDs 绑定与渲染如上；[directory-actions.tsx:7–47](<D:/dev/copypaste/企业agent/workmate/admin/src/directory-actions.tsx#L7-L47>) 动作仅 create/delete/status，1–108完整实现均为对象操作预览/确认，回调仅关闭、清除行选择及 bump（[main.tsx:1828](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1828>)）。未读到列配置接线。
4. **“可能使用复用 DataTable 自动实现”**：已读 imports 指向 ui.PageHeader/Preferences、directory、directory-actions 等；实际 sink 是原生 table、th/td 双 map，不是仅根据缺少 DataTable 单词推论 absence。
5. **“查询/API 可能按列偏好返回 schema”**：不执行也不审计 API；本页面响应只作为行数据，而表头/单元格字段来自本模块固定数组。即使服务端不返回某字段，[Value:912–913](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L912-L913>) 仍保留列并显示破折号。这不足以实现用户列选择。
6. **“匯出字段选择可作为列表列配置”**：[main.tsx:1391–1402](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1391-L1402>) 进入 data-export；[main.tsx:1829–1840](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1829-L1840>) 的 composer 回调仅关 dialog 并导航作业。未读 composer 源码，故其字段选择本身 open，但本调用没有将其结果写回列表列集合，不能当作已证实的 users chooser。
7. **“CSS/外部模块/extension 可修改 DOM 或注入列 UI”**：未读 CSS、入口 HTML、所有副作用 import 与扩展；不能排除这些机制。将该全局外层主张保留 open，不虚构 mitigation，也不宣布全产品 absence。当前结论只针对已追踪的产品原生 users 主链。

## Negative legitimate-operation 静态推演（未执行）

前提：一个有效平台管理员会话，具有 admin.users.read，返回至少一个有权查看的用户记录；没有异常、不涉及恶意输入。打开产品内 /users，通过菜单或路由进入 users 主链。

- 运营目标：在用户列表中仅显示名称/状态，或隐藏最近账户访问列；这是待验证的期望操作，**不是已存在的点击动作**。
- 已读实际可操作集合：搜索、刷新、用户筛选折叠区、每页笔数、翻页、行勾选及清除；可选的创建、状态、删除、匯出按其权限出现。
- 静态执行这些控件，只改变 search/filters/page/cursors/行 IDs/dialog/对象状态；已读代码中没有输出列选择值的控件，也没有消费此值的表头/单元格映射。对所有这些合法控件变换，active 仍为 users，表头及数据字段仍为上述八项。
- 因此该 users 原生流程无法完成“改变显示列”的运营目标；这证明本已读链的功能缺口，而不假装已经运行过浏览器或做过点击。

## 搜索记录：只搜已读文件，搜索不是 absence 判据

- [main.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx>)：模式 columns|localStorage|sessionStorage|createContext|useContext|addEventListener|querySelector|setAttribute|onContextMenu|column|Column|列配置|欄位。命中40/41/139/144的Context、175会话事件、796列定义、1076内容事件、1440/1450双map，以及2924/2934/2957的布局类 two-columns。没有把 three layout-class 命中视作 chooser；那些后段未作功能检查。
- [ui.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx>)：模式 columns|column|Column|localStorage|sessionStorage|addEventListener|querySelector|createContext|useContext。命中 I18n、cp_locale/cp_theme 与 modal 焦点/主题监听；这些都有已读上下文。
- 没有目录或全仓库 grep；缺口依据是规范 + 实际控件语义/状态/调用/双map闭环，不是关键字零命中。

## 风险、FP门与剩余 open

业务后果：主要用户运营列表固定展示列，不能按运营目的简化列集合。未实测视觉宽度、响应式、无障碍、错误态；不将审美推测写成缺陷。规范优先级是P0，但本子项没有已证明的安全严重性。

fp-check 的源→sink、reachability、反方解释适用于本次；攻击者控制/数值溢出/并发/TOCTOU/漏洞利用/环境安全防护门 **N/A**。真实安全影响门不成立，故本报告不标记安全 TRUE POSITIVE，也不以此反向否认功能缺口。没有运行PoC或测试。

**保持 open：完整 AdminSR、OS 与视觉验收；未读后台产品分册；外层 CSS/其他模块副作用/extension/custom-column 注入；匯出 composer 内部行为；运行态/持久化策略细化。** 6文件上限已触发，不通过放宽范围关闭这些项。
