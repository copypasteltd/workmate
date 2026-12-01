# 206 当前范围视图 / Current scope

> 自动派生视图；保留205全部历史，非新全量验收。生成日期来自冻结输入，不读取系统时间、production环境或本机analysis。

- 102条全部保留：89项确认必需（88历史open + REQ-095原十二条件accepted）、12条未确认设计建议、1项P2 optional。
- 32组保留；14条原空映射仅在新视图提出建议，未更改205原映射，当前索引无空映射。
- 显式固定回执仅将这些工程/文档项标为verified：DEV-01, DEV-02, DOC-01, DOC-02；其余待统一验证，所有外部/决策与full验收仍开放。
- 工程开发closed不等于full验收；REQ-095原有界accepted不降级，不用组级false抵销。
- 195 Linux Office、195/203拖入/粘贴/@、196七标签、198目录等为已记载增量，旧194 current/status不得作实时结论。
- 19角色/50 Skills目录、12/12代表样例与至少12专业合格分开；未配置真实服务不是没有适配器。
- 205四文件公网完整下载仅限其显式QA路径，不代表默认HTTP2/直连/DNS故障转移、安装或全产品。

## 证据与可重建边界

- 静态复核日：2026-12-01；main基线：5bfcc568b1313484ce51182bd81229eed4376d30。
- 基础审阅的部署事实仅来自2026-11-06仓库回执；实施者未运行现网检查、产品测试、服务、业务模型API或虚拟化。若显式附lead回执，只提升该回执的工程/文档范围。
- 跨组件源码链接使用对应真实分支所审阅commit固定行号，不把main下不存在的src路径拼成相对链接。
- 字段confirmed_scope指当前确认必需范围；origin、optional、mandatory独立记录，P0/P1不自动确认扩展建议。
- [机器视图](<current-scope.json>) · [冻结输入](<../inputs/scope-input.json>) · [来源SHA清单](<../inputs/source-manifest.json>) · [生成器](<../../../tools/current_scope_206.py>) · [独立测试源码](<../../../tools/tests/test_current_scope_206.py>)。

| 计数口径 | 数量 |
| --- | ---: |
| all_records | 102 |
| confirmed_mandatory | 89 |
| confirmed_open_historical | 88 |
| bounded_accepted_historical | 1 |
| unconfirmed_design_suggestions | 12 |
| optional | 1 |
| groups | 32 |
| original_unmapped_requirements | 14 |
| new_suggested_mappings | 14 |
| currently_unmapped | 0 |

## 206开发、文档与决策台账

| ID | 事项 | 状态 | 责任人 | 收口标准（不代表完整验收） |
| --- | --- | --- | --- | --- |
| DEV-01 | 统一本机逐调用持久outcome与精确repair/对账 | verified | Desktop/Runtime负责人 | 新turn/等待/重启/日志清理不丢项；独立成功不解除他项；unknown不重做；费用/partial文件保留，所有受支持native工具有回执。 |
| DEV-02 | 无时间戳转写仍可准入计费，但整工具要求双字幕 | verified | 产品＋音频/Runtime/计费QA | 允许的输入/实际收费/客户确认/产物成功合同一致；text-only或双字幕完整工具链测试分别覆盖，原费用与部分文件不丢。 |
| DOC-01 | 单一当前视图及14条REQ映射 | verified | 交付/产品/QA台账负责人 | 102条全部有责任/有效状态/证据映射，14条补齐；不得把12建议/059可选加为必做。 |
| DOC-02 | REQ070方案包的remaining复制为画布/Office段 | verified | 方案负责人＋文档台账 | 方案版本/预览/试运行/发布/复制和资源权限边界各有正确证据/关闭标准。 |
| DEC-01 | 冻结全专业格式、字体、效果质量与编辑器矩阵 | open | 产品＋客户设计/媒体负责人 | 矩阵逐项已有实现/验收/外部能力/具名开发差异清晰。 |
| DEC-02 | 冻结Desktop对标版本与目标应用/动作 | open | 产品＋Desktop负责人 | 清单签认且适用机器/动作/失败恢复有证据。 |
| DEC-03 | 扩展私聊/NativeHost大文件合同 | open | 产品＋上传/Extension/Host负责人 | 范围决策明确，承诺路径真实上传/续传/撤权/内存验收通过或明示限制/可用降级；不误称全端1GiB已验收。 |
| DEC-04 | CMS实际写回是否纳入交付 | open | 产品＋客户CMS管理员 | 书面范围与现有安全边界一致；实际写回若纳入有独立授权及unknown不重放。 |
| DEC-05 | 测试邮箱试点与正式production profile分层 | open | 产品＋SRE/安全 | 模式/资格矩阵及配置责任明确；若只是部署选择，转运维验收关闭而非虚设开发任务。 |
| DEC-06 | 12条扩展建议、P2云电脑与比较项确认 | open | 产品负责人＋交付负责人 | 范围矩阵签认、历史保留、无擅自增加签名/SMTP必做。 |

## 不提升为必修的边界

| 范围 | 当前身份 | 说明 |
| --- | --- | --- |
| SIGNING | excluded_by_user；mandatory=false | 受信Windows签名已被用户排除，不从历史清单重新加回。 |
| SMTP | open_mode_decision；mandatory=false | 保留测试邮箱为明确指令；正式production profile资格/SMTP部署属独立决策，不新增缺SMTP代码必修。 |
| MACOS | comparison_or_optional_decision；mandatory=false | macOS分发保留比较/选择项，不升级为Windows首发必选。 |
| STORE | comparison_or_optional_decision；mandatory=false | 浏览器商店上架保留比较/分发决策，不自动纳入必修。 |
| CMS | conditional_separate_authorization；mandatory=false | REQ-029诊断/draft不自动授权CMS写回；实际写回须独立确认目标和授权。 |
| OPEN_ECOSYSTEM | comparison_or_optional_decision；mandatory=false | 通用生态导入与已有Skill生命周期区分，未批准不纳必修。 |

## 外部条件仍开放

| ID | 条件/责任人 | 完成证据 | 状态 |
| --- | --- | --- | --- |
| B01 | 公司真实视频能力：可用上游/公司profile、规格/费率、异步协议验证发布与客户授权<br>公司能力负责人＋媒体QA | 真实成片、原作业恢复/取消、费用与失败证据签收 | open |
| B02 | 真实语音/转写及输出合同：真实模型/音源授权/语言质量/费率；DEV-02的转写成功条件决策<br>音频/Runtime＋产品＋能力管理员 | 输入/确认/付费/文件完成一致，真实音频/原稿/字幕验收 | open |
| B03 | Google正式应用与客户账户：OAuth应用/Ads token、获准customer/property/site与口径样本<br>Google应用管理员＋客户 | 正式授权、全量/分页同步、限流撤权及原报表对照 | open |
| B04 | Meta与真实外部写入授权：应用审核/权限、客户广告/发布目标、事件与写入范围<br>Meta应用管理员＋客户系统所有者 | 真实读写回执/去重、失效撤权、unknown原操作对账 | open |
| B05 | 专业规格、客户样本和评审人：冻结格式/字体/目标brief、至少12角色完整样本、真实marketing评审<br>产品＋客户专业负责人 | 实际任务/修改/异常/版本费用签收；同题盲评与持续使用 | open |
| B06 | 客户端目标范围与实机环境：端×入口×类型大小×OS/浏览器/应用动作/DPI矩阵与测试设备<br>产品＋客户端QA/设备所有者 | 安装/撤权/离线/休眠/文件/辅助技术等适用矩阵有版本化结果 | open |
| B07 | 真实企业IdP：企业issuer、账户映射/成员策略、测试账号和撤权权限<br>客户IdP管理员＋身份QA | 真实企业登录/退出/撤销与跨端会话竞争签收 | open |
| B08 | 历史未知费用对账凭据：原请求、供应商账单/查询证据及财务操作权限<br>供应商＋财务/计费负责人 | 补偿/结算有原来源，unknown不当0、不自动重放 | open |
| B09 | 完整验证窗口与隔离数据规模：负载/故障/灾备/权限矩阵、生产规模数据、隔离环境及执行授权<br>QA负责人＋DBA/SRE＋数据所有者 | NFR/RPO/RTO/权限/删除/费用/旧端兼容等实际验收 | open |
| B10 | 默认公网路径长期证据：默认HTTP2/直连/正常DNS故障转移及企业网络可观测窗口<br>网络/运维负责人＋QA | 实际正常路径长期可用性取证；不得擅改服务器网络配置 | open |
| B11 | 试点与正式生产资格模式：保留测试邮箱已明确；是否另立正式production profile需书面决定<br>产品＋SRE/安全负责人 | 模式用途、外部邮件/存储/轮换/告警的责任和资格签收 | open |
| B12 | 当前范围与台账责任：历史/当前/已接受/建议/可选/排除字段归一；关闭证据责任人<br>产品＋交付/QA＋支持运营 | 102条映射唯一，历史不删改，状态和SLA责任可追溯 | open |

## 14条新视图建议映射

仅用于追溯；REQ-059始终optional，061–072始终未确认建议，REQ-079仍为确认必需。

| ID | 范围身份 | 原映射 | 新建议组 |
| --- | --- | --- | --- |
| [REQ-059](#req-059) | optional_existing_requirement | [] | 14, 19, 24, 29 |
| [REQ-061](#req-061) | unconfirmed_design_suggestion | [] | 18, 22, 27, 30 |
| [REQ-062](#req-062) | unconfirmed_design_suggestion | [] | 08, 20, 30 |
| [REQ-063](#req-063) | unconfirmed_design_suggestion | [] | 07, 22, 23, 30 |
| [REQ-064](#req-064) | unconfirmed_design_suggestion | [] | 08, 20, 29 |
| [REQ-065](#req-065) | unconfirmed_design_suggestion | [] | 20, 22, 30 |
| [REQ-066](#req-066) | unconfirmed_design_suggestion | [] | 08, 18, 19, 20, 27 |
| [REQ-067](#req-067) | unconfirmed_design_suggestion | [] | 18, 19, 30 |
| [REQ-068](#req-068) | unconfirmed_design_suggestion | [] | 09, 10, 30 |
| [REQ-069](#req-069) | unconfirmed_design_suggestion | [] | 17, 18, 24, 30 |
| [REQ-070](#req-070) | unconfirmed_design_suggestion | [] | 08, 13, 20, 29 |
| [REQ-071](#req-071) | unconfirmed_design_suggestion | [] | 13, 18, 19, 20 |
| [REQ-072](#req-072) | unconfirmed_design_suggestion | [] | 17, 18, 28, 30 |
| [REQ-079](#req-079) | confirmed_mandatory | [] | 08, 20, 29 |

## DOC-02：REQ-070纠正

业务方案版本、预览、试运行、逐交付接受、发布、复制及权限验证仍须按原方案规格完成全矩阵验收：固定方法/Agent/Skill/模型及资源版本，核对预览摘要变化与依赖撤销；云端与本机试运行的预算、费用、失败恢复和真实产物；仅发布已逐项接受的同一方案版本；复制不复制密钥、连接账户、源文件、私有记忆、会话或试运行结果，不绕过目标项目权限。此为REQ-061–072中的未确认扩展建议，须先确认纳入范围；不将画布/Office格式段作为本项缺口。

原画布/Office段逐字保存在JSON historical.historical_remaining_scope及205原记录；不是静默删改历史，不是发现方案代码缺失。

## 32组当前索引

| 组 | 当前结论 | 完整验收 | 本轮事项 |
| --- | --- | --- | --- |
| [01 生成式视频](#group-01) | 视频作业/取消/对账/MP4已实现；真实公司视频能力与成片/费用签收未闭合 | open | 无新增工程项 |
| [02 配音与转写](#group-02) | 语音/转写处理已实现；真实模型/粤语/字幕/授权及费用待验收，另见DEV-02 | open | DEV-02 |
| [03 Google Ads](#group-03) | Google Ads适配已有；正式OAuth、developer token、客户账户与生产口径待接入验收 | open | 无新增工程项 |
| [04 GA4 / Search Console](#group-04) | GA4/GSC读取适配已有；真实property/site、时区/identity/限制待对照 | open | 无新增工程项 |
| [05 Meta Ads](#group-05) | Meta Ads适配已有；应用权限、客户账户、同步/撤权及异常待真实验收 | open | 无新增工程项 |
| [06 社交内容真实发布](#group-06) | 发布/确认/unknown不重放已有；真实目标授权、发布回执和对账待验收 | open | 无新增工程项 |
| [07 Linux Office在线预览](#group-07) | 195已上线Linux Word/Excel/PPTX预览；复杂格式、跨机保真和运行边界待验收 | open | 无新增工程项 |
| [08 至少12个专业角色](#group-08) | 19角色/50Skills与累计12/12代表样例不等于至少12角色专业合格 | open | 无新增工程项 |
| [09 完整设计师交付](#group-09) | 画布/六模板/版本/源工程已有；完整客户brief、品牌与修改质量待签收 | open | DEC-01 |
| [10 字体、排版、批量适配、模板视频与特效](#group-10) | 字体/60单元矩阵/六视频模板/真实转场/10特效已有；全规格与跨环境质量待签收 | open | DEC-01 |
| [11 广告数据口径与创意效果反馈](#group-11) | 确定性分析、精确证据与免费三格式导出已有；真实报表核账及归因/反馈待验证 | open | 无新增工程项 |
| [12 SEO / GEO](#group-12) | SEO证据复查/GEO冻结观测已有；真实业务价值待验收，CMS写回须另确认 | open | DEC-04 |
| [13 企业流程与重复工作](#group-13) | 版本化/调度/输入输出与幂等已有；真实事件、动作、失败补偿和跨端矩阵待验收 | open | 无新增工程项 |
| [14 Desktop 本机操作](#group-14) | 本机Codex/文件命令浏览器已有；目标应用动作范围未冻结，通用逐调用持久协议见DEV-01 | open | DEV-01, DEC-02 |
| [15 Desktop 安装与升级](#group-15) | 0.7.18包及205四文件限定下载已通过；干净Windows安装升级卸载/回退仍待验收 | open | 无新增工程项 |
| [16 Extension 文件与 Native Host](#group-16) | SidePanel/私有附件/云任务已有；Chrome/Edge/Host权限生命周期与文件矩阵待验收 | open | DEC-03 |
| [17 登录 / 接续 / 企业身份](#group-17) | OTP/PKCE/会话代次已有；真实企业IdP及首次安装/换账号/多设备组合待验收 | open | 无新增工程项 |
| [18 持久任务与恢复](#group-18) | 云逐调用账本与局部本机恢复已有；统一native协议、多Worker/分区/取消竞争仍开放 | open | DEV-01 |
| [19 预算、费用与权益](#group-19) | 预留/费用/VIP已实现；三笔历史unknown不占槽，仍需供应商凭据对账和全组合验收 | open | 无新增工程项 |
| [20 企业隔离与细粒度权限](#group-20) | RBAC/RLS/来源撤销已有；连接器/媒体/团队/导出/在途撤权负向矩阵待完整验证 | open | 无新增工程项 |
| [21 Admin内容管理与批量操作](#group-21) | Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收 | open | 无新增工程项 |
| [22 记忆、资料、成果及删除](#group-22) | 历史擦除/整删/导出/删除账本重放已有；全部衍生/缓存/外部副本/期限待验收 | open | 无新增工程项 |
| [23 上传下载与断点续传](#group-23) | Web/Desktop100MiB/1GiB分片已有；全实传/异常/内存矩阵及扩展入口承诺待确认 | open | DEC-03 |
| [24 生产配置与依赖](#group-24) | schema166已部署；保留测试邮箱、本地存储可选；生产资格/轮换/容量/故障需独立签收 | open | DEC-05 |
| [25 容量、延迟与可用性](#group-25) | 公平调度/能力并发已有；NFR固定负载P95/大列表/长任务/月度可用性未证明 | open | 无新增工程项 |
| [26 备份、恢复与发布回滚](#group-26) | 备份/隔离恢复/删除重放已有；205完整恢复和回退演练标记false，RPO/RTO待实演 | open | 无新增工程项 |
| [27 全端最终回归](#group-27) | 675当前相关＋115未变来源=790；不是全产品/全部历史/实机生产矩阵 | open | 无新增工程项 |
| [28 真实业务成功率](#group-28) | 技术成果与业务评价机制已有；三类各10任务、人工基线/返工/成本/复用与同题盲评待完成 | open | 无新增工程项 |
| [29 状态台账一致性](#group-29) | 旧current与新覆盖层混杂；14条REQ缺组映射、REQ070剩余错配，不能算当前完成率 | open | DOC-01, DOC-02, DEC-06 |
| [30 统一输入与成果工作区](#group-30) | 拖贴/@和七标签已实现，不再缺从零开发；全格式/三端恢复/成本语义仍需客户验证 | open | 无新增工程项 |
| [31 品牌、可访问性与边界状态](#group-31) | 品牌/双语主题/焦点/减弱动画已有；全页读屏/IME/缩放/对比/状态矩阵待验收 | open | 无新增工程项 |
| [32 运营与支持响应](#group-32) | REQ095十二条件有界接受保留；告警触达、值班升级、恢复SLA与长期探针待验收 | open | 无新增工程项 |

## 102条完整需求

<a id="req-001"></a>

### REQ-001 企业隔离

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：企业与成员隔离：所有业务记录、对象存储和事件均归属企业；同名文件和猜测 ID 不造成跨企业读取或写入。
- 映射：原[20]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：RBAC/RLS/来源撤销已有；连接器/媒体/团队/导出/在途撤权负向矩阵待完整验证
- 当前remaining：连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合<br>角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验<br>真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：安全QA＋各领域维护者；外部[B09]；决策[]。
- 收口标准：每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验；在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：所有连接器、团队、媒体、批量导出及异步路径的完整跨企业负向验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1091–1171](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1091-L1171>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:123](<../../../../docs/requirements/01-srs.md#L123>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-002"></a>

### REQ-002 项目与成员权限

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：品牌及项目权限：成员只能访问获授项目；管理员、成员、审核员、只读角色有明确动作集合，服务端执行校验。
- 映射：原[20]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：RBAC/RLS/来源撤销已有；连接器/媒体/团队/导出/在途撤权负向矩阵待完整验证
- 当前remaining：连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合<br>角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验<br>真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：安全QA＋各领域维护者；外部[B09]；决策[]。
- 收口标准：每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验；在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段139增加本机团队发起人私有运行、原生登录族、固定设备／目录／Codex版本、精确角色与预算审批及整组撤权。全业务／异步权限矩阵保持原范围开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1173–1253](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1173-L1253>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:124](<../../../../docs/requirements/01-srs.md#L124>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-003"></a>

### REQ-003 登录与会话

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：身份和会话：提供邀请、登录、退出、会话撤销与设备登录；邀请过期、成员移除后新请求失效。
- 映射：原[15, 17]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：0.7.18包及205四文件限定下载已通过；干净Windows安装升级卸载/回退仍待验收；OTP/PKCE/会话代次已有；真实企业IdP及首次安装/换账号/多设备组合待验收
- 当前remaining：干净Windows首次安装/覆盖/卸载/回退、默认浏览器、DPI/安全软件/权限降级及旧客户端兼容。<br>默认直接出口、正常DNS故障转移与下载体验另行运维验收。；真实企业IdP/成员映射/登录与撤权验收。<br>首次安装/换账号/多设备/会话过期/迟到响应/上传期间换范围组合。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：客户端发布QA＋运维；企业IdP管理员＋身份/客户端QA；外部[B06, B07, B10]；决策[]。
- 收口标准：固定包SHA的干净机矩阵通过；下载完整性、下载体验、OS安装升级分别签收；签名排除保留。；IdP登录/映射/撤权可追溯，各端仅当前epoch/企业/项目有效，旧响应不跨身份生效。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段135实际四端邮箱OTP／PKCE或独立管理员TOTP及HTML格式401清除通过；三套请求库的旧401不能覆盖新登录有真实HTTP检查。正式企业身份部署、签名安装登录及所有会话竞争组合仍开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1255–1370](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1255-L1370>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:125](<../../../../docs/requirements/01-srs.md#L125>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/package.json:61–80](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/package.json#L61-L80>) — Setup/Portable，普通包signExecutable false
  - [desktop/src/main.ts:148–164](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/main.ts#L148-L164>), [desktop/src/main.ts:460–535](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/main.ts#L460-L535>) — 账号撤权/S256 callback

<a id="req-004"></a>

### REQ-004 外部账户授权

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：外部授权管理：企业可选择连接账户、授权项目范围、查看状态、撤销连接；撤销后禁止新调用。
- 映射：原[03, 05]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Google Ads适配已有；正式OAuth、developer token、客户账户与生产口径待接入验收；Meta Ads适配已有；应用权限、客户账户、同步/撤权及异常待真实验收
- 当前remaining：正式Google OAuth应用/权限和developer token、真实客户授权。<br>真实账户范围/历史与分页增量/口径/费用数据对照，限流、撤权、过期及恢复验收；外部预算写入与只读报表须区分。；正式Meta应用与ads_read权限、真实客户广告账户授权。<br>真实字段/归因/币种与官方数据对照，限流/过期/撤权和异常恢复；自然内容/私信/其他发布不自动纳入本组。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Google应用管理员＋客户＋连接器QA；Meta应用管理员＋客户；外部[B03, B04]；决策[]。
- 收口标准：正式授权账户可发现且仅选定项目可读，分页无重复/缺页且明确局限。；指标/币种/时区/归因及成本对照签收；撤权/限流/恢复无越权、无重复外部写入。；正式账户scope准确、分页snapshot完整且来源明确，真实指标口径获签收。；过期/撤权/异常恢复不泄露跨范围数据；声明和实际数据局限一致。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：正式应用权限、实际账户字段/数据口径、授权失效和生产同步验证。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1372–1487](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1372-L1487>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:126](<../../../../docs/requirements/01-srs.md#L126>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-005"></a>

### REQ-005 持续 Agent

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：持续 Agent：保存名称、职责、品牌范围、工具范围及配置版本；后续任务能够复用，不依赖单一浏览器页面。
- 映射：原[22]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：历史擦除/整删/导出/删除账本重放已有；全部衍生/缓存/外部副本/期限待验收
- 当前remaining：全部历史引用、索引/缓存、派生成果、外部供应商副本的一致性及删除期限实证<br>正式大容量/跨OS/生产备份恢复、保留轮换和全衍生路径组合验收<br>恢复后不复活已删资料、不中断必要财务审计保留且不自动重放副作用的完整生产演练
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：隐私/数据负责人＋DBA/QA；外部[B09]；决策[]。
- 收口标准：每类资料从创建/版本/撤回/永久删除/过期到恢复都有期限及不可读/不存在证据；备份恢复先重放较新删除事实，备份独有内容不能复活；隔离环境无业务执行，保留例外有用途和到期规定；客户本机副本及财务审计合法保留范围清楚，外部可控副本有供应商删除/到期回执
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：品牌/工具继承、全部版本变更与三端持续使用的完整验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1489–1563](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1489-L1563>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:127](<../../../../docs/requirements/01-srs.md#L127>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-006"></a>

### REQ-006 分层记忆

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：分层记忆：企业、品牌、项目、会话和个人信息作用范围明确；记忆可查看、编辑、删除，历史产物保留当时引用版本。
- 映射：原[22]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：历史擦除/整删/导出/删除账本重放已有；全部衍生/缓存/外部副本/期限待验收
- 当前remaining：全部历史引用、索引/缓存、派生成果、外部供应商副本的一致性及删除期限实证<br>正式大容量/跨OS/生产备份恢复、保留轮换和全衍生路径组合验收<br>恢复后不复活已删资料、不中断必要财务审计保留且不自动重放副作用的完整生产演练
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：隐私/数据负责人＋DBA/QA；外部[B09]；决策[]。
- 收口标准：每类资料从创建/版本/撤回/永久删除/过期到恢复都有期限及不可读/不存在证据；备份恢复先重放较新删除事实，备份独有内容不能复活；隔离环境无业务执行，保留例外有用途和到期规定；客户本机副本及财务审计合法保留范围清楚，外部可控副本有供应商删除/到期回执
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：既有定向检查205版记忆经真实API创建并完整翻页，客户更新使旧游标失效，删除清除历史正文及定义；全部索引、历史引用、缓存和备份恢复后的删除一致性继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1565–1639](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1565-L1639>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:128](<../../../../docs/requirements/01-srs.md#L128>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-007"></a>

### REQ-007 自然语言委派

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：自然语言委派：用户输入目标、附件、渠道、预算与交付要求；缺少必要信息时只收集阻塞执行的字段。
- 映射：原[18, 30]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：云逐调用账本与局部本机恢复已有；统一native协议、多Worker/分区/取消竞争仍开放；拖贴/@和七标签已实现，不再缺从零开发；全格式/三端恢复/成本语义仍需客户验证
- 当前remaining：NATIVE-DEV-01：统一shell/file/browser/program逐调用耐久outcome、精确可修正失败关联与安全对账，不是unknown重跑。<br>所有业务部分成果、多worker/崩溃断电/旧进程回收/网络分区/取消竞争/长稳矩阵；历史租约根因仍待复现，不新判bug。；全部角色首单与成果修改、网页/终端/应用/本机依赖跨端语义，以及全部组件状态/键盘/读屏/缩放/对比/动画矩阵的用户验收。<br>与WorkBuddy按同一任务/素材/费用和成功标准做盲测，形成证据化交互差距；目前不能把‘全面对标开放’直接当具名代码缺陷。<br>维护current/status为194基线的展示解释或派生当前状态，避免历史文本在缺口表误导为最新。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01；不关闭full验收。
- 责任人：Runtime/Worker/Desktop＋故障QA；工作区负责人＋产品研究/QA；外部[B05, B06, B09]；决策[]。
- 收口标准：每类native工具稳定持久身份/结果分类；仅确认未执行可修正原项可精确解除，unknown只核对原回执；权限/重启/日志清理不丢项不重复副作用。；各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段136补齐业务问题、可选建议和自由回答；实际固定Codex二进制在已计量轮次提问，回答后继续同一线程、任务及预算。所有业务真正阻塞字段的自然发现与专业理解质量仍需完整验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1641–1767](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1641-L1767>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:129](<../../../../docs/requirements/01-srs.md#L129>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/quality/integrated-round-205/README.md:5–7](<../../../../docs/quality/integrated-round-205/README.md#L5-L7>) — 云schema166与完整native协议范围保留

<a id="req-008"></a>

### REQ-008 持久任务

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：持久任务：已接受任务在云端保存，网页关闭后仍执行；以统一状态和真实步骤展示进展及部分产物。
- 映射：原[18]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：云逐调用账本与局部本机恢复已有；统一native协议、多Worker/分区/取消竞争仍开放
- 当前remaining：NATIVE-DEV-01：统一shell/file/browser/program逐调用耐久outcome、精确可修正失败关联与安全对账，不是unknown重跑。<br>所有业务部分成果、多worker/崩溃断电/旧进程回收/网络分区/取消竞争/长稳矩阵；历史租约根因仍待复现，不新判bug。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01；不关闭full验收。
- 责任人：Runtime/Worker/Desktop＋故障QA；外部[B09]；决策[]。
- 收口标准：每类native工具稳定持久身份/结果分类；仅确认未执行可修正原项可精确解除，unknown只核对原回执；权限/重启/日志清理不丢项不重复副作用。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：已补齐已知本机子任务完成报告的持久补交，实际验证请求未送达、结算后响应丢失、撤权与重启；全部业务步骤、部分产物、任意崩溃和多节点路径继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1769–1849](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1769-L1849>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:130](<../../../../docs/requirements/01-srs.md#L130>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/quality/integrated-round-205/README.md:5–7](<../../../../docs/quality/integrated-round-205/README.md#L5-L7>) — 云schema166与完整native协议范围保留

<a id="req-009"></a>

### REQ-009 暂停、重试与恢复

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：恢复与控制：支持取消、暂停边界、失败重试和检查点；进程崩溃、断线及重复消息不重复提交已完成结果。
- 映射：原[13, 18]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：版本化/调度/输入输出与幂等已有；真实事件、动作、失败补偿和跨端矩阵待验收；云逐调用账本与局部本机恢复已有；统一native协议、多Worker/分区/取消竞争仍开放
- 当前remaining：真实客户流程中的事件提供方、时区边界、授权过期、重复触发/暂停停用、未知外部动作原结果对账和失败补偿的专业/生产验收。<br>跨登录族、机器/节点、真实Codex崩溃/断电、离线依赖和部分产物的完整恢复矩阵。<br>其余外部动作覆盖需按实际已承诺连接器逐项核定；不能因发布路径有证据就泛化所有写入，也不能因未全验收说幂等未开发。；NATIVE-DEV-01：统一shell/file/browser/program逐调用耐久outcome、精确可修正失败关联与安全对账，不是unknown重跑。<br>所有业务部分成果、多worker/崩溃断电/旧进程回收/网络分区/取消竞争/长稳矩阵；历史租约根因仍待复现，不新判bug。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01；不关闭full验收。
- 责任人：工作流负责人＋客户系统管理员；Runtime/Worker/Desktop＋故障QA；外部[B04, B09]；决策[]。
- 收口标准：同次触发/原键仅一run与一份计费，错过/重叠/DST/停用符合明确策略；失权阻止执行，未知副作用不重放；恢复后身份/预算/部分产物一致且客户接受交付。；每类native工具稳定持久身份/结果分类；仅确认未执行可修正原项可精确解除，unknown只核对原回执；权限/重启/日志清理不丢项不重复副作用。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：运行中暂停的已计量完成轮次边界已实现并有6项定向检查；全部崩溃/断电/旧进程回收、跨登录族/节点及真实Codex进程恢复矩阵仍待完整验收。未知用量与未完成副作用不自动重放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1851–1972](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1851-L1972>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:131](<../../../../docs/requirements/01-srs.md#L131>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/quality/integrated-round-205/README.md:5–7](<../../../../docs/quality/integrated-round-205/README.md#L5-L7>) — 云schema166与完整native协议范围保留

<a id="req-010"></a>

### REQ-010 外部操作授权

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：操作授权：外部发布、预算修改及敏感覆盖按企业策略获授权；授权绑定具体参数、对象和版本，变更后重新判定。
- 映射：原[06, 13, 20]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：发布/确认/unknown不重放已有；真实目标授权、发布回执和对账待验收；版本化/调度/输入输出与幂等已有；真实事件、动作、失败补偿和跨端矩阵待验收；RBAC/RLS/来源撤销已有；连接器/媒体/团队/导出/在途撤权负向矩阵待完整验证
- 当前remaining：正式publication app与所需权限/targets的真实客户授权。<br>真实预览/审批/发布/媒体拉取/回执闭环；unknown原回执对账、撤权与异常恢复。；真实客户流程中的事件提供方、时区边界、授权过期、重复触发/暂停停用、未知外部动作原结果对账和失败补偿的专业/生产验收。<br>跨登录族、机器/节点、真实Codex崩溃/断电、离线依赖和部分产物的完整恢复矩阵。<br>其余外部动作覆盖需按实际已承诺连接器逐项核定；不能因发布路径有证据就泛化所有写入，也不能因未全验收说幂等未开发。；连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合<br>角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验<br>真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Meta发布管理员＋客户；工作流负责人＋客户系统管理员；安全QA＋各领域维护者；外部[B04, B09]；决策[]。
- 收口标准：真实已授权目标的预览/审批/发布/可追溯回执和媒体权限完整。；重复确认/进程恢复不重复副作用，unknown仅原回执证明或明确风险处置；撤权可阻断。；同次触发/原键仅一run与一份计费，错过/重叠/DST/停用符合明确策略；失权阻止执行，未知副作用不重放；恢复后身份/预算/部分产物一致且客户接受交付。；每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验；在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：既有定向检查实际界面验证子任务独立费用确认、真实文件后的人工审批及本机权限拒绝；全部跨端外部写操作、工具格式与竞争撤销组合继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1974–2136](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1974-L2136>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:132](<../../../../docs/requirements/01-srs.md#L132>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-011"></a>

### REQ-011 执行可追踪性

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：可追踪执行：任务关联工具调用、执行身份、输入版本、产物与费用；日志脱敏，用户能够查明失败步骤。
- 映射：原[18, 32]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：云逐调用账本与局部本机恢复已有；统一native协议、多Worker/分区/取消竞争仍开放；REQ095十二条件有界接受保留；告警触达、值班升级、恢复SLA与长期探针待验收
- 当前remaining：NATIVE-DEV-01：统一shell/file/browser/program逐调用耐久outcome、精确可修正失败关联与安全对账，不是unknown重跑。<br>所有业务部分成果、多worker/崩溃断电/旧进程回收/网络分区/取消竞争/长稳矩阵；历史租约根因仍待复现，不新判bug。；面向关键业务成功/失败/未知/积压/费用与依赖的端到端监控指标、阈值和真正触发的告警回执<br>明确告警接收人、值班/升级、限时处置与客户沟通，完成真实故障/恢复演练<br>长期SLA/可用性/恢复时效与生产留存验收；不得用日志入口或REQ095有界通过替代
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01；不关闭full验收。
- 责任人：Runtime/Worker/Desktop＋故障QA；SRE＋支持运营；外部[B09, B12]；决策[]。
- 收口标准：每类native工具稳定持久身份/结果分类；仅确认未执行可修正原项可精确解除，unknown只核对原回执；权限/重启/日志清理不丢项不重复副作用。；关键业务故障确有告警触发/投递/接收/工单/责任人和恢复回执，含未知费用/副作用不盲重放；达到约定SLA观察期与恢复演练目标，支持读取保持限时只读与原身份审计；REQ095原十二条accepted保持；全平台REQ094/055及生产运营SLA分别验收、不重复扩大TC095
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：所有业务的步骤、工具链、脱敏日志与规范字段逐项一致性验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:2138–2259](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L2138-L2259>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:133](<../../../../docs/requirements/01-srs.md#L133>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/quality/integrated-round-205/README.md:5–7](<../../../../docs/quality/integrated-round-205/README.md#L5-L7>) — 云schema166与完整native协议范围保留

<a id="req-012"></a>

### REQ-012 产物与版本

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：产物版本：实际文件与任务关联；预览、修改、历史版本、部分成功和下载包有一致状态。
- 映射：原[07, 22, 30]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：195已上线Linux Word/Excel/PPTX预览；复杂格式、跨机保真和运行边界待验收；历史擦除/整删/导出/删除账本重放已有；全部衍生/缓存/外部副本/期限待验收；拖贴/@和七标签已实现，不再缺从零开发；全格式/三端恢复/成本语义仍需客户验证
- 当前remaining：按承诺的Office格式与专业复杂样本核验字体、图表、分页、公式和跨机器一致性，不能从“全部格式未验收”推导缺代码。<br>产品明确支持矩阵/大小/加密宏/第三方保真边界，运维保持受支持native runtime与hash资格。；全部历史引用、索引/缓存、派生成果、外部供应商副本的一致性及删除期限实证<br>正式大容量/跨OS/生产备份恢复、保留轮换和全衍生路径组合验收<br>恢复后不复活已删资料、不中断必要财务审计保留且不自动重放副作用的完整生产演练；全部角色首单与成果修改、网页/终端/应用/本机依赖跨端语义，以及全部组件状态/键盘/读屏/缩放/对比/动画矩阵的用户验收。<br>与WorkBuddy按同一任务/素材/费用和成功标准做盲测，形成证据化交互差距；目前不能把‘全面对标开放’直接当具名代码缺陷。<br>维护current/status为194基线的展示解释或派生当前状态，避免历史文本在缺口表误导为最新。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Office维护者＋格式QA；隐私/数据负责人＋DBA/QA；工作区负责人＋产品研究/QA；外部[B05, B06, B09]；决策[]。
- 收口标准：承诺格式的Word/Excel/PPTX中文/字体/图表/分页及约定编辑器/跨机样本验收完成。；unsupported/setup_required/download_required提示与实际支持一致，运行时/临时文件回收可运维；第三方完全保真不默认承诺。；每类资料从创建/版本/撤回/永久删除/过期到恢复都有期限及不可读/不存在证据；备份恢复先重放较新删除事实，备份独有内容不能复活；隔离环境无业务执行，保留例外有用途和到期规定；客户本机副本及财务审计合法保留范围清楚，外部可控副本有供应商删除/到期回执；各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：普通画布、影片、矢量及演示文稿已有相应工程恢复子流程证据；本轮增加矢量／演示稿实际手动编辑、PPTX/PNG/PDF/SVG、页面／备注／图表／图片／固定字型与重新导出。全部专业输入、所有格式、实际Office编辑器、跨机器一致性及原完整验收条件继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:2261–2423](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L2261-L2423>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:134](<../../../../docs/requirements/01-srs.md#L134>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-013"></a>

### REQ-013 品牌资料

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：品牌资料：管理 Logo、颜色、字体、文案规则、产品信息和使用范围；生成任务引用固定版本。
- 映射：原[22]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：历史擦除/整删/导出/删除账本重放已有；全部衍生/缓存/外部副本/期限待验收
- 当前remaining：全部历史引用、索引/缓存、派生成果、外部供应商副本的一致性及删除期限实证<br>正式大容量/跨OS/生产备份恢复、保留轮换和全衍生路径组合验收<br>恢复后不复活已删资料、不中断必要财务审计保留且不自动重放副作用的完整生产演练
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：隐私/数据负责人＋DBA/QA；外部[B09]；决策[]。
- 收口标准：每类资料从创建/版本/撤回/永久删除/过期到恢复都有期限及不可读/不存在证据；备份恢复先重放较新删除事实，备份独有内容不能复活；隔离环境无业务执行，保留例外有用途和到期规定；客户本机副本及财务审计合法保留范围清楚，外部可控副本有供应商删除/到期回执
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：普通画布、影片、矢量及演示文稿已有相应工程恢复子流程证据；本轮增加矢量／演示稿实际手动编辑、PPTX/PNG/PDF/SVG、页面／备注／图表／图片／固定字型与重新导出。全部专业输入、所有格式、实际Office编辑器、跨机器一致性及原完整验收条件继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:2425–2499](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L2425-L2499>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:135](<../../../../docs/requirements/01-srs.md#L135>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-014"></a>

### REQ-014 上传与下载

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：文件传输：上传支持大小/类型/校验与完成确认；下载校验项目权限；过期链接、损坏文件和上传中断明确提示。
- 映射：原[23]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Web/Desktop100MiB/1GiB分片已有；全实传/异常/内存矩阵及扩展入口承诺待确认
- 当前remaining：1GiB媒体/100MiB普通资料真实实传续传、校验/撤权/磁盘满/断线/并发/各端内存峰值/生产对象存储。<br>NATIVE-DEV-02先确认扩展私聊/Host是否承诺同门槛；确认后才立分块/流式扩展。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-03；不关闭full验收。
- 责任人：上传/客户端负责人＋QA；外部[B06, B09]；决策[DEC-03]。
- 收口标准：批准路径实际大小/SHA一致、续传不重复版本/预留、撤权有效、内存磁盘并发受限；例外入口明示限制/降级。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段137新增顺序流式读取、磁盘生成ZIP及原生客户端下载，真实三端小型交付包独立解压和逐文件摘要一致；三端完整1 GiB实传、生产对象存储及所有桥接大文件组合继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:2501–2575](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L2501-L2575>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:136](<../../../../docs/requirements/01-srs.md#L136>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/renderer/src/resumable-upload.tsx:6](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L6>), [desktop/renderer/src/resumable-upload.tsx:48–73](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L48-L73>), [desktop/renderer/src/resumable-upload.tsx:99–136](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L99-L136>), [desktop/renderer/src/resumable-upload.tsx:150–187](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L150-L187>) — 分片100MiB/1GiB/原键恢复实现

<a id="req-015"></a>

### REQ-015 生图与编辑

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：生图与限定编辑：通过内部媒体能力交付真实图片，支持选定编辑类型、参考素材及失败重试；只有提示词不算完成。
- 映射：原[09]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：画布/六模板/版本/源工程已有；完整客户brief、品牌与修改质量待签收
- 当前remaining：按真实客户brief完成成套设计、品牌一致性、至少一次真实修改及可恢复源工程的客户签收。<br>明确‘全部生产格式/全部专业输入’的承诺清单后进行跨机器恢复、字体、Office编辑器与导出质量验收；不能从宽泛remaining倒推出某一格式必然缺实现。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-01；不关闭full验收。
- 责任人：设计业务负责人＋客户；外部[B05]；决策[DEC-01]。
- 收口标准：真实configured_services任务绑定固定角色/Skills/runtime及不可变交付hash；客户接受成套文件与修改，工程在约定目标机器可恢复重导出，按角色验收记录签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：真实内部 Image 2 生成/限定编辑，以及参考图和业务效果验证。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:2577–2651](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L2577-L2651>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:137](<../../../../docs/requirements/01-srs.md#L137>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-016"></a>

### REQ-016 字体与排版

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：准确排版：真实字体渲染，文字可独立修改；繁中、英文混排、换行和溢出可检查，字体来源有记录。
- 映射：原[10]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：字体/60单元矩阵/六视频模板/真实转场/10特效已有；全规格与跨环境质量待签收
- 当前remaining：字体授权/缺字/中英长文与不同纵横比的专业排版质量、跨机器一致性和全约定输入矩阵签收。<br>模板工程跨环境恢复重做、成片字幕/音轨/帧率等约定规格及全特效目录专业质量验收。<br>‘专业抠像/修复’应先明确是否超出现有色键/确定性清理的承诺能力；不得自动认定需要新AI服务。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-01；不关闭full验收。
- 责任人：设计/媒体负责人＋客户；外部[B05]；决策[DEC-01]。
- 收口标准：约定中英字体与版面无溢出，矩阵局部失败/修改保留兄弟完成项；工程在承诺环境恢复并实际重渲染；成片全帧解码、字幕/音轨与品牌合格，全目录效果有样例及专业签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：普通画布、影片、矢量及演示文稿已有相应工程恢复子流程证据；本轮增加矢量／演示稿实际手动编辑、PPTX/PNG/PDF/SVG、页面／备注／图表／图片／固定字型与重新导出。全部专业输入、所有格式、实际Office编辑器、跨机器一致性及原完整验收条件继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:2653–2727](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L2653-L2727>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:138](<../../../../docs/requirements/01-srs.md#L138>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/requirements/01-srs.md:138–144](<../../../../docs/requirements/01-srs.md#L138-L144>) — 原始排版、局部矩阵、模板工程及效果验收要求。

<a id="req-017"></a>

### REQ-017 创意批量适配

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：批量适配：按创意、语言和尺寸生成矩阵，重新布局并保留局部完成状态；修改单元格不强制重做整批。
- 映射：原[10]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：字体/60单元矩阵/六视频模板/真实转场/10特效已有；全规格与跨环境质量待签收
- 当前remaining：字体授权/缺字/中英长文与不同纵横比的专业排版质量、跨机器一致性和全约定输入矩阵签收。<br>模板工程跨环境恢复重做、成片字幕/音轨/帧率等约定规格及全特效目录专业质量验收。<br>‘专业抠像/修复’应先明确是否超出现有色键/确定性清理的承诺能力；不得自动认定需要新AI服务。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-01；不关闭full验收。
- 责任人：设计/媒体负责人＋客户；外部[B05]；决策[DEC-01]。
- 收口标准：约定中英字体与版面无溢出，矩阵局部失败/修改保留兄弟完成项；工程在承诺环境恢复并实际重渲染；成片全帧解码、字幕/音轨与品牌合格，全目录效果有样例及专业签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全角色端到端委派、多媒体组合与实际营销交付的完整验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:2729–2803](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L2729-L2803>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:139](<../../../../docs/requirements/01-srs.md#L139>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/requirements/01-srs.md:138–144](<../../../../docs/requirements/01-srs.md#L138-L144>) — 原始排版、局部矩阵、模板工程及效果验收要求。

<a id="req-018"></a>

### REQ-018 模板视频

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：视频基础生产：脚本、分镜和模板工程分别保存，输出可播放成片，含字幕、品牌元素及约定音轨。
- 映射：原[10]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：字体/60单元矩阵/六视频模板/真实转场/10特效已有；全规格与跨环境质量待签收
- 当前remaining：字体授权/缺字/中英长文与不同纵横比的专业排版质量、跨机器一致性和全约定输入矩阵签收。<br>模板工程跨环境恢复重做、成片字幕/音轨/帧率等约定规格及全特效目录专业质量验收。<br>‘专业抠像/修复’应先明确是否超出现有色键/确定性清理的承诺能力；不得自动认定需要新AI服务。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-01；不关闭full验收。
- 责任人：设计/媒体负责人＋客户；外部[B05]；决策[DEC-01]。
- 收口标准：约定中英字体与版面无溢出，矩阵局部失败/修改保留兄弟完成项；工程在承诺环境恢复并实际重渲染；成片全帧解码、字幕/音轨与品牌合格，全目录效果有样例及专业签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：完整专业委派、所有约定规格，以及可恢复工程跨环境重做验证。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:2805–2879](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L2805-L2879>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:140](<../../../../docs/requirements/01-srs.md#L140>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/requirements/01-srs.md:138–144](<../../../../docs/requirements/01-srs.md#L138-L144>) — 原始排版、局部矩阵、模板工程及效果验收要求。

<a id="req-019"></a>

### REQ-019 生成式视频

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：生成式视频：经内部服务提交、查询、取消或对账异步作业，保存真实媒体、费用和失败原因。
- 映射：原[01]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：视频作业/取消/对账/MP4已实现；真实公司视频能力与成片/费用签收未闭合
- 当前remaining：接通并发布公司真实视频能力，按实际承诺的参考素材、尺寸、时长等规格验收成片。<br>以原作业ID验证提交响应丢失、恢复、取消、未知费用对账及真实费用；专业画质/一致性签收。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：公司能力负责人＋媒体QA；外部[B01]；决策[]。
- 收口标准：真实发布能力通过版本绑定，产物可解码、hash/版本可追溯、用量与费用明确。；原operation恢复/取消/未知结果不重投，按承诺规格的专业成片完成签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：真实公司视频服务、全部参考素材/规格和专业成片质量验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:2881–2955](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L2881-L2955>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:141](<../../../../docs/requirements/01-srs.md#L141>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-020"></a>

### REQ-020 特效目录

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：特效目录：把转场、文字动效、抠像、修复等按独立能力与输入规格开放；每个效果有示例及验收口径。
- 映射：原[10]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：字体/60单元矩阵/六视频模板/真实转场/10特效已有；全规格与跨环境质量待签收
- 当前remaining：字体授权/缺字/中英长文与不同纵横比的专业排版质量、跨机器一致性和全约定输入矩阵签收。<br>模板工程跨环境恢复重做、成片字幕/音轨/帧率等约定规格及全特效目录专业质量验收。<br>‘专业抠像/修复’应先明确是否超出现有色键/确定性清理的承诺能力；不得自动认定需要新AI服务。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-01；不关闭full验收。
- 责任人：设计/媒体负责人＋客户；外部[B05]；决策[DEC-01]。
- 收口标准：约定中英字体与版面无溢出，矩阵局部失败/修改保留兄弟完成项；工程在承诺环境恢复并实际重渲染；成片全帧解码、字幕/音轨与品牌合格，全目录效果有样例及专业签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：专业抠像/修复质量，以及全目录输入、示例、异常和跨端使用的完整验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:2957–3031](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L2957-L3031>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:142](<../../../../docs/requirements/01-srs.md#L142>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/requirements/01-srs.md:138–144](<../../../../docs/requirements/01-srs.md#L138-L144>) — 原始排版、局部矩阵、模板工程及效果验收要求。

<a id="req-021"></a>

### REQ-021 配音与转写

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：音频能力：配音、转写及相关 AI 调用走内部服务；记录授权音源、语言、字幕时序和结果版本。
- 映射：原[02]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：语音/转写处理已实现；真实模型/粤语/字幕/授权及费用待验收，另见DEV-02
- 当前remaining：配置并验证真实speech/transcription能力及实际voice/locales；粤语/语音品质、转写准确率与完整专业交付。<br>以已授权音源验证字幕修改、原响应保留、失败/取消/未知费用和真实客户确认。<br>独立核对合法timestamps:false与205强制双字幕完成条件的契约；未完成反证前不作为已确认新bug。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-02；不关闭full验收。
- 责任人：公司能力负责人＋音频/Runtime；外部[B02]；决策[]。
- 收口标准：真实WAV可解码；授权来源、原转录、修订及约定字幕/时间戳可追溯，粤语和准确率达到约定标准。；客户明确确认费用，unknown保持不重做且核账一次；text-only合法交付与完成判定契约一致。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：真实语音/粤语质量、转写准确率、授权音源核验和完整专业音频交付。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3033–3107](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3033-L3107>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:143](<../../../../docs/requirements/01-srs.md#L143>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-022"></a>

### REQ-022 审阅与导出

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：审阅与导出：可评论、接受、要求修改及下载；导出包含文件、版本清单和本产品可恢复的编辑描述。
- 映射：原[07, 10]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：195已上线Linux Word/Excel/PPTX预览；复杂格式、跨机保真和运行边界待验收；字体/60单元矩阵/六视频模板/真实转场/10特效已有；全规格与跨环境质量待签收
- 当前remaining：按承诺的Office格式与专业复杂样本核验字体、图表、分页、公式和跨机器一致性，不能从“全部格式未验收”推导缺代码。<br>产品明确支持矩阵/大小/加密宏/第三方保真边界，运维保持受支持native runtime与hash资格。；字体授权/缺字/中英长文与不同纵横比的专业排版质量、跨机器一致性和全约定输入矩阵签收。<br>模板工程跨环境恢复重做、成片字幕/音轨/帧率等约定规格及全特效目录专业质量验收。<br>‘专业抠像/修复’应先明确是否超出现有色键/确定性清理的承诺能力；不得自动认定需要新AI服务。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-01；不关闭full验收。
- 责任人：Office维护者＋格式QA；设计/媒体负责人＋客户；外部[B05]；决策[DEC-01]。
- 收口标准：承诺格式的Word/Excel/PPTX中文/字体/图表/分页及约定编辑器/跨机样本验收完成。；unsupported/setup_required/download_required提示与实际支持一致，运行时/临时文件回收可运维；第三方完全保真不默认承诺。；约定中英字体与版面无溢出，矩阵局部失败/修改保留兄弟完成项；工程在承诺环境恢复并实际重渲染；成片全帧解码、字幕/音轨与品牌合格，全目录效果有样例及专业签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：普通画布、影片、矢量及演示文稿已有相应工程恢复子流程证据；本轮增加矢量／演示稿实际手动编辑、PPTX/PNG/PDF/SVG、页面／备注／图表／图片／固定字型与重新导出。全部专业输入、所有格式、实际Office编辑器、跨机器一致性及原完整验收条件继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3109–3224](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3109-L3224>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:144](<../../../../docs/requirements/01-srs.md#L144>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/requirements/01-srs.md:138–144](<../../../../docs/requirements/01-srs.md#L138-L144>) — 原始排版、局部矩阵、模板工程及效果验收要求。

<a id="req-023"></a>

### REQ-023 广告数据导入

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：广告导入：识别 Google/Meta 导出样本，映射字段、币种、时区与口径；重复导入不重复计数，错误行可定位。
- 映射：原[11]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：确定性分析、精确证据与免费三格式导出已有；真实报表核账及归因/反馈待验证
- 当前remaining：正式Google/Meta授权/生产账户字段对照，与相关接入组协作，不在本组重复列缺API。<br>全官方导出语言/数字格式、币种/时区/归因/缺失值和重复修订组合的客户原报表核对。<br>正式平台creative身份核实、专业归因判断及创意修改后的真实客户结果；单个受控CSV或技术succeeded不算闭合。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：连接器/数据负责人＋客户财务/营销；外部[B03, B04, B05]；决策[]。
- 收口标准：真实来源身份与字段可追溯；重复修订不重复计数；币种/时区/归因/缺失值与原报表同口径一致；创意映射经核实，客户接受分析及改进结果，费用与文件绑定。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全部官方导出及语言/数字组合、多维事实模型与生产账户字段口径验收仍开放；规范资产上传/dataset-imports已实现并经本轮实际上传验证。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3226–3300](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3226-L3300>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:145](<../../../../docs/requirements/01-srs.md#L145>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:116–123](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L116-L123>), [main/docs/quality/integrated-round-205/requirements-inventory.json:156–158](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L156-L158>) — 真实报表、完整组合及正式平台创意身份仍开放。

<a id="req-024"></a>

### REQ-024 确定性广告分析

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：确定性分析：指标用计算工具处理并引用快照；零分母、多币种、缺失转化、归因重叠正确处理。
- 映射：原[11]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：确定性分析、精确证据与免费三格式导出已有；真实报表核账及归因/反馈待验证
- 当前remaining：正式Google/Meta授权/生产账户字段对照，与相关接入组协作，不在本组重复列缺API。<br>全官方导出语言/数字格式、币种/时区/归因/缺失值和重复修订组合的客户原报表核对。<br>正式平台creative身份核实、专业归因判断及创意修改后的真实客户结果；单个受控CSV或技术succeeded不算闭合。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：连接器/数据负责人＋客户财务/营销；外部[B03, B04, B05]；决策[]。
- 收口标准：真实来源身份与字段可追溯；重复修订不重复计数；币种/时区/归因/缺失值与原报表同口径一致；创意映射经核实，客户接受分析及改进结果，费用与文件绑定。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：完整币种/归因/缺失值组合、语义统计质量及专业结论验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3302–3376](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3302-L3376>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:146](<../../../../docs/requirements/01-srs.md#L146>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:116–123](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L116-L123>), [main/docs/quality/integrated-round-205/requirements-inventory.json:156–158](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L156-L158>) — 真实报表、完整组合及正式平台创意身份仍开放。

<a id="req-025"></a>

### REQ-025 Google Ads

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：Google Ads：完成至少一类获准账户的正式授权、同步、分页、限流、失效和数据新鲜度展示。
- 映射：原[03]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Google Ads适配已有；正式OAuth、developer token、客户账户与生产口径待接入验收
- 当前remaining：正式Google OAuth应用/权限和developer token、真实客户授权。<br>真实账户范围/历史与分页增量/口径/费用数据对照，限流、撤权、过期及恢复验收；外部预算写入与只读报表须区分。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Google应用管理员＋客户＋连接器QA；外部[B03]；决策[]。
- 收口标准：正式授权账户可发现且仅选定项目可读，分页无重复/缺页且明确局限。；指标/币种/时区/归因及成本对照签收；撤权/限流/恢复无越权、无重复外部写入。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：正式账号接入、数据对照、限流与未知写入结果的实际服务验证。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3378–3452](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3378-L3452>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:147](<../../../../docs/requirements/01-srs.md#L147>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-026"></a>

### REQ-026 Meta Ads

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：Meta Ads：提供正式广告数据接入及撤销；广告分析与自然内容、发布和私信能力分开管理。
- 映射：原[05]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Meta Ads适配已有；应用权限、客户账户、同步/撤权及异常待真实验收
- 当前remaining：正式Meta应用与ads_read权限、真实客户广告账户授权。<br>真实字段/归因/币种与官方数据对照，限流/过期/撤权和异常恢复；自然内容/私信/其他发布不自动纳入本组。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Meta应用管理员＋客户；外部[B04]；决策[]。
- 收口标准：正式账户scope准确、分页snapshot完整且来源明确，真实指标口径获签收。；过期/撤权/异常恢复不泄露跨范围数据；声明和实际数据局限一致。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：正式应用/账户、字段和口径验证；其他自然内容/发布/私信另按能力开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3454–3528](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3454-L3528>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:148](<../../../../docs/requirements/01-srs.md#L148>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-027"></a>

### REQ-027 GA4

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：GA4：查询网站流量、落地页、事件等已开放指标，保存 reporting identity、属性时区及数据限制。
- 映射：原[04]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：GA4/GSC读取适配已有；真实property/site、时区/identity/限制待对照
- 当前remaining：实际Google应用授权、property/site绑定及真实范围/撤权。<br>GA4 reporting identity、时区、指标非加和与历史数据完整对照；GSC coverage、授权失效及报告一致性。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Google应用管理员＋站点客户；外部[B03]；决策[]。
- 收口标准：正式范围授权与撤权有效，分页/历史读取与UI对账可追溯。；GA4 identity/时区/采样等限制准确；GSC真实coverage/匿名遗漏/完整报告口径获签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：正式属性数据、reporting identity、时区和不可加和指标的完整对照。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3530–3604](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3530-L3604>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:149](<../../../../docs/requirements/01-srs.md#L149>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-028"></a>

### REQ-028 Search Console

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：Search Console：查询获准站点的搜索表现，保存查询范围、维度和返回限制，不假定覆盖全部搜索明细。
- 映射：原[04]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：GA4/GSC读取适配已有；真实property/site、时区/identity/限制待对照
- 当前remaining：实际Google应用授权、property/site绑定及真实范围/撤权。<br>GA4 reporting identity、时区、指标非加和与历史数据完整对照；GSC coverage、授权失效及报告一致性。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Google应用管理员＋站点客户；外部[B03]；决策[]。
- 收口标准：正式范围授权与撤权有效，分页/历史读取与UI对账可追溯。；GA4 identity/时区/采样等限制准确；GSC真实coverage/匿名遗漏/完整报告口径获签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：正式站点数据、覆盖限制、授权失效和完整报告验证。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3606–3680](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3606-L3680>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:150](<../../../../docs/requirements/01-srs.md#L150>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-029"></a>

### REQ-029 SEO

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：SEO：在限定网站范围诊断页面与技术问题，报告包含 URL、证据、建议及复查结果；写回另行授权。
- 映射：原[12]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：SEO证据复查/GEO冻结观测已有；真实业务价值待验收，CMS写回须另确认
- 当前remaining：正式站点DNS/TLS、Search Console组合、真实页面原始证据及前后同口径诊断效果签收。<br>真实提供方/消费者产品、地区/语言样本与专业业务价值验收，不承诺排名提升。<br>inventory保留获授权CMS写回闭环，而SRS仅规定写回另行授权；需产品确认目标CMS和交付承诺。尚未证明此范围缺口等于现有工具违反规格。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-04；不关闭full验收。
- 责任人：站点客户＋SEO/GEO负责人；外部[B03, B05]；决策[DEC-04]。
- 收口标准：真实站点证据/定位/复查与SC范围可追溯，客户接受诊断；GEO同hash配置比较保留采集时间、surface/地区/语言/检索限制与费用；若承诺CMS写回，需另有精确授权、版本冲突、未知结果对账和回滚验收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：正式站点 DNS/TLS、Search Console 组合及获授权 CMS 写回闭环。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3682–3756](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3682-L3756>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:151](<../../../../docs/requirements/01-srs.md#L151>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/requirements/01-srs.md:151–152](<../../../../docs/requirements/01-srs.md#L151-L152>) — SEO含证据/建议/复查且写回另授权；GEO样本非排名。

<a id="req-030"></a>

### REQ-030 GEO

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：GEO：固定问句集与观测配置，保存模型/产品、地区、语言、时间和检索状态；样本观察不等同全网排名。
- 映射：原[12]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：SEO证据复查/GEO冻结观测已有；真实业务价值待验收，CMS写回须另确认
- 当前remaining：正式站点DNS/TLS、Search Console组合、真实页面原始证据及前后同口径诊断效果签收。<br>真实提供方/消费者产品、地区/语言样本与专业业务价值验收，不承诺排名提升。<br>inventory保留获授权CMS写回闭环，而SRS仅规定写回另行授权；需产品确认目标CMS和交付承诺。尚未证明此范围缺口等于现有工具违反规格。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-04；不关闭full验收。
- 责任人：站点客户＋SEO/GEO负责人；外部[B03, B05]；决策[DEC-04]。
- 收口标准：真实站点证据/定位/复查与SC范围可追溯，客户接受诊断；GEO同hash配置比较保留采集时间、surface/地区/语言/检索限制与费用；若承诺CMS写回，需另有精确授权、版本冲突、未知结果对账和回滚验收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：真实提供方/消费者产品观测、地区语言差异、专业判断及业务价值验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3758–3832](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3758-L3832>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:152](<../../../../docs/requirements/01-srs.md#L152>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/requirements/01-srs.md:151–152](<../../../../docs/requirements/01-srs.md#L151-L152>) — SEO含证据/建议/复查且写回另授权；GEO样本非排名。

<a id="req-031"></a>

### REQ-031 创意效果反馈

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：创意反馈：品牌素材、活动、平台 creative ID 和分析结论可关联；不确定匹配交由用户确认。
- 映射：原[11]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：确定性分析、精确证据与免费三格式导出已有；真实报表核账及归因/反馈待验证
- 当前remaining：正式Google/Meta授权/生产账户字段对照，与相关接入组协作，不在本组重复列缺API。<br>全官方导出语言/数字格式、币种/时区/归因/缺失值和重复修订组合的客户原报表核对。<br>正式平台creative身份核实、专业归因判断及创意修改后的真实客户结果；单个受控CSV或技术succeeded不算闭合。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：连接器/数据负责人＋客户财务/营销；外部[B03, B04, B05]；决策[]。
- 收口标准：真实来源身份与字段可追溯；重复修订不重复计数；币种/时区/归因/缺失值与原报表同口径一致；创意映射经核实，客户接受分析及改进结果，费用与文件绑定。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：正式平台身份核实、专业归因判断和真实客户创意改进结果闭环。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3834–3908](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3834-L3908>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:153](<../../../../docs/requirements/01-srs.md#L153>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:116–123](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L116-L123>), [main/docs/quality/integrated-round-205/requirements-inventory.json:156–158](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L156-L158>) — 真实报表、完整组合及正式平台创意身份仍开放。

<a id="req-032"></a>

### REQ-032 流程模板

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：流程模板：版本化输入输出、步骤、工具范围、预算与失败处理；每次运行冻结版本，允许手动复用。
- 映射：原[13]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：版本化/调度/输入输出与幂等已有；真实事件、动作、失败补偿和跨端矩阵待验收
- 当前remaining：真实客户流程中的事件提供方、时区边界、授权过期、重复触发/暂停停用、未知外部动作原结果对账和失败补偿的专业/生产验收。<br>跨登录族、机器/节点、真实Codex崩溃/断电、离线依赖和部分产物的完整恢复矩阵。<br>其余外部动作覆盖需按实际已承诺连接器逐项核定；不能因发布路径有证据就泛化所有写入，也不能因未全验收说幂等未开发。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：工作流负责人＋客户系统管理员；外部[B04, B09]；决策[]。
- 收口标准：同次触发/原键仅一run与一份计费，错过/重叠/DST/停用符合明确策略；失权阻止执行，未知副作用不重放；恢复后身份/预算/部分产物一致且客户接受交付。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：保留原remaining及完整验收范围；当前定向功能已落地，完整专业／生产／OS及跨端验收继续以原范围核对。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3910–3984](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3910-L3984>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:154](<../../../../docs/requirements/01-srs.md#L154>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-033"></a>

### REQ-033 自动触发

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：自动触发：定时或正式事件触发新任务，明确时区、错过执行策略、去重和停用，失败不产生执行风暴。
- 映射：原[13]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：版本化/调度/输入输出与幂等已有；真实事件、动作、失败补偿和跨端矩阵待验收
- 当前remaining：真实客户流程中的事件提供方、时区边界、授权过期、重复触发/暂停停用、未知外部动作原结果对账和失败补偿的专业/生产验收。<br>跨登录族、机器/节点、真实Codex崩溃/断电、离线依赖和部分产物的完整恢复矩阵。<br>其余外部动作覆盖需按实际已承诺连接器逐项核定；不能因发布路径有证据就泛化所有写入，也不能因未全验收说幂等未开发。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：工作流负责人＋客户系统管理员；外部[B04, B09]；决策[]。
- 收口标准：同次触发/原键仅一run与一份计费，错过/重叠/DST/停用符合明确策略；失权阻止执行，未知副作用不重放；恢复后身份/预算/部分产物一致且客户接受交付。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：真实事件提供方、全部错过执行/停用/失败风暴和时区边界验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:3986–4060](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L3986-L4060>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:155](<../../../../docs/requirements/01-srs.md#L155>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-034"></a>

### REQ-034 外部写入幂等

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：外部写入幂等：调用前落库执行意图，结果未知时查询或交人工处理；不自动重放不确定的发布/预算变更。
- 映射：原[06, 13]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：发布/确认/unknown不重放已有；真实目标授权、发布回执和对账待验收；版本化/调度/输入输出与幂等已有；真实事件、动作、失败补偿和跨端矩阵待验收
- 当前remaining：正式publication app与所需权限/targets的真实客户授权。<br>真实预览/审批/发布/媒体拉取/回执闭环；unknown原回执对账、撤权与异常恢复。；真实客户流程中的事件提供方、时区边界、授权过期、重复触发/暂停停用、未知外部动作原结果对账和失败补偿的专业/生产验收。<br>跨登录族、机器/节点、真实Codex崩溃/断电、离线依赖和部分产物的完整恢复矩阵。<br>其余外部动作覆盖需按实际已承诺连接器逐项核定；不能因发布路径有证据就泛化所有写入，也不能因未全验收说幂等未开发。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Meta发布管理员＋客户；工作流负责人＋客户系统管理员；外部[B04, B09]；决策[]。
- 收口标准：真实已授权目标的预览/审批/发布/可追溯回执和媒体权限完整。；重复确认/进程恢复不重复副作用，unknown仅原回执证明或明确风险处置；撤权可阻断。；同次触发/原键仅一run与一份计费，错过/重叠/DST/停用符合明确策略；失权阻止执行，未知副作用不重放；恢复后身份/预算/部分产物一致且客户接受交付。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：当前发布相关后端117/117及实际确认/未知结果通过；其余外部动作的防重复、人工处置与恢复矩阵仍待补齐。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:4062–4177](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L4062-L4177>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:156](<../../../../docs/requirements/01-srs.md#L156>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-035"></a>

### REQ-035 Web 工作台

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：Web 工作台：以自然语言委派、会话执行及成果工作面板为主路径，项目、Agent/团队、能力、资料、自动化和用量可导航；无需本地安装完成云端工作。
- 映射：原[07, 30, 31]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：195已上线Linux Word/Excel/PPTX预览；复杂格式、跨机保真和运行边界待验收；拖贴/@和七标签已实现，不再缺从零开发；全格式/三端恢复/成本语义仍需客户验证；品牌/双语主题/焦点/减弱动画已有；全页读屏/IME/缩放/对比/状态矩阵待验收
- 当前remaining：按承诺的Office格式与专业复杂样本核验字体、图表、分页、公式和跨机器一致性，不能从“全部格式未验收”推导缺代码。<br>产品明确支持矩阵/大小/加密宏/第三方保真边界，运维保持受支持native runtime与hash资格。；全部角色首单与成果修改、网页/终端/应用/本机依赖跨端语义，以及全部组件状态/键盘/读屏/缩放/对比/动画矩阵的用户验收。<br>与WorkBuddy按同一任务/素材/费用和成功标准做盲测，形成证据化交互差距；目前不能把‘全面对标开放’直接当具名代码缺陷。<br>维护current/status为194基线的展示解释或派生当前状态，避免历史文本在缺口表误导为最新。；全关键页×状态×双语×主题×375/768/1024/1440×100/200%浏览器/OS缩放×键盘/真实读屏/对比/reduced-motion。<br>标清真实与受控证据；源码含ARIA不等于辅助技术验收。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Office维护者＋格式QA；工作区负责人＋产品研究/QA；无障碍/视觉/客户端QA；外部[B05, B06]；决策[]。
- 收口标准：承诺格式的Word/Excel/PPTX中文/字体/图表/分页及约定编辑器/跨机样本验收完成。；unsupported/setup_required/download_required提示与实际支持一致，运行时/临时文件回收可运维；第三方完全保真不默认承诺。；各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。；关键路径键盘/焦点/读屏/对比合格，缩放长内容不遮关键操作；每范围具实机或明示受控证据，隐藏滚动条不损访问。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段138Web原会话可选文字、图片区域和实解码MP4时段，提交修改及重试丢失受理回执，新成果回到原会话并下载；全业务首单及专业质量继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:4179–4346](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L4179-L4346>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:157](<../../../../docs/requirements/01-srs.md#L157>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/renderer/src/ui.tsx:209–230](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/ui.tsx#L209-L230>) — Modal焦点/ARIA

<a id="req-036"></a>

### REQ-036 扩展网页协作

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：扩展网页协作：点击扩展图标打开浏览器原生侧栏，默认右侧、全局保留，参照新版 MetaMask 的出现方式；不以 popup 或新标签代替。用户可发送当前选择或页面上下文，权限按站点请求；内容脚本不获取模型密钥或原生执行权。
- 映射：原[16]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：SidePanel/私有附件/云任务已有；Chrome/Edge/Host权限生命周期与文件矩阵待验收
- 当前remaining：Chrome/Edge/OS/worker休眠、Host安装/协议兼容、目录撤权/文件变化冲突/断线恢复矩阵。<br>商店发行/ZIP摩擦为发行及范围决策；扩展大文件入口合同见NATIVE-DEV-02。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-03；不关闭full验收。
- 责任人：Extension/Host负责人＋QA；外部[B06]；决策[DEC-03]。
- 收口标准：支持浏览器/Host安装升级/撤权重启/文件变化恢复有回执；商店/大文件范围明示，picker降级不冒充Host分块。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段138实际Chrome原生右侧栏由原聊天发起引用文字修改、云端执行、新成果回到原会话及原生下载，保持繁英界面且不新增普通面板页签；完整网页协作、浏览器及安装权限矩阵继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:4348–4428](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L4348-L4428>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:158](<../../../../docs/requirements/01-srs.md#L158>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [extension/package.json:1–5](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/package.json#L1-L5>) — 当前0.5.7

<a id="req-037"></a>

### REQ-037 本地文件基础

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：基础本地文件：支持上传下载；兼容环境下通过用户选择授权文件或目录，撤销后不再使用。
- 映射：原[16, 23]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：SidePanel/私有附件/云任务已有；Chrome/Edge/Host权限生命周期与文件矩阵待验收；Web/Desktop100MiB/1GiB分片已有；全实传/异常/内存矩阵及扩展入口承诺待确认
- 当前remaining：Chrome/Edge/OS/worker休眠、Host安装/协议兼容、目录撤权/文件变化冲突/断线恢复矩阵。<br>商店发行/ZIP摩擦为发行及范围决策；扩展大文件入口合同见NATIVE-DEV-02。；1GiB媒体/100MiB普通资料真实实传续传、校验/撤权/磁盘满/断线/并发/各端内存峰值/生产对象存储。<br>NATIVE-DEV-02先确认扩展私聊/Host是否承诺同门槛；确认后才立分块/流式扩展。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-03；不关闭full验收。
- 责任人：Extension/Host负责人＋QA；上传/客户端负责人＋QA；外部[B06, B09]；决策[DEC-03]。
- 收口标准：支持浏览器/Host安装升级/撤权重启/文件变化恢复有回执；商店/大文件范围明示，picker降级不冒充Host分块。；批准路径实际大小/SHA一致、续传不重复版本/预留、撤权有效、内存磁盘并发受限；例外入口明示限制/降级。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：浏览器兼容降级、所有撤销/换项目/断点恢复和文件类型矩阵。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:4430–4551](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L4430-L4551>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:159](<../../../../docs/requirements/01-srs.md#L159>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [extension/package.json:1–5](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/package.json#L1-L5>) — 当前0.5.7
  - [desktop/renderer/src/resumable-upload.tsx:6](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L6>), [desktop/renderer/src/resumable-upload.tsx:48–73](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L48-L73>), [desktop/renderer/src/resumable-upload.tsx:99–136](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L99-L136>), [desktop/renderer/src/resumable-upload.tsx:150–187](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L150-L187>) — 分片100MiB/1GiB/原键恢复实现

<a id="req-038"></a>

### REQ-038 Native Host 增强

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：原生桥接：扩展可连接已安装 host，核验扩展来源、会话、设备和命令；大文件通过授权传输通道处理。
- 映射：原[16]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：SidePanel/私有附件/云任务已有；Chrome/Edge/Host权限生命周期与文件矩阵待验收
- 当前remaining：Chrome/Edge/OS/worker休眠、Host安装/协议兼容、目录撤权/文件变化冲突/断线恢复矩阵。<br>商店发行/ZIP摩擦为发行及范围决策；扩展大文件入口合同见NATIVE-DEV-02。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-03；不关闭full验收。
- 责任人：Extension/Host负责人＋QA；外部[B06]；决策[DEC-03]。
- 收口标准：支持浏览器/Host安装升级/撤权重启/文件变化恢复有回执；商店/大文件范围明示，picker降级不冒充Host分块。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：扩展 Host 大文件、安装后协议兼容和完整异常/撤销矩阵。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:4553–4633](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L4553-L4633>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:160](<../../../../docs/requirements/01-srs.md#L160>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [extension/package.json:1–5](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/package.json#L1-L5>) — 当前0.5.7

<a id="req-039"></a>

### REQ-039 Desktop 客户端

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：Desktop：主窗口无边框、无 Electron 默认边框及菜单，使用品牌自绘标题栏及窗口控制；支持原生安装、登录、工作台、退出、更新与卸载；不要求用户安装 Docker/WSL；系统支持范围有发布矩阵。
- 映射：原[14, 15, 31]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：本机Codex/文件命令浏览器已有；目标应用动作范围未冻结，通用逐调用持久协议见DEV-01；0.7.18包及205四文件限定下载已通过；干净Windows安装升级卸载/回退仍待验收；品牌/双语主题/焦点/减弱动画已有；全页读屏/IME/缩放/对比/状态矩阵待验收
- 当前remaining：冻结Codex Desktop对标版本、目标应用/动作清单，再验收冲突/撤权/离线重连/休眠恢复/OS与DPI。<br>统一native逐调用持久repair见NATIVE-DEV-01；不能凭获准程序启动宣称任意应用支持。；干净Windows首次安装/覆盖/卸载/回退、默认浏览器、DPI/安全软件/权限降级及旧客户端兼容。<br>默认直接出口、正常DNS故障转移与下载体验另行运维验收。；全关键页×状态×双语×主题×375/768/1024/1440×100/200%浏览器/OS缩放×键盘/真实读屏/对比/reduced-motion。<br>标清真实与受控证据；源码含ARIA不等于辅助技术验收。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01, DEC-02；不关闭full验收。
- 责任人：产品＋Desktop/Runtime＋实机QA；客户端发布QA＋运维；无障碍/视觉/客户端QA；外部[B06, B10]；决策[DEC-02]。
- 收口标准：批准的应用/动作/权限/异常矩阵具本机进程/实际文件/操作/撤权及费用回执，unknown不重放。；固定包SHA的干净机矩阵通过；下载完整性、下载体验、OS安装升级分别签收；签名排除保留。；关键路径键盘/焦点/读屏/对比合格，缩放长内容不遮关键操作；每范围具实机或明示受控证据，隐藏滚动条不损访问。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段139实际未签名Windows包以独立本机Codex会话并行执行代码和营销分工，依赖审阅读取前序实际文件，最后本机协调员汇总；保留完整授权、整组撤权、无边框／菜单及三档无可见滚动轨。全部工具、OS／DPI和签名安装矩阵仍开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:4635–4802](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L4635-L4802>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:161](<../../../../docs/requirements/01-srs.md#L161>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/package.json:1–5](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/package.json#L1-L5>) — 当前0.7.18
  - [desktop/package.json:61–80](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/package.json#L61-L80>) — Setup/Portable，普通包signExecutable false
  - [desktop/renderer/src/ui.tsx:209–230](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/ui.tsx#L209-L230>) — Modal焦点/ARIA

<a id="req-040"></a>

### REQ-040 本机调度与操作

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：本地调度：授权目录内监听、批量处理及批准程序调用；规范化路径、拒绝越界、检测冲突并支持撤销。
- 映射：原[14]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：本机Codex/文件命令浏览器已有；目标应用动作范围未冻结，通用逐调用持久协议见DEV-01
- 当前remaining：冻结Codex Desktop对标版本、目标应用/动作清单，再验收冲突/撤权/离线重连/休眠恢复/OS与DPI。<br>统一native逐调用持久repair见NATIVE-DEV-01；不能凭获准程序启动宣称任意应用支持。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01, DEC-02；不关闭full验收。
- 责任人：产品＋Desktop/Runtime＋实机QA；外部[B06]；决策[DEC-02]。
- 收口标准：批准的应用/动作/权限/异常矩阵具本机进程/实际文件/操作/撤权及费用回执，unknown不重放。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：对标 Codex Desktop 的全工具覆盖、应用操作、冲突/休眠/离线组合。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:4804–4884](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L4804-L4884>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:162](<../../../../docs/requirements/01-srs.md#L162>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/package.json:1–5](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/package.json#L1-L5>) — 当前0.7.18

<a id="req-041"></a>

### REQ-041 三端接续

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：三端接续：同一任务、设备与产物身份一致；设备离线进入等待，不把依赖本机的步骤误报完成。
- 映射：原[17, 30]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：OTP/PKCE/会话代次已有；真实企业IdP及首次安装/换账号/多设备组合待验收；拖贴/@和七标签已实现，不再缺从零开发；全格式/三端恢复/成本语义仍需客户验证
- 当前remaining：真实企业IdP/成员映射/登录与撤权验收。<br>首次安装/换账号/多设备/会话过期/迟到响应/上传期间换范围组合。；全部角色首单与成果修改、网页/终端/应用/本机依赖跨端语义，以及全部组件状态/键盘/读屏/缩放/对比/动画矩阵的用户验收。<br>与WorkBuddy按同一任务/素材/费用和成功标准做盲测，形成证据化交互差距；目前不能把‘全面对标开放’直接当具名代码缺陷。<br>维护current/status为194基线的展示解释或派生当前状态，避免历史文本在缺口表误导为最新。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：企业IdP管理员＋身份/客户端QA；工作区负责人＋产品研究/QA；外部[B05, B06, B07]；决策[]。
- 收口标准：IdP登录/映射/撤权可追溯，各端仅当前epoch/企业/项目有效，旧响应不跨身份生效。；各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：保留原remaining及完整验收范围；当前定向功能已落地，完整专业／生产／OS及跨端验收继续以原范围核对。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:4886–5007](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L4886-L5007>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:163](<../../../../docs/requirements/01-srs.md#L163>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/src/main.ts:148–164](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/main.ts#L148-L164>), [desktop/src/main.ts:460–535](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/main.ts#L460-L535>) — 账号撤权/S256 callback

<a id="req-042"></a>

### REQ-042 浏览器资源回收

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：浏览器资源：任务创建的标签页和上下文有归属及上限，成功、失败、取消后释放不用资源，保留用户原有页面。
- 映射：原[25]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：公平调度/能力并发已有；NFR固定负载P95/大列表/长任务/月度可用性未证明
- 当前remaining：用批准后的NFR设计基线在固定机器/数据库/网络/缓存条件取证：10企业、50登录/20交互、10 Agent＋2渲染；每企业1万素材/10万报表，普通接口30分钟P95≤800ms且错误率<1%、接受≤2s、持久事件≤3s。<br>补后台负载：10万用户、1000企业、100万用量/审计、5管理员，同时保留普通用户负载；分页P95≤1s、指定聚合≤3s。模型生成/平台等待/编码须分开计时。<br>长媒体、跨企业公平性、队列/长任务/资源回收、大列表及默认网络路径长期观测；登录后可提交并查询的月度业务探针按明确故障计入口径计算99.5%。<br>NFR数值被原文标为可调整且未压测/未合同确认，先确定准入基线；当前不能用配置上限/单次HTTP200/QA HTTP1.1下载声称达标。现有实现不足与否须由该验收触发，再独立反证后才开开发缺陷。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：SRE＋性能QA；外部[B09, B10]；决策[]。
- 收口标准：固定版本/硬件/数据集/负载下保存原始延迟、错误率、公平性、取消/长媒体/资源回收及Admin大列表结果；批准的持续观测窗口和月度业务可用性口径达标，并保留默认网络失败及恢复证据。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全休眠/异常退出/跨端组合，以及用户原有页面不受影响的完整验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5009–5089](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5009-L5089>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:164](<../../../../docs/requirements/01-srs.md#L164>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-043"></a>

### REQ-043 公司统一 AI API

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：统一 AI 路径：文本、图片、视频、语音、向量等所有 AI 请求经内部服务；工具脚本与后台执行同样受控。
- 映射：原[24]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：schema166已部署；保留测试邮箱、本地存储可选；生产资格/轮换/容量/故障需独立签收
- 当前remaining：生产准入决策：requirements185明确用户保留测试收件箱，该模式不需SMTP；确认现有测试配置可接受的场景与正式production profile的边界，不能未经决策将SMTP或删除测试邮箱列为必修开发。<br>若正式外部邮件/生产profile获准，再由运营配置并验收邮件投递、凭证轮换、依赖变更、容量与故障处置；当前凭证保持不变只证明发布保全，不证明轮换已验收。<br>本地文件存储合法可选，需证实持久卷容量、备份耐久性、告警与故障处置；S3不是唯一合格方案。<br>已有能力注册/依赖提示不替代全部工具/媒体/账号/离线设备及数据流向验收；本次未发现可确认的新代码缺口。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-05；不关闭full验收。
- 责任人：产品＋SRE/安全；外部[B11]；决策[DEC-05]。
- 收口标准：选定配置模式有产品签认；生产场景对应受限身份、真实邮件/依赖、存储容量、轮换/故障/告警和数据流向证据齐全，明确版本、日期、负责人；就绪页面不再混淆配置就绪与完整生产资格。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：所有新增工具、媒体、后台和出站分支的完整约束验证。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5091–5165](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5091-L5165>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:165](<../../../../docs/requirements/01-srs.md#L165>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-044"></a>

### REQ-044 Codex 唯一内核

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：Codex 唯一内核与协议兼容：所有 Agent、角色、团队成员和后台计划只使用锁定版本的 Codex，经内部网关完成多轮工具、流事件、取消、恢复和会话继续；配置、发布及执行校验禁止其他内核及自动回退，普通文本返回不算通过。
- 映射：原[14]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：本机Codex/文件命令浏览器已有；目标应用动作范围未冻结，通用逐调用持久协议见DEV-01
- 当前remaining：冻结Codex Desktop对标版本、目标应用/动作清单，再验收冲突/撤权/离线重连/休眠恢复/OS与DPI。<br>统一native逐调用持久repair见NATIVE-DEV-01；不能凭获准程序启动宣称任意应用支持。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01, DEC-02；不关闭full验收。
- 责任人：产品＋Desktop/Runtime＋实机QA；外部[B06]；决策[DEC-02]。
- 收口标准：批准的应用/动作/权限/异常矩阵具本机进程/实际文件/操作/撤权及费用回执，unknown不重放。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段139新增真实本机Codex团队成员及协调员，固定版本、Skill和公司网关，原生任务不进入云端队列；全角色／计划／多节点故障及完整Worker恢复保留原验收范围。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5167–5247](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5167-L5247>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:166](<../../../../docs/requirements/01-srs.md#L166>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/package.json:1–5](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/package.json#L1-L5>) — 当前0.7.18

<a id="req-045"></a>

### REQ-045 模型能力注册

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：模型能力注册：内部别名、推理参数、工具/媒体能力与限额可配置并标记实测状态；用户模型不被静默替换。
- 映射：原[24]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：schema166已部署；保留测试邮箱、本地存储可选；生产资格/轮换/容量/故障需独立签收
- 当前remaining：生产准入决策：requirements185明确用户保留测试收件箱，该模式不需SMTP；确认现有测试配置可接受的场景与正式production profile的边界，不能未经决策将SMTP或删除测试邮箱列为必修开发。<br>若正式外部邮件/生产profile获准，再由运营配置并验收邮件投递、凭证轮换、依赖变更、容量与故障处置；当前凭证保持不变只证明发布保全，不证明轮换已验收。<br>本地文件存储合法可选，需证实持久卷容量、备份耐久性、告警与故障处置；S3不是唯一合格方案。<br>已有能力注册/依赖提示不替代全部工具/媒体/账号/离线设备及数据流向验收；本次未发现可确认的新代码缺口。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-05；不关闭full验收。
- 责任人：产品＋SRE/安全；外部[B11]；决策[DEC-05]。
- 收口标准：选定配置模式有产品签认；生产场景对应受限身份、真实邮件/依赖、存储容量、轮换/故障/告警和数据流向证据齐全，明确版本、日期、负责人；就绪页面不再混淆配置就绪与完整生产资格。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全参数拒绝、过期、模型变更、受控发布/回滚和实际服务兼容验证。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5249–5323](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5249-L5323>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:167](<../../../../docs/requirements/01-srs.md#L167>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-046"></a>

### REQ-046 预算与费用

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：预算和费用：执行前预留、调用后记账、取消后对账；并发下防止重复释放与超额承诺，未知费用单列。
- 映射：原[19]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：预留/费用/VIP已实现；三笔历史unknown不占槽，仍需供应商凭据对账和全组合验收
- 当前remaining：取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0<br>完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵<br>历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：财务＋供应商＋计费QA；外部[B08]；决策[]。
- 收口标准：三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改；财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段139团队审阅免费，固定每步／协调员及总预算；原键审批和结果核对，取消释放未执行预留，未知操作不重跑。全部生产费率、媒体和未知费用矩阵继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5325–5399](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5325-L5399>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:168](<../../../../docs/requirements/01-srs.md#L168>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-047"></a>

### REQ-047 商业方案

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：商业权益：M1 提供人工开通方案、VIP、席位、额度及可追踪调整，记录主体、生效时间、来源和版本；自动收款与正式订阅扩展另行验收，客户端形态不直接决定媒体额度。
- 映射：原[19]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：预留/费用/VIP已实现；三笔历史unknown不占槽，仍需供应商凭据对账和全组合验收
- 当前remaining：取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0<br>完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵<br>历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：财务＋供应商＋计费QA；外部[B08]；决策[]。
- 收口标准：三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改；财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全商业配额组合与运营验收；自动收款/正式订阅属于后续独立扩展。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5401–5475](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5401-L5475>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:169](<../../../../docs/requirements/01-srs.md#L169>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-048"></a>

### REQ-048 Admin 总体

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：管理运营：提供独立 Admin Dashboard，完整管理用户、消耗、费用、VIP 与用户端内容；按角色和数据范围执行管理，授权内可直接操作，支持人员受限访问，所有敏感行为可追溯。
- 映射：原[21, 32]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收；REQ095十二条件有界接受保留；告警触达、值班升级、恢复SLA与长期探针待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性；面向关键业务成功/失败/未知/积压/费用与依赖的端到端监控指标、阈值和真正触发的告警回执<br>明确告警接收人、值班/升级、限时处置与客户沟通，完成真实故障/恢复演练<br>长期SLA/可用性/恢复时效与生产留存验收；不得用日志入口或REQ095有界通过替代
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；SRE＋支持运营；外部[B09, B12]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限；关键业务故障确有告警触发/投递/接收/工单/责任人和恢复回执，含未知费用/副作用不盲重放；达到约定SLA观察期与恢复演练目标，支持读取保持限时只读与原身份审计；REQ095原十二条accepted保持；全平台REQ094/055及生产运营SLA分别验收、不重复扩大TC095
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段135后台连接提示随语言变化并可显式恢复，扩展后台轮询及语言切换不清除未确认提交提醒；HTML401即时清除管理外壳，列表网络错误不覆盖独立撤销提醒。完整资源运营及所有页面的运营矩阵仍开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5477–5592](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5477-L5592>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:170](<../../../../docs/requirements/01-srs.md#L170>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-049"></a>

### REQ-049 数据生命周期

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：数据生命周期：明确原始文件、提取文本、记忆、索引、日志和备份的保留、导出及删除；删除任务可查询结果。
- 映射：原[22, 26]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：历史擦除/整删/导出/删除账本重放已有；全部衍生/缓存/外部副本/期限待验收；备份/隔离恢复/删除重放已有；205完整恢复和回退演练标记false，RPO/RTO待实演
- 当前remaining：全部历史引用、索引/缓存、派生成果、外部供应商副本的一致性及删除期限实证<br>正式大容量/跨OS/生产备份恢复、保留轮换和全衍生路径组合验收<br>恢复后不复活已删资料、不中断必要财务审计保留且不自动重放副作用的完整生产演练；在获授权隔离环境用真实生产数据规模/对象/费用/权限与删除日志演练，量化故障时刻至快照/日志间隙、完整服务恢复时间、异地/独立故障域耐久与35天轮换。<br>205 fallback需实测业务兼容与切回后的权限/删除/费用/未知外部副作用一致性；备份清单可列、单次dump存在、历史195回退健康均不能替代当前schema166完整恢复/回退签收。<br>多节点/灰度及旧客户端兼容的生产发布矩阵仍开放；现有恢复刻意quarantined，不是自动上线缺陷，应由运维授权/核对后切换。没有证据确认需新增代码。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：隐私/数据负责人＋DBA/QA；DBA/SRE＋财务/隐私＋QA；外部[B09]；决策[]。
- 收口标准：每类资料从创建/版本/撤回/永久删除/过期到恢复都有期限及不可读/不存在证据；备份恢复先重放较新删除事实，备份独有内容不能复活；隔离环境无业务执行，保留例外有用途和到期规定；客户本机副本及财务审计合法保留范围清楚，外部可控副本有供应商删除/到期回执；真实规模数据、独立删除账本及对象恢复可核验，RPO≤15分钟/RTO≤4小时有端到端计时；权限/删除/财务/未知外部操作核对通过、无自动重放，备份耐久轮换及正式切换/应用兼容回退/多节点策略签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：項目/企業整刪、歸檔恢復、備份輪換及完整授權範圍導出已實現；全部衍生資料/外部供應方副本、正式大容量/跨OS及生產備份恢復、保留期限實證驗收仍開放。本機已下載副本不屬雲端刪除範圍。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5594–5709](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5594-L5709>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:171](<../../../../docs/requirements/01-srs.md#L171>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-050"></a>

### REQ-050 凭证和数据流向

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：凭证与数据边界：供应商主密钥不下发，平台 OAuth 保存在服务端密钥域；本地文件与云推理数据流向有可理解说明。
- 映射：原[20, 24]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：RBAC/RLS/来源撤销已有；连接器/媒体/团队/导出/在途撤权负向矩阵待完整验证；schema166已部署；保留测试邮箱、本地存储可选；生产资格/轮换/容量/故障需独立签收
- 当前remaining：连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合<br>角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验<br>真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收；生产准入决策：requirements185明确用户保留测试收件箱，该模式不需SMTP；确认现有测试配置可接受的场景与正式production profile的边界，不能未经决策将SMTP或删除测试邮箱列为必修开发。<br>若正式外部邮件/生产profile获准，再由运营配置并验收邮件投递、凭证轮换、依赖变更、容量与故障处置；当前凭证保持不变只证明发布保全，不证明轮换已验收。<br>本地文件存储合法可选，需证实持久卷容量、备份耐久性、告警与故障处置；S3不是唯一合格方案。<br>已有能力注册/依赖提示不替代全部工具/媒体/账号/离线设备及数据流向验收；本次未发现可确认的新代码缺口。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-05；不关闭full验收。
- 责任人：安全QA＋各领域维护者；产品＋SRE/安全；外部[B09, B11]；决策[DEC-05]。
- 收口标准：每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验；在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致；选定配置模式有产品签认；生产场景对应受限身份、真实邮件/依赖、存储容量、轮换/故障/告警和数据流向证据齐全，明确版本、日期、负责人；就绪页面不再混淆配置就绪与完整生产资格。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：所有传输/媒体分支、正式 OAuth 和实际区域流向核验。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5711–5832](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5711-L5832>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:172](<../../../../docs/requirements/01-srs.md#L172>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-051"></a>

### REQ-051 香港使用体验

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：香港使用体验：繁中与英文、港币展示、时区和指标语言明确；粤语配音作为独立能力按需开放。
- 映射：原[25]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：公平调度/能力并发已有；NFR固定负载P95/大列表/长任务/月度可用性未证明
- 当前remaining：用批准后的NFR设计基线在固定机器/数据库/网络/缓存条件取证：10企业、50登录/20交互、10 Agent＋2渲染；每企业1万素材/10万报表，普通接口30分钟P95≤800ms且错误率<1%、接受≤2s、持久事件≤3s。<br>补后台负载：10万用户、1000企业、100万用量/审计、5管理员，同时保留普通用户负载；分页P95≤1s、指定聚合≤3s。模型生成/平台等待/编码须分开计时。<br>长媒体、跨企业公平性、队列/长任务/资源回收、大列表及默认网络路径长期观测；登录后可提交并查询的月度业务探针按明确故障计入口径计算99.5%。<br>NFR数值被原文标为可调整且未压测/未合同确认，先确定准入基线；当前不能用配置上限/单次HTTP200/QA HTTP1.1下载声称达标。现有实现不足与否须由该验收触发，再独立反证后才开开发缺陷。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：SRE＋性能QA；外部[B09, B10]；决策[]。
- 收口标准：固定版本/硬件/数据集/负载下保存原始延迟、错误率、公平性、取消/长媒体/资源回收及Admin大列表结果；批准的持续观测窗口和月度业务可用性口径达标，并保留默认网络失败及恢复证据。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全动态文案、时区转换和指标语言完整性；粤语效果另验。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5834–5914](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5834-L5914>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:173](<../../../../docs/requirements/01-srs.md#L173>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-052"></a>

### REQ-052 资源与性能

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：资源与性能：按企业及能力限流、限并发和限制文件；长媒体任务不阻塞交互查询，目标及负载条件见 NFR。
- 映射：原[23, 25, 32]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Web/Desktop100MiB/1GiB分片已有；全实传/异常/内存矩阵及扩展入口承诺待确认；公平调度/能力并发已有；NFR固定负载P95/大列表/长任务/月度可用性未证明；REQ095十二条件有界接受保留；告警触达、值班升级、恢复SLA与长期探针待验收
- 当前remaining：1GiB媒体/100MiB普通资料真实实传续传、校验/撤权/磁盘满/断线/并发/各端内存峰值/生产对象存储。<br>NATIVE-DEV-02先确认扩展私聊/Host是否承诺同门槛；确认后才立分块/流式扩展。；用批准后的NFR设计基线在固定机器/数据库/网络/缓存条件取证：10企业、50登录/20交互、10 Agent＋2渲染；每企业1万素材/10万报表，普通接口30分钟P95≤800ms且错误率<1%、接受≤2s、持久事件≤3s。<br>补后台负载：10万用户、1000企业、100万用量/审计、5管理员，同时保留普通用户负载；分页P95≤1s、指定聚合≤3s。模型生成/平台等待/编码须分开计时。<br>长媒体、跨企业公平性、队列/长任务/资源回收、大列表及默认网络路径长期观测；登录后可提交并查询的月度业务探针按明确故障计入口径计算99.5%。<br>NFR数值被原文标为可调整且未压测/未合同确认，先确定准入基线；当前不能用配置上限/单次HTTP200/QA HTTP1.1下载声称达标。现有实现不足与否须由该验收触发，再独立反证后才开开发缺陷。；面向关键业务成功/失败/未知/积压/费用与依赖的端到端监控指标、阈值和真正触发的告警回执<br>明确告警接收人、值班/升级、限时处置与客户沟通，完成真实故障/恢复演练<br>长期SLA/可用性/恢复时效与生产留存验收；不得用日志入口或REQ095有界通过替代
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-03；不关闭full验收。
- 责任人：上传/客户端负责人＋QA；SRE＋性能QA；SRE＋支持运营；外部[B06, B09, B10, B12]；决策[DEC-03]。
- 收口标准：批准路径实际大小/SHA一致、续传不重复版本/预留、撤权有效、内存磁盘并发受限；例外入口明示限制/降级。；固定版本/硬件/数据集/负载下保存原始延迟、错误率、公平性、取消/长媒体/资源回收及Admin大列表结果；批准的持续观测窗口和月度业务可用性口径达标，并保留默认网络失败及恢复证据。；关键业务故障确有告警触发/投递/接收/工单/责任人和恢复回执，含未知费用/副作用不盲重放；达到约定SLA观察期与恢复演练目标，支持读取保持限时只读与原身份审计；REQ095原十二条accepted保持；全平台REQ094/055及生产运营SLA分别验收、不重复扩大TC095
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：逐调用限流、长媒体独立调度及完整 NFR 负载/容量验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:5916–6078](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L5916-L6078>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:174](<../../../../docs/requirements/01-srs.md#L174>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/renderer/src/resumable-upload.tsx:6](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L6>), [desktop/renderer/src/resumable-upload.tsx:48–73](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L48-L73>), [desktop/renderer/src/resumable-upload.tsx:99–136](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L99-L136>), [desktop/renderer/src/resumable-upload.tsx:150–187](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L150-L187>) — 分片100MiB/1GiB/原键恢复实现

<a id="req-053"></a>

### REQ-053 备份与灾难恢复

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：可靠性：任务、元数据、对象与费用账本备份和恢复有演练；正常进程故障不丢已确认任务，灾难恢复按 NFR 的 RPO/RTO 验收。
- 映射：原[26]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：备份/隔离恢复/删除重放已有；205完整恢复和回退演练标记false，RPO/RTO待实演
- 当前remaining：在获授权隔离环境用真实生产数据规模/对象/费用/权限与删除日志演练，量化故障时刻至快照/日志间隙、完整服务恢复时间、异地/独立故障域耐久与35天轮换。<br>205 fallback需实测业务兼容与切回后的权限/删除/费用/未知外部副作用一致性；备份清单可列、单次dump存在、历史195回退健康均不能替代当前schema166完整恢复/回退签收。<br>多节点/灰度及旧客户端兼容的生产发布矩阵仍开放；现有恢复刻意quarantined，不是自动上线缺陷，应由运维授权/核对后切换。没有证据确认需新增代码。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：DBA/SRE＋财务/隐私＋QA；外部[B09]；决策[]。
- 收口标准：真实规模数据、独立删除账本及对象恢复可核验，RPO≤15分钟/RTO≤4小时有端到端计时；权限/删除/财务/未知外部操作核对通过、无自动重放，备份耐久轮换及正式切换/应用兼容回退/多节点策略签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：生产 RPO/RTO、异地耐久性、容量及正式切换恢复演练。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6080–6154](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6080-L6154>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:175](<../../../../docs/requirements/01-srs.md#L175>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-054"></a>

### REQ-054 发布维护

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：可维护发布：版本、迁移、灰度、回滚和客户端兼容有明确策略；旧客户端拒绝不兼容命令。
- 映射：原[15, 24, 26, 27, 32]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：0.7.18包及205四文件限定下载已通过；干净Windows安装升级卸载/回退仍待验收；schema166已部署；保留测试邮箱、本地存储可选；生产资格/轮换/容量/故障需独立签收；备份/隔离恢复/删除重放已有；205完整恢复和回退演练标记false，RPO/RTO待实演；675当前相关＋115未变来源=790；不是全产品/全部历史/实机生产矩阵；REQ095十二条件有界接受保留；告警触达、值班升级、恢复SLA与长期探针待验收
- 当前remaining：干净Windows首次安装/覆盖/卸载/回退、默认浏览器、DPI/安全软件/权限降级及旧客户端兼容。<br>默认直接出口、正常DNS故障转移与下载体验另行运维验收。；生产准入决策：requirements185明确用户保留测试收件箱，该模式不需SMTP；确认现有测试配置可接受的场景与正式production profile的边界，不能未经决策将SMTP或删除测试邮箱列为必修开发。<br>若正式外部邮件/生产profile获准，再由运营配置并验收邮件投递、凭证轮换、依赖变更、容量与故障处置；当前凭证保持不变只证明发布保全，不证明轮换已验收。<br>本地文件存储合法可选，需证实持久卷容量、备份耐久性、告警与故障处置；S3不是唯一合格方案。<br>已有能力注册/依赖提示不替代全部工具/媒体/账号/离线设备及数据流向验收；本次未发现可确认的新代码缺口。；在获授权隔离环境用真实生产数据规模/对象/费用/权限与删除日志演练，量化故障时刻至快照/日志间隙、完整服务恢复时间、异地/独立故障域耐久与35天轮换。<br>205 fallback需实测业务兼容与切回后的权限/删除/费用/未知外部副作用一致性；备份清单可列、单次dump存在、历史195回退健康均不能替代当前schema166完整恢复/回退签收。<br>多节点/灰度及旧客户端兼容的生产发布矩阵仍开放；现有恢复刻意quarantined，不是自动上线缺陷，应由运维授权/核对后切换。没有证据确认需新增代码。；对最终冻结组合列明确适用/不适用/未覆盖的回归与实机矩阵，补受影响真实跨端、协议旧版本、安装/升级/卸载、OS/浏览器/权限/恢复/专业/生产边界，并保留每项结果来源。<br>不用不同版本数字相加制造全产品全绿；未变源码复用应绑定精确hash并标明原回执，历史失败及复验归因仍可追溯。<br>QA-only HTTP1.1和特定DNS排序下载不涵盖默认HTTP/2、普通直接出口、正常DNS故障转移、安装或完整目标；签名历史已排除，不加入必修。<br>本次禁止运行测试，故只做覆盖与来源判定，未断言未跑用例存在新bug或代码未实现。；面向关键业务成功/失败/未知/积压/费用与依赖的端到端监控指标、阈值和真正触发的告警回执<br>明确告警接收人、值班/升级、限时处置与客户沟通，完成真实故障/恢复演练<br>长期SLA/可用性/恢复时效与生产留存验收；不得用日志入口或REQ095有界通过替代
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-05；不关闭full验收。
- 责任人：客户端发布QA＋运维；产品＋SRE/安全；DBA/SRE＋财务/隐私＋QA；发布QA＋各组件维护者；SRE＋支持运营；外部[B06, B09, B10, B11, B12]；决策[DEC-05]。
- 收口标准：固定包SHA的干净机矩阵通过；下载完整性、下载体验、OS安装升级分别签收；签名排除保留。；选定配置模式有产品签认；生产场景对应受限身份、真实邮件/依赖、存储容量、轮换/故障/告警和数据流向证据齐全，明确版本、日期、负责人；就绪页面不再混淆配置就绪与完整生产资格。；真实规模数据、独立删除账本及对象恢复可核验，RPO≤15分钟/RTO≤4小时有端到端计时；权限/删除/财务/未知外部操作核对通过、无自动重放，备份耐久轮换及正式切换/应用兼容回退/多节点策略签收。；最终组合所有获确认适用门禁有唯一、同版本/精确hash可追溯的结果；失败有原回执与归因/修复复验，未验证项明列且有批准，不宣称默认公网/安装/专业/长稳由相关单测替代。；关键业务故障确有告警触发/投递/接收/工单/责任人和恢复回执，含未知费用/副作用不盲重放；达到约定SLA观察期与恢复演练目标，支持读取保持限时只读与原身份审计；REQ095原十二条accepted保持；全平台REQ094/055及生产运营SLA分别验收、不重复扩大TC095
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：既有定向检查源码、真实未签名包、失败/通过证据、双语README及实际截图/GIF绑定；完整灰度、旧客户端兼容、签名更新和生产回滚继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6156–6400](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6156-L6400>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:176](<../../../../docs/requirements/01-srs.md#L176>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/package.json:61–80](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/package.json#L61-L80>) — Setup/Portable，普通包signExecutable false
  - [main/docs/quality/integrated-round-205/README.md:11–21](<../../../../docs/quality/integrated-round-205/README.md#L11-L21>) — 844源码/166迁移、790证据=675当前轮+未变Admin/Extension；真实/受控和生产边界分别列出。

<a id="req-055"></a>

### REQ-055 可访问性

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：可访问交互：键盘完成主要流程，焦点可见，状态非纯颜色表达，错误可定位；缩放及窄屏可用。
- 映射：原[31]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：品牌/双语主题/焦点/减弱动画已有；全页读屏/IME/缩放/对比/状态矩阵待验收
- 当前remaining：全关键页×状态×双语×主题×375/768/1024/1440×100/200%浏览器/OS缩放×键盘/真实读屏/对比/reduced-motion。<br>标清真实与受控证据；源码含ARIA不等于辅助技术验收。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：无障碍/视觉/客户端QA；外部[B06]；决策[]。
- 收口标准：关键路径键盘/焦点/读屏/对比合格，缩放长内容不遮关键操作；每范围具实机或明示受控证据，隐藏滚动条不损访问。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：当前支持页面键盘、Web／Admin CSS200%及Desktop原生200%通过，并验证原生右侧栏无横向溢出；全部关键路径浏览器缩放、读屏、对比及reduced-motion仍开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6402–6482](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6402-L6482>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:177](<../../../../docs/requirements/01-srs.md#L177>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/renderer/src/ui.tsx:209–230](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/ui.tsx#L209-L230>) — Modal焦点/ARIA

<a id="req-056"></a>

### REQ-056 客户业务质量

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：质量评估：以客户接受的交付物、人工时间、返工、成本与复用率评估；区分技术成功和业务接受。
- 映射：原[27, 28]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：675当前相关＋115未变来源=790；不是全产品/全部历史/实机生产矩阵；技术成果与业务评价机制已有；三类各10任务、人工基线/返工/成本/复用与同题盲评待完成
- 当前remaining：对最终冻结组合列明确适用/不适用/未覆盖的回归与实机矩阵，补受影响真实跨端、协议旧版本、安装/升级/卸载、OS/浏览器/权限/恢复/专业/生产边界，并保留每项结果来源。<br>不用不同版本数字相加制造全产品全绿；未变源码复用应绑定精确hash并标明原回执，历史失败及复验归因仍可追溯。<br>QA-only HTTP1.1和特定DNS排序下载不涵盖默认HTTP/2、普通直接出口、正常DNS故障转移、安装或完整目标；签名历史已排除，不加入必修。<br>本次禁止运行测试，故只做覆盖与来源判定，未断言未跑用例存在新bug或代码未实现。；由真实客户/现有marketing团队选开发、设计、分析各10个代表任务（固定brief/原文件/权限/预算/服务/版本）建立人工基线、盲评及返工、耗时、完整费用和持续复用记录。<br>至少12个角色需按原专业范围完成真实任务、修改、依赖异常/越权、实际产物和版本/费用签收；目录/样例数不自动合格。<br>同题WorkBuddy比较要有可比输入/能力/费用边界和盲评裁定；若需调整目标由产品明确裁定，不能用功能样例替代或宣称优于竞品。<br>代码与指标管道存在；目前缺客户评价与专业签收证据，不应写成业务评价模块absent或新开发bug。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：发布QA＋各组件维护者；产品研究＋真实marketing客户；外部[B05, B09, B10]；决策[]。
- 收口标准：最终组合所有获确认适用门禁有唯一、同版本/精确hash可追溯的结果；失败有原回执与归因/修复复验，未验证项明列且有批准，不宣称默认公网/安装/专业/长稳由相关单测替代。；原目标的真实任务样本、人工基线、独立盲审、返工/耗时/费用/复用全链证据与角色资格签收齐全；技术成功/业务接受分母分开，未知费用不得当0；WorkBuddy同题结论可复核或有明确产品范围变更。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：三类各十个真实代表任务、人工基线/盲审、成本返工与持续使用证据。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6484–6605](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6484-L6605>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:178](<../../../../docs/requirements/01-srs.md#L178>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/quality/integrated-round-205/README.md:11–21](<../../../../docs/quality/integrated-round-205/README.md#L11-L21>) — 844源码/166迁移、790证据=675当前轮+未变Admin/Extension；真实/受控和生产边界分别列出。

<a id="req-057"></a>

### REQ-057 执行安全边界

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：执行边界：不可信网页/文件不能扩大权限；工具、路径、网络及进程能力在执行器端校验。
- 映射：原[20]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：RBAC/RLS/来源撤销已有；连接器/媒体/团队/导出/在途撤权负向矩阵待完整验证
- 当前remaining：连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合<br>角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验<br>真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：安全QA＋各领域维护者；外部[B09]；决策[]。
- 收口标准：每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验；在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：所有网络/进程/文件/网页路径的完整攻击与撤权矩阵。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6607–6687](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6607-L6687>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:179](<../../../../docs/requirements/01-srs.md#L179>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-058"></a>

### REQ-058 能力真实状态

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：能力可用性：未接入媒体、未授权账户及离线设备准确标识；失败或未开放的能力不生成虚假的完成结果。
- 映射：原[24, 29]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：schema166已部署；保留测试邮箱、本地存储可选；生产资格/轮换/容量/故障需独立签收；旧current与新覆盖层混杂；14条REQ缺组映射、REQ070剩余错配，不能算当前完成率
- 当前remaining：生产准入决策：requirements185明确用户保留测试收件箱，该模式不需SMTP；确认现有测试配置可接受的场景与正式production profile的边界，不能未经决策将SMTP或删除测试邮箱列为必修开发。<br>若正式外部邮件/生产profile获准，再由运营配置并验收邮件投递、凭证轮换、依赖变更、容量与故障处置；当前凭证保持不变只证明发布保全，不证明轮换已验收。<br>本地文件存储合法可选，需证实持久卷容量、备份耐久性、告警与故障处置；S3不是唯一合格方案。<br>已有能力注册/依赖提示不替代全部工具/媒体/账号/离线设备及数据流向验收；本次未发现可确认的新代码缺口。；将旧baseline、最新增量、原需求身份、当前代码及已接受有界范围归一为单一当前状态视图/REQ-TC证据索引<br>分列已实现/待外部配置/专业验收/生产验收/未确认扩展建议和可选项；明确各状态的冻结SHA/证据时间<br>按原范围补齐独立检出复现与综合交付验收，不以TODO0、失败清空或新增样例数量计算虚假完成率
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DOC-01, DOC-02, DEC-05, DEC-06；不关闭full验收。
- 责任人：产品＋SRE/安全；交付/台账负责人＋QA；外部[B11, B12]；决策[DEC-05, DEC-06]。
- 收口标准：选定配置模式有产品签认；生产场景对应受限身份、真实邮件/依赖、存储容量、轮换/故障/告警和数据流向证据齐全，明确版本、日期、负责人；就绪页面不再混淆配置就绪与完整生产资格。；32组均有可追溯当前结论，102编号保留但不称102均必修；12扩展建议/1可选明确单列；REQ095原12条有界accepted不被组级full_acceptance_closed=false抵销；原失败和旧证据保持；当前验收值、代码存在、外部服务ready和专业/生产结论不再互相替代；本报告不输出总完成率
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全离线设备、未授权账户、异步媒体和补齐依赖后的状态一致性。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6689–6810](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6689-L6810>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:180](<../../../../docs/requirements/01-srs.md#L180>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-059"></a>

### REQ-059 可选专属云电脑

- 身份：origin=existing_requirement；optional=true；mandatory=false；confirmed_scope=false；optional_existing_requirement。
- 原规格：专属云端运行环境：独占电脑、长期运行进程和实时可视操作有资源与会话模型，启用前确认成本和范围；不包含 REQ-063 已要求的基础持久云文件。
- 映射：原[]；建议[14, 19, 24, 29]；suggested_not_scope_confirmation。
- 当前：可选启用与实机验收待决策
- 已有实现/记载：已有方案、报价、租约、控制、计费、节点与专用任务工具实现；不能把194的TOOL_NOT_IMPLEMENTED提示外推为所有云端程序/浏览器失效。
- 当前remaining：真实Linux物理节点安装/回滚、独占控制、长期进程、清理结算和异常矩阵；194可用性原因在本次未访问服务，当前节点就绪状态未独立核实。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01, DOC-01, DOC-02, DEC-02, DEC-05, DEC-06；不关闭full验收。
- 责任人：产品负责人决定是否启用；节点运维与验收人员；外部[B06, B08, B11, B12]；决策[DEC-02, DEC-05, DEC-06]。
- 收口标准：先确认选配范围和成本；在获准物理设备逐项验收，不新增本次执行/安装动作。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：真实 Linux 物理节点安装／回滚、独占操作与清理结算的实机验收，以及完整跨端异常与专业使用验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6812–6836](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6812-L6836>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:181](<../../../../docs/requirements/01-srs.md#L181>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [backend/src/task-business-tools.ts:1732–1752](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/task-business-tools.ts#L1732-L1752>) — 专用电脑任务构造DedicatedComputerTaskTools，read/control按任务和模式约束
  - [main/docs/quality/system-assessment-194/README.md:54](<../../../../docs/quality/system-assessment-194/README.md#L54>) — 可选云电脑、macOS、商店、生态单列

<a id="req-060"></a>

### REQ-060 文档与开发交付

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：文档与开发约束：所有文档和本套配套契约位于 docs；本地开发/验证不调度 Docker、WSL；浏览器资源在使用后清理。
- 映射：原[27, 29]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：675当前相关＋115未变来源=790；不是全产品/全部历史/实机生产矩阵；旧current与新覆盖层混杂；14条REQ缺组映射、REQ070剩余错配，不能算当前完成率
- 当前remaining：对最终冻结组合列明确适用/不适用/未覆盖的回归与实机矩阵，补受影响真实跨端、协议旧版本、安装/升级/卸载、OS/浏览器/权限/恢复/专业/生产边界，并保留每项结果来源。<br>不用不同版本数字相加制造全产品全绿；未变源码复用应绑定精确hash并标明原回执，历史失败及复验归因仍可追溯。<br>QA-only HTTP1.1和特定DNS排序下载不涵盖默认HTTP/2、普通直接出口、正常DNS故障转移、安装或完整目标；签名历史已排除，不加入必修。<br>本次禁止运行测试，故只做覆盖与来源判定，未断言未跑用例存在新bug或代码未实现。；将旧baseline、最新增量、原需求身份、当前代码及已接受有界范围归一为单一当前状态视图/REQ-TC证据索引<br>分列已实现/待外部配置/专业验收/生产验收/未确认扩展建议和可选项；明确各状态的冻结SHA/证据时间<br>按原范围补齐独立检出复现与综合交付验收，不以TODO0、失败清空或新增样例数量计算虚假完成率
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DOC-01, DOC-02, DEC-06；不关闭full验收。
- 责任人：发布QA＋各组件维护者；交付/台账负责人＋QA；外部[B09, B10, B12]；决策[DEC-06]。
- 收口标准：最终组合所有获确认适用门禁有唯一、同版本/精确hash可追溯的结果；失败有原回执与归因/修复复验，未验证项明列且有批准，不宣称默认公网/安装/专业/长稳由相关单测替代。；32组均有可追溯当前结论，102编号保留但不称102均必修；12扩展建议/1可选明确单列；REQ095原12条有界accepted不被组级full_acceptance_closed=false抵销；原失败和旧证据保持；当前验收值、代码存在、外部服务ready和专业/生产结论不再互相替代；本报告不输出总完成率
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段139同步六端与文档中英README、团队逻辑图、真实Windows包截图／GIF／MP4、固定源码和原始失败；完整独立检出复现、签名安装和生产综合交付仍开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6838–6964](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6838-L6964>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:182](<../../../../docs/requirements/01-srs.md#L182>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [main/docs/quality/integrated-round-205/README.md:11–21](<../../../../docs/quality/integrated-round-205/README.md#L11-L21>) — 844源码/166迁移、790证据=675当前轮+未变Admin/Extension；真实/受控和生产边界分别列出。

<a id="req-061"></a>

### REQ-061 会话生命周期

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：会话生命周期：同一 Agent/团队支持多个独立会话，可搜索、命名、置顶、归档和删除；会话含多任务，消息可定位补充或新委派，切换和删除不会隐式取消运行或清空长期记忆。
- 映射：原[]；建议[18, 22, 27, 30]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：搜索/分页/归档/删除、多任务会话已有实现；198补齐完整任务目录、准确返回原会话与范围恢复；205持久失败义务跨输入及后续回合保留。
- 当前remaining：原全部输入类型、删除与长期记忆组合、安装版/浏览器与规模矩阵仍开放；不是会话或记忆功能缺失。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01；不关闭full验收。
- 责任人：产品负责人确认扩展建议；QA/数据生命周期负责人；外部[B05, B06, B09, B10]；决策[]。
- 收口标准：补REQ到组映射后，以同一最终版本覆盖切换/删除不隐式取消任务或抹去长期记忆的组合证据。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：云端同会话独立多任务主流程已实现并做受影响的定向检查；原全部多任务输入种类、删除与长期记忆组合、安装版/浏览器矩阵及生产规模完整验收仍开放。原生Desktop继续单线程单轮所有权，通过独立本机会话/团队并行，不将共享云端renderer当作原生页面。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6966–6990](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6966-L6990>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:183](<../../../../docs/requirements/01-srs.md#L183>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [web/src/persistent-work.tsx:572–606](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/persistent-work.tsx#L572-L606>) — 会话搜索/归档/分页
  - [web/src/persistent-work.tsx:1184–1226](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/persistent-work.tsx#L1184-L1226>) — 明确删除范围与私有/项目/品牌记忆域
  - [main/docs/changes/198-task-directory-and-context.md:3–5](<../../../../docs/changes/198-task-directory-and-context.md#L3-L5>) — 任务目录与原会话返回已交付

<a id="req-062"></a>

### REQ-062 专业模板

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：专业 Agent 模板：默认助手可直接使用，专业模板展示职责、示例、技能和依赖；可使用、复制及受控自建，配置版本变化不改写历史运行。
- 映射：原[]；建议[08, 20, 30]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：默认助手、真实角色模板、交付格式/示例/依赖提示、固定版本实例化及受控复制已有；203补专业角色统一附件输入。
- 当前remaining：企业自定义模板发布/升级的完整组合、全专业输入引导与跨端专业签收；代码功能存在不等于专业资格已通过。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：产品负责人确认扩展建议；模板管理员/专业验收人；外部[B05, B06, B09]；决策[]。
- 收口标准：按模板版本、Skill/模型绑定与实际交付完成跨端接受记录，保留配置可用与专业合格的区分。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：全专业输入引导、企业定制模板发布/升级及完整跨端验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6992–7016](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6992-L7016>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:184](<../../../../docs/requirements/01-srs.md#L184>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [web/src/work-role-guide.tsx:7–20](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/work-role-guide.tsx#L7-L20>) — 按真实模板展示可选示例、交付和依赖，不自动启动
  - [backend/src/agent-templates.ts:295–308](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/agent-templates.ts#L295-L308>) — 资格证据与依赖available分开返回
  - [main/docs/changes/203-specialist-intake.md:5–10](<../../../../docs/changes/203-specialist-intake.md#L5-L10>) — 专业角色附件和草稿增量

<a id="req-063"></a>

### REQ-063 云文件工作区

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：云文件工作区：区分会话附件、工作文件、项目资料和产物，支持文件树、搜索、预览、引用及持久保存；项目隔离、移动或删除后的引用与权限准确，不要求独占云电脑。
- 映射：原[]；建议[07, 22, 23, 30]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：文件树、搜索、版本/移动/引用持久底座；195统一固定版本输入与Office/PDF预览，196任务内文件/版本/预览/下载，不依赖专属云电脑。
- 当前remaining：其他格式、服务器平台、完整专业工作流、撤权/移动/删除与生产矩阵；不再沿用194“Linux Office未提供”作为当前缺失。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-03；不关闭full验收。
- 责任人：产品负责人确认扩展建议；文档预览/QA负责人；外部[B05, B06, B09]；决策[DEC-03]。
- 收口标准：按当前支持格式验收引用生命周期；对于未承诺格式明确边界，补当前REQ映射。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：保留原remaining和完整验收范围；其他文件格式、服务器平台、完整专业工作流及生产验收继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7018–7042](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7018-L7042>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:185](<../../../../docs/requirements/01-srs.md#L185>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [web/src/cloud-files.tsx:17–45](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/cloud-files.tsx#L17-L45>) — 文件工作区接入版本、续传、素材引用和文档预览
  - [web/src/task-workbench.tsx:44–67](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/task-workbench.tsx#L44-L67>) — 当前任务固定版本文件、预览和编辑
  - [main/docs/changes/195-integrated-workspaces.md:3–5](<../../../../docs/changes/195-integrated-workspaces.md#L3-L5>) — 统一输入与Linux Office已交付

<a id="req-064"></a>

### REQ-064 Skill 生命周期

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：技能生命周期：技能具有来源、版本、输入输出与依赖；支持安装、启停、绑定和卸载，有效能力受项目、角色、资源授权及实测状态共同约束；安全撤销对旧会话后续调用同样生效。
- 映射：原[]；建议[08, 20, 29]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：项目安装、启停/卸载/安全撤销、精确版本及任务绑定存在；安装需项目manage和verified版本；普通禁用与安全撤销语义分离。
- 当前remaining：原自定义包审核/组织发布及全部动态资源/角色/项目权限交集仍需范围确认和验收；通用外部生态导入属于单列比较选择项，不能混同既有Skill生命周期未实现。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DOC-01, DOC-02, DEC-06；不关闭full验收。
- 责任人：产品负责人确认扩展建议；Skill管理员/权限QA；外部[B05, B09, B12]；决策[DEC-06]。
- 收口标准：先决定自定义包/发布范围，再验收旧会话后续调用安全撤销和权限交集；未独立反证前不认定缺代码。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：自定义包审核/组织发布和所有动态资源/角色/项目权限交集。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7044–7068](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7044-L7068>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:186](<../../../../docs/requirements/01-srs.md#L186>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [backend/src/skill-lifecycle.ts:353–390](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/skill-lifecycle.ts#L353-L390>) — 实际授权、幂等、verified版本安装处理
  - [backend/src/skill-lifecycle.ts:440–527](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/skill-lifecycle.ts#L440-L527>) — 启停/卸载/安全撤销状态与版本守卫
  - [web/src/skills.tsx:18–39](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/skills.tsx#L18-L39>) — 项目Skill目录与安装状态UI

<a id="req-065"></a>

### REQ-065 共享项目配置

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：共享项目配置：项目发布共享说明、资料、Agent/技能版本及连接范围；新工作可查看继承摘要，运行固定配置版本；个人偏好不得扩大企业权限或泄露私有资源。
- 映射：原[]；建议[20, 22, 30]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：版本化项目说明、资料、默认Agent/Skill、品牌、连接和预算摘要；使用时仍检查真实资源权限，不把凭据/私有会话/文件正文放入发布配置。
- 当前remaining：全个人偏好交集、长会话/大目录、所有并发/撤权组合，均为完整验收敞口。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：产品负责人确认扩展建议；项目管理员/权限QA；外部[B05, B06, B09]；决策[]。
- 收口标准：固定配置版本并验证新任务继承、旧任务不漂移、个人偏好不扩权，完成并发/撤权证据。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：全个人偏好交集、长会话、大目录及所有并发/撤权组合。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7070–7094](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7070-L7094>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:187](<../../../../docs/requirements/01-srs.md#L187>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [backend/src/project-configuration.ts:14–28](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/project-configuration.ts#L14-L28>) — 发布配置字段及严格输入
  - [backend/src/project-configuration.ts:39–78](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/project-configuration.ts#L39-L78>) — 只共享元数据，精确Agent/Skill/共享文件验证
  - [web/src/new-work-task.tsx:115–124](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/new-work-task.tsx#L115-L124>) — 新工作展示共享配置摘要及更多设置

<a id="req-066"></a>

### REQ-066 专业团队协作

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：专业团队协作：持久 Agent Group 包含协调者与专业成员，支持分工、依赖、受控并行、成员进展及统一交付；失败/费用可归属，禁止无界扩组或递归派单；与临时子任务区分。
- 映射：原[]；建议[08, 18, 19, 20, 27]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：持久云团队、DAG/分工/预算与历史；Desktop本机持久团队、成员本机Codex并行、协调汇总/停止和统一ZIP已有历史证据与当前执行实现。
- 当前remaining：全角色、全部失败/重试、跨环境恢复及综合质量矩阵；不得用completion_not_proven改写为absent。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01；不关闭full验收。
- 责任人：产品负责人确认扩展建议；团队/本机QA和专业签收人；外部[B05, B08, B09, B10]；决策[]。
- 收口标准：以原全范围验证成员依赖、失败费用归属、撤权/停止及恢复，记录统一成果版本。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：阶段139已补齐Desktop本机持久团队、角色分工、受控并行、实际依赖结果、本机协调汇总、整组停止／撤权和统一成果ZIP；受控模型内容下完成实际本机Codex及文件链路。全角色、全部失败重试、跨环境完整恢复及综合质量仍按原完整范围验收。此条保留未确认扩展建议的来源身份。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7096–7120](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7096-L7120>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:188](<../../../../docs/requirements/01-srs.md#L188>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [backend/src/native-agent-groups.ts:49–88](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/native-agent-groups.ts#L49-L88>) — 原生团队身份/设备绑定、成员任务和原生执行记录
  - [desktop/src/local-agent.ts:2241–2264](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/local-agent.ts#L2241-L2264>) — 本机团队启动/持久中断状态和实际成员执行
  - [web/src/agent-groups.tsx:24–55](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/agent-groups.tsx#L24-L55>) — 持久团队成员、依赖步骤和运行预算数据结构

<a id="req-067"></a>

### REQ-067 计划/咨询/执行模式

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：工作模式：默认执行，可选择先计划或仅咨询；计划可修改且按版本与输入摘要确认，旧确认不能执行新范围；咨询禁止写入和媒体生成，模式不绕过资源权限。
- 映射：原[]；建议[18, 19, 30]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：咨询/计划/执行模式、执行预算提示与原计划版本/输入摘要确认已有；手动保存不运行模型/增费和新工作付费提交语义已进一步明确。
- 当前remaining：全计划版本变化、关键输入变更、工具拒绝/恢复分支的矩阵；目前只读未验证所有工具路径，不标confirmed偏差。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01；不关闭full验收。
- 责任人：产品负责人确认扩展建议；模式/权限QA；外部[B05, B06, B08, B09]；决策[]。
- 收口标准：按版本和input_hash确认，验证旧确认不能执行新范围、咨询禁止副作用及恢复不扩权。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：全计划版本变化、关键输入变更、工具拒绝和恢复分支验证。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7122–7146](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7122-L7146>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:189](<../../../../docs/requirements/01-srs.md#L189>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [web/src/persistent-work.tsx:1543–1589](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/persistent-work.tsx#L1543-L1589>) — 计划确认绑定任务版本、计划版本、input_hash和预算
  - [web/src/new-work-task.tsx:141–157](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/new-work-task.tsx#L141-L157>) — 模式、等待资料和预算预留语义
  - [main/docs/development/196-task-review-and-native-context.md:25–31](<../../../../docs/development/196-task-review-and-native-context.md#L25-L31>) — 人工文字编辑不运行模型、不加模型费用

<a id="req-068"></a>

### REQ-068 成果继续修改

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：成果继续工作：产物支持类型适配预览、选区/版本引用、修改摘要、审阅和存入项目；新任务承接既有成果，冲突不静默覆盖，共享不自动暴露完整私有会话与凭证。
- 映射：原[]；建议[09, 10, 30]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：固定成果/选区引用修订已存在；196手工UTF-8版本/差异，199画布拖拽与草稿恢复，200多页面/尺寸/共享素材，201视频时间线/转场/字幕/原工程接续均已交付。
- 当前remaining：全部专业输入、所有承诺格式、实际Office编辑器、跨机器一致性与全质量验收仍开放；不能把已有画布/视频编辑再列从零开发。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-01；不关闭full验收。
- 责任人：产品负责人确认扩展建议；设计/视频/Office专业签收人；外部[B05, B06]；决策[DEC-01]。
- 收口标准：以当前支持格式和明确原工程证明修订、冲突、版本/共享权限、跨机器一致性和实际编辑器结果。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：普通画布、影片、矢量及演示文稿已有相应工程恢复子流程证据；本轮增加矢量／演示稿实际手动编辑、PPTX/PNG/PDF/SVG、页面／备注／图表／图片／固定字型与重新导出。全部专业输入、所有格式、实际Office编辑器、跨机器一致性及原完整验收条件继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7148–7172](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7148-L7172>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:190](<../../../../docs/requirements/01-srs.md#L190>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [web/src/delivery-revision.tsx:12–38](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/delivery-revision.tsx#L12-L38>) — 原成果修订入口和固定目标/本机执行分流
  - [main/docs/changes/199-direct-design-editing.md:5–7](<../../../../docs/changes/199-direct-design-editing.md#L5-L7>) — 直接画布和草稿恢复实际交付
  - [main/docs/changes/201-motion-production.md:3–5](<../../../../docs/changes/201-motion-production.md#L3-L5>) — 模板视频完整工程接续增量

<a id="req-069"></a>

### REQ-069 按需依赖引导

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：按需依赖引导：仅在实际需要时展示资料、账户或能力缺口，说明用途和范围；补齐后在原会话/任务检查点续做，重复回调不新建重复任务，不丢已完成结果。
- 映射：原[]；建议[17, 18, 24, 30]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：文件/连接检查点及原任务补齐已有；203角色附件输入/依赖状态，204-205明确修正与未知结果反馈保留原成果/预算。
- 当前remaining：自动发现、全部付费步骤、设备离线/能力缺失到原任务恢复完整组合；并非没有依赖引导。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01, DEC-05；不关闭full验收。
- 责任人：产品负责人确认扩展建议；依赖/设备/计费QA；外部[B05, B06, B07, B09, B11]；决策[DEC-05]。
- 收口标准：按实际依赖触发点验证说明用途、范围和责任人，补齐后沿同一任务续跑、不重复付费或丢成果。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：自动发现、全部付费步骤、设备离线/能力缺失到原任务恢复。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7174–7198](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7174-L7198>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:191](<../../../../docs/requirements/01-srs.md#L191>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [web/src/task-dependencies.tsx:19–36](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/task-dependencies.tsx#L19-L36>) — needs_input读取原任务依赖及本机交接
  - [web/src/task-dependencies.tsx:45–89](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/task-dependencies.tsx#L45-L89>) — 原任务/会话继续和已记录费用提示
  - [main/docs/development/205-call-scoped-tool-outcomes.md:5–13](<../../../../docs/development/205-call-scoped-tool-outcomes.md#L5-L13>) — 逐次失败修正与真实状态持久化

<a id="req-070"></a>

### REQ-070 业务方案包

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：业务解决方案复用：将获验方法、Agent 模板、技能版本、资料要求和连接需求组合为可预览、试运行、发布及复制的方案包；复制不复制密钥或绕过目标项目权限。
- 映射：原[]；建议[08, 13, 20, 29]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：方案版本、预览、试运行、逐交付接受、发布、复制和本机试运行已有；当前真实UI明确每项交付接受及通过后发布。
- 当前remaining：业务方案版本、预览、试运行、逐交付接受、发布、复制及权限验证仍须按原方案规格完成全矩阵验收：固定方法/Agent/Skill/模型及资源版本，核对预览摘要变化与依赖撤销；云端与本机试运行的预算、费用、失败恢复和真实产物；仅发布已逐项接受的同一方案版本；复制不复制密钥、连接账户、源文件、私有记忆、会话或试运行结果，不绕过目标项目权限。此为REQ-061–072中的未确认扩展建议，须先确认纳入范围；不将画布/Office格式段作为本项缺口。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DOC-01, DOC-02, DEC-06；不关闭full验收。
- 责任人：产品负责人确认扩展建议；台账负责人及方案专业签收人；外部[B04, B05, B09, B12]；决策[DEC-06]。
- 收口标准：先改正追溯remaining错配并关联现有方案代码/历史证据；再按真实方案包验证版本、试运行、发布、复制不复制密钥/扩权。
- 最新updates：205原增量见原记录，206：DOC-02仅纠正本视图remaining，Office原文保存在historical；范围仍未确认。
- 历史原文：普通画布、影片、矢量及演示文稿已有相应工程恢复子流程证据；本轮增加矢量／演示稿实际手动编辑、PPTX/PNG/PDF/SVG、页面／备注／图表／图片／固定字型与重新导出。全部专业输入、所有格式、实际Office编辑器、跨机器一致性及原完整验收条件继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7200–7224](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7200-L7224>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:192](<../../../../docs/requirements/01-srs.md#L192>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [backend/src/solution-service.ts:31–55](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L31-L55>) — 方案精确模板版本冻结
  - [web/src/solutions.tsx:1380–1448](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/solutions.tsx#L1380-L1448>) — 逐实际交付接受和已验收方法发布
  - [backend/src/solution-service.ts:31–78](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L31-L78>) — 方案精确模板及Skill版本冻结
  - [backend/src/solution-service.ts:86–110](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L86-L110>) — 方案租户/项目读写权限守卫
  - [backend/src/solution-service.ts:424–443](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L424-L443>) — 预览摘要、复制排除私有资料/凭证及人工验收语义
  - [backend/src/solution-service.ts:489–522](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L489-L522>) — 付费试运行前依赖就绪与预览摘要一致
  - [backend/src/solution-service.ts:811–887](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L811-L887>) — 发布仅接受同版本、同产物摘要及现行依赖

<a id="req-071"></a>

### REQ-071 对话创建计划

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：对话创建云端计划：用户通过自然语言或已有成果保存重复工作，确认 Agent/团队、输入、输出、时区、预算及授权后激活；每次运行独立可查，暂停未来触发与取消当前工作分别处理。
- 映射：原[]；建议[13, 18, 19, 20]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：私人对话/成果到云端计划、用户确认、时区/预算/授权、独立运行、暂停/恢复控制已有；源码对来源会话、项目、私人归属和预算变化检查。
- 当前remaining：所有自然表达/依赖快照、时区/错过执行、未来暂停与当前取消矩阵。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01；不关闭full验收。
- 责任人：产品负责人确认扩展建议；调度/财务QA；外部[B04, B08, B09]；决策[]。
- 收口标准：验证自然语言/已有流程到明确激活、各次独立可查、时区/DST/错过、暂停未来与取消在途分离且未知费用先核对。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：所有表达/依赖快照、时区/错过执行，以及未来暂停和在途取消完整矩阵。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7226–7250](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7226-L7250>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:193](<../../../../docs/requirements/01-srs.md#L193>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [web/src/cloud-schedules.tsx:502–532](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/cloud-schedules.tsx#L502-L532>) — 已有运行保存为云计划且独立确认
  - [backend/src/cloud-schedules.ts:156–194](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/cloud-schedules.ts#L156-L194>) — 预算/来源会话和私人项目授权约束
  - [web/src/cloud-schedules.tsx:760–831](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/cloud-schedules.tsx#L760-L831>) — 未来触发与当前工作/费用的分开提示及版本守卫

<a id="req-072"></a>

### REQ-072 首项工作和通知

- 身份：origin=expanded_design_suggestion；optional=false；mandatory=false；confirmed_scope=false；unconfirmed_design_suggestion。
- 原规格：首项工作与通知：无需完整品牌/连接配置即可提交有资料支持的首项云端工作；示例只预填，必要信息渐进收集；运行、完成、失败与待处理通知可直达对应会话任务，不自动外发消息。
- 映射：原[]；建议[17, 18, 28, 30]；suggested_not_scope_confirmation。
- 当前：建议范围待确认；已实现部分与完整验收分列
- 已有实现/记载：首单无需完整配置、示例预填/按需补资料和站内定位已有；195输入、196角色说明、198通知范围守卫、203新工作统一附件/持久原请求进一步覆盖。
- 当前remaining：全部业务的无完整配置首单、所有首次使用/通知/原会话恢复矩阵；仍需目标用户首成果观察，不等于页面没实现。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DEV-01；不关闭full验收。
- 责任人：产品负责人确认扩展建议；目标marketing用户/产品研究与QA；外部[B05, B06, B07, B09]；决策[]。
- 收口标准：在最终版本观察访问到有效成果、补资料/改稿/失败/通知返回，记录耗时、完成率、误操作与返工。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：阶段136原首项工作可在实际对话或任务详情补充尺寸／受众，建议不默认提交，回答后原任务继续；不据此覆盖全部首次使用和通知场景。无图形化配置的全部业务首单、完整通知及原会话恢复场景仍待验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7252–7276](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7252-L7276>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:194](<../../../../docs/requirements/01-srs.md#L194>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [web/src/new-work-task.tsx:118–157](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/new-work-task.tsx#L118-L157>) — 统一输入、默认助手、更多设置和预算确认
  - [web/src/work-role-guide.tsx:15–19](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/work-role-guide.tsx#L15-L19>) — 示例仅明确预填与不启动/收费提示
  - [web/src/notifications.tsx:79–96](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/notifications.tsx#L79-L96>) — 通知范围生存期与原任务导航

<a id="req-073"></a>

### REQ-073 至少十二个角色

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：预设角色目录：至少 12 个不同且可直接选用的专业角色，同时覆盖软件开发和设计并包含「设计师」；名称、职责、样例和交付清晰，未验证、禁用及重复改名条目不计入可用数量。
- 映射：原[08]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：19角色/50Skills与累计12/12代表样例不等于至少12角色专业合格
- 当前remaining：至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。<br>19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：客户专业签收人＋产品/角色负责人；外部[B05]；决策[]。
- 收口标准：至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。；验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段138所有既有交付格式可按完整成果提出修改并保持来源；文字／图片／视频位置通过统一输入约束。十八候选角色的完整专业输出／修改／异常矩阵继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7278–7352](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7278-L7352>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:195](<../../../../docs/requirements/01-srs.md#L195>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-074"></a>

### REQ-074 角色 Skill 组合

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：可执行技能组合：每个角色绑定精确版本的必需/可选 Skill、工具、输入输出、流程及验收；发布验证包、依赖和运行约束，不能仅靠角色提示词或换名称构成专业模块。
- 映射：原[08]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：19角色/50Skills与累计12/12代表样例不等于至少12角色专业合格
- 当前remaining：至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。<br>19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：客户专业签收人＋产品/角色负责人；外部[B05]；决策[]。
- 收口标准：至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。；验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段136问题绑定和业务上下文可沿用原角色／Skill配置继续任务，问题不改变技能或工具权限；原生定向用例不替代各角色的完整流程资格。各角色技能完整流程、真实文件和异常验收继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7354–7428](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7354-L7428>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:196](<../../../../docs/requirements/01-srs.md#L196>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-075"></a>

### REQ-075 Codex 实际加载 Skill

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：Codex 技能执行：所有角色由 Codex 发现并在相应步骤加载绑定 Skill，固定内核/技能版本及摘要，记录实际加载/工具调用；客户无需逐包配置，缺失必需技能阻止该步骤，模板定制及恢复不得切换其他内核。
- 映射：原[08]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：19角色/50Skills与累计12/12代表样例不等于至少12角色专业合格
- 当前remaining：至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。<br>19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：客户专业签收人＋产品/角色负责人；外部[B05]；决策[]。
- 收口标准：至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。；验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段139固定Codex／Skill执行实际本机成员、前序文件审阅及协调员，保留各自线程与输出。全角色／计划、所有恢复分支、未知费用及跨节点完整覆盖仍开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7430–7504](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7430-L7504>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:197](<../../../../docs/requirements/01-srs.md#L197>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-076"></a>

### REQ-076 选择与创建角色

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：角色选择与创建：首页、Agent 页面、能力中心共用分类/搜索目录，展示能力、示例、产物及缺口；使用已发布版本时实例化并绑定允许依赖，缺资料在原会话补齐，重复操作不重复创建。
- 映射：原[08]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：19角色/50Skills与累计12/12代表样例不等于至少12角色专业合格
- 当前remaining：至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。<br>19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：客户专业签收人＋产品/角色负责人；外部[B05]；决策[]。
- 收口标准：至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。；验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段136问题工具对执行角色提供严格业务问题结构，问题不授予资源、工具、预算或本机权限；旧二十项任务定义与主OpenAPI保持原字节，新增版本化补充结构。全部预设角色的完整业务交付和技能质量仍待验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7506–7580](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7506-L7580>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:198](<../../../../docs/requirements/01-srs.md#L198>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-077"></a>

### REQ-077 设计师和 Image 2

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：设计师与 Image 2：预置 Codex、设计 Skill 和独立 Image 2 图片能力，经内部服务器真实生成/编辑并分层排版，交付图片及可恢复工程；内部 alias/协议实测，不静默替换用户指定模型或返回提示词充当出图。
- 映射：原[09]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：画布/六模板/版本/源工程已有；完整客户brief、品牌与修改质量待签收
- 当前remaining：按真实客户brief完成成套设计、品牌一致性、至少一次真实修改及可恢复源工程的客户签收。<br>明确‘全部生产格式/全部专业输入’的承诺清单后进行跨机器恢复、字体、Office编辑器与导出质量验收；不能从宽泛remaining倒推出某一格式必然缺实现。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-01；不关闭full验收。
- 责任人：设计业务负责人＋客户；外部[B05]；决策[DEC-01]。
- 收口标准：真实configured_services任务绑定固定角色/Skills/runtime及不可变交付hash；客户接受成套文件与修改，工程在约定目标机器可恢复重导出，按角色验收记录签收。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：普通画布、影片、矢量及演示文稿已有相应工程恢复子流程证据；本轮增加矢量／演示稿实际手动编辑、PPTX/PNG/PDF/SVG、页面／备注／图表／图片／固定字型与重新导出。全部专业输入、所有格式、实际Office编辑器、跨机器一致性及原完整验收条件继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7582–7656](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7582-L7656>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:199](<../../../../docs/requirements/01-srs.md#L199>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-078"></a>

### REQ-078 角色交付约定

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：角色工作与交付约定：逐角色明确输入、步骤、工具、实际文件、编辑范围、继续修改及异常；Web、扩展、Desktop 复用同一模板版本和业务约定，本地依赖按端能力准确显示。
- 映射：原[08, 09, 28]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：19角色/50Skills与累计12/12代表样例不等于至少12角色专业合格；画布/六模板/版本/源工程已有；完整客户brief、品牌与修改质量待签收；技术成果与业务评价机制已有；三类各10任务、人工基线/返工/成本/复用与同题盲评待完成
- 当前remaining：至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。<br>19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。；按真实客户brief完成成套设计、品牌一致性、至少一次真实修改及可恢复源工程的客户签收。<br>明确‘全部生产格式/全部专业输入’的承诺清单后进行跨机器恢复、字体、Office编辑器与导出质量验收；不能从宽泛remaining倒推出某一格式必然缺实现。；由真实客户/现有marketing团队选开发、设计、分析各10个代表任务（固定brief/原文件/权限/预算/服务/版本）建立人工基线、盲评及返工、耗时、完整费用和持续复用记录。<br>至少12个角色需按原专业范围完成真实任务、修改、依赖异常/越权、实际产物和版本/费用签收；目录/样例数不自动合格。<br>同题WorkBuddy比较要有可比输入/能力/费用边界和盲评裁定；若需调整目标由产品明确裁定，不能用功能样例替代或宣称优于竞品。<br>代码与指标管道存在；目前缺客户评价与专业签收证据，不应写成业务评价模块absent或新开发bug。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；DEC-01；不关闭full验收。
- 责任人：客户专业签收人＋产品/角色负责人；设计业务负责人＋客户；产品研究＋真实marketing客户；外部[B05]；决策[DEC-01]。
- 收口标准：至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。；验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。；真实configured_services任务绑定固定角色/Skills/runtime及不可变交付hash；客户接受成套文件与修改，工程在约定目标机器可恢复重导出，按角色验收记录签收。；原目标的真实任务样本、人工基线、独立盲审、返工/耗时/费用/复用全链证据与角色资格签收齐全；技术成功/业务接受分母分开，未知费用不得当0；WorkBuddy同题结论可复核或有明确产品范围变更。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：普通画布、影片、矢量及演示文稿已有相应工程恢复子流程证据；本轮增加矢量／演示稿实际手动编辑、PPTX/PNG/PDF/SVG、页面／备注／图表／图片／固定字型与重新导出。全部专业输入、所有格式、实际Office编辑器、跨机器一致性及原完整验收条件继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7658–7814](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7658-L7814>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:200](<../../../../docs/requirements/01-srs.md#L200>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-079"></a>

### REQ-079 模板版本与定制

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：模板版本与企业定制：职责、品牌、交付规格和获准技能可受控复制/覆盖，新版可比较并显式采用；原任务固定旧版，角色不复制凭证/私有内容或扩大权限，安全撤销即时约束后续调用。
- 映射：原[]；建议[08, 20, 29]；suggested_not_scope_confirmation。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：固定旧版、显式比较升级、品牌/Skill/模型费率绑定和受控复制已有；复制排除私有内容/授权并明确确认，历史任务版本保持。
- 当前remaining：全部企业模板覆盖/升级组合、真实模型执行和安装版Desktop完整矩阵；不能将旧验收open当作版本化没实现。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：verified_engineering_and_documentation_only；DOC-01, DOC-02, DEC-06；不关闭full验收。
- 责任人：模板管理员与QA/专业签收人；台账负责人；外部[B05, B09, B12]；决策[DEC-06]。
- 收口标准：把已确认REQ079接入08/20/29等组；按原模板覆盖、显式升级、安全撤销及安装版实机矩阵闭合。
- 最新updates：205原增量见原记录，206：新视图建议映射不改变origin/optional/mandatory或历史验收。
- 历史原文：固定配置复制及现行来源/会话守卫已完成7项后端与5组真实Web旅程；全部企业模板覆盖项、升级组合、真实模型执行及安装版Desktop的完整矩阵仍待验收。更换品牌/新版方法走既有比较采用，不在复制时暗中升级。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7816–7840](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7816-L7840>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:201](<../../../../docs/requirements/01-srs.md#L201>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [web/src/agent-copy-review.tsx:9–12](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/agent-copy-review.tsx#L9-L12>) — 预览绑定原模板/模型/费率/品牌/Skill
  - [web/src/agent-copy-review.tsx:32–54](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/agent-copy-review.tsx#L32-L54>) — 精确预览确认复制、排除私有内容和权限
  - [web/src/agent-adoption.tsx:19–44](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/agent-adoption.tsx#L19-L44>) — 显式源/目标版本比较数据结构

<a id="req-080"></a>

### REQ-080 角色发布资格

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：角色发布资格：每个可用角色须有完整任务、产物修改和依赖/越权异常的运行证据，包含内核/模板/Skill/模型版本、实际交付及费用；首个角色版至少 12 个合格角色并含开发、设计及指定设计师，设计记录不算运行通过。
- 映射：原[08, 28]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：19角色/50Skills与累计12/12代表样例不等于至少12角色专业合格；技术成果与业务评价机制已有；三类各10任务、人工基线/返工/成本/复用与同题盲评待完成
- 当前remaining：至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。<br>19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。；由真实客户/现有marketing团队选开发、设计、分析各10个代表任务（固定brief/原文件/权限/预算/服务/版本）建立人工基线、盲评及返工、耗时、完整费用和持续复用记录。<br>至少12个角色需按原专业范围完成真实任务、修改、依赖异常/越权、实际产物和版本/费用签收；目录/样例数不自动合格。<br>同题WorkBuddy比较要有可比输入/能力/费用边界和盲评裁定；若需调整目标由产品明确裁定，不能用功能样例替代或宣称优于竞品。<br>代码与指标管道存在；目前缺客户评价与专业签收证据，不应写成业务评价模块absent或新开发bug。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：客户专业签收人＋产品/角色负责人；产品研究＋真实marketing客户；外部[B05]；决策[]。
- 收口标准：至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。；验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。；原目标的真实任务样本、人工基线、独立盲审、返工/耗时/费用/复用全链证据与角色资格签收齐全；技术成功/业务接受分母分开，未知费用不得当0；WorkBuddy同题结论可复核或有明确产品范围变更。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：至少十二个角色的真实专业任务、修改、越权/依赖异常及费用证据。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7842–7957](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7842-L7957>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:202](<../../../../docs/requirements/01-srs.md#L202>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-081"></a>

### REQ-081 CopyPaste 品牌

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：CopyPaste 品牌一致性：最终产品对标 copypaste.hk，沿用核查后的品牌浅/深配色、真实 Logo、衬线展示标题与无衬线正文、胶囊按钮、圆角细边卡片和轻阴影；Web、扩展、Desktop 及管理页复用版本化 token/组件，客户作品使用客户品牌。
- 映射：原[30, 31]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：拖贴/@和七标签已实现，不再缺从零开发；全格式/三端恢复/成本语义仍需客户验证；品牌/双语主题/焦点/减弱动画已有；全页读屏/IME/缩放/对比/状态矩阵待验收
- 当前remaining：全部角色首单与成果修改、网页/终端/应用/本机依赖跨端语义，以及全部组件状态/键盘/读屏/缩放/对比/动画矩阵的用户验收。<br>与WorkBuddy按同一任务/素材/费用和成功标准做盲测，形成证据化交互差距；目前不能把‘全面对标开放’直接当具名代码缺陷。<br>维护current/status为194基线的展示解释或派生当前状态，避免历史文本在缺口表误导为最新。；全关键页×状态×双语×主题×375/768/1024/1440×100/200%浏览器/OS缩放×键盘/真实读屏/对比/reduced-motion。<br>标清真实与受控证据；源码含ARIA不等于辅助技术验收。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：工作区负责人＋产品研究/QA；无障碍/视觉/客户端QA；外部[B05, B06]；决策[]。
- 收口标准：各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。；关键路径键盘/焦点/读屏/对比合格，缩放长内容不遮关键操作；每范围具实机或明示受控证据，隐藏滚动条不损访问。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全端组件单源、所有新增页面与官网品牌一致性核查。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:7959–8085](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L7959-L8085>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:203](<../../../../docs/requirements/01-srs.md#L203>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/renderer/src/ui.tsx:209–230](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/ui.tsx#L209-L230>) — Modal焦点/ARIA

<a id="req-082"></a>

### REQ-082 品牌设计验收

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：品牌设计验收：保存官网 CSS/截图与颜色来源，覆盖两主题、关键组件/状态、繁中英文、375/768/1024/1440px、缩放及键盘/对比检查；官网装饰边框按需要增强，主题切换不改变任务或客户交付，静态样板与产品验收分别记录。
- 映射：原[30, 31]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：拖贴/@和七标签已实现，不再缺从零开发；全格式/三端恢复/成本语义仍需客户验证；品牌/双语主题/焦点/减弱动画已有；全页读屏/IME/缩放/对比/状态矩阵待验收
- 当前remaining：全部角色首单与成果修改、网页/终端/应用/本机依赖跨端语义，以及全部组件状态/键盘/读屏/缩放/对比/动画矩阵的用户验收。<br>与WorkBuddy按同一任务/素材/费用和成功标准做盲测，形成证据化交互差距；目前不能把‘全面对标开放’直接当具名代码缺陷。<br>维护current/status为194基线的展示解释或派生当前状态，避免历史文本在缺口表误导为最新。；全关键页×状态×双语×主题×375/768/1024/1440×100/200%浏览器/OS缩放×键盘/真实读屏/对比/reduced-motion。<br>标清真实与受控证据；源码含ARIA不等于辅助技术验收。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：工作区负责人＋产品研究/QA；无障碍/视觉/客户端QA；外部[B05, B06]；决策[]。
- 收口标准：各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。；关键路径键盘/焦点/读屏/对比合格，缩放长内容不遮关键操作；每范围具实机或明示受控证据，隐藏滚动条不损访问。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：既有定向检查实际Desktop完整父子流程中，1000/1240/1440原生窗口均无边框、默认菜单、可见滚动条和横向溢出；全部组件状态、缩放、键盘、读屏、对比及动画设置继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8087–8213](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8087-L8213>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:204](<../../../../docs/requirements/01-srs.md#L204>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/renderer/src/ui.tsx:209–230](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/ui.tsx#L209-L230>) — Modal焦点/ARIA

<a id="req-083"></a>

### REQ-083 后台独立身份

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：后台独立身份：平台管理员与企业管理员分离，后台采用独立会话、MFA、CSRF 和权限版本；普通用户、设备令牌和企业 Owner 不可进入平台后台，撤销后旧会话与排队操作失效。
- 映射：原[20]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：RBAC/RLS/来源撤销已有；连接器/媒体/团队/导出/在途撤权负向矩阵待完整验证
- 当前remaining：连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合<br>角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验<br>真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：安全QA＋各领域维护者；外部[B09]；决策[]。
- 收口标准：每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验；在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：所有设备令牌、旧异步作业和撤销竞争的完整拒绝矩阵。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8215–8295](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8215-L8295>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:205](<../../../../docs/requirements/01-srs.md#L205>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-084"></a>

### REQ-084 完整用户列表

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：完整用户管理：按全局用户去重提供分页、筛选、搜索、详情和企业成员关系，含注册与登录、状态、费用、VIP、任务及内容入口；联系资料按字段授权展示，不把多企业成员算作多个用户。
- 映射：原[21]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；外部[B09]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：用户任务/内容入口已接通并做当前定向检查；注册/活跃区间、VIP类型/到期、消费范围等扩展组合筛选、全部企业关系/字段及授权与运营矩阵的完整验收仍开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8297–8371](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8297-L8371>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:206](<../../../../docs/requirements/01-srs.md#L206>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-085"></a>

### REQ-085 用户与企业控制

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：账号与企业控制：可按权限冻结或恢复用户、停用成员关系、限制企业和撤销会话，冻结范围及在途任务策略明确；恢复不自动恢复旧会话、已撤销授权或旧公开链接。
- 映射：原[21]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；外部[B09]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：統一所有權交接與歸檔恢復均已實現，不能再列為未實現。全部帳戶/成員狀態、在途任務策略、平台營運及完整跨端競爭矩陣仍需驗收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8373–8447](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8373-L8447>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:207](<../../../../docs/requirements/01-srs.md#L207>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-086"></a>

### REQ-086 用户消耗

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：用户消耗分析：按用户、付费主体、企业、项目、时间、能力、任务和来源钻取；分别显示确认扣费、预留、对账中及内部成本，去重归属且不将未知金额当作零。
- 映射：原[19]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：预留/费用/VIP已实现；三笔历史unknown不占槽，仍需供应商凭据对账和全组合验收
- 当前remaining：取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0<br>完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵<br>历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：财务＋供应商＋计费QA；外部[B08]；决策[]。
- 收口标准：三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改；财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全用户/付款方/企业/项目/时间/能力钻取与未知内部成本对照。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8449–8523](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8449-L8523>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:208](<../../../../docs/requirements/01-srs.md#L208>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-087"></a>

### REQ-087 人工费用管理

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：人工费用管理：管理员可在权限和限额内充值、赠送限时额度、调整信用上限、扣回误发额度及登记退款；金额采用正数最小单位和明确动作，幂等、账本及原始来源可回溯，不允许直接改余额。
- 映射：原[19]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：预留/费用/VIP已实现；三笔历史unknown不占槽，仍需供应商凭据对账和全组合验收
- 当前remaining：取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0<br>完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵<br>历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：财务＋供应商＋计费QA；外部[B08]；决策[]。
- 收口标准：三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改；财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：历史授信来源人工对账、全限额/来源/并发组合和运营验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8525–8599](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8525-L8599>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:209](<../../../../docs/requirements/01-srs.md#L209>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-088"></a>

### REQ-088 人工 VIP

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：VIP 人工开通：支持个人或企业主体开通、延期、换方案、撤销和到期，展示来源、精确生效时段、授予者及操作原因；重叠规则可预览，人工授予默认不自动续费或扣款。
- 映射：原[19]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：预留/费用/VIP已实现；三笔历史unknown不占槽，仍需供应商凭据对账和全组合验收
- 当前remaining：取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0<br>完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵<br>历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：财务＋供应商＋计费QA；外部[B08]；决策[]。
- 收口标准：三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改；财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：旧授予迁移、个人/企业重叠全状态和生产运营矩阵。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8601–8675](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8601-L8675>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:210](<../../../../docs/requirements/01-srs.md#L210>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-089"></a>

### REQ-089 方案与权益

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：方案与权益版本：方案明确功能、角色、席位、并发、存储及额度规则，已授予权益固定版本；VIP、余额、促销额度、信用上限和预算分别管理，修改目录不追溯改变历史交易。
- 映射：原[19]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：预留/费用/VIP已实现；三笔历史unknown不占槽，仍需供应商凭据对账和全组合验收
- 当前remaining：取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0<br>完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵<br>历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：财务＋供应商＋计费QA；外部[B08]；决策[]。
- 收口标准：三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改；财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段139团队各步受当前套餐、并行槽位、预算和余额约束，协调员先预留等待，取消未执行预留；完整媒体／团队／调度与用户及企业额度、存储运营组合继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8677–8751](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8677-L8751>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:211](<../../../../docs/requirements/01-srs.md#L211>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-090"></a>

### REQ-090 全量用户内容管理

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：全量用户内容管理：以受控资源目录覆盖会话消息、Agent、团队、资料、记忆、文件版本、产物、报告、工作流及连接元数据；授权管理员可直接查看和管理正文，原始产物修改创建新版本，永不暴露密钥。
- 映射：原[21]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；外部[B09]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：工作流完整定义及当前执行快照已补齐；完整用户内容治理仍需跨全部资源、正式规模及当前权限/撤回/删除矩阵验收。未保存的旧共享定义、执行状态历史不凭空重建。私有云计划/事件仍按原文仅元数据和暂停。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8753–8827](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8753-L8827>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:212](<../../../../docs/requirements/01-srs.md#L212>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-091"></a>

### REQ-091 内容生命周期控制

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：内容状态与生命周期：支持隔离、解除隔离、下架、恢复、撤销分享和申请删除，联动列表、检索、索引、模型读取及下载；恢复重新检查当前权限，删除保留进度与失败项，财务和审计记录不走通用删除。
- 映射：原[21]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；外部[B09]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：既有定向检查客服读取原始文件隔离、保留到期、版本擦除、任务隔离和审计期间来源撤回均拒绝保留正文，页面清空实际打开结果；全部导出/分享/索引/模型读取与备份恢复组合仍待完整验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8829–8903](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8829-L8903>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:213](<../../../../docs/requirements/01-srs.md#L213>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-092"></a>

### REQ-092 后台执行控制

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：执行控制：后台能查看和控制任务、工作流及 Routine，区分暂停未来触发、取消在途执行、失败重试和不确定外部操作；管理员身份、授权、预算及真实费用持续可追踪。
- 映射：原[21]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；外部[B09]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：真实MFA后台请求运行中安全暂停已通过；所有工作流/Routine及未知外部动作人工处置的完整运营矩阵仍待验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8905–8979](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8905-L8979>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:214](<../../../../docs/requirements/01-srs.md#L214>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-093"></a>

### REQ-093 用户端内容配置

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：用户端公开内容配置：角色目录、Skill、方案展示、公告、帮助、菜单和功能开关支持草稿、预览、发布及回滚；按主体与端灰度，发布不绕过能力资格、权限和 Codex 内核约束。
- 映射：原[21]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；外部[B09]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全主体/端/时间窗口组合、能力资格约束和真实运营验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:8981–9055](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L8981-L9055>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:215](<../../../../docs/requirements/01-srs.md#L215>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-094"></a>

### REQ-094 后台细粒度权限

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：后台细粒度权限：以注册动作、全局或企业或项目范围、字段、对象状态及额度限制决策；默认拒绝、显式拒绝优先，列表与单对象、导出、异步执行均检查，不以菜单隐藏或单一 is_admin 代替。
- 映射：原[20]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：RBAC/RLS/来源撤销已有；连接器/媒体/团队/导出/在途撤权负向矩阵待完整验证
- 当前remaining：连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合<br>角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验<br>真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：安全QA＋各领域维护者；外部[B09]；决策[]。
- 收口标准：每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验；在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：原始客服只读上下文及新增本人／企业授权回执查收已有跨身份、当前权限、并发与事务证据；全平台角色／动作／字段／导出／异步权限矩阵仍待完整验收，不再计入TC-095。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:9057–9137](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L9057-L9137>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:216](<../../../../docs/requirements/01-srs.md#L216>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-095"></a>

### REQ-095 客服受控协助

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：客服受控协助：支持只读用户视图和限时支持会话，始终保留真实管理员身份、目标范围及提示条；客服角色不因用户视图获得正文、费用、VIP 或登录凭证权限。
- 映射：原[32]；建议[]；original。
- 当前：原TC095十二条件有界接受保留；不是本次复验
- 已有实现/记载：REQ095十二条件有界接受保留；告警触达、值班升级、恢复SLA与长期探针待验收
- 当前remaining：原十二条件已接受，不重新列失败；运营告警/SLA归DL-32，全平台权限/无障碍各归自身范围。
- 原有界验收：accepted（original_TC-095_twelve_conditions；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：SRE＋支持运营；外部[B09, B12]；决策[]。
- 收口标准：关键业务故障确有告警触发/投递/接收/工单/责任人和恢复回执，含未知费用/副作用不盲重放；达到约定SLA观察期与恢复演练目标，支持读取保持限时只读与原身份审计；REQ095原十二条accepted保持；全平台REQ094/055及生产运营SLA分别验收、不重复扩大TC095
- 最新updates：205原增量见原记录，206：REQ-095原十二条件accepted维持；本轮未复验，组级开放不抵销。
- 历史原文：阶段134原始TC-095十二条逐条验收维持；既有定向检查后台业务源码未改且核对相同，四端旅程含原客服流程回归。全平台无障碍、权限矩阵和正式安装仍归各自需求。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:9139–9213](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L9139-L9213>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:217](<../../../../docs/requirements/01-srs.md#L217>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-096"></a>

### REQ-096 审计与独立审批

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：后台操作审计与风险：查询敏感字段、读正文、下载、修改费用、授予 VIP 和角色变更有不可由业务账号修改的审计；普通授权操作直接执行，高影响操作按版本化策略增加 MFA 或独立审批，不能自批或改审批参数。
- 映射：原[21]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；外部[B09]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：三类新增版本的独立管理员来源、实际SQL摘要、原子审计、角色不可伪造、回滚和记忆快照擦除通过；其他敏感路径及生产留存仍待完整验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:9215–9289](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L9215-L9289>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:218](<../../../../docs/requirements/01-srs.md#L218>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-097"></a>

### REQ-097 批量与导出

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：批量与导出：按冻结的对象 ID、版本及筛选快照异步处理，逐项鉴权、去重、展示部分成功与重试；导出按字段权限、有效期和下载时权限控制，避免敏感列越权及表格公式执行。
- 映射：原[21]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；外部[B09]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：所有资源/字段、过期下载、并发撤权及大规模生产负载完整验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:9291–9365](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L9291-L9365>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:219](<../../../../docs/requirements/01-srs.md#L219>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-098"></a>

### REQ-098 后台交互

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：后台交互与视觉：提供概览、用户、用量、财务、VIP、内容、执行、目录、权限、支持、审计及作业导航，沿用 CopyPaste 品牌；表格分页、筛选、列配置、清晰异常与可访问表单支持真实运营。
- 映射：原[21, 31]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收；品牌/双语主题/焦点/减弱动画已有；全页读屏/IME/缩放/对比/状态矩阵待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性；全关键页×状态×双语×主题×375/768/1024/1440×100/200%浏览器/OS缩放×键盘/真实读屏/对比/reduced-motion。<br>标清真实与受控证据；源码含ARIA不等于辅助技术验收。
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；无障碍/视觉/客户端QA；外部[B06, B09]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限；关键路径键盘/焦点/读屏/对比合格，缩放长内容不遮关键操作；每范围具实机或明示受控证据，隐藏滚动条不损访问。
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段135后台连接／未知结果文案、HTML401清除、迟到身份拒绝及列表恢复通过，表单错误／撤销提醒独立保留；其他全部运营页面及完整可用性仍待验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:9367–9488](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L9367-L9488>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:220](<../../../../docs/requirements/01-srs.md#L220>) — 原始需求与完成条件；来源身份另见SRS第113行
  - [desktop/renderer/src/ui.tsx:209–230](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/ui.tsx#L209-L230>) — Modal焦点/ARIA

<a id="req-099"></a>

### REQ-099 平台能力配置

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：受控平台配置：可管理能力开放、模型别名、价格、Skill 和版本策略，但固定 Codex 和内部 AI 路径；配置必须验证后发布，不能上传客户端供应商密钥、静默换模型或开放未合格角色。
- 映射：原[21]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：Admin创建删除/模型Key/批量/审批已实现；全字段/角色/并发/部分失败/规模待验收
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵<br>各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收<br>大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：Admin运营＋QA；外部[B09]；决策[]。
- 收口标准：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：所有模型/媒体/Skill 参数、失效、灰度和未合格能力拒绝组合。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:9490–9564](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L9490-L9564>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:221](<../../../../docs/requirements/01-srs.md#L221>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-100"></a>

### REQ-100 管理变化跨端生效

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：跨端管理生效：用户冻结、权限撤销、费用和权益变化通过版本及事件影响 Web、扩展、Desktop、队列和下载；缓存不是授权依据，离线重连先同步撤销，展示可追踪的站内通知。
- 映射：原[20]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：RBAC/RLS/来源撤销已有；连接器/媒体/团队/导出/在途撤权负向矩阵待完整验证
- 当前remaining：连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合<br>角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验<br>真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：安全QA＋各领域维护者；外部[B09]；决策[]。
- 收口标准：每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验；在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：全资金/内容/权限策略、批次、离线重连和生产留存验收。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:9566–9646](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L9566-L9646>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:222](<../../../../docs/requirements/01-srs.md#L222>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-101"></a>

### REQ-101 收退款和对账

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：收款退款与对账：人工确认充值须关联真实收款记录，赠送额度不伪装到账；退款关联原交易并限制累计可退额度，退款到账与余额退回分别记录，差异进入对账，所有财务纠错以补偿分录完成。
- 映射：原[19]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：预留/费用/VIP已实现；三笔历史unknown不占槽，仍需供应商凭据对账和全组合验收
- 当前remaining：取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0<br>完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵<br>历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：财务＋供应商＋计费QA；外部[B08]；决策[]。
- 收口标准：三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改；财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：历史授信对账、完整退款/差额/未知组合；支付机构自动回调作为后续扩展。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:9648–9722](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L9648-L9722>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:223](<../../../../docs/requirements/01-srs.md#L223>) — 原始需求与完成条件；来源身份另见SRS第113行

<a id="req-102"></a>

### REQ-102 权益真实执行

- 身份：origin=existing_requirement；optional=false；mandatory=true；confirmed_scope=true；confirmed_mandatory。
- 原规格：权益真实执行：服务端在新请求、任务启动及工具调用前计算有效方案与时间；最终能力取权益、资源权限、已验证能力、预算与本地授权交集，到期调度失效不延长 VIP，在途预留与扣费按冻结规则结算。
- 映射：原[19]；建议[]；original。
- 当前：已有实现/证据；原完整验收未全部闭合
- 已有实现/记载：预留/费用/VIP已实现；三笔历史unknown不占槽，仍需供应商凭据对账和全组合验收
- 当前remaining：取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0<br>完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵<br>历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
- 原有界验收：open（original_requirement；本轮未复跑，未撤销）；独立完整范围仍open。
- 206：documentation_implemented_pending_unified_verification；无新工程开发项；不关闭full验收。
- 责任人：财务＋供应商＋计费QA；外部[B08]；决策[]。
- 收口标准：三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改；财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验
- 最新updates：205原增量见原记录，206：叠加205原记录与206开发状态；工程开发状态不等同完整验收。
- 历史原文：阶段139增加固定图、原生族、角色、预算、目录及设备的真实执行校验，当前权限撤回阻断后续派工；全媒体／团队／计划／席位／存储／额度及并发矩阵继续开放。
- 证据范围：仓库源码/历史记录，非本轮运行通过；同组进一步源码见group_evidence_ids。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:9724–9798](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L9724-L9798>) — 205原需求身份、原文历史、映射及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:224](<../../../../docs/requirements/01-srs.md#L224>) — 原始需求与完成条件；来源身份另见SRS第113行

## 组级证据与保留的历史

### Group-01

**生成式视频** — 已有真实异步作业/媒体校验实现；201增量明确生成服务未配置，205仍保留真实视频接入及专业验收。194 video=false仅历史快照，不表示本次实时状态。

- 当前责任：公司能力负责人＋媒体QA；full验收open；外部[B01]。
- 历史status（原文）：未接通真实服务
- 历史current（原文）：已有异步作业、取消/对账、MP4 校验和交付代码；线上 video=false。
- 当前remaining：接通并发布公司真实视频能力，按实际承诺的参考素材、尺寸、时长等规格验收成片。；以原作业ID验证提交响应丢失、恢复、取消、未知费用对账及真实费用；专业画质/一致性签收。
- 收口：真实发布能力通过版本绑定，产物可解码、hash/版本可追溯、用量与费用明确。；原operation恢复/取消/未知结果不重投，按承诺规格的专业成片完成签收。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:6–35](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L6-L35>) — 205原组记录及逐轮updates（历史不改写）
  - [backend/src/capability-bindings.ts:311–351](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/capability-bindings.ts#L311-L351>) — 视频ready且已验证/发布版本才进入task能力。
  - [backend/src/video-jobs.ts:225–264](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/video-jobs.ts#L225-L264>) — 原operation/预算/dispatch授权；只读对账不授予重生成权限。
  - [backend/src/video-jobs.ts:283–309](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/video-jobs.ts#L283-L309>) — 校验真实媒体后保存固定MP4并标available。
  - [backend/tests/generated-video-jobs-188-v1.test.ts:76–100](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/generated-video-jobs-188-v1.test.ts#L76-L100>), [backend/tests/generated-video-jobs-188-v1.test.ts:121–149](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/generated-video-jobs-188-v1.test.ts#L121-L149>) — 受控provider断言真实MP4解码、一次计费、lost submit原lookup且仅一次POST；本次未运行。
  - [backend/src/tool-outcome-ledger.ts:95–116](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/tool-outcome-ledger.ts#L95-L116>) — 205真实交付与unknown不重放约束。
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:96–98](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L96-L98>) — 真实服务/参考素材/规格/专业质量原范围。

### Group-02

**配音与转写** — 公司音频协议、客户确认、WAV/转录/字幕资产及计费已实现；205保留真实语音/转写与粤语质量验收。speech/transcription=false为194历史值；非本次实时查询。另有text-only转录末端判定候选，尚未独立反证，不计confirmed缺陷。

- 当前责任：公司能力负责人＋音频/Runtime；full验收open；外部[B02]。
- 历史status（原文）：未接通真实服务
- 历史current（原文）：已有业务协议和处理代码；线上 speech/transcription 均 false。
- 当前remaining：配置并验证真实speech/transcription能力及实际voice/locales；粤语/语音品质、转写准确率与完整专业交付。；以已授权音源验证字幕修改、原响应保留、失败/取消/未知费用和真实客户确认。；独立核对合法timestamps:false与205强制双字幕完成条件的契约；未完成反证前不作为已确认新bug。
- 收口：真实WAV可解码；授权来源、原转录、修订及约定字幕/时间戳可追溯，粤语和准确率达到约定标准。；客户明确确认费用，unknown保持不重做且核账一次；text-only合法交付与完成判定契约一致。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:37–66](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L37-L66>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:106–108](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L106-L108>) — 粤语质量、转写准确率、授权音源及完整交付范围。
  - [backend/src/capability-bindings.ts:311–351](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/capability-bindings.ts#L311-L351>) — speech/transcription须ready且验证/发布版本。
  - [backend/src/audio-production.ts:205–274](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/audio-production.ts#L205-L274>) — 校验真实响应、公司费率、不可变资产及有cues时字幕保存。
  - [backend/tests/audio-production.test.ts:304–342](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/audio-production.test.ts#L304-L342>) — 受控WAV一次结算、固定转录/SRT/VTT、text-only不伪造时间戳断言；本次未运行。
  - [backend/src/tool-outcome-ledger.ts:95–116](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/tool-outcome-ledger.ts#L95-L116>) — 205 audio_produce强制真实文件和known usage；全转录要求双字幕的候选。

### Group-03

**Google Ads** — OAuth/PKCE、客户账户发现与范围、分页同步/不可变snapshot、撤权等已有实现；202加入数据集/私人报告复核与导出。205真实Google客户授权及生产口径仍未完整验收，不拿194未配置值充当实时状态。

- 当前责任：Google应用管理员＋客户＋连接器QA；full验收open；外部[B03]。
- 历史status（原文）：未接通真实服务
- 历史current（原文）：Google OAuth 与 Ads developer token 未配置；不能表示真实广告账户已可用。
- 当前remaining：正式Google OAuth应用/权限和developer token、真实客户授权。；真实账户范围/历史与分页增量/口径/费用数据对照，限流、撤权、过期及恢复验收；外部预算写入与只读报表须区分。
- 收口：正式授权账户可发现且仅选定项目可读，分页无重复/缺页且明确局限。；指标/币种/时区/归因及成本对照签收；撤权/限流/恢复无越权、无重复外部写入。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:68–98](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L68-L98>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:21–23](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L21-L23>), [main/docs/quality/integrated-round-205/requirements-inventory.json:126–128](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L126-L128>) — 正式应用权限与真实服务/限流/数据对照范围。
  - [backend/src/connector-provider.ts:127–196](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/connector-provider.ts#L127-L196>) — 凭证+developer token+version配置门及OAuth PKCE。
  - [backend/src/connector-provider.ts:630–691](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/connector-provider.ts#L630-L691>) — 官方Ads查询、客户币种时区校验和分页。
  - [backend/tests/connectors.test.ts:28–46](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/connectors.test.ts#L28-L46>), [backend/tests/connectors.test.ts:212–264](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/connectors.test.ts#L212-L264>) — 四provider受控HTTP分页snapshot测试明确simulated，不是生产授权证明。

### Group-04

**GA4 / Search Console** — GA4和GSC分别有官方发现/读取适配与权限/数据局限处理，不是只有协议；205继续开放正式property/site数据及完整对照。194 Google凭证未配置为历史基线。

- 当前责任：Google应用管理员＋站点客户；full验收open；外部[B03]。
- 历史status（原文）：未接通真实服务
- 历史current（原文）：Google 客户端凭证未配置；现有协议/夹具不等于真实网站数据接入。
- 当前remaining：实际Google应用授权、property/site绑定及真实范围/撤权。；GA4 reporting identity、时区、指标非加和与历史数据完整对照；GSC coverage、授权失效及报告一致性。
- 收口：正式范围授权与撤权有效，分页/历史读取与UI对账可追溯。；GA4 identity/时区/采样等限制准确；GSC真实coverage/匿名遗漏/完整报告口径获签收。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:100–130](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L100-L130>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:136–143](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L136-L143>) — GA4 identity/时区/非加和和GSC coverage/授权要求。
  - [backend/src/connector-provider.ts:764–853](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/connector-provider.ts#L764-L853>) — GA4实际runReport分页和语义局限。
  - [backend/src/connector-provider.ts:854–913](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/connector-provider.ts#L854-L913>) — GSC官方query和coverage限制。
  - [backend/tests/connectors.test.ts:28–46](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/connectors.test.ts#L28-L46>), [backend/tests/connectors.test.ts:212–264](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/connectors.test.ts#L212-L264>) — 四provider受控snapshot覆盖；不能代替客户数据。

### Group-05

**Meta Ads** — Meta OAuth、广告账户发现、insights分页和归因/缺值口径处理已有；205仍保留正式应用/账户接入及生产验收。194未配置不冒称实时。

- 当前责任：Meta应用管理员＋客户；full验收open；外部[B04]。
- 历史status（原文）：未接通真实服务
- 历史current（原文）：Meta 应用凭证未配置；广告分析入口不能替代真实账户授权。
- 当前remaining：正式Meta应用与ads_read权限、真实客户广告账户授权。；真实字段/归因/币种与官方数据对照，限流/过期/撤权和异常恢复；自然内容/私信/其他发布不自动纳入本组。
- 收口：正式账户scope准确、分页snapshot完整且来源明确，真实指标口径获签收。；过期/撤权/异常恢复不泄露跨范围数据；声明和实际数据局限一致。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:132–162](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L132-L162>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:21–23](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L21-L23>), [main/docs/quality/integrated-round-205/requirements-inventory.json:131–133](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L131-L133>) — 正式应用账户/字段口径范围，其他自然内容另开放。
  - [backend/src/connector-provider.ts:127–160](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/connector-provider.ts#L127-L160>) — Meta凭证与版本配置门。
  - [backend/src/connector-provider.ts:693–755](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/connector-provider.ts#L693-L755>) — 实际Insights、after分页、币种/归因/缺值语义。
  - [backend/tests/connectors.test.ts:28–46](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/connectors.test.ts#L28-L46>), [backend/tests/connectors.test.ts:212–264](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/connectors.test.ts#L212-L264>) — 含Meta的simulated HTTP分页/不可变snapshot断言。

### Group-06

**社交内容真实发布** — 独立Meta publication授权/目标、确认、发布回执和unknown只读对账已有实现；205完整真实发布验收仍开放。194 Meta publication未配置为历史值。

- 当前责任：Meta发布管理员＋客户；full验收open；外部[B04]。
- 历史status（原文）：未接通真实服务
- 历史current（原文）：Meta publication 应用凭证未配置。
- 当前remaining：正式publication app与所需权限/targets的真实客户授权。；真实预览/审批/发布/媒体拉取/回执闭环；unknown原回执对账、撤权与异常恢复。
- 收口：真实已授权目标的预览/审批/发布/可追溯回执和媒体权限完整。；重复确认/进程恢复不重复副作用，unknown仅原回执证明或明确风险处置；撤权可阻断。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:164–194](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L164-L194>) — 205原组记录及逐轮updates（历史不改写）
  - [backend/src/publication-provider.ts:7–45](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/publication-provider.ts#L7-L45>) — 独立发布scopes与HTTPS/凭证配置门。
  - [backend/src/publication-provider.ts:55–107](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/publication-provider.ts#L55-L107>) — 无重试；不确定写入归unknown。
  - [backend/tests/publications.test.ts:134–147](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/publications.test.ts#L134-L147>) — 受控provider要求确认且仅一次副作用；未运行。
  - [backend/tests/publications.test.ts:191–219](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/publications.test.ts#L191-L219>) — 断响应unknown不重复写、原IG容器只读对账及外来ID边界。

### Group-07

**Linux Office在线预览** — 195已上线原生Linux Word/Excel/PowerPoint与中文预览，196沿用；当前backend明确支持Linux转换。194 current的“Linux平台受限”是已被增量反证的旧结论，不列尚待开发Office。完整第三方格式/跨机保真验收仍开放。

- 当前责任：Office维护者＋格式QA；full验收open；外部[B05]。
- 历史status（原文）：实现有明确限制
- 历史current（原文）：源站 Linux 的 Office 原生渲染受平台限制；PDF 与原文件下载仍可用。
- 当前remaining：按承诺的Office格式与专业复杂样本核验字体、图表、分页、公式和跨机器一致性，不能从“全部格式未验收”推导缺代码。；产品明确支持矩阵/大小/加密宏/第三方保真边界，运维保持受支持native runtime与hash资格。
- 收口：承诺格式的Word/Excel/PPTX中文/字体/图表/分页及约定编辑器/跨机样本验收完成。；unsupported/setup_required/download_required提示与实际支持一致，运行时/临时文件回收可运维；第三方完全保真不默认承诺。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:196–227](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L196-L227>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/changes/195-integrated-workspaces.md:3–7](<../../../../docs/changes/195-integrated-workspaces.md#L3-L7>) — 195明确Linux原生Word/Excel/PPTX预览上线与MIME修复。
  - [backend/src/document-preview.ts:35–60](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/document-preview.ts#L35-L60>), [backend/src/document-preview.ts:98–123](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/document-preview.ts#L98-L123>) — Linux运行时资格、格式/大小门、真实native转换、原文件下载降级。
  - [backend/src/document-preview-host-linux.c:29–82](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/document-preview-host-linux.c#L29-L82>) — 原生非VM supervisor、Landlock及禁止Internet socket、Office无头转换。
  - [backend/tests/document-preview-renderer-146-v1.test.ts:16–39](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/document-preview-renderer-146-v1.test.ts#L16-L39>) — 真实PDF/Word分页和香港文字、原字节、不安全内容拒绝的测试源码。
  - [backend/tests/integrated-workspace-195-v5.test.ts:122–139](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/integrated-workspace-195-v5.test.ts#L122-L139>) — docx/xlsx/pptx上传固定hash并拒绝坏ZIP/docm。
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:61–63](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L61-L63>), [main/docs/quality/integrated-round-205/requirements-inventory.json:111–113](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L111-L113>) — 完整专业格式/Office编辑器/跨机一致性仍属验收边界。

### Group-08

**至少12个专业角色** — 19专家预设/50 Skill包的目录与加载实现存在；194 18可用+1可选云电脑/资格unverified非当前专业签收计数。203代表样例11/12→204累计12/12且205保留，仍不是19角色/50 Skills全专业签收。

- 当前责任：客户专业签收人＋产品/角色负责人；full验收open；外部[B05]。
- 历史status（原文）：专业验收未完成
- 历史current（原文）：19 个不同专家预设、50 个 Skill 包版本和实际 Codex Skill 加载已存在；本轮 API 为 18 个专家依赖可用、1 个可选云电脑专家不可用，另有默认助手。所有目录资格仍为 unverified。
- 当前remaining：至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。；19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。
- 收口：至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。；验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:229–263](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L229-L263>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:366–403](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L366-L403>) — 各角色输出/修改/异常、真实加载和至少12角色资格要求。
  - [backend/src/catalog.ts:70–95](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/catalog.ts#L70-L95>), [backend/src/catalog.ts:583–618](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/catalog.ts#L583-L618>) — 读取专业角色/Skill目录并添加computer-operator，非仅设计README。
  - [backend/src/role-acceptance.ts:10–31](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/role-acceptance.ts#L10-L31>), [backend/src/role-acceptance.ts:48–74](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/role-acceptance.ts#L48-L74>) — normal/revision/boundary、版本hash/角色runtime绑定，configured_services+客户accepted；计数不认证质量。
  - [backend/tests/integrated-workspace-195-v5.test.ts:101–118](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/integrated-workspace-195-v5.test.ts#L101-L118>) — 台账冻结、未接受交付不得通过、重试/撤回/不可改写测试。
  - [main/docs/changes/204-release-outcome.md:5–15](<../../../../docs/changes/204-release-outcome.md#L5-L15>) — 关联原失败营销修正9文件HK$0.306432，累计12/12代表样例而非专业签收。

### Group-09

**完整设计师交付** — 不是缺少设计器：199–203已交付真实来源接续、直接画布、六模板、不可变版本和工程交付；整套客户设计质量与生产格式尚未专业签收。

- 当前责任：设计业务负责人＋客户；full验收open；外部[B05]。
- 历史status（原文）：专业验收未完成
- 历史current（原文）：真实 gpt-image-2 生成、编辑及设计师交付已有 189 证据；完整可编辑工程、品牌一致性及专业修订质量未全面验收。
- 当前remaining：按真实客户brief完成成套设计、品牌一致性、至少一次真实修改及可恢复源工程的客户签收。；明确‘全部生产格式/全部专业输入’的承诺清单后进行跨机器恢复、字体、Office编辑器与导出质量验收；不能从宽泛remaining倒推出某一格式必然缺实现。
- 收口：真实configured_services任务绑定固定角色/Skills/runtime及不可变交付hash；客户接受成套文件与修改，工程在约定目标机器可恢复重导出，按角色验收记录签收。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:265–296](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L265-L296>) — 205原组记录及逐轮updates（历史不改写）
  - [web/src/design-canvas.tsx:15–30](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/design-canvas.tsx#L15-L30>), [web/src/design-canvas.tsx:33–72](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/design-canvas.tsx#L33-L72>) — 真实服务器草稿预览验证与直接画布操作。
  - [backend/src/design-templates.ts:4–35](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/design-templates.ts#L4-L35>) — 六款中英矢量/演示稿模板有具体内容。
  - [web/src/editable-projects.tsx:115–120](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/editable-projects.tsx#L115-L120>), [web/src/editable-projects.tsx:140–176](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/editable-projects.tsx#L140-L176>) — 显式恢复、原子尺寸适配及新版本保存。
  - [backend/tests/design-production-200-v2.test.ts:36–55](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/design-production-200-v2.test.ts#L36-L55>), [backend/tests/design-production-200-v2.test.ts:58–71](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/design-production-200-v2.test.ts#L58-L71>) — 六模板幂等创建、真实预览及固定PNG权限/摘要测试；是源码证据，未运行。
  - [backend/src/role-acceptance.ts:48–74](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/role-acceptance.ts#L48-L74>) — 签收要求真实模式、客户接受、角色/runtime/交付hash一致。
  - [web/README.md:475–483](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/README.md#L475-L483>) — 189真实Image 2历史记录，不是本次供应商探测。

### Group-10

**字体、排版、批量适配、模板视频与特效** — 已有确定性生产链，不是只有目录/方案：60单元矩阵独立修改重试、固定授权字体、六款双语视频三画幅、真实crossfade/slide及10类FFmpeg特效已实现；全专业矩阵开放。

- 当前责任：设计/媒体负责人＋客户；full验收open；外部[B05]。
- 历史status（原文）：实现及专业质量待完善
- 历史current（原文）：存在相应工具、素材和流程；未取得覆盖完整承诺规格的真实专业验收。模板视频与生成式视频必须分开评价。
- 当前remaining：字体授权/缺字/中英长文与不同纵横比的专业排版质量、跨机器一致性和全约定输入矩阵签收。；模板工程跨环境恢复重做、成片字幕/音轨/帧率等约定规格及全特效目录专业质量验收。；‘专业抠像/修复’应先明确是否超出现有色键/确定性清理的承诺能力；不得自动认定需要新AI服务。
- 收口：约定中英字体与版面无溢出，矩阵局部失败/修改保留兄弟完成项；工程在承诺环境恢复并实际重渲染；成片全帧解码、字幕/音轨与品牌合格，全目录效果有样例及专业签收。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:298–331](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L298-L331>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:138–144](<../../../../docs/requirements/01-srs.md#L138-L144>) — 原始排版、局部矩阵、模板工程及效果验收要求。
  - [backend/src/video-font.ts:96–154](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/video-font.ts#L96-L154>) — 固定字体与许可SHA、实际字形覆盖拒绝及来源回传。
  - [backend/src/creative-matrix-model.ts:33–98](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/creative-matrix-model.ts#L33-L98>), [backend/src/creative-matrix-model.ts:120–149](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/creative-matrix-model.ts#L120-L149>) — 60单元矩阵边界、独立revision/state模型。
  - [backend/src/creative-matrices.ts:370–483](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/creative-matrices.ts#L370-L483>) — 逐单元编辑重试、版本冲突及原请求幂等。
  - [backend/src/video-templates.ts:6–99](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/video-templates.ts#L6-L99>) — 六款双语视频和三画幅定义。
  - [backend/src/video-render.ts:304–362](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/video-render.ts#L304-L362>) — crossfade/slide真实像素合成及固定字幕。
  - [backend/src/media-effects-model.ts:58–78](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/media-effects-model.ts#L58-L78>) — 10种独立效果输入规格。
  - [backend/src/media-effects-render.ts:415–475](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/media-effects-render.ts#L415-L475>) — 真实FFmpeg转场、文字、色键及清理滤镜。
  - [backend/tests/motion-production-201-v2.test.ts:184–231](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/motion-production-201-v2.test.ts#L184-L231>) — 真实转场像素变化和完整编码90帧的断言；未执行。
  - [backend/tests/creative-matrices.test.ts:317–340](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/creative-matrices.test.ts#L317-L340>) — 18单元故障、局部修改/重试场景测试源码。

### Group-11

**广告数据口径与创意效果反馈** — 导入/确定性分组/重复冲突处理/创意确认映射已有；202–203新增完整复核、精确证据与免费三格式导出。真正阻塞是正式平台身份和真实客户数据的口径/业务价值验收。

- 当前责任：连接器/数据负责人＋客户财务/营销；full验收open；外部[B03, B04, B05]。
- 历史status（原文）：真实业务验收未完成
- 历史current（原文）：导入、确定性分析及反馈链路有实现；真实平台综合核对尚未完成。
- 当前remaining：正式Google/Meta授权/生产账户字段对照，与相关接入组协作，不在本组重复列缺API。；全官方导出语言/数字格式、币种/时区/归因/缺失值和重复修订组合的客户原报表核对。；正式平台creative身份核实、专业归因判断及创意修改后的真实客户结果；单个受控CSV或技术succeeded不算闭合。
- 收口：真实来源身份与字段可追溯；重复修订不重复计数；币种/时区/归因/缺失值与原报表同口径一致；创意映射经核实，客户接受分析及改进结果，费用与文件绑定。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:333–364](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L333-L364>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:116–123](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L116-L123>), [main/docs/quality/integrated-round-205/requirements-inventory.json:156–158](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L156-L158>) — 真实报表、完整组合及正式平台创意身份仍开放。
  - [backend/src/analysis-calculation.ts:185–287](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/analysis-calculation.ts#L185-L287>) — 来源口径验证、分组、同事实去重与冲突拒绝。
  - [web/src/analysis-review.tsx:17–42](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/analysis-review.tsx#L17-L42>) — 完整证据复核和免费HTML/CSV/JSON导出。
  - [backend/src/creative-feedback-model.ts:47–76](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/creative-feedback-model.ts#L47-L76>), [backend/src/creative-feedback-model.ts:89–145](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/creative-feedback-model.ts#L89-L145>) — 明确用户确认的广告级创意映射，修订/冲突处理及非因果限制。
  - [backend/tests/analysis-review-202-v3.test.ts:30–50](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/analysis-review-202-v3.test.ts#L30-L50>), [backend/tests/analysis-review-202-v3.test.ts:52–72](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/analysis-review-202-v3.test.ts#L52-L72>) — 13口径精确值、完整三格式无模型/费用、历史分页和隐私断言；未执行。
  - [web/README.md:143–149](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/README.md#L143-L149>) — 202部署旅程明确使用验收CSV，不是正式广告账户成绩。

### Group-12

**SEO / GEO** — 有范围化抓取、原始响应/定位证据、不可变复查和网站修改建议；GEO有冻结问句/观测配置、原答复、时间/来源/费用与比较。正式站点和真实业务价值待验收；CMS写回须先裁定交付范围，不能把安全的draft-only边界当bug。

- 当前责任：站点客户＋SEO/GEO负责人；full验收open；外部[B03, B05]。
- 历史status（原文）：真实业务验收未完成
- 历史current（原文）：已有工具与工作流证据；未证明完整真实网站、品牌与模型观察的业务效果。
- 当前remaining：正式站点DNS/TLS、Search Console组合、真实页面原始证据及前后同口径诊断效果签收。；真实提供方/消费者产品、地区/语言样本与专业业务价值验收，不承诺排名提升。；inventory保留获授权CMS写回闭环，而SRS仅规定写回另行授权；需产品确认目标CMS和交付承诺。尚未证明此范围缺口等于现有工具违反规格。
- 收口：真实站点证据/定位/复查与SC范围可追溯，客户接受诊断；GEO同hash配置比较保留采集时间、surface/地区/语言/检索限制与费用；若承诺CMS写回，需另有精确授权、版本冲突、未知结果对账和回滚验收。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:366–396](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L366-L396>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/requirements/01-srs.md:151–152](<../../../../docs/requirements/01-srs.md#L151-L152>) — SEO含证据/建议/复查且写回另授权；GEO样本非排名。
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:146–153](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L146-L153>) — 正式站点/SC/CMS闭环及真实GEO业务验收保留。
  - [backend/src/seo-crawl.ts:707–749](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/seo-crawl.ts#L707-L749>) — finding关联原URL、来源SHA与问题证据。
  - [backend/src/seo-changes.ts:536–543](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/seo-changes.ts#L536-L543>) — 仅draft建议，不授权CMS/发布；不是误报已执行。
  - [backend/src/geo-observations.ts:24–29](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/geo-observations.ts#L24-L29>), [backend/src/geo-observations.ts:75–115](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/geo-observations.ts#L75-L115>) — 冻结配置、原答复SHA、时间/费用和观测限制。
  - [backend/tests/scoped-seo-audits.test.ts:317–377](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/scoped-seo-audits.test.ts#L317-L377>) — 可定位原响应和经验证报告的受控测试源码。
  - [backend/tests/geo-observations.test.ts:140–175](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/geo-observations.test.ts#L140-L175>) — 原答复不可变、manual来源与未知费用不可伪造为零费用的断言。

### Group-13

**企业流程与重复工作** — 版本冻结、命名输入/输出、固定文件/角色/预算、人工批准、原运行复用、日历时区/错过策略和失败阻断已有；完整真实外部动作与多端恢复矩阵仍开放。

- 当前责任：工作流负责人＋客户系统管理员；full验收open；外部[B04, B09]。
- 历史status（原文）：真实业务验收未完成
- 历史current（原文）：流程/调度/幂等和有界续跑已实现；全业务真实外部动作矩阵未验收。
- 当前remaining：真实客户流程中的事件提供方、时区边界、授权过期、重复触发/暂停停用、未知外部动作原结果对账和失败补偿的专业/生产验收。；跨登录族、机器/节点、真实Codex崩溃/断电、离线依赖和部分产物的完整恢复矩阵。；其余外部动作覆盖需按实际已承诺连接器逐项核定；不能因发布路径有证据就泛化所有写入，也不能因未全验收说幂等未开发。
- 收口：同次触发/原键仅一run与一份计费，错过/重叠/DST/停用符合明确策略；失权阻止执行，未知副作用不重放；恢复后身份/预算/部分产物一致且客户接受交付。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:398–431](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L398-L431>) — 205原组记录及逐轮updates（历史不改写）
  - [backend/src/cloud-workflows.ts:208–272](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/cloud-workflows.ts#L208-L272>) — 冻结已发布版本、定义/角色hash及同原运行复用。
  - [backend/src/workflow-contracts.ts:20–47](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/workflow-contracts.ts#L20-L47>), [backend/src/workflow-contracts.ts:64–92](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/workflow-contracts.ts#L64-L92>) — 命名输入固定版本不授新权，输出来自真实完成步骤。
  - [backend/src/cloud-schedule-model.ts:10–59](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/cloud-schedule-model.ts#L10-L59>) — 显式日历、missed策略、预算及激活控制。
  - [backend/src/cloud-schedules.ts:947–1043](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/cloud-schedules.ts#L947-L1043>) — 失败阻断、加锁、错过合并/重叠/DST和唯一发生记录。
  - [backend/tests/cloud-schedules.test.ts:633–658](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/cloud-schedules.test.ts#L633-L658>) — 未知子任务费用导致阻断且未来tick不新建run的断言；未运行。
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:46–53](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L46-L53>), [main/docs/quality/integrated-round-205/requirements-inventory.json:161–173](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L161-L173>) — 全恢复、正式事件与其余外部写入验收开放。

### Group-14

**Desktop 本机操作** — Desktop当前0.7.18已有本机Codex、主动可撤销full permission、文件/命令/浏览器/获准程序；195–205为分阶段历史证据，完整应用/机器矩阵未闭合。

- 当前责任：产品＋Desktop/Runtime＋实机QA；full验收open；外部[B06]。
- 历史status（原文）：对标范围与验证未闭合
- 历史current（原文）：0.7.4 的本机 Codex、文件/命令、完整本机权限和真实结算有实测；可枚举本机监听/批准程序路径有实现。
- 当前remaining：冻结Codex Desktop对标版本、目标应用/动作清单，再验收冲突/撤权/离线重连/休眠恢复/OS与DPI。；统一native逐调用持久repair见NATIVE-DEV-01；不能凭获准程序启动宣称任意应用支持。
- 收口：批准的应用/动作/权限/异常矩阵具本机进程/实际文件/操作/撤权及费用回执，unknown不重放。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:433–464](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L433-L464>) — 205原组记录及逐轮updates（历史不改写）
  - [desktop/package.json:1–5](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/package.json#L1-L5>) — 当前0.7.18
  - [desktop/src/local-codex.ts:104–110](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/local-codex.ts#L104-L110>), [desktop/src/local-codex.ts:354–409](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/local-codex.ts#L354-L409>) — 权限映射及本机进程/thread
  - [desktop/src/local-agent.ts:1404–1479](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/local-agent.ts#L1404-L1479>), [desktop/src/local-agent.ts:1654–1730](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/local-agent.ts#L1654-L1730>) — 准入/租约/unknown与清理
  - [desktop/tests/local-agent.test.ts:555–572](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/tests/local-agent.test.ts#L555-L572>) — 替身测试unknown不重放/撤权
  - [main/docs/requirements/03-client-execution-amendment.md:62–77](<../../../../docs/requirements/03-client-execution-amendment.md#L62-L77>) — 本机能力目标不承诺所有系统应用

### Group-15

**Desktop 安装与升级** — Setup/Portable0.7.18已打包；205四文件全字节/SHA公网gate已通过，限明确QA路径，不是安装升级矩阵。受信签名按用户决定排除。

- 当前责任：客户端发布QA＋运维；full验收open；外部[B06, B10]。
- 历史status（原文）：安装兼容矩阵未完整测试
- 历史current（原文）：Windows 安装版/便携版已发布且能下载；不能用源码或既有机器测试代替全部客户安装环境。
- 当前remaining：干净Windows首次安装/覆盖/卸载/回退、默认浏览器、DPI/安全软件/权限降级及旧客户端兼容。；默认直接出口、正常DNS故障转移与下载体验另行运维验收。
- 收口：固定包SHA的干净机矩阵通过；下载完整性、下载体验、OS安装升级分别签收；签名排除保留。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:466–497](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L466-L497>) — 205原组记录及逐轮updates（历史不改写）
  - [desktop/package.json:61–80](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/package.json#L61-L80>) — Setup/Portable，普通包signExecutable false
  - [desktop/src/desktop-updates.ts:446–496](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/desktop-updates.ts#L446-L496>) — 安装checkpoint/用户确认/复核
  - [desktop/tests/desktop-updates.test.ts:72–109](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/tests/desktop-updates.test.ts#L72-L109>), [desktop/tests/desktop-updates.test.ts:460–476](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/tests/desktop-updates.test.ts#L460-L476>) — 安装替身与Portable手动安装
  - [main/docs/quality/integrated-round-205/open-public-download-gate.json:1–9](<../../../../docs/quality/integrated-round-205/open-public-download-gate.json#L1-L9>) — 205四文件gate passed，仅明确QA路径
  - [main/docs/quality/integrated-round-205/README.md:3](<../../../../docs/quality/integrated-round-205/README.md#L3>), [main/docs/quality/integrated-round-205/README.md:13–19](<../../../../docs/quality/integrated-round-205/README.md#L13-L19>) — 最终包/下载/剩余边界

### Group-16

**Extension 文件与 Native Host** — Extension0.5.7源码/ZIP沿用，原生右SidePanel/公司S256/私有附件与云执行已实现；205非扩展重做完整验收。Host为可选增强，明确整响应边界。

- 当前责任：Extension/Host负责人＋QA；full验收open；外部[B06]。
- 历史status（原文）：完整文件矩阵未验证
- 历史current（原文）：原生右侧 Side Panel、对话/附件、获准本地文件读取和云端执行链路已有证据。
- 当前remaining：Chrome/Edge/OS/worker休眠、Host安装/协议兼容、目录撤权/文件变化冲突/断线恢复矩阵。；商店发行/ZIP摩擦为发行及范围决策；扩展大文件入口合同见NATIVE-DEV-02。
- 收口：支持浏览器/Host安装升级/撤权重启/文件变化恢复有回执；商店/大文件范围明示，picker降级不冒充Host分块。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:499–530](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L499-L530>) — 205原组记录及逐轮updates（历史不改写）
  - [extension/package.json:1–5](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/package.json#L1-L5>) — 当前0.5.7
  - [extension/README.md:3–19](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/README.md#L3-L19>) — 源码/ZIP不变，沿用93项及198交互；全矩阵/商店开放
  - [extension/src/chat-upload.ts:26–80](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/src/chat-upload.ts#L26-L80>) — 私聊5MiB及原scope恢复
  - [desktop/src/native-host.ts:82–112](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/native-host.ts#L82-L112>) — 登记来源/授权与900000响应限制
  - [extension/tests/chat-upload.test.ts:63–112](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/tests/chat-upload.test.ts#L63-L112>) — 模拟API覆盖丢响应/撤权/上限

### Group-17

**登录 / 接续 / 企业身份** — S256登录、Web↔Desktop工程接续与epoch/迟到响应隔离已有实现及阶段证据；实际企业IdP部署与跨端组合矩阵仍开放，SSO支持标志不是已接入。

- 当前责任：企业IdP管理员＋身份/客户端QA；full验收open；外部[B07, B06]。
- 历史status（原文）：完整跨端矩阵未验证
- 历史current（原文）：邮箱验证码、Web/Extension/Desktop 登录和 PKCE 已实测；企业 SSO 公共支持标志不代表真实 IdP 已部署。
- 当前remaining：真实企业IdP/成员映射/登录与撤权验收。；首次安装/换账号/多设备/会话过期/迟到响应/上传期间换范围组合。
- 收口：IdP登录/映射/撤权可追溯，各端仅当前epoch/企业/项目有效，旧响应不跨身份生效。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:532–562](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L532-L562>) — 205原组记录及逐轮updates（历史不改写）
  - [desktop/src/main.ts:148–164](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/main.ts#L148-L164>), [desktop/src/main.ts:460–535](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/main.ts#L460-L535>) — 账号撤权/S256 callback
  - [extension/src/background.ts:89–129](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/src/background.ts#L89-L129>) — 扩展S256/state/token
  - [desktop/tests/native-session.test.ts:68–136](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/tests/native-session.test.ts#L68-L136>) — 认证竞争替身断言
  - [main/docs/quality/integrated-round-205/README.md:19](<../../../../docs/quality/integrated-round-205/README.md#L19>) — 真实IdP仍保留范围

### Group-18

**持久任务与恢复** — 局部原键恢复/持久回执/unknown不重放/认证租约已实现；205云逐调用持久状态与精确repair、共享Desktop云成果界面已接入。完整本机工具统一逐项持久repair协议仍未完成，不能以云摘要/局部幂等替代。

- 当前责任：Runtime/Worker/Desktop＋故障QA；full验收open；外部[B09]。
- 历史status（原文）：完整状态矩阵未验证
- 历史current（原文）：队列、事件、暂停、输入补充及有界故障恢复已有实现和测试。
- 当前remaining：NATIVE-DEV-01：统一shell/file/browser/program逐调用耐久outcome、精确可修正失败关联与安全对账，不是unknown重跑。；所有业务部分成果、多worker/崩溃断电/旧进程回收/网络分区/取消竞争/长稳矩阵；历史租约根因仍待复现，不新判bug。
- 收口：每类native工具稳定持久身份/结果分类；仅确认未执行可修正原项可精确解除，unknown只核对原回执；权限/重启/日志清理不丢项不重复副作用。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:564–596](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L564-L596>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/README.md:5–7](<../../../../docs/quality/integrated-round-205/README.md#L5-L7>) — 云schema166与完整native协议范围保留
  - [desktop/README.md:9–11](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/README.md#L9-L11>) — 未宣称所有本机工具通用耐久协议
  - [desktop/src/browser-session.ts:13–19](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/browser-session.ts#L13-L19>), [desktop/src/browser-session.ts:30–59](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/browser-session.ts#L30-L59>) — 内存Map且明确不跨crash恢复
  - [desktop/src/local-agent.ts:235–252](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/local-agent.ts#L235-L252>), [desktop/src/local-agent.ts:1529–1545](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/local-agent.ts#L1529-L1545>) — 整次unknown/company调用幂等
  - [desktop/src/local-codex.ts:67–75](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/local-codex.ts#L67-L75>), [desktop/src/local-codex.ts:288–304](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/local-codex.ts#L288-L304>), [desktop/src/local-codex.ts:641–650](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/local-codex.ts#L641-L650>) — 整turn checkpoint；completed带call_id而failed仅code/tool
  - [desktop/tests/local-agent.test.ts:259–306](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/tests/local-agent.test.ts#L259-L306>), [desktop/tests/local-agent.test.ts:555–562](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/tests/local-agent.test.ts#L555-L562>) — 原键补交与unknown禁重放替身测试
  - [desktop/tests/browser-session.test.ts:13–28](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/tests/browser-session.test.ts#L13-L28>) — 局部call缓存/unknown不重放测试

### Group-19

**预算、费用与权益** — 已有预算预留/精确结算、人工费用/VIP和审计治理；财务生产组合与三笔历史unknown仍待有凭据对账。2026-11-05T21:17:10.400Z仓库固定回执显示三笔均capacity_held=false且不占执行槽，非实时状态，不能解释为零费或并发回归。

- 当前责任：财务＋供应商＋计费QA；full验收open；外部[B08]。
- 历史status（原文）：对账与财务矩阵未闭合
- 历史current（原文）：三笔原 QA 请求仍是未知费用；本轮确认 capacity_held=false 且不占执行槽。后台充值/VIP、费用与权限已有实现。
- 当前remaining：取得三笔历史请求的真实供应商发票/用量凭据并审计结清，而非以重复请求探测或把unknown当0；完整退款/修订/差额/预留/方案变更/个人企业权益叠加/媒体团队调度及并发生产财务矩阵；历史授信来源对账及用户/付款方/企业/项目/时间/能力钻取和未知内部成本口径核验
- 收口：三笔原请求分别有可追溯用量/金额/供应商凭据/审核人及最终账务状态，历史unknown不被抹改；财务矩阵每项关联原任务/资金来源/预留/实际用量/退款或差额及审计；容量状态单独核验
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:598–634](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L598-L634>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/system-assessment-194/current-evidence.json:300–339](<../../../../docs/quality/system-assessment-194/current-evidence.json#L300-L339>) — 固定日期三笔unknown均不持有capacity/执行槽
  - [backend/src/billing.ts:105–205](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/billing.ts#L105-L205>) — 预留资金与不确定结算保留reconciling
  - [backend/src/admin-fees.ts:602–684](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/admin-fees.ts#L602-L684>) — 人工费用当前授权、幂等、预览和策略审批
  - [backend/migrations/162-terminated-desktop-execution-capacity.sql:1–29](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/migrations/162-terminated-desktop-execution-capacity.sql#L1-L29>) — 执行槽与未决财务负债分离
  - [backend/tests/provider-termination-189-v5.test.ts:16–38](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/provider-termination-189-v5.test.ts#L16-L38>) — 测试源码覆盖终止证明释放capacity但unknown费用保留，后续真实费用凭据独立核账；本轮未执行
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:231–238](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L231-L238>), [main/docs/quality/integrated-round-205/requirements-inventory.json:431–448](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L431-L448>), [main/docs/quality/integrated-round-205/requirements-inventory.json:506–513](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L506-L513>) — 自动收款/正式订阅与支付回调是后续扩展，不增加为必修开发

### Group-20

**企业隔离与细粒度权限** — 企业/项目动作授权、强制RLS、私人内容隔离、独立后台身份、显式deny和多类撤权测试已有；196-204又补当前来源/版本/撤权围栏，尚非完整跨业务负向验收。本次未确认新越权事故或缺失机制。

- 当前责任：安全QA＋各领域维护者；full验收open；外部[B09]。
- 历史status（原文）：全业务负向矩阵未验证
- 历史current（原文）：RLS、项目/字段权限、撤权、独立后台身份及多类越权测试存在。
- 当前remaining：连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合；角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验；真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收
- 收口：每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验；在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:636–672](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L636-L672>) — 205原组记录及逐轮updates（历史不改写）
  - [backend/src/access.ts:7–78](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/access.ts#L7-L78>) — 当前企业/成员/认证版本与项目动作校验
  - [backend/migrations/005-persistent-work.sql:71–108](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/migrations/005-persistent-work.sql#L71-L108>) — 强制租户和private_owner/会话/父资源RLS
  - [backend/src/admin-access.ts:259–315](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/admin-access.ts#L259-L315>) — 独立后台范围、显式deny和限额；永久删除后正文不可读
  - [backend/src/admin-support.ts:988–1055](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/admin-support.ts#L988-L1055>) — 正文双门槛、审计后来源和权限/时间重验
  - [backend/tests/admin-support.test.ts:271–348](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/admin-support.test.ts#L271-L348>) — 测试源码验证只读拒绝及正文独立授权、私有正文拒绝；未本轮执行
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:416–418](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L416-L418>), [main/docs/quality/integrated-round-205/requirements-inventory.json:471–478](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L471-L478>), [main/docs/quality/integrated-round-205/requirements-inventory.json:501–503](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L501-L503>) — 全权限矩阵归REQ094等，不重新压回已完成有界TC095

### Group-21

**Admin内容管理与批量操作** — 用户/企业新建、永久删除、批量状态/删除、逐模型API/Key编辑删除、费用/VIP、最高管理员直执行、审批审计已实现并有历史有界验证；待全资源/角色/字段/并发/规模验收，不应再列为没有Admin功能。

- 当前责任：Admin运营＋QA；full验收open；外部[B09]。
- 历史status（原文）：规模与全资源矩阵未验证
- 历史current（原文）：用户/企业新建删除、批量、逐模型 API/key 编辑删除、费用/VIP、最高管理员直执行及审计已补齐。
- 当前remaining：全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵；各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收；大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
- 收口：全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据；大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:674–713](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L674-L713>) — 205原组记录及逐轮updates（历史不改写）
  - [backend/src/admin-directory-lifecycle.ts:17–67](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/admin-directory-lifecycle.ts#L17-L67>), [backend/src/admin-directory-lifecycle.ts:114–162](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/admin-directory-lifecycle.ts#L114-L162>), [backend/src/admin-directory-lifecycle.ts:184–211](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/admin-directory-lifecycle.ts#L184-L211>) — 目录100条固定目标、MFA/权限、创建删除、原子审计及幂等/审批
  - [admin/src/directory-actions.tsx:25–80](<https://github.com/copypasteltd/workmate/blob/c1f9b106a9dd4222eb9e36b6d1d3a860480e239a/src/directory-actions.tsx#L25-L80>), [admin/src/directory-actions.tsx:92–98](<https://github.com/copypasteltd/workmate/blob/c1f9b106a9dd4222eb9e36b6d1d3a860480e239a/src/directory-actions.tsx#L92-L98>) — 真实目录新建/删除/批量预览确认与保留范围UI
  - [backend/src/admin-data-jobs.ts:672–701](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/admin-data-jobs.ts#L672-L701>) — 异步仅失败子集重试且不能重复派生子任务
  - [backend/tests/admin-directory-lifecycle-184-v3.test.ts:293–372](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/admin-directory-lifecycle-184-v3.test.ts#L293-L372>) — 测试源码覆盖stale整批拒绝、永久删除、最后owner、独立审批、审计失败全回滚
  - [backend/tests/admin-data-jobs.test.ts:358–420](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/admin-data-jobs.test.ts#L358-L420>) — 测试源码覆盖部分成功持久化、失败子集重试且成功不重做
  - [backend/README.md:419–436](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/README.md#L419-L436>), [backend/README.md:491–495](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/README.md#L491-L495>) — 历史实际Admin功能验收及逐模型编辑删除说明；非本轮运行结果

### Group-22

**记忆、资料、成果及删除** — 分域记忆与版本、永久范围删除/归档恢复、历史正文清除、授权范围导出和备份恢复后删除重放已有；尚欠全衍生资料/索引/缓存/外部副本/保留期限及生产规模完整生命周期验收。不能说没有删除或恢复防复活机制。

- 当前责任：隐私/数据负责人＋DBA/QA；full验收open；外部[B09]。
- 历史status（原文）：完整生命周期未验证
- 历史current（原文）：品牌资料、分域记忆、版本、历史清除与恢复后删除重放有局部证据。
- 当前remaining：全部历史引用、索引/缓存、派生成果、外部供应商副本的一致性及删除期限实证；正式大容量/跨OS/生产备份恢复、保留轮换和全衍生路径组合验收；恢复后不复活已删资料、不中断必要财务审计保留且不自动重放副作用的完整生产演练
- 收口：每类资料从创建/版本/撤回/永久删除/过期到恢复都有期限及不可读/不存在证据；备份恢复先重放较新删除事实，备份独有内容不能复活；隔离环境无业务执行，保留例外有用途和到期规定；客户本机副本及财务审计合法保留范围清楚，外部可控副本有供应商删除/到期回执
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:715–748](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L715-L748>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:26–33](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L26-L33>), [main/docs/quality/integrated-round-205/requirements-inventory.json:246–248](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L246-L248>) — 分层记忆历史清除、项目/企业整删归档恢复已实现；本机下载副本不属云端删除范围
  - [backend/src/persistent-work.ts:1730–1779](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/persistent-work.ts#L1730-L1779>) — 当前权限/CAS、幂等正文与全部memory_versions正文擦除并审计
  - [backend/src/scope-erasure-cleanup.ts:7–22](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/scope-erasure-cleanup.ts#L7-L22>), [backend/src/scope-erasure-cleanup.ts:71–99](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/scope-erasure-cleanup.ts#L71-L99>) — 范围保留例外、隔离恢复重放根删除与连接器撤回
  - [backend/src/native-recovery.ts:211–253](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/native-recovery.ts#L211-L253>), [backend/src/native-recovery.ts:275–314](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/native-recovery.ts#L275-L314>) — 隔离角色CONNECT围栏，先账本后对象，删除对象跳过，结果不自动投产
  - [backend/tests/scope-erasure-150-v11.test.ts:202–233](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/scope-erasure-150-v11.test.ts#L202-L233>) — 测试源码以旧SQL145备份+新根ledger2隔离升级，检查备份独有对象不恢复；未本轮执行
  - [backend/src/scope-export.ts:207](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/scope-export.ts#L207>) — 导出说明明确云端删除不能清除已下载客户副本

### Group-23

**上传下载与断点续传** — 全平台大文件已有实现：Desktop/Web云组件真实接线4MiB分片、100MiB普通/1GiB媒体及同文件恢复。完整实传/异常/内存峰值矩阵未验收；扩展特定入口范围待确认，不能泛化全平台缺失。

- 当前责任：上传/客户端负责人＋QA；full验收open；外部[B06, B09]。
- 历史status（原文）：大文件完整矩阵未测试
- 历史current（原文）：常规文件和约 185 MB 公共安装包下载已验证；不等于私有 1 GiB 上传/续传达标。
- 当前remaining：1GiB媒体/100MiB普通资料真实实传续传、校验/撤权/磁盘满/断线/并发/各端内存峰值/生产对象存储。；NATIVE-DEV-02先确认扩展私聊/Host是否承诺同门槛；确认后才立分块/流式扩展。
- 收口：批准路径实际大小/SHA一致、续传不重复版本/预留、撤权有效、内存磁盘并发受限；例外入口明示限制/降级。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:750–781](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L750-L781>) — 205原组记录及逐轮updates（历史不改写）
  - [desktop/renderer/src/resumable-upload.tsx:6](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L6>), [desktop/renderer/src/resumable-upload.tsx:48–73](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L48-L73>), [desktop/renderer/src/resumable-upload.tsx:99–136](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L99-L136>), [desktop/renderer/src/resumable-upload.tsx:150–187](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/resumable-upload.tsx#L150-L187>) — 分片100MiB/1GiB/原键恢复实现
  - [desktop/renderer/src/cloud-files.tsx:482–498](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/cloud-files.tsx#L482-L498>) — private/project真实挂载
  - [extension/src/chat-upload.ts:26–80](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/src/chat-upload.ts#L26-L80>) — 5MiB私聊限制及恢复
  - [extension/src/creative-packages.ts:101–124](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/src/creative-packages.ts#L101-L124>) — 100MiB工程ZIP入口
  - [desktop/src/native-host.ts:98–101](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/src/native-host.ts#L98-L101>) — Host响应边界不限制云Resumable
  - [extension/tests/chat-upload.test.ts:71–100](<https://github.com/copypasteltd/workmate/blob/adda54512a66f91bc754242cfabc27795ea9c119/tests/chat-upload.test.ts#L71-L100>) — 5MiB恢复/撤权替身测试非1GiB实传
  - [main/docs/requirements/02-nonfunctional-and-service-levels.md:3](<../../../../docs/requirements/02-nonfunctional-and-service-levels.md#L3>), [main/docs/requirements/02-nonfunctional-and-service-levels.md:19](<../../../../docs/requirements/02-nonfunctional-and-service-levels.md#L19>) — 可调整设计/验收基线，未经压测/合同确认

### Group-24

**生产配置与依赖** — 生产资格仍开放，但不是未实现或未部署。固定回执2026-11-06T20:21:40.320585Z记录schema166应用已切换、Codex/configured_services就绪；mail=local_development、storage=native_filesystem。此为仓库历史回执，不是2026-12-01实时探测；194的NODE_ENV基线不当作当前观测。

- 当前责任：产品＋SRE/安全；full验收open；外部[B11]。
- 历史status（原文）：生产运行验收未完成
- 历史current（原文）：真实文字/图片已配置且 DEMO_MODE=false，但 NODE_ENV=development、测试邮箱、原生本地文件存储仍在。
- 当前remaining：生产准入决策：requirements185明确用户保留测试收件箱，该模式不需SMTP；确认现有测试配置可接受的场景与正式production profile的边界，不能未经决策将SMTP或删除测试邮箱列为必修开发。；若正式外部邮件/生产profile获准，再由运营配置并验收邮件投递、凭证轮换、依赖变更、容量与故障处置；当前凭证保持不变只证明发布保全，不证明轮换已验收。；本地文件存储合法可选，需证实持久卷容量、备份耐久性、告警与故障处置；S3不是唯一合格方案。；已有能力注册/依赖提示不替代全部工具/媒体/账号/离线设备及数据流向验收；本次未发现可确认的新代码缺口。
- 收口：选定配置模式有产品签认；生产场景对应受限身份、真实邮件/依赖、存储容量、轮换/故障/告警和数据流向证据齐全，明确版本、日期、负责人；就绪页面不再混淆配置就绪与完整生产资格。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:783–816](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L783-L816>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/deployment.json:3–44](<../../../../docs/quality/integrated-round-205/deployment.json#L3-L44>) — 205历史部署schema166；邮件local_development、原生文件存储、备份及未演练边界。
  - [main/docs/quality/integrated-round-205/final-service-state.json:4–18](<../../../../docs/quality/integrated-round-205/final-service-state.json#L4-L18>) — 2026-11-06固定服务回执保全9份网络文件、凭据、DB/代理进程及两原生目录，不是实时可用性。
  - [backend/src/operational-readiness.ts:11–38](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/operational-readiness.ts#L11-L38>) — 真实配置/依赖/存储检查及test_only状态，不认证专业质量/长期可用/灾备。
  - [backend/src/config.ts:250–267](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/config.ts#L250-L267>) — production拒绝测试邮箱/缺SMTP/缺主密钥、非HTTPS及非独立数据库身份。
  - [backend/tests/integrated-workspace-195-v5.test.ts:93–99](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/integrated-workspace-195-v5.test.ts#L93-L99>) — 测试代码覆盖test_only、不泄密、权限不足403；未在本次运行。
  - [main/docs/requirements/185-test-mailbox.md:3–10](<../../../../docs/requirements/185-test-mailbox.md#L3-L10>) — 用户明确保留测试收件箱；该模式无需SMTP；独立凭据/OTP/TOTP要求仍保留。

### Group-25

**容量、延迟与可用性** — 公平调度、企业/能力并发和独立媒体维护已有实现及测试；NFR目标负载、P95和月度99.5%可用性未由205相关回归或QA下载证实。历史公网超时不可删，也不能当作本次发现的新缺陷。

- 当前责任：SRE＋性能QA；full验收open；外部[B09, B10]。
- 历史status（原文）：性能及长期稳定性未证明
- 历史current（原文）：瞬时源站与公网 200、执行槽配置不能证明负载目标和月度可用性；此前脚本/浏览器网络差异仍需运营观测。
- 当前remaining：用批准后的NFR设计基线在固定机器/数据库/网络/缓存条件取证：10企业、50登录/20交互、10 Agent＋2渲染；每企业1万素材/10万报表，普通接口30分钟P95≤800ms且错误率<1%、接受≤2s、持久事件≤3s。；补后台负载：10万用户、1000企业、100万用量/审计、5管理员，同时保留普通用户负载；分页P95≤1s、指定聚合≤3s。模型生成/平台等待/编码须分开计时。；长媒体、跨企业公平性、队列/长任务/资源回收、大列表及默认网络路径长期观测；登录后可提交并查询的月度业务探针按明确故障计入口径计算99.5%。；NFR数值被原文标为可调整且未压测/未合同确认，先确定准入基线；当前不能用配置上限/单次HTTP200/QA HTTP1.1下载声称达标。现有实现不足与否须由该验收触发，再独立反证后才开开发缺陷。
- 收口：固定版本/硬件/数据集/负载下保存原始延迟、错误率、公平性、取消/长媒体/资源回收及Admin大列表结果；批准的持续观测窗口和月度业务可用性口径达标，并保留默认网络失败及恢复证据。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:818–849](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L818-L849>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/requirements/02-nonfunctional-and-service-levels.md:3–31](<../../../../docs/requirements/02-nonfunctional-and-service-levels.md#L3-L31>) — 固定负载、性能/公平/资源目标，数值属可调整设计基线；99.5%月可用及实际灾备目标。
  - [main/docs/requirements/02-nonfunctional-and-service-levels.md:77–85](<../../../../docs/requirements/02-nonfunctional-and-service-levels.md#L77-L85>) — Admin负载与分页/聚合/独立队列目标，原文声明未压测。
  - [backend/src/execution-capacity.ts:4–16](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/execution-capacity.ts#L4-L16>), [backend/src/execution-capacity.ts:35–67](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/execution-capacity.ts#L35-L67>) — 公平outbox顺序与数据库原子容量准入、等待重试不重复排队。
  - [backend/tests/execution-capacity.test.ts:432–533](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/execution-capacity.test.ts#L432-L533>) — 图片/媒体/平台槽、未知付费/输入等待、公平调度测试实现。
  - [backend/src/worker.ts:272–292](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/worker.ts#L272-L292>) — 未知执行保留对账；媒体维护独立推进不阻塞维护。
  - [backend/src/provider-request-control.ts:19–60](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/provider-request-control.ts#L19-L60>), [backend/src/provider-request-control.ts:63–100](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/provider-request-control.ts#L63-L100>) — 实际provider调用准入与来源者丢失时未知态，不是完全未实现逐调用约束。
  - [main/docs/quality/integrated-round-205/open-public-download-gate.json:3–9](<../../../../docs/quality/integrated-round-205/open-public-download-gate.json#L3-L9>) — 四文件仅限QA HTTP/1.1与公网DNS排序；不含默认出口、故障转移或全产品。

### Group-26

**备份、恢复与发布回滚** — 已实现加密一致性快照、独立删除账本、隔离恢复/防自动执行和备份watch；205有真实库dump及兼容旧应用回退准备，但明确full_restore_drill=false、rollback_tested=false。不是零实现，也未证明生产RPO≤15分钟/RTO≤4小时。

- 当前责任：DBA/SRE＋财务/隐私＋QA；full验收open；外部[B09]。
- 历史status（原文）：灾难恢复验收未完成
- 历史current（原文）：有备份、删除账本和版本回滚设计及局部记录。
- 当前remaining：在获授权隔离环境用真实生产数据规模/对象/费用/权限与删除日志演练，量化故障时刻至快照/日志间隙、完整服务恢复时间、异地/独立故障域耐久与35天轮换。；205 fallback需实测业务兼容与切回后的权限/删除/费用/未知外部副作用一致性；备份清单可列、单次dump存在、历史195回退健康均不能替代当前schema166完整恢复/回退签收。；多节点/灰度及旧客户端兼容的生产发布矩阵仍开放；现有恢复刻意quarantined，不是自动上线缺陷，应由运维授权/核对后切换。没有证据确认需新增代码。
- 收口：真实规模数据、独立删除账本及对象恢复可核验，RPO≤15分钟/RTO≤4小时有端到端计时；权限/删除/财务/未知外部操作核对通过、无自动重放，备份耐久轮换及正式切换/应用兼容回退/多节点策略签收。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:851–882](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L851-L882>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/deployment.json:32–44](<../../../../docs/quality/integrated-round-205/deployment.json#L32-L44>) — 4,002,254字节真实dump与SHA；full_restore_drill=false、rollback_tested=false。
  - [backend/src/native-recovery.ts:81–155](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/native-recovery.ts#L81-L155>) — MVCC一致性、精确对象/回执加密及完整校验备份。
  - [backend/src/native-recovery.ts:184–218](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/native-recovery.ts#L184-L218>), [backend/src/native-recovery.ts:219–247](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/native-recovery.ts#L219-L247>), [backend/src/native-recovery.ts:278–319](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/native-recovery.ts#L278-L319>) — 独立watch、隔离恢复、新库拒接入、删除再应用、gap/耗时及production_release=false。
  - [backend/tests/native-recovery.test.ts:81–137](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/native-recovery.test.ts#L81-L137>), [backend/tests/native-recovery.test.ts:156–176](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/native-recovery.test.ts#L156-L176>) — 恢复、删除、财务事实、围栏、目标拒绝、35天轮换与受限Admin的测试实现。
  - [delivery/scripts/activate-integrated-205-v1.sh:20–31](<https://github.com/copypasteltd/workmate/blob/ed47f091cd21eaec1fd9df64340aafa15b50682f/scripts/activate-integrated-205-v1.sh#L20-L31>), [delivery/scripts/activate-integrated-205-v1.sh:44–67](<https://github.com/copypasteltd/workmate/blob/ed47f091cd21eaec1fd9df64340aafa15b50682f/scripts/activate-integrated-205-v1.sh#L44-L67>) — 备份/候选/应用切换与只修schema常量的兼容应用fallback；不是DB降级。
  - [main/docs/requirements/08-native-backup-recovery.md:3–11](<../../../../docs/requirements/08-native-backup-recovery.md#L3-L11>) — 生产RPO/RTO/35天、独立密钥/日志故障域、隔离恢复与禁止重放的权威约束。

### Group-27

**全端最终回归** — 205已冻结844份选定源码/166迁移，限定相关回归有675项本轮证据，另115项Admin/Extension未改源码旧证据=790；不是全历史或全产品矩阵。205-v3本身新跑43、按精确SHA保留205-v2通过632，不能描述成v3全重跑675或790。

- 当前责任：发布QA＋各组件维护者；full验收open；外部[B09, B10]。
- 历史status（原文）：全量回归未在最终版本证明
- 历史current（原文）：189 后端全量曾为 1949/1950（1 超时），后有定向复验；192 为 306 项定向加 8 项 Linux，193 为下载相关范围。
- 当前remaining：对最终冻结组合列明确适用/不适用/未覆盖的回归与实机矩阵，补受影响真实跨端、协议旧版本、安装/升级/卸载、OS/浏览器/权限/恢复/专业/生产边界，并保留每项结果来源。；不用不同版本数字相加制造全产品全绿；未变源码复用应绑定精确hash并标明原回执，历史失败及复验归因仍可追溯。；QA-only HTTP1.1和特定DNS排序下载不涵盖默认HTTP/2、普通直接出口、正常DNS故障转移、安装或完整目标；签名历史已排除，不加入必修。；本次禁止运行测试，故只做覆盖与来源判定，未断言未跑用例存在新bug或代码未实现。
- 收口：最终组合所有获确认适用门禁有唯一、同版本/精确hash可追溯的结果；失败有原回执与归因/修复复验，未验证项明列且有批准，不宣称默认公网/安装/专业/长稳由相关单测替代。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:884–915](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L884-L915>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/README.md:11–21](<../../../../docs/quality/integrated-round-205/README.md#L11-L21>) — 844源码/166迁移、790证据=675当前轮+未变Admin/Extension；真实/受控和生产边界分别列出。
  - [main/docs/quality/integrated-round-205/verification.json:132–215](<../../../../docs/quality/integrated-round-205/verification.json#L132-L215>), [main/docs/quality/integrated-round-205/verification.json:325–331](<../../../../docs/quality/integrated-round-205/verification.json#L325-L331>) — 当前统一结果675通过，v3保留632/新跑43及固定日期。
  - [delivery/scripts/verify-integrated-round-205-v3.mjs:3–17](<https://github.com/copypasteltd/workmate/blob/ed47f091cd21eaec1fd9df64340aafa15b50682f/scripts/verify-integrated-round-205-v3.mjs#L3-L17>) — 源码/日志SHA复用与三个集成文件+选择器重跑，不是全历史运行。
  - [main/docs/quality/integrated-round-205/retained-attempts.json:9–47](<../../../../docs/quality/integrated-round-205/retained-attempts.json#L9-L47>) — 首轮23失败、次轮3启动超时、受控加载超时和原下载partial均保留；后通过不改写失败。
  - [main/docs/quality/integrated-round-205/open-public-download-gate.json:3–9](<../../../../docs/quality/integrated-round-205/open-public-download-gate.json#L3-L9>) — 205四文件通过但仅QA受限路径，不含安装/正常故障转移。
  - [main/docs/quality/integrated-round-205/requirements-102.md:1–9](<../../../../docs/quality/integrated-round-205/requirements-102.md#L1-L9>), [main/docs/quality/integrated-round-205/requirements-102.md:26–40](<../../../../docs/quality/integrated-round-205/requirements-102.md#L26-L40>) — 该MD明确204表为保留历史，不能用725、schema165或旧下载失败替代205。

### Group-28

**真实业务成功率** — 业务接受/返工/人工时间/费用/复用率与角色专业证据已有记录机制，技术成功与客户接受明确分开；代表性样例不等于真实marketing团队长期稳定成功率，更不等于同题WorkBuddy盲评已完成。

- 当前责任：产品研究＋真实marketing客户；full验收open；外部[B05]。
- 历史status（原文）：客户效果未验证
- 历史current（原文）：真实示例任务成功不等于目标客户能长期稳定完成工作。
- 当前remaining：由真实客户/现有marketing团队选开发、设计、分析各10个代表任务（固定brief/原文件/权限/预算/服务/版本）建立人工基线、盲评及返工、耗时、完整费用和持续复用记录。；至少12个角色需按原专业范围完成真实任务、修改、依赖异常/越权、实际产物和版本/费用签收；目录/样例数不自动合格。；同题WorkBuddy比较要有可比输入/能力/费用边界和盲评裁定；若需调整目标由产品明确裁定，不能用功能样例替代或宣称优于竞品。；代码与指标管道存在；目前缺客户评价与专业签收证据，不应写成业务评价模块absent或新开发bug。
- 收口：原目标的真实任务样本、人工基线、独立盲审、返工/耗时/费用/复用全链证据与角色资格签收齐全；技术成功/业务接受分母分开，未知费用不得当0；WorkBuddy同题结论可复核或有明确产品范围变更。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:917–948](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L917-L948>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/requirements-inventory.json:281–283](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L281-L283>), [main/docs/quality/integrated-round-205/requirements-inventory.json:391–403](<../../../../docs/quality/integrated-round-205/requirements-inventory.json#L391-L403>) — REQ056各类10个真实任务与人工基线/盲审，078/080专业交付和至少12角色资格。
  - [backend/src/business-quality.ts:11–24](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/business-quality.ts#L11-L24>), [backend/src/business-quality.ts:45–65](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/business-quality.ts#L45-L65>), [backend/src/business-quality.ts:81–137](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/business-quality.ts#L81-L137>) — 版本化审阅、人工测量、成本/业务接受/真实复用和未知费用，不伪造ROI。
  - [backend/src/role-acceptance.ts:10–31](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/role-acceptance.ts#L10-L31>), [backend/src/role-acceptance.ts:44–74](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/role-acceptance.ts#L44-L74>) — 人工资格、原runtime/模板/Skill/交付绑定及真实服务/已接受产物/修改/异常通过规则。
  - [backend/tests/business-quality.test.ts:72–129](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/business-quality.test.ts#L72-L129>) — 审阅与技术成功区分、幂等版本冲突、测量覆盖及未知费用测试。
  - [backend/tests/integrated-workspace-195-v5.test.ts:101–118](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/integrated-workspace-195-v5.test.ts#L101-L118>) — 未客户接受交付不能通过，证据幂等及审计撤回测试。
  - [main/docs/quality/integrated-round-205/README.md:5–7](<../../../../docs/quality/integrated-round-205/README.md#L5-L7>), [main/docs/quality/integrated-round-205/README.md:19–21](<../../../../docs/quality/integrated-round-205/README.md#L19-L21>) — 205技术可信度增量不关闭专业签收和WorkBuddy同题盲测范围。

### Group-29

**状态台账一致性** — 195-205已有32组/102条追加覆盖层、冻结源码/失败及媒体费用证据；194 group.current/status和更早167数值是历史基线，不能算当前完成率。需要单一可派工的当前视图和证据闭合，但并非尚无台账；REQ095历史有界accepted必须保留。

- 当前责任：交付/台账负责人＋QA；full验收open；外部[B12]。
- 历史status（原文）：文档与验收口径待收敛
- 历史current（原文）：167 台账与后续实现/验收文件存在时间差；一份旧表记 1 项正式接受、另一份旧进度记 0，不能拿来算当前完成率。
- 当前remaining：将旧baseline、最新增量、原需求身份、当前代码及已接受有界范围归一为单一当前状态视图/REQ-TC证据索引；分列已实现/待外部配置/专业验收/生产验收/未确认扩展建议和可选项；明确各状态的冻结SHA/证据时间；按原范围补齐独立检出复现与综合交付验收，不以TODO0、失败清空或新增样例数量计算虚假完成率
- 收口：32组均有可追溯当前结论，102编号保留但不称102均必修；12扩展建议/1可选明确单列；REQ095原12条有界accepted不被组级full_acceptance_closed=false抵销；原失败和旧证据保持；当前验收值、代码存在、外部服务ready和专业/生产结论不再互相替代；本报告不输出总完成率
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:950–980](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L950-L980>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/quality/integrated-round-205/requirements-102.md:1–9](<../../../../docs/quality/integrated-round-205/requirements-102.md#L1-L9>), [main/docs/quality/integrated-round-205/requirements-102.md:46–50](<../../../../docs/quality/integrated-round-205/requirements-102.md#L46-L50>) — 文本明确旧表为历史基础，当前进展看覆盖层；不能据旧字段计完成率
  - [main/docs/quality/integrated-round-205/README.md:3–21](<../../../../docs/quality/integrated-round-205/README.md#L3-L21>) — 冻结版本、当前/沿用验证、受控/实际旅程及完整验收边界分开
  - [backend/src/role-acceptance.ts:25–31](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/role-acceptance.ts#L25-L31>), [backend/src/role-acceptance.ts:44–74](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/role-acceptance.ts#L44-L74>) — 专业验收人工与真实任务、固定版本/交付hash绑定，不由计数自动认证
  - [admin/src/operational-readiness.tsx:7–21](<https://github.com/copypasteltd/workmate/blob/c1f9b106a9dd4222eb9e36b6d1d3a860480e239a/src/operational-readiness.tsx#L7-L21>) — 就绪、专业交付和正式资格分别记录
  - [main/docs/changes/134-support-grant-recovery-and-acceptance.md:22–28](<../../../../docs/changes/134-support-grant-recovery-and-acceptance.md#L22-L28>) — 88开放必需、12未确认扩展、1可选与095有界验收的历史范围身份

### Group-30

**统一输入与成果工作区** — 194 current中的拖放/图片粘贴/@闭环缺失已过期。195–205已交付固定附件输入、统一七标签、直接设计/视频/报表接续及逐调用失败保留；剩余为全业务交互/设备/无障碍矩阵及WorkBuddy同题盲测。

- 当前责任：工作区负责人＋产品研究/QA；full验收open；外部[B05, B06]。
- 历史status（原文）：交互尚未全面完成
- 历史current（原文）：对话、任务、文件和成果修改存在；多为分页面。Web 源码检查未找到通用拖入/剪贴板图片/@文件引用的输入闭环。
- 当前remaining：全部角色首单与成果修改、网页/终端/应用/本机依赖跨端语义，以及全部组件状态/键盘/读屏/缩放/对比/动画矩阵的用户验收。；与WorkBuddy按同一任务/素材/费用和成功标准做盲测，形成证据化交互差距；目前不能把‘全面对标开放’直接当具名代码缺陷。；维护current/status为194基线的展示解释或派生当前状态，避免历史文本在缺口表误导为最新。
- 收口：各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:982–1016](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L982-L1016>) — 205原组记录及逐轮updates（历史不改写）
  - [web/src/work-composer.tsx:24–55](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/work-composer.tsx#L24-L55>) — 文件拖入/粘贴/@固定版本和上传队列闭环。
  - [web/src/new-work-task.tsx:23–29](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/new-work-task.tsx#L23-L29>), [web/src/new-work-task.tsx:46–91](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/new-work-task.tsx#L46-L91>) — 作用域草稿、上传guard、原body/key持久化与付费发送恢复。
  - [web/src/task-workbench.tsx:16–55](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/task-workbench.tsx#L16-L55>) — 统一七标签、固定文件预览/下载、原生视图区分及共用活动。
  - [desktop/renderer/src/task-workbench.tsx:16–52](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/task-workbench.tsx#L16-L52>) — Desktop相同七标签及本机历史所属语义。
  - [web/src/task-tool-state.ts:6–10](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/task-tool-state.ts#L6-L10>), [web/src/task-tool-state.ts:16–47](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/task-tool-state.ts#L16-L47>) — 205按精确失败ref保留/解除，授权摘要覆盖日志裁剪。
  - [web/tests/work-draft-203-v1.test.ts:103–111](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/tests/work-draft-203-v1.test.ts#L103-L111>), [web/tests/work-draft-203-v1.test.ts:123–170](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/tests/work-draft-203-v1.test.ts#L123-L170>) — 存储失败禁止付费、固定附件、原键与scope恢复测试源码。
  - [main/docs/quality/integrated-round-205/README.md:5–19](<../../../../docs/quality/integrated-round-205/README.md#L5-L19>) — 205本轮边界仍保留专业/设备/WorkBuddy验收。

### Group-31

**品牌、可访问性与边界状态** — 品牌/双语双主题、无框无菜单、选定宽度、tabs键盘/Modal焦点/reduced-motion已有实现与分阶段证据；完整读屏/缩放/对比/所有页面状态矩阵未完成，不新报无障碍bug。

- 当前责任：无障碍/视觉/客户端QA；full验收open；外部[B06]。
- 历史status（原文）：完整体验矩阵未测试
- 历史current（原文）：品牌主题、双语、无边框 Desktop、Side Panel、选定宽度及隐藏/统一滚动条已有实现与实测。
- 当前remaining：全关键页×状态×双语×主题×375/768/1024/1440×100/200%浏览器/OS缩放×键盘/真实读屏/对比/reduced-motion。；标清真实与受控证据；源码含ARIA不等于辅助技术验收。
- 收口：关键路径键盘/焦点/读屏/对比合格，缩放长内容不遮关键操作；每范围具实机或明示受控证据，隐藏滚动条不损访问。
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1018–1052](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1018-L1052>) — 205原组记录及逐轮updates（历史不改写）
  - [desktop/renderer/src/ui.tsx:209–230](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/ui.tsx#L209-L230>) — Modal焦点/ARIA
  - [desktop/renderer/src/task-workbench.tsx:36–46](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/task-workbench.tsx#L36-L46>) — tabs键盘/语义/空态
  - [desktop/renderer/src/style.css:2739–2749](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/renderer/src/style.css#L2739-L2749>) — reduced-motion支持
  - [main/docs/quality/integrated-round-205/README.md:12–13](<../../../../docs/quality/integrated-round-205/README.md#L12-L13>), [main/docs/quality/integrated-round-205/README.md:19](<../../../../docs/quality/integrated-round-205/README.md#L19>) — 相关验证非全矩阵；受控/真实分列
  - [desktop/tests/workspace-native-196-v2.test.ts:40–50](<https://github.com/copypasteltd/workmate/blob/d1dc548fc23d137b5e32cde1fa501438118515e0/tests/workspace-native-196-v2.test.ts#L40-L50>) — 结果事件身份/失败保留测试非读屏/OS验收

### Group-32

**运营与支持响应** — REQ095原十二条受控只读客服在134获独立综合验收、167记accepted，范围维持；运行就绪、请求/执行/费用/审计、204-205安全支持参考号与有界工具反馈已有。尚未证明长期业务监控、真实告警触达、值班升级及恢复SLA闭环。

- 当前责任：SRE＋支持运营；full验收open；外部[B09, B12]。
- 历史status（原文）：可观测与运维闭环未验收
- 历史current（原文）：后台请求/执行/费用、原始错误和审计入口已存在，REQ-095 曾完成有界受控支持验收。
- 当前remaining：面向关键业务成功/失败/未知/积压/费用与依赖的端到端监控指标、阈值和真正触发的告警回执；明确告警接收人、值班/升级、限时处置与客户沟通，完成真实故障/恢复演练；长期SLA/可用性/恢复时效与生产留存验收；不得用日志入口或REQ095有界通过替代
- 收口：关键业务故障确有告警触发/投递/接收/工单/责任人和恢复回执，含未知费用/副作用不盲重放；达到约定SLA观察期与恢复演练目标，支持读取保持限时只读与原身份审计；REQ095原十二条accepted保持；全平台REQ094/055及生产运营SLA分别验收、不重复扩大TC095
  - [main/docs/quality/integrated-round-205/requirements-overlay.json:1054–1087](<../../../../docs/quality/integrated-round-205/requirements-overlay.json#L1054-L1087>) — 205原组记录及逐轮updates（历史不改写）
  - [main/docs/changes/134-support-grant-recovery-and-acceptance.md:3–20](<../../../../docs/changes/134-support-grant-recovery-and-acceptance.md#L3-L20>) — 原TC095十二条独立综合验收、实际多端检查与其余矩阵分流
  - [backend/src/admin-support.ts:988–1055](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/admin-support.ts#L988-L1055>) — 只读正文双门槛、当前来源与审计后重验、会话截止
  - [backend/tests/admin-support.test.ts:271–348](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/admin-support.test.ts#L271-L348>), [backend/tests/admin-support.test.ts:349–395](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/tests/admin-support.test.ts#L349-L395>) — 测试源码覆盖只读上下文拒绝其他端点、独立正文权限/私有拒绝及撤销；未本轮执行
  - [backend/src/operational-readiness.ts:11–38](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/operational-readiness.ts#L11-L38>) — 运行依赖就绪检查与正式资格单列，明确不认证长期可用或恢复
  - [main/docs/technical/51-controlled-read-only-support.md:3–19](<../../../../docs/technical/51-controlled-read-only-support.md#L3-L19>), [main/docs/technical/51-controlled-read-only-support.md:39–45](<../../../../docs/technical/51-controlled-read-only-support.md#L39-L45>) — 有界客服身份/期限/授权/回归与生产全矩阵边界

## 复建与只读核对

在main仓库根目录执行（实施者未运行；交lead整批验证）：

~~~sh
python docs/tools/current_scope_206.py --check
python -m unittest discover -s docs/tools/tests -p test_current_scope_206.py
# 若需对比复建，只能指定新的专用目录；不存在时独占创建，已有任一输出即拒绝。
python docs/tools/current_scope_206.py --write --output-dir docs/quality/development-round-206/rebuild-review
~~~

--check仅比较确定性字节及约束，缺失/漂移返回非零，不写任何文件；默认无参数同--check。--write不提供覆盖开关，拒绝旧205目录、任意外部目录及已存在输出。
显式--verification-evidence可读固定final-verification回执；不自动发现/读取。仅DEV/DOC可据通过检查与精确SHA变为verified，输出必须写到新的专用子目录；原pending不覆盖，所有full验收仍false。
独立unittest仅临时目录/提交数据，无服务、模型、业务API或production env；源码行号链接不等于运行验收。
