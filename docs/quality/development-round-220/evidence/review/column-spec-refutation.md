# REQ098-COLUMNS · 独立规格反驳复核

- **结论：保留受限运营缺口（retain-scoped-finding）；REQ-098 为 partial，不是完整缺失或安全漏洞。**
- 开始：2026-12-02 21:27:20 +08:00；首份双报告写入：2026-12-02T13:33:49.091Z。实际已耗时约 6分29秒；报告组织/写入超过6分钟上限，明确记录此偏差，不宣称满足时间cap。达到6目标文件后没有追加目标读取。
- **停止条件：已读 6 个目标规格/源码文件，立即停止扩大读取并出双报告；未到 6 分钟亦不补读。**
- 仅静态；生产、测试、QA 均未修改。AdminSR、OS、视觉及完整 REQ-098 验收继续 open。

## 1. 精确主张及判定边界

候选主张是：A02 用户列表的运营人员列配置在当前 users 主表渲染路径未接入。不是“后台没有任何 columns 变量”，不是“服务端没有字段权限”，也不是“任何页面/扩展/CSS 都不能改变列”。

当前证据支持：users 主表直接以固定八字段数组生成表头与表体，已读状态/URL/偏好/筛选并不决定列集合，未发现可操作的列选择状态或其保存链。此结论来自 route→state→schema→consumer 的正向闭合，不是关键词未命中自动判 absence。**但保存偏好、拖拽排序、列宽或跨会话持久化没有被已读规格单独写为 must；不得另立这些缺陷。**

## 2. 规格含义：为何不能用固定schema或字段权限直接判FP

1. [中央SRS:220](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L220>)：P0 REQ-098 将“表格分页、筛选、列配置”列为支持真实运营的交互。
2. [后台产品规格:68–71](<D:/dev/copypaste/企业agent/workmate/main/docs/product/08-admin-dashboard.md#L68-L71>)：A02 完整用户列表在“必须展示与操作”列中列出“搜索、过滤、稳定分页、列配置”等。操作上下文支持运营配置解释，不只是源码中有可编译字段表。
3. [后台产品规格:87–93](<D:/dev/copypaste/企业agent/workmate/main/docs/product/08-admin-dashboard.md#L87-L93>)、[字段授权模型:165–183](<D:/dev/copypaste/企业agent/workmate/main/docs/product/08-admin-dashboard.md#L165-L183>)：获准字段、未授权列不进入响应、联系字段独立授权是另外的权限要求；没有把服务端权限裁剪定义成 A02 列配置。
4. [后台技术规格:52–59](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/11-admin-control-plane.md#L52-L59>)：长期约束保留，页面和交互以产品分册为准；本次已读技术规格没有给出“列配置仅指运维schema编译”的明确解释。旧根目录文字未采用为现行路径。

**规格残余歧义：**没有明确规定必须是哪一种可见列选择器，也未定义保存周期、排序/列宽、每管理员/每租户视图。因此结论只保留运营可配置列的接线缺口，不能由术语自行添加细节。若要以 schema-only 判FP，需要明确权威文档解释，本次 6 文件范围没有此实证。

## 3. 实际users消费链

- [实际main:569–615](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L569-L615>)：users 路由落入 Section，而非另一个 DataTable 页面。
- [实际main:796–806](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L796-L806>)：模块内固定 users 八列：display_name、masked_contact、state、tenant_ids、confirmed_customer_charges、vip_summary、registered_at、last_active_at。
- [实际main:1042–1135](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1042-L1135>)：SectionContent 的状态是游标、分页、搜索、子页、操作、选中行、弹窗、错误；active=users。请求/响应提供记录，没有列集合派生。行选择的 selection/chooseRows 是记录 ID，不是列。
- [实际main:1204–1430](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1204-L1430>)：users 操作区连接新建、搜索、刷新、导出、筛选和行批量动作；筛选回调改写 URL，不回写列集合。
- [实际main:1435–1472](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1435-L1472>)：原生 table 的 thead 用 columns[active].map；tbody 每行仍直接 columns[active].map。没有中间可见列投影、用户偏好列集合或响应列元数据消费。
- [实际main:910–913](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L910-L913>)：字段缺失/null 由 Value 输出破折号，表头/单元格仍由固定数组生成。故服务端隐藏值不自动构成此消费者的动态列选择。未检查后端鉴权，不判其成败。
- [实际directory:5–49](<D:/dev/copypaste/企业agent/workmate/admin/src/directory.tsx#L5-L49>) 与 [实际directory:59–281](<D:/dev/copypaste/企业agent/workmate/admin/src/directory.tsx#L59-L281>)：URL 仅持久化明确筛选键；筛选表单只给 onApply(filters)，没有表列 setter。
- [实际ui:33–87](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L33-L87>)：外层 Preferences 只实现 locale/theme 与 cp_locale/cp_theme，并输出 children；[实际ui:89–130](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L89-L130>) 的 useData 只保存请求数据/状态。
- [实际main:1829–1839](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1829-L1839>)：导出对话框只获 access、initialSource 和生命周期回调，成功后去 jobs；不连接表格列状态。导出选字段（内部未展开）不等价于可见列配置。

静态链：

`/users → Section(users) → active=users → columns.users → thead<th> + tbody<td>`

`filters/search/cursor → URL → records → Value(r[f])`；`locale/theme → 翻译/主题`。两条支路均没有回到表格列集合的依赖。

## 4. 对抗性反驳结果

| 反驳假说 | 结果 |
| --- | --- |
| columns 常量本身就是列配置，故已满足 | 无权威 schema-only 定义；A02 操作上下文不能仅被变量名替代。保留缺口。 |
| 服务端字段权限动态投影已满足 | 是独立安全边界；当前表头和单元格集合不依赖响应字段，未能反驳此局部运营缺口。 |
| 筛选、行选择或导出字段就是列选择 | 相关输入/回调不连接 columns.users；不能作为可见列配置实证。 |
| 共享 DataTable 自动提供 | 已读主入口无局部 DataTable import，当前 users 直接输出原生表。不能据此断言其他未读文件不存在 DataTable。 |
| 外层 CSS、扩展或定制功能改变可见列 | 未核查，保持 open；本报告不声称全站/运行时/所有扩展都没有该机制。 |
| 没有保存偏好本身就是另一P0缺陷 | 否。只有已读路径没有保存链这一事实；已读规格未独立强制持久化，不扩写需求。 |

## 5. 实际读取与搜索范围

目标文件恰为 6 个：

1. [中央SRS](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L185-L248>)：读取 185–248。
2. [后台产品规格](<D:/dev/copypaste/企业agent/workmate/main/docs/product/08-admin-dashboard.md#L1-L256>)：请求读取 1–256；结论引用已显式可见的 68–93、165–183 等段。
3. [实际main](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L796-L1889>)：读取 1–180、430–619、680–1199、1200–1889（相邻请求少量重叠）。
4. [实际directory](<D:/dev/copypaste/企业agent/workmate/admin/src/directory.tsx#L1-L281>)：确认消费表单 1–281；后续企业选项不作列配置结论。
5. [实际ui](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L1-L200>)：引用显式可见 1–200；曾请求全文件但合并输出被折叠，未凭折叠的 PageHeader 内部作结论。
6. [后台技术规格](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/11-admin-control-plane.md#L1-L203>)：读取 1–203。

只对已经读取的实际main、产品规格、实际ui执行定文件 grep；没有 rootglob 或全站搜索。搜索模式及结果详见 [JSON报告](<D:/dev/copypaste/企业agent/analysis/development-220/column-spec-refutation.json#L1>) 的 searches。关键结果是 columns 定义和两处消费者已逐行读取；存储只见已核读 locale/theme。所有目标规格/源码 read 都使用含 workmate 的绝对路径。技能及方法参考是工具返回路径，不计目标规格/源码。

## 6. 复现及安全判定

本轮只有静态伪代码推理：运营人员若希望换成另一组获准显示字段，已读控件和状态无输入通往 columns.users；原生表依旧按固定字段输出。**未实际操作页面、API 或构造运行PoC**。没有 tests/build/app/DB/API/process/network/browser/virtual 调用；未修改 prod/tests/QA。fp-check 用于逐项反驳，攻击者控制、提权/泄漏及安全 exploit gate 未获证明；不产生安全 TRUE POSITIVE，亦不把“不是安全漏洞”偷换成“产品要求已满足”。

**最终：保留当前 users 主要消费链的列配置运营缺口；完整安全、OS、视觉和 AdminSR 验收 open。全站absence、外层CSS/extension/customcolumn、具体持久化契约均不作闭合结论。**
