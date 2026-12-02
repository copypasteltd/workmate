# 用户目录列集成：独立限定静态审查

## 结论

**PASS_WITH_NOTES：未发现已证实的列集成阻断问题。** 正常页面生命周期的状态隔离成立；任意原地换号的重置保证、禁用项视觉提示另有低优先级说明，不把未验证条件夸大为安全漏洞。

仅阅读 **4/6 个实际生产源文件**；到达范围后停止扩读。本次只写本报告和配套 JSON，未修改生产代码或测试。已加载 ui-ux-pro-max、security-review；采用其内置 UI/安全检查清单，遵从禁止执行的范围，没有运行其搜索脚本、任何检查命令或应用。

## 实际阅读来源

- [directory-columns.ts:1–15](<D:/dev/copypaste/企业agent/workmate/admin/src/directory-columns.ts#L1-L15>)：完整。
- [directory-column-picker.tsx:1–21](<D:/dev/copypaste/企业agent/workmate/admin/src/directory-column-picker.tsx#L1-L21>)：完整。
- [main.tsx:1–80](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1-L80>)：导入；157–270、438–615：身份/路由；760–869、848–932、930–978：声明与映射；1015–1124、1105–1234：状态/查询/选择；1370–1599、1469–1573：集成区域；1824–1877：export 连接；2990–3018：模块入口。其余 main 内容没有完整阅读，少量限定 grep 行不视为全文件覆盖。
- [admin.css:1007–1015](<D:/dev/copypaste/企业agent/workmate/admin/src/admin.css#L1007-L1015>)：仅新增尾部。

## 检查结果与证据

| 检查 | 结论及实际证据 |
|---|---|
| 原生交互、可访问名称 | details/summary、fieldset/legend、嵌套 label/checkbox，restore 为 type=button，未重造伪 checkbox。[directory-column-picker.tsx:9–20](<D:/dev/copypaste/企业agent/workmate/admin/src/directory-column-picker.tsx#L9-L20>) |
| 8 字段不扩权 | allowlist 固定八项；normalize 过滤非字符串/未知值并去重、规范顺序；toggle 忽略未知 key。不会把用户输入解释为任意响应字段。[directory-columns.ts:1–15](<D:/dev/copypaste/企业agent/workmate/admin/src/directory-columns.ts#L1-L15>) |
| 不可能 0 列 | normalize 无条件加 display_name；toggle 对其短路；UI checkbox disabled 并写“固定 / Required”。空数组、全未知数组仍保留名称列。[directory-columns.ts:5–14](<D:/dev/copypaste/企业agent/workmate/admin/src/directory-columns.ts#L5-L14>)；[directory-column-picker.tsx:13–15](<D:/dev/copypaste/企业agent/workmate/admin/src/directory-column-picker.tsx#L13-L15>) |
| main 作用域与顺序 | 导入在顶部，columns/headers 先于 SectionContent；userColumns、active 先于 tableColumns，最终 createRoot 在声明之后。未见错误作用域/新增 TDZ 路径。[main.tsx:4–5](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L4-L5>)；[main.tsx:798–902](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L798-L902>)；[main.tsx:1040–1094](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1040-L1094>)；[main.tsx:3012–3016](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L3012-L3016>) |
| 头/body 同源 | thead 与 tbody 都遍历 tableColumns；固定选择列和操作列在外部，key=f 保持字段身份。[main.tsx:1433–1468](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1433-L1468>) |
| headers / error | 八项都有 headers；picker 和表头用同一 t/headers。ErrorNotice 仍为 error ?? err，新增控件不接触错误详情；Value 空值回退占位。[main.tsx:848–906](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L848-L906>)；[main.tsx:1417–1418](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1417-L1418>)；[main.tsx:1436–1438](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1436-L1438>) |
| 权限 gate 与 filter | users 导航声明 admin.users.read；筛选继续传 usage/entitlements/billing 三个权限标记；批量操作/export gate 与列状态无关。picker 仅在 active=users 出现。[main.tsx:366](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L366>)；[main.tsx:477–493](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L477-L493>)；[main.tsx:1386–1424](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1386-L1424>) |
| 字段/API/export 边界 | 控件只 setUserColumns；directoryQuery、useData URL 与 refresh 不读列状态；渲染使用现有 r[f] 或 contact/masked_contact，AdminDataComposer 只获 access/initialSource 等原有形态，不传列偏好。不把此结论等同于后端授权证明或历史 diff。[main.tsx:1094–1118](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1094-L1118>)；[main.tsx:1417](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1417>)；[main.tsx:1448–1464](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1448-L1464>)；[main.tsx:1825–1835](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1825-L1835>) |
| 选取与 row key 不受列切换影响 | selectionContext=active+directoryQuery+refresh，不含 userColumns；切换不触发 bump、chooseRows 或导航；row key 仍 r.id ?? i，checkbox 独立于可见列。[main.tsx:1125–1130](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1125-L1130>)；[main.tsx:1417–1447](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1417-L1447>) |
| 状态仅本 pageview | userColumns 仅 SectionContent useState，无持久化调用；section/resource key 切换、正常退出与 session-ended 的卸载可恢复默认。不承诺未卸载的任意换号，见 N1。[main.tsx:161–179](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L161-L179>)；[main.tsx:228](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L228>)；[main.tsx:1035–1048](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1035-L1048>) |
| CSS / disabled | 新增样式有 flex-wrap、44px label 行高；原生 disabled 的行为另由 normalize/toggle 双保险。只阅读新增 CSS，未审此前全局 disabled/focus；视觉细节见 N2。[admin.css:1007–1015](<D:/dev/copypaste/企业agent/workmate/admin/src/admin.css#L1007-L1015>) |

## 非阻断说明

### N1 — LOW：账户原地替换没有显式 principal 重置 key

[main.tsx:1035–1048](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1035-L1048>) 的 SectionContent key 只含 section/resource，不含 a.me.user.id。[main.tsx:161–179](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L161-L179>) 的 refresh 可设置 me，而 [main.tsx:228](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L228>) 仅在 me=null 时切 Login。若有人在**组件树未卸载**时把 refresh 的身份直接替换为另一 principal，React 可保留列偏好。正常退出/session-ended 路径已卸载，无 localStorage/sessionStorage 跨用户持久化；本次没有证明实际存在无卸载换号路径，因此是条件边界而非已确认漏洞。

若验收必须保证任何原地账户变化都重置，建议根代理把账户 ID 纳入 SectionContent key 或以账户变化同步重建 pageview，不引入 storage。

### N2 — LOW：固定 disabled 项仍继承 pointer label

[admin.css:1013–1014](<D:/dev/copypaste/企业agent/workmate/admin/src/admin.css#L1013-L1014>) 对所有选项 label 设置 cursor:pointer，[directory-column-picker.tsx:13–15](<D:/dev/copypaste/企业agent/workmate/admin/src/directory-column-picker.tsx#L13-L15>) 的名称项却不可切换。disabled 和 Required 文本保证功能正确；可选给固定项 label 区分 default/not-allowed，保留清晰对比。这不阻断本次集成，且不能据新增样式断言旧全局无 disabled 处理。

## 验证边界与交接

- **未执行** types/tests/build/app/DB/API/process/network/browser/virtualization；无 shell 或脚本执行。一次 grep 转义错误已改用字符类，未引入额外读文件。
- 无服务端授权、字段响应、运行时换号、真实键盘/SSR/视觉证据；不得宣称已端到端或全站验证。sidebar 是权限提示，不替代服务器授权；当前 routes 映射也不是权限强制证明，见 [main.tsx:575–613](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L575-L613>)。
- 根代理负责 **256 finite 域与 SSR tests**；本审查未编写、修改或运行这些测试。建议覆盖所有 bitmask 的名称必选、顺序稳定、header/body 头尾一致与 controlled checkbox；另可覆盖账户原地变化是否按契约重置。
- uiError/label 没有额外全站扩读；CSS 1007 以前、后端、API/export 实现与历史 diff 均不在此证明范围。

**停止条件已满足：限定源阅读结束，立即报告，不扩读、不继续运行验证。**
