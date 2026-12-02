# REQ073-C1 独立规格反证

结论：**partial / unknownactual；候选未确认为新代码缺口，原完整专业验收保持开放。** 已证实“依赖配置就绪与专业资格未验证可同时存在”；未建立将此状态计入 REQ-073 至少 12 个合格角色的实际计数链。不能据此断言专业资格准入缺失，也不能确认目前角色数量合格。

## 权威边界

[01-srs.md:195](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md:195>) 的 REQ-073 明确规定未验证、禁用及重复改名条目不计入可用数量；同文件 [01-srs.md:202](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md:202>) 的 REQ-080 要求每个可用角色具有完整任务、产物修改、依赖/越权异常、版本、实际交付与费用的运行证据。[01-srs.md:184](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md:184>)（REQ-062）与 [01-srs.md:198](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md:198>)（REQ-076）描述模板选择/创建。所读条款没有明确写出“专业未签收的模板禁止创建任何试用实例”；不得把计数/发布资格规则自动扩成所有创建操作的禁令。

原 REQ-073 的 [additional-authority-bindings.json:838](<D:/dev/copypaste/企业agent/analysis/development-215/additional-authority-bindings.json:838>)、[additional-authority-bindings.json:868](<D:/dev/copypaste/企业agent/analysis/development-215/additional-authority-bindings.json:868>)、[additional-authority-bindings.json:871](<D:/dev/copypaste/企业agent/analysis/development-215/additional-authority-bindings.json:871>) 要求目录、依赖、样例、专业资格四种计数分列，客户 accepted review 与专业人员签收；原 bounded/full scope 都保持 open（854、860 行）。900、907 行明确受控样例不计专业合格，可用模板不等客户专业合格。历史 19/50、12/12、依赖数量只是该分析记录的历史叙述，本报告不作 live 数量断言。

## 实际生产者至消费者完整静态链

1. [agent-templates.ts:153](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts:153>)：seed 写入 qualification_state=unverified。
2. [agent-templates.ts:296](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts:296>)：present 展开 body，297 行另带 qualification_evidence；284–307 行 available 来自 disable、runtime pin、role hash、工具和 capability/配置状态，表达式不含专业 qualification 判定。
3. [agent-templates.ts:545](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts:545>)：实际列表路由将 selected rows 映射至 present。
4. [role-templates.tsx:224](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx:224>)：Web 实际 fetch 该列表，228 行保存 page。
5. [role-templates.tsx:315](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx:315>)：available 的用户标签为“可檢查選用 / Check availability”；模拟状态为试用措辞。
6. [role-templates.tsx:513](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx:513>)：qualification_state 不为 qualified 时，明确显示“此模板尚在試用驗證階段；完整專業交付仍待驗收”。
7. [role-templates.tsx:620](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx:620>)：ready 提示仅为“目前依賴可用，建立時會再次檢查”。

这条链证明 Web 消费的是依赖就绪并披露专业待验收；没有证明它宣称专业合格或至少 12 合格角色。对该 Web 文件定向查找 qualification、合格、簽收、12、十二、available、length，未发现 REQ-073 专业计数计算；该局部搜索不能证明全仓没有计数 consumer。

[catalog.ts:863](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts:863>) 的 public 同时输出 qualification=pending_live_validation（870 行）及配置 availability（872 行），也未宣称 qualified；未读取其外部消费者，不能把此公共字段命名直接定性为误计数。

## 创建与专业资格不得混为一谈

[agent-templates.ts:452](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts:452>) 依赖缺口为空时返回 ready，464 行仍返回 unverified。[agent-templates.ts:683](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts:683>) 在实例端点重做 assess，693–699 行按 ready 放行，再于708行调用 createSpecialist。此处未以资格字段阻断调用是真实局部观察；createSpecialist 实现未读，故也不宣称全部下游不存在其他控制。

[agent-templates.ts:329](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts:329>) 检查角色 hash、runtime profile、启用状态及 Codex pin；410–416 行检查 Skill verified 与 hash。固定内核/技能条件不能替代用户专业签收，也不能据此伪造资格。242 行查询 role_acceptance_counts、297 行返回验收 evidence，但 SQL 函数与任何法定 12 角色计数均未读取，不能把展示验收证据当作法定计数。

因此：原“unverified 仍可 create ⇒ 缺专业准入门禁”推论缺少相应禁止创建的权威条款；原“available ⇒ 误计入 12”推论缺少实际计数/专业资格声明 consumer。本候选应保持 unconfirmed；不升级安全 TRUE POSITIVE，也不声称全范围 FALSE POSITIVE 或需求闭合。

## 覆盖、限制与停止

本轮读取 4 个 actual spec/source（SRS、模板、catalog、Web）与 1 个分析权威文件；保守按 5/7 计，未达文件 cap；源码读取在限时内已停止，首份报告落盘时间超过 8 分钟约 13 秒，按时间 cap 立即收束为 partial / unknownactual。源码/规格范围：SRS180–205；模板1–737；catalog750–875；Web1–663；原权威绑定的 REQ073 段与定向搜索。技能已加载 fp-check/security-review/spec-to-code-compliance，依直接授权以单候选、只读、限时方式执行，不启用技能中的扩大调度/运行流程。

路径定位早期有一项根模式 glob 达到10000-file扫描预算、两项 workmate 级 glob 超时；它们没有产生源码内容或缺失结论，之后停止目录扩展并使用精确路径。本报告不声称全仓扫描完成。

未运行 tests/build/app/DB/API/浏览器/网络/进程/虚拟化，不修改 prod/tests/QA。未检查 live DB list、专业签收内容、部署角色计数；actual=unknownactual，所有 live usable/qualified 数量均为 unknown，不断言至少12，也不断言0。测试未运行不是准入缺失证据。原完整19角色/50Skills范围和专业验收开放状态不改变。

若后续要确认为误计数，所需证据是一个实际专业计数或 qualified 声明 consumer 将 unverified 条目纳入的完整链，以及将该 consumer 绑定至 REQ073 的权威语义；本轮不继续扩展。

开始：2026-12-02T12:11:38Z；报告生成：2026-12-02T12:19:50.857Z；首份报告落盘前耗时约 493 秒，超过 480 秒上限约 13 秒；此处如实记录超时，不称满足 8 分钟限制。
