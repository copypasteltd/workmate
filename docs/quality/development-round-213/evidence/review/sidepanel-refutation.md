# REQ-036 Side Panel 独立静态反证

主结论：**INCONCLUSIVE（规格／可用性 qualification）**。若把候选解释成“全局侧栏把 A 的授权扩张为 B 的网页读取权”，该安全指控为 **FALSEPOSITIVE**，限定在“B 无有效权限、Chrome 正常 fail closed”的给定分支。没有 runtime pass/fail 声明。

这是当前子代理按委派消息中的候选描述完成的独立反证；未额外消费 supplemental 候选报告，以维持六个实际证据文件上限。源码／规格取证窗口为 2026-12-02 14:49:47–14:51:59.693（UTC+08:00），在五分钟预算内停止。

## 候选与适用前提

A 站点击 toolbar 打开全局保留的原生侧栏，之后切到另一站点 B，未再次从 B toolbar 授权而点击 Current page。B 必须不具有独立 activeTab／其他站点授权，且不是构建配置中的公司 API origin；否则“无站点权限”前提不成立。本报告不把 A 与 B 同源、B 既有许可或管理策略另授权限的成功读取解释成越权。

待反证的问题有两层：一是无当前 origin 的显式 permissions.request 是否造成越权；二是它是否足以证明 REQ-036 的“权限按站点请求”没有实现。两层分别判断。

## 权威规格

- [原 SRS:158](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L158>) 同时要求原生右侧、全局保留侧栏、用户发送选择／页面上下文以及“权限按站点请求”。原 [SRS:160](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L160>) 是 Native Host 原生桥接，不是把网页权限授给侧栏的条款。
- [CLIENT01:40](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L40>) 保留原需求；[CLIENT01:48](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L48>) 保留 toolbar 打开原生右侧 Side Panel；[EXT-C06:88](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L88>) 要求网页上下文由用户主动添加，内容脚本不得获得本机完整权限。
- 两份已读规格均未指定必须使用 optional_host_permissions + permissions.request，亦未明确禁止以 toolbar 所触发的 activeTab 作为按站点授权机制。因而“缺该 API”不能自行升格成规范违反。[CLIENT01:96](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L96>) 仍明确 EXT-C01–C06 尚未完整验收；历史测试数量不作为本次证据。

## 六文件内的闭合调用链

1. [chat-panel.ts:65](<D:/dev/copypaste/企业agent/workmate/extension/src/chat-panel.ts#L65>) 的 Current page click 先 await capture；只有成功返回且会话／scope 未变，才在第 69 行创建网页附件。[chat-panel.ts:109](<D:/dev/copypaste/企业agent/workmate/extension/src/chat-panel.ts#L109>) 给出按钮文案；第 113 行说明获选附件会上传公司云端私人会话。
2. [panel.ts:67](<D:/dev/copypaste/企业agent/workmate/extension/src/panel.ts#L67>) 注入的 capture 回调直接 send(CAPTURE)；[panel.ts:131](<D:/dev/copypaste/企业agent/workmate/extension/src/panel.ts#L131>) 使用 runtime.sendMessage。它在 ok:false 分支抛错，第 156 行包含原错误 fallback；不是把失败当页面结果使用。
3. [background.ts:244](<D:/dev/copypaste/企业agent/workmate/extension/src/background.ts#L244>) 检查消息必须来自相同扩展 id 且 sender.url 为自身 chrome-extension URL；[background.ts:278](<D:/dev/copypaste/企业agent/workmate/extension/src/background.ts#L278>) 的 CAPTURE 分派直接返回 capturePage。
4. [background.ts:196](<D:/dev/copypaste/企业agent/workmate/extension/src/background.ts#L196>) 完整 capturePage：查询当前窗口活动标签 → 检查 id 与 tab.url 的 HTTP(S) → await chrome.scripting.executeScript → 返回结果。第 203–212 行只在 Chrome 允许执行的注入函数内取标题、URL 和裁剪正文。该已读函数没有当前 origin 的显式 permissions.request，也没有捕获权限拒绝后改用另一读取通道的分支。
5. [background.ts:333](<D:/dev/copypaste/企业agent/workmate/extension/src/background.ts#L333>) 将成功与失败封装成不同响应。错误通过 send 抛出，再由 [chat-panel.ts:90](<D:/dev/copypaste/企业agent/workmate/extension/src/chat-panel.ts#L90>) 的 run 交给 report；注入 report 为 showError，见 [panel.ts:66](<D:/dev/copypaste/企业agent/workmate/extension/src/panel.ts#L66>)。[panel.ts:234](<D:/dev/copypaste/企业agent/workmate/extension/src/panel.ts#L234>) 把错误内容显示并滚动到提示，未把本次捕获失败当作新增网页附件。

另一个旧表单捕获入口 [panel.ts:1463](<D:/dev/copypaste/企业agent/workmate/extension/src/panel.ts#L1463>) 也先 await 同一 CAPTURE 后追加正文。已读 [panel.ts:1496](<D:/dev/copypaste/企业agent/workmate/extension/src/panel.ts#L1496>) 的 permissions.request 请求的是 nativeMessaging，仅供目录按钮；不能拿它充当网页 origin 授权。

## 主动反证：侧栏存在不等于站点权限

[manifest producer:55](<D:/dev/copypaste/企业agent/workmate/extension/scripts/build.mjs#L55>) 的完整 manifest 对象声明 activeTab、scripting、sidePanel；第 65 行固定 host_permissions 仅为 api.origin；第 64 行 optional_permissions 仅为 nativeMessaging；第 67 行为全局 default_path，没有以源码证明任意网站读取权。取证未执行构建，也未把生产器等同已安装 artifact。

[background.ts:229](<D:/dev/copypaste/企业agent/workmate/extension/src/background.ts#L229>) 的本地注释只说明 toolbar 打开 Chrome 全局原生面板；第 232 行 setPanelBehavior(openPanelOnActionClick:true)。这些静态事实证明产品使用 Chrome 面板及脚本 API，不足以充当 Chrome activeTab 授权／撤销语义的官方权威。

在候选明确给定的 B 无权限、Chrome 正常 fail-closed 条件下，可能有两种安全失败：tabs.query 没有给出 tab.url，第 198 行先返回 Open a regular web page to capture；或者取得 URL 后 executeScript 拒绝。不能把触发点固定写成“必然到 executeScript 后报某个精确权限错误”。两种失败都不能从第 69 行构造本次新页面附件。无站点权限分支本身不是越权证据；未建立攻击者通过全局面板扩大权限的路径。

这仅驳回给定的无访问权限越权指控，不证明所有扩展路径安全，不检验已授权页面采集的全部内容边界，也不宣称真实 Chrome 已验证拒绝。

## 规格与 UX 的精确保留

已读的点击／capture／错误展示链没有专门提示“请在 B 再次点击 toolbar 取得当前站点访问权”，没有在 Current page 内申请 origin 或专用权限恢复分支。这是正向读取该路径得到的局部事实，而非由 grep 没命中推断全产品 absence。

然而静态 HTML、README 及 clientFailureMessage 的导入实现不在六文件额度内，故**未证明产品中完全没有上述使用说明**，也未证明映射器绝不提供恢复文案。错误链存在，只能说明失败可报告；不足以证明其内容对用户构成明确、可操作的重新授权指导。

若 Chrome 的 toolbar activeTab 是允许的按站点授权方式，且现有 UI／说明明确要求每个新站点再次 toolbar，便可将本候选归为使用方式或 UX qualification，而非 missing-request 实现违规。若验收权威明确要求在全局侧栏的 Current page 点击时就完成当前站点授权请求，或证明跨站场景没有可用恢复方式，才可能形成明确的规格缺口。两项决定性权威当前均未建立，故不判 TRUEPOSITIVE_STATIC，也不判完整规格 FALSEPOSITIVE。

## Authority 缺口与验收边界

| 缺口 | 当前证据不能推出的结论 |
| --- | --- |
| 已读六文件没有 Chrome 官方 activeTab tab/origin 生命周期、sidePanel 内点击与授予动作规则 | 不能声称 Current page 自动授予 B、A 授权必转 B，或再次 toolbar 的真实恢复行为已观察 |
| SRS／CLIENT01 没指定必须使用 permissions.request，也没裁决 toolbar activeTab 的合格性 | 不能仅以缺 API 判 REQ-036 实现违规 |
| 未读静态 HTML／README／错误映射器 | 不能声称全产品无明确再次 toolbar 指引，也不能声称它已满足要求 |
| 未检查安装包、Chrome 版本、站点设置及真实授权状态 | 跨站可用性 qualification unknown；没有 runtime pass/fail |

专业 OS 与真实 external acceptance 继续 OPEN。原生侧栏、权限与完整 EXT-C01–C06 验收不因本反证关闭。

## 取证账本与约束

恰好读取六个实际证据文件：

| 编号 | 文件 | 实际读取覆盖 |
| --- | --- | --- |
| E1 | [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>) | 135–189 |
| E2 | [03-client-execution-amendment.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md>) | 1–98 |
| E3 | [build.mjs](<D:/dev/copypaste/企业agent/workmate/extension/scripts/build.mjs>) | 1–76 |
| E4 | [background.ts](<D:/dev/copypaste/企业agent/workmate/extension/src/background.ts>) | 1–343 |
| E5 | [panel.ts](<D:/dev/copypaste/企业agent/workmate/extension/src/panel.ts>) | 1–246；1454–1508；1580–1683 |
| E6 | [chat-panel.ts](<D:/dev/copypaste/企业agent/workmate/extension/src/chat-panel.ts>) | 1–200 |

表中的覆盖仅代表实际请求的代码／规格内容，未读区域一律不作 absence 结论。文件名定位只发生在指定 extension/src 与 main/docs 子目录；amendment 文件名 glob 超时后用已提供的 requirements 精确路径读取，未 rootglob。审查中没有 tests、build、DB、API、host、browser、网络、虚拟化、runtime 读取或全树 hash；不触碰正在运行的 rootsoleinitdb。唯一写入是本报告与同目录 JSON；未改 workmate、212 或 QA。

配套结构化结论：[sidepanel-refutation.json](<D:/dev/copypaste/企业agent/analysis/development-213/sidepanel-refutation.json>)。
