# REQ-073 补充静态核查 — FINAL

结论：**partial / bounded_partial_static_unknown**。已达到 7/7 个规范/源码文件上限并停止扩图。18 个不同 base role key 可静态枚举，覆盖 engineering/design 且包含“设计师”；另有默认助手加载线和 optional computer 独立定义。此处目录基数不等于至少 12 个可用或专业合格角色。客户专业签收仍 open，confirmed finding 为 0；1 个资格门控候选等待两名独立反证。

规范：[01-srs.md:195](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L195>)。精确 grep 命中实际第 195 行：

> 预设角色目录：至少 12 个不同且可直接选用的专业角色，同时覆盖软件开发和设计并包含「设计师」；名称、职责、样例和交付清晰，未验证、禁用及重复改名条目不计入可用数量。

权威唯一取 [additional-authority-bindings.json:829](<D:/dev/copypaste/企业agent/analysis/development-215/additional-authority-bindings.json#L829>) 的完整 REQ-073 row（828–1118）；本报告 JSON 的 authority.original_row 原样保留整 row。

- owner：客户专业签收人＋产品/角色负责人
- current.remaining：至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。 / 19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。
- current.close_criteria：至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。；验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。
- acceptance.original_bounded：open；reexecuted_this_round=false；revoked=false。acceptance.full_scope：open；closed_this_round=false；scope=original_full_acceptance_or_conditional_scope_not_signed_off。完整 acceptance 对象在 JSON 中原样保留。

静态基数（不作资格计算）：

| role_key | 名称 | 实际来源行 |
|---|---|---|
| fullstack | 全栈开发工程师 | [role-preset-catalog.json:891](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L891>) |
| frontend | 前端开发工程师 | [role-preset-catalog.json:1004](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L1004>) |
| backend-api | 后端与 API 工程师 | [role-preset-catalog.json:1118](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L1118>) |
| software-qa | 软件测试工程师 | [role-preset-catalog.json:1221](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L1221>) |
| ui-ux | UI/UX 设计师 | [role-preset-catalog.json:1322](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L1322>) |
| designer | 设计师 | [role-preset-catalog.json:1440](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L1440>) |
| brand-visual | 品牌视觉设计师 | [role-preset-catalog.json:1556](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L1556>) |
| ad-creative | 广告创意设计师 | [role-preset-catalog.json:1674](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L1674>) |
| ecommerce | 电商商品设计师 | [role-preset-catalog.json:1791](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L1791>) |
| social-content | 社媒内容设计师 | [role-preset-catalog.json:1907](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L1907>) |
| illustration-ip | 插画与 IP 设计师 | [role-preset-catalog.json:2020](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L2020>) |
| typography-layout | 字体与版式设计师 | [role-preset-catalog.json:2123](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L2123>) |
| presentation | 演示文稿设计师 | [role-preset-catalog.json:2235](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L2235>) |
| landing-page | 网页与落地页设计师 | [role-preset-catalog.json:2363](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L2363>) |
| information-design | 信息图与数据可视化设计师 | [role-preset-catalog.json:2482](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L2482>) |
| video-motion | 视频与动效设计师 | [role-preset-catalog.json:2601](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L2601>) |
| marketing-analyst | 营销数据分析师 | [role-preset-catalog.json:2734](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L2734>) |
| workflow-consultant | 企业流程自动化顾问 | [role-preset-catalog.json:2842](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json#L2842>) |

默认助手由 [catalog.ts:84](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L84>) 加载并在 :651–655 按 assistant 解析；未读取默认助手 JSON 本体。optional computer 见 [dedicated-computer-role-v1.json:4](<D:/dev/copypaste/企业agent/workmate/backend/catalog/dedicated-computer-role-v1.json#L4>)：computer-operator 1.0.0、Codex profile、精确 Skill 绑定和 asset.write/computer.read/computer.control。[catalog.ts:587](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L587>) 验证该发布定义且避免 duplicate key 后加入目录。文件状态 design_only 与模板工具集合不等于 missing implementation。

一条实际 caller → callee → enforcement：

1. [agent-templates.ts:647](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L647>) 的 instances 入口读取用户选择的 template version (:682)，调用 assessTemplate (:683)，:693–699 对非 ready 拒绝；:708–728 调用 createSpecialist，保留 template id/version/preset definition hash。
2. 同文件 :93–159 将 catalog 职责步骤、例子、交付、工具、Skill 精确版本/内容 hash、runtime profile 和 role digest 绑定到 preset。[catalog.ts:727](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L727>) digest 覆盖 role 与匹配版本 Skill package；:741–754 解出精确版本并验证内容摘要。
3. [persistent-work.ts:103](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L103>) agentDefinition 解析已安装 role；:117–123 拒绝工具扩权；:142–164 固定 Codex、runtime id/version、capability IDs、role hash、tools 和 Skill version/SHA；:176–221 写 agent_versions body 并绑定 Skill。runtime/skill 辅助函数内部未读，不能仅靠调用名认定其全部约束。
4. 同文件 :424–448 冻结 agent id/version 与 role_hash，:477–496 重新解析相同 agent version 并拒绝 kernel/hash 不匹配。会话 delegate :1245–1280 把冻结 context 传给 enqueueTask。[task-service.ts:193](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L193>) 按 context.role_hash 解析 role，:203–204 验证 bound Skills 与 enabled；:267–292 写 tasks.role_hash 与 input_context，形成所选角色到任务冻结身份的一链。

负向与撤销路径（仅 inspected path）：

- [catalog.ts:657](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L657>)：冻结 hash 变化时只接受 retained 精确历史版本，否则 ROLE_VERSION_CHANGED。:674–694 对 published role/Skill enabled=false 返回 ROLE_DISABLED；:621–648 验证 Skill 路径 containment 和 SHA。
- [agent-templates.ts:329](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L329>)：模板 role hash/runtime profile 不匹配、runtime disabled/version 不匹配、role disabled、required capability revoked、Skill 未 verified/hash 不符或安装禁用，进入 missing/unavailable；:693–699 拒绝实例化。
- [task-service.ts:183](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L183>)：同角色延续但 role hash 改变，要求新 task；:199–202 的 optional computer 必须来自 confirmed computer 并有独立 AI budget 同意。此门阻断普通 role 任务冒充 computer，不代表 computer.read/control 无实现。
- [catalog.ts:45](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L45>)：published capability runtime 不符拒绝；:54–59 删除 profile 不回落激活 bootstrap。:769–781 的 usable 排除 revoked。是否所有后续 worker 执行点均重验不在本轮七文件覆盖内。

候选 REQ-073-C01（**unconfirmed**，已立即 send lead）：

SRS :195 排除未验证条目。[agent-templates.ts:153](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L153>) seed 为 qualification_state=unverified；present :284–307 的 available 取决于配置/runtime/hash/tools/capability/disabled，未在此 predicate 检查专业资格；assess :448–464 可返回 ready 且 qualification_state=unverified。缺门假说为“资格状态 → usable/可计入”之间门控，不能据此推导整个产品已错误计入 12 个角色。

反证与限制：同文件 :297 独立展示 qualification_evidence；[catalog.ts:870](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L870>) 明示 pending_live_validation；available 可能仅指技术依赖可用。没有读取/运行 UI、DB、统计 SQL 或专业验收撤回路径，不能确认实际 12-role usable 计数、无其他资格门或当前数据。具体“专业合格/可计入至少12角色”的 consumer 与计数实现未读；available/create 依赖就绪并不等于 professionally qualified，也不能推出所有 qualification_state=unverified 模板应被禁止创建。两名独立反证尚未完成，候选不得提升 confirmed。

控制材料 [tool-implementation-coverage.json:16](<D:/dev/copypaste/企业agent/analysis/development-214/tool-implementation-coverage.json#L16>) 仅少量读取 :1–85：18 base+assistant+dedicated；0 confirmed missing implementation/schema-only，两个 template predicate/runtime surface 差异不等于 absent。本轮不重复全 tool hunt。

已读 7/7 规范/源码：

- E1 [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)；关键实际行 195。
- E2 [catalog.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts>)；关键实际行 26, 45, 54, 70, 84, 587, 616, 621, 651, 674, 696, 727, 741, 769, 820, 863。
- E3 [agent-templates.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts>)；关键实际行 87, 93, 109, 136, 153, 157, 247, 284, 297, 307, 311, 329, 341, 350, 372, 382, 395, 410, 436, 448, 464, 490, 533, 545, 647, 682, 693, 708, 725。
- E4 [persistent-work.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts>)；关键实际行 95, 103, 106, 117, 142, 167, 178, 193, 213, 218, 221, 424, 438, 477, 489, 1245, 1252, 1261, 1280。
- E5 [role-preset-catalog.json](<D:/dev/copypaste/企业agent/workmate/backend/catalog/role-preset-catalog.json>)；关键实际行 1, 5, 889, 891, 1004, 1118, 1221, 1322, 1440, 1556, 1674, 1791, 1907, 2020, 2123, 2235, 2363, 2482, 2601, 2734, 2842。
- E6 [dedicated-computer-role-v1.json](<D:/dev/copypaste/企业agent/workmate/backend/catalog/dedicated-computer-role-v1.json>)；关键实际行 1, 4, 10, 11, 29。
- E7 [task-service.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts>)；关键实际行 183, 193, 199, 203, 204, 267, 276, 292。

保留未知：未做 live 选择或 runtime 资格确认；未展开 runtime-profiles、skill-lifecycle、access、worker、全部 additive release JSON、专业验收管理 SQL 或 UI。名称、调用、未读、超时均不作为 absence。早期有一次 workmate 有界路径查找超时且未用于判断缺失；初始误命中 214 authority 路径未作为本 REQ 权威。

仅输出两份指定补充文件。未运行 tests/build/app/DB/API/进程/网络/浏览器/虚拟化，未改产品/tests/QA，未做全树 hash，不依赖 remote SHA。102/32/89、未定 REQ061–072、optional059、REQ095 原 12 accepted 和原 19角色/50Skills 完整范围全部不动。技术身份链存在不自动授予专业资格或关闭客户签收。
