# REQ-098 supplemental static review — development 221

**partial / confirmed 0 / candidate 1 / unknownActual；完整 qualification 保持 open。**

权威绑定采用原始完整行段 [authority-bindings.json:880](<D:/dev/copypaste/企业agent/analysis/development-221/authority-bindings.json#L880>)（L880–1286，完整 REQ-098 object；下一 object 为 REQ-099），已先通知 lead 按该准确 selector 绑定。不手抄长 row，不把截断读取后的 JSON 解析失败当作源文件错误。中央要求为 [01-srs.md:220](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L220>)。

## 范围与实际组件

只检查 users 主要 flow。[main.tsx:573](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L573>) 的导航路由落入 Section（L611），再到 SectionContent（L1042–1047）。实际表格是 [main.tsx:1435](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1435>) 内联原生 table；没有 import 的 DataTable。实际 import 为 [main.tsx:32](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L32>) 的目录筛选和 [main.tsx:113](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L113>) 的 useData、ErrorNotice、Field 等 UI helpers。没有根据组件名称推定实现。

## 静态正向链（不计候选）

- 筛选：[directory.tsx:33](<D:/dev/copypaste/企业agent/workmate/admin/src/directory.tsx#L33>) 按允许的 keys 读写 query；本地提交验证 L92–117 后 onApply。[main.tsx:1057](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1057>) 读取 filters，L1103–1123 拼接 users operations query；L1371–1379 搜索及 L1405–1419 筛选都会重置 page/cursors。L1667–1685 的按钮使用 next_cursor，向前保留 cursor 栈、向后切页。
- 负向/撤销边界：[ui.tsx:101](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L101>) 的 useData 在 key 变化与失败时置 data=null，cleanup 使用 live=false/abort；L127–130 连 effect cleanup 前一帧也不返回旧 key 数据。[main.tsx:1130](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1130>) 将选择绑定 query/refresh，loading/error 时 selected 为空。[api.ts:58](<D:/dev/copypaste/企业agent/workmate/admin/src/api.ts#L58>) 检查 sessionRevision/signal，L79–87 的 protected 401 触发 session-end、错误返回 ApiError；L8–12 清 CSRF 并发出事件。这只证实静态错误/会话结束逻辑，不等于实际撤权时效验收。
- 错误及键盘基础：[directory.tsx:92](<D:/dev/copypaste/企业agent/workmate/admin/src/directory.tsx#L92>) 的无效日期区间、金额和条件组合会提前 return；[ui.tsx:132](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L132>) 将错误以 role=alert 和 path/message 列表呈现。[ui.tsx:349](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L349>) 的 Field 为 child 添加标签与可选 hint 关联。users 搜索、行勾选、分页使用原生 input/button 和 aria-label（[main.tsx:1369](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1369>)，L1439/L1449/L1669/L1677）。这些机制不能推出真实读屏/OS 键盘通过；字段级错误关联和焦点完整性仍未知。

## 未确认候选 CAND-REQ098-COLUMNS

合法序列：有 users 读取权限的管理员打开 /users → 应用筛选或翻页 → 尝试调整表格可见列。SRS220 明确包含“列配置”，但 [main.tsx:796](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L796>) L796–806 固定 users 列，[main.tsx:1440](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1440>) 和 L1450 的表头/表体直接 map columns[active]。本次有界 flow 未建立用户列选择/state/configuration 机制。

已先把具体序列、准确行号、缺失机制和 counterevidence 发 lead；**尚未独立代码＋spec 双反证，不能 confirmed。** 反证材料：[main.tsx:855](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L855>) 已有稳定双语列标签，[main.tsx:1405](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1405>) 已有按权限显示的筛选，并存在真实 cursor 分页（L1667–1685）；所以不能说整套表格功能缺失。服务端字段权限、其他页面和“列配置”的适用范围未在这里读完，不能推断不存在。对 admin/src 的一次受限 *.tsx 搜索无 DataTable/visible-column configuration 匹配，只返回 plans/vip 的 aria-invalid；这不是全局 absence 证明。

## 未知及验收边界

真实 OS、读屏、全部状态/页面/双语/主题/视口/缩放矩阵；后端 cursor/filter 与现场撤权时效；完整表单字段级错误关联；候选的独立反证均未完成。roleState/metadata 不作视觉验收。完整 qualification 继续 open。

215 published54/20、220 privacy 独立开发、原102/32/89、061–072未定、059 optional、REQ095原12 accepted 均保持，不改既有台账和计数。

## 预算与方法披露

实际读取 5 个 spec/source：[01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)、[main.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx>)、[directory.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/directory.tsx>)、[ui.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx>)、[api.ts](<D:/dev/copypaste/企业agent/workmate/admin/src/api.ts>)。另一次目录内 *.tsx 内容搜索仅命中 [vip.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/vip.tsx>) 和 [plans.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/plans.tsx>) 的单行，未读上下文，未据此作结论。未全 root glob，未无限展开 callee。

开始采样 21:13:25+08:00；最后读取批次检查到 21:18:54.031+08:00，已经超过 5 分钟约 29 秒。此处如实记录超时；发现后立即停止所有 spec/source 读取并按 partial 收束，未宣称在时限内完成。之后仅写指定两份 supplemental。没有执行 tests/build/app/DB/API/process/network/browser/virtual，也没有改 prod/tests/QA 或 hash 全树。
