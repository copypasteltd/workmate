# REQ-082 supplemental review — FINAL

结论：**partial；0 confirmed candidates；运行时矩阵 unknown / not_run；不是 whole-pass，未关闭完整验收。** 达到 7/7 actual 源码/规格/证据文件上限即结束产品读取。本报告仅追踪 Admin 的一条真实主题调用链及品牌证据范围，未重复 REQ-081 全 token/palette 审查。

## 权威绑定与保留

权威为 [authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-217/authority-bindings.json>) 的 requirements.find(id === "REQ-082")，规格为 [SRS:204](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L204>)。使用 read 读取完整 JSON 的连续行块后 JSON.parse，直接把找到的完整 row 序列化到 [supplemental-REQ-082.json](<D:/dev/copypaste/企业agent/analysis/development-217/supplemental-REQ-082.json>) 的 authority.row；owner、current.remaining、current.close_criteria、acceptance 均由该对象保留，没有手工抄写长 row。保留的是解析后的完整 JSON 值，非原文件空白/字节逐字相同。最初单次读取因交付文本截断而解析失败，随后完整连续块解析成功；未据此宣称源 JSON 损坏。原有 original_bounded/full_scope 均 open，历史实测记录保留而未重执行。

## Caller → callee → 外观约束

| 环节 | 本次实际读取的证据 | 有界观察 |
| --- | --- | --- |
| 产品入口/caller | [main.tsx:3016](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L3016>)、[main.tsx:155](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L155>)、[main.tsx:180](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L180>) | createRoot 渲染 App；App 将管理上下文、路由和 AdminEntry 包在 Preferences 中。 |
| 样式接入 | [main.tsx:114](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L114>)、[main.tsx:135](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L135>) | 导入实际 Preferences 和主样式；同处还有另一份样式导入，本次未审阅其最终覆盖。 |
| 偏好交互 | [ui.tsx:67](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L67>) | 原生按钮 onClick 仅 setTheme；合法序列为 light → dark → system → light。sr-only 文本与 title 存在，未实际操作键盘。 |
| callee/effect | [ui.tsx:37](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L37>)、[ui.tsx:44](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L44>) | 从 cp_theme 初始化；matchMedia 解析 system；apply 写 document.documentElement.dataset.theme，再存 cp_theme，添加/清理系统主题 listener。目标是 html，不是 body。 |
| CSS约束 | [style.css:24](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L24>)、[style.css:45](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L45>)、[style.css:66](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L66>)、[style.css:115](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L115>)、[style.css:146](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L146>) | 根主题与 html 目标匹配；颜色/背景、字体继承、焦点环及展示字体声明存在。声明不是实际渲染/字体覆盖/对比通过。 |
| media约束 | [style.css:1991](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L1991>)、[style.css:2087](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L2087>)、[style.css:2418](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L2418>) | 存在宽度重排和 reduced-motion 分支；后者停动画/transition、恢复 auto scrolling、取消部分 hover 位移。断点不是 100/200% 浏览器或 OS 缩放验收。 |

合法静态序列：在已挂载的 App 和有效 light 偏好下，按钮将 theme 改为 dark；effect 写 html[data-theme=dark]，dark CSS 生效条件成立；再次点击进入 system，由 matchMedia 决定 light/dark 并响应系统变化；再点击回到 light。effect 变更或卸载会清理前一个媒体监听器。本轮没有运行此序列。

[ui.tsx:33](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L33>)–87 的主题 handler/effect 可见副作用仅为本地 React theme、cp_theme 与 DOM dataset，没有业务 API、任务/成果写入或客户导出调用；children 没有因 theme 改 key。[main.tsx:173](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L173>) 的会话 refresh effect 依赖为 []，没有 theme 依赖。该证据支持此局部偏好与业务状态分离，**不能推成所有任务、客户交付或其他端切换不变的验收通过**。

## 证据范围与矩阵

| 维度 | 规格/记录与本轮证据 | 结论 |
| --- | --- | --- |
| 官网来源与截图 | [source-evidence.json:4](<D:/dev/copypaste/企业agent/workmate/main/docs/research/copypaste-brand/source-evidence.json#L4>) 明示 public_site_style_reference_only；[source-evidence.json:7](<D:/dev/copypaste/企业agent/workmate/main/docs/research/copypaste-brand/source-evidence.json#L7>) 记录官网 HTML/CSS/脚本来源；[品牌核查:9](<D:/dev/copypaste/企业agent/workmate/main/docs/research/03-copypaste-brand-reference.md#L9>) 为1440浅/深与390移动视口取样，[品牌核查:28](<D:/dev/copypaste/企业agent/workmate/main/docs/research/03-copypaste-brand-reference.md#L28>) 限定截图只代表捕获视口。未重新验证截图/资产存在性或摘要。 | 仅来源/历史取样记录，非产品运行验收。 |
| 静态 fixture / 设计样板 vs actual product | [品牌核查:30](<D:/dev/copypaste/企业agent/workmate/main/docs/research/03-copypaste-brand-reference.md#L30>) 把快照限定为只读研究，[品牌核查:36](<D:/dev/copypaste/企业agent/workmate/main/docs/research/03-copypaste-brand-reference.md#L36>) 分开产品壳与客户品牌；[品牌规范:39](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L39>) 明示 token/视觉样板是设计交付，不代表完整产品；[品牌规范:116](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L116>) 明示完整产品验收仍 not_run。 | 所读记录没有把静态样板误称实际产品完整通过。未审阅其他证据页，不外推全项目。 |
| 双主题/繁英/四宽度 | [SRS:204](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L204>)、[品牌规范:114](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L114>) 要求 375/768/1024/1440；[ui.tsx:27](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L27>)–87 存在繁英与主题偏好；[style.css:1991](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L1991>)、[style.css:2087](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L2087>) 有响应式规则。 | partial/static only；实际产品组合 unknown。 |
| 缩放 | [品牌规范:114](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L114>) 明列100%/200%，authority.current.remaining 另保留 browser/OS 缩放。 | unknown/not_run；宽度采样不等于缩放验收。 |
| keyboard / focus / screen reader | [品牌规范:106](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L106>)、[品牌规范:114](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L114>) 列出状态/键盘检查；原生按钮与 [style.css:115](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L115>) 焦点环仅构成静态支持。 | unknown/not_run；未运行或借用 UI tests 的 pass。 |
| 对比与组件状态 | [品牌规范:106](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L106>) 明列正文4.5:1、大字及必要非文字3:1、hover/selected/disabled/error/loading。最终 cascade、全部组合没有测量。 | unknown/not_run。 |
| reduced-motion | [品牌规范:84](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L84>)、[品牌规范:114](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L114>) 要求尊重偏好；[style.css:2418](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L2418>) 分支存在。 | partial/static only；运行效果 unknown。 |
| 任务/客户交付不变 | [SRS:204](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L204>)、[品牌规范:35](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L35>)、[品牌规范:104](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L104>)、[品牌规范:108](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L108>) 要求偏好不改会话/任务/成果/客户品牌；上述局部 handler/effect 无业务写入。 | 局部分离有代码支持；完整业务/交付不变 unknown。 |

权威 row 中历史实际产品记录与上述设计阶段 not_run 各保留原有范围，不能把旧设计页面的 not_run 解释成从未有过任何实际验证，也不能把历史局部验证升级为当前完整验收。

## Candidate 反证及开放项

没有形成满足 caller → callee → missing enforcement、合法触发序列与反证要求的 confirmed candidate。已把链路、合法序列与反证先发 lead：

- html/body 疑点被实际代码反证：documentElement 与 :root[data-theme=dark] 相匹配，没有据此缺门。
- inspected handler/effect 没有业务写入，不支持“切换主题改了任务/交付”的具名缺陷。
- focus/media规则存在，不能报全无实现，也不能据此宣布矩阵通过。
- 所读研究与设计页主动区分样板和产品，未确认 scope 误称。

未读其他端、最终样式覆盖、任务/客户导出实现；未实际检查首屏闪烁、持久化、异常storage、长内容、真实读屏/IME/OS设置和完整状态矩阵。这些维持 unknown，不能从局部搜索结束宣称全树缺失或安全/无障碍符合。

## 范围与执行

7个 actual 文件为 [SRS:204](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L204>)、[ui.tsx:33](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L33>)、[style.css:24](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L24>)、[main.tsx:155](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L155>)、[source-evidence.json:4](<D:/dev/copypaste/企业agent/workmate/main/docs/research/copypaste-brand/source-evidence.json#L4>)、[品牌核查:1](<D:/dev/copypaste/企业agent/workmate/main/docs/research/03-copypaste-brand-reference.md#L1>)、[品牌规范:1](<D:/dev/copypaste/企业agent/workmate/main/docs/product/07-brand-design-system.md#L1>)；完整读取/搜索范围记录于 [supplemental-REQ-082.json](<D:/dev/copypaste/企业agent/analysis/development-217/supplemental-REQ-082.json>)。authority 与本报告不计产品源码/规格预算。未运行 tests/build/app/DB/API/process/network/browser/虚拟化，未改产品、tests或QA文件，未做全树hash；仅写本报告与 [supplemental-REQ-082.json](<D:/dev/copypaste/企业agent/analysis/development-217/supplemental-REQ-082.json>)。

214已published/八cloneclean、215 readiness gate修改正在统一测试属于委派背景，未在本轮复核，也不计 professional qualification。完整原owner、剩余范围、关闭条件与acceptance持续有效。
