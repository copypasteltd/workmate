# REQ-035 补充只读审查（213）

结论：**partial，0 finding，0 合法强候选**。本次仅取得静态调用链支持，不计为运行 pass，不关闭完整验收。

权威原文：[01-srs.md:157](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L157>)：

> Web 工作台：以自然语言委派、会话执行及成果工作面板为主路径，项目、Agent/团队、能力、资料、自动化和用量可导航；无需本地安装完成云端工作。

范围只取 [current-scope.json](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) 的 `requirements.find(x => x.id === "REQ-035")`。该条为 mandatory/P0；原完整验收仍 open，B05/B06 保留。

## 实际连续证据（7 段；未取得测试断言）

- **E1** [main.tsx:186](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L186>)（186–219）：App uses BrowserRouter without window.copyPasteBridge; /app/* routes to Shell.
- **E2** [main.tsx:663](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L663>)（663–901）：Concrete navigation and route declarations cover projects, specialists/teams, skills, files/assets, workflows and usage; Shell gates login/membership/project scope, not installation.
- **E3** [persistent-work.tsx:733](<D:/dev/copypaste/企业agent/workmate/web/src/persistent-work.tsx#L733>)（733–1035）：ConversationDetail constructs /conversations/:id/messages, posts natural-language body and budget, selects accepted.task.id, and mounts TaskWorkbench for that task; unknown receipt keeps submission fixed.
- **E4** [api.ts:146](<D:/dev/copypaste/企业agent/workmate/web/src/api.ts#L146>)（146–230）：api uses native request only when copyPasteBridge exists; otherwise clientFetch(base+path) with credentials, CSRF and idempotency headers.
- **E5** [task-workbench.tsx:16](<D:/dev/copypaste/企业agent/workmate/web/src/task-workbench.tsx#L16>)（16–55）：Seven-tab result workspace reads /tasks/:id/workspace; output/files/status/activity and budget/charged/accrued/token fields are displayed; native views are optional.
- **E6** [persistent-work.ts:1171](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1171>)（1171–1315）：Message endpoint validates intent/body/input/budget and project/conversation scope, calls enqueueTask, inserts the message with task ID, and returns task; deeper callees remain unreviewed.
- **E7** [task-workspace.ts:10](<D:/dev/copypaste/企业agent/workmate/backend/src/task-workspace.ts#L10>)（10–28）：Authenticated task workspace calls deliveryTaskAccess/deliverySnapshot, selects immutable asset versions through parameterized SQL, and returns status/output/fees/tool outcomes.

## 有界调用顺序与结论

1. 无桌面桥时 App 使用 BrowserRouter；真实 /app/* → Shell → conversations/:id → ConversationDetail。项目、Agent/团队、能力、资料、自动化和用量均有具体导航及路由（E1–E2）。
2. 自然语言 body、intent、mode、预算和附件版本进入 /conversations/:id/messages；收到 task.id 后选中该任务并展示成果工作区（E3）。真实入口为 messages，未以函数名猜测 /chat。
3. 通用 api 在 copyPasteBridge 不存在时走 clientFetch(base + path)，并带会话、CSRF/幂等头；桥接是条件分支（E4）。post 包装与 clientFetch 内部未读，故只记静态边。
4. 后端消息入口校验输入与权限、版本/封存和上下文限制，调用 enqueueTask 后将 message 与 task.id 写入 SQL 并返回（E6）。enqueueTask、worker、provider、权限及 replay 辅助函数内部未追，云端实际完成仍 unknown。
5. TaskWorkbench → /tasks/:id/workspace → deliveryTaskAccess/deliverySnapshot → asset_versions 参数化 SQL → status/output/费用及文件 → 七标签展示（E5、E7）。选中路径没有 nativeHost 或安装阻断；native 面板为可选参数。该结论仅覆盖已读路径，不能推为所有云端业务均已实测无需安装。

成果/费用字段映射有源码支撑；task.status 原样传给 Badge 和选择器，并不证明 partial 的生产、命名及最终计费语义正确。未读这些状态机和辅助函数，不将 unknown 报 absent。

## 未验证与反证边界

没有合法强候选，故没有向 lead 提交缺陷反证序列，也没有独立反证通过的 finding。完整权限、入队、执行、部分成果、settlement 和现有 testassert 均未闭环；定向测试路径发现超时不代表测试缺失。本次未运行测试。视觉、键盘/读屏/缩放/主题矩阵、专业 Office 保真、WorkBuddy 同题盲测和外部开放继续 unknown/open。

## 原验收状态保留

Owner：Office维护者＋格式QA；工作区负责人＋产品研究/QA；无障碍/视觉/客户端QA。

Remaining 原文：

> 按承诺的Office格式与专业复杂样本核验字体、图表、分页、公式和跨机器一致性，不能从“全部格式未验收”推导缺代码。
>
> 产品明确支持矩阵/大小/加密宏/第三方保真边界，运维保持受支持native runtime与hash资格。；全部角色首单与成果修改、网页/终端/应用/本机依赖跨端语义，以及全部组件状态/键盘/读屏/缩放/对比/动画矩阵的用户验收。
>
> 与WorkBuddy按同一任务/素材/费用和成功标准做盲测，形成证据化交互差距；目前不能把‘全面对标开放’直接当具名代码缺陷。
>
> 维护current/status为194基线的展示解释或派生当前状态，避免历史文本在缺口表误导为最新。；全关键页×状态×双语×主题×375/768/1024/1440×100/200%浏览器/OS缩放×键盘/真实读屏/对比/reduced-motion。
>
> 标清真实与受控证据；源码含ARIA不等于辅助技术验收。

Close criteria 原文：

1. 承诺格式的Word/Excel/PPTX中文/字体/图表/分页及约定编辑器/跨机样本验收完成。
2. unsupported/setup_required/download_required提示与实际支持一致，运行时/临时文件回收可运维；第三方完全保真不默认承诺。
3. 各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。
4. 关键路径键盘/焦点/读屏/对比合格，缩放长内容不遮关键操作；每范围具实机或明示受控证据，隐藏滚动条不损访问。

原 102/32/89 owner/remaining/closecriteria 与 REQ-095 bounded accepted 均未重分类或改动。

## 执行与来源限制

只写本报告及配套 [supplemental-REQ-035.json](<D:/dev/copypaste/企业agent/analysis/development-213/supplemental-REQ-035.json>)。用户给定212冻结参考 ea2c188 原样保留；只读观察到 Web HEAD 9f45629、backend HEAD 80c46b7，不宣称其等于冻结参考，也未核验干净工作树。root/workmate 聚合路径不是 Git 仓库，后续身份检查仅指向独立仓库，未做 root glob。

未改产品/tests/scripts/catalog/212，未运行 tests/DB/API/provider/网络/OAuth/vault/browser/services/渲染/虚拟化/push；未干扰 r212-qa-host 独占 API job。上述静态证据不能用于宣告安全、完整符合或关闭专业/外部/生产验收。
