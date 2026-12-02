# REQ073-C1 角色资格代码反证（215轮）

**裁决：INCONCLUSIVE；coverage=partial，actual=unknown。** 已读实现允许依赖就绪与资格未验证并存，但实际 Web 将其表述为“可检查选用”，并明确完整专业交付仍待验收。没有建立“available 列表被计入至少12个专业合格角色”的完整消费链，因此不能仅凭 available/ready 名称判定专业资格准入缺门；本次也不把候选全局判为 FP。

静态只读预算：8分钟，最多7个实际规格/源码文件；实际读取4个（3源码+1 SRS），另读1份受控 authority，保守合计5个。未达文件 cap；实际读取约6分25秒停止，首份报告落盘约8分28秒，报告收尾超过8分钟，明确记为时间预算偏差。超时后未新增规格/源码读取，不扩查全库。仅写本 Markdown 与[机器报告](<D:/dev/copypaste/企业agent/analysis/development-215/role-qualification-code-refutation.json>)；无 tests/build/app/DB/API/浏览器/网络/进程管理/虚拟化调用，无生产、测试、QA修改。

## 原合同与候选

[SRS](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L195>) REQ-073要求至少12个不同且可直接选用的专业角色，未验证、禁用及重复改名不得计数；同文202行要求角色运行证据，197行要求固定Codex/Skill版本。这些要求没有被试用入口替代。

[受控 authority](<D:/dev/copypaste/企业agent/analysis/development-215/additional-authority-bindings.json#L829>)把REQ073列为confirmed mandatory，851行专业签收人为客户＋角色负责人；868–872行明确目录数、依赖可用数、样例数和专业资格数必须分列，至少12个角色需真实brief、交付、费用、修订/异常、客户review和专业签收。907行直接说明“不把可用模板当作客户专业合格”。它是控制/历史状态记录，不是本轮live证明。

候选主张：seed unverified、列表available缺qualification gate、preflight ready与unverified并存，可能错误计入12个专业可用角色。成立需要实际计数或专业资格声明consumer，不能由字段名称代替。

## 实际完整链与反证

1. [catalog源码](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L696>) publicConfigured实际调用public和available，应用角色/Skill禁用；757–861行available检查服务、价格和required媒体配置，870行仍返回qualification=pending_live_validation。其“配置可用”与“专业合格”是不同维度。
2. [模板后端](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L217>) presentationContext调用publicConfigured，并在242行读取role_acceptance_counts()。present于297行另附qualification_evidence；284–307行available由配置、禁用、固定runtime/hash、工具和能力决定，未把qualification_evidence用于available。seed153行qualification_state=unverified。
3. 同一后端493–551行GET /v1/agent-templates真实选择模板并调用present；[Web caller](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L220>)220–228行请求该列表，247–260行只排序/筛选/截取，没有专业计数聚合；315–325行将available渲染为“可检查选用”/“可模拟试用”，没有“12个专业已合格”声明。
4. [Web资格声明](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L513>)513–523行在qualification_state非qualified时明确“此模板尚在试用验证阶段；完整专业交付仍待验收”。620–626行ready文案只说当前依赖可用，创建时重检。因此这里存在具体反证：界面没有把available转换为专业验收通过。

创建链也已读：[Web](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L425>)fresh要求ready且未过期，449–473行请求preflights或instances，563–568行提交；[后端实例化](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L681>)重新assess并于693行要求ready，708行调用createSpecialist。assess321–446行检查项目写权限、角色hash、固定runtime profile/pinned_version、禁用、方案、能力、工具、精确Skill版本/hash、品牌和云Codex，448–465行返回依赖状态与unverified。**这证明可创建是配置/依赖门槛；不证明创建即专业发布，也不证明最终callee没有其他约束。** createSpecialist和方案/runtime实现未读，禁止臆断。

## 四种数量与unknown

| 事项 | 本轮结论 | 理由 |
|---|---|---|
| 目录角色总数 | unknownactual | 未读实际角色JSON、未取live列表，不复制authority历史数量当现况 |
| 依赖可用数量 | unknownactual | available算法已读，实际配置/数据库未读 |
| 样例/验收通过数量 | unknownactual | 只见role_acceptance_counts()调用，SQL定义与数据未读 |
| 专业合格数量≥12 | unknownactual，保持开放 | 未读专业计数consumer，无客户专业签收/完整运行证明 |

role_acceptance_counts()可能是独立专业/样例统计入口，但函数名本身不证明其资格合同。它的定义、qualification_evidence消费、专业发布资格/计数链未建立，属于明确未覆盖；不能说全局不存在，也不能假定已经完备。

固定Codex pin检查在assess341–347行可见；本轮未运行任何内核或核对实际pin。客户专业signoff和固定pin均不伪造为已通过，19角色/50Skills、示例数、配置ready都不能关闭原专业验收范围。

## 裁决边界与复核

候选作为产品资格/规格一致性问题保留INCONCLUSIVE，不确认安全漏洞；无攻击者控制、实际安全影响或执行PoC证据。遵从用户范围，未跑skill工作流脚本、tests或全库扫描，也未新增下级代理。fp-check的TP门槛未达，不因无法执行就把未证候选强判FP。

已支持的替代解释是“未合格候选可创建以进行真实验收”，Web也明确提示此状态。若修复，仅应在确证的专业发布/专业计数链落实真实资格，不应为帮用户验收而全禁未验模板。

读取账本：

- [SRS](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)：170–229行，1个规格。
- [模板后端](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts>)：1–737行，1个源码。
- [Web模板](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx>)：1–663行，1个源码。
- [catalog源码](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts>)：1–105、650–875行，1个源码；import中的catalog.js是解析名，实际源码是此TS文件。
- [authority](<D:/dev/copypaste/企业agent/analysis/development-215/additional-authority-bindings.json>)：1–230、829–909行及精确模式命中，控制记录不冒充live证据。

初始路径发现有root glob超时、猜测子路径不存在；不据此推断实现不存在，随后使用parent提供的精确路径。catalog精确检索一次正则无效后已改正；结论来自实际read，不来自失败搜索。未继续扩查其余仓库、SQL或执行callee。

候选1：TRUE POSITIVE 0，FALSE POSITIVE 0，INCONCLUSIVE 1；完整专业验收关闭0。
