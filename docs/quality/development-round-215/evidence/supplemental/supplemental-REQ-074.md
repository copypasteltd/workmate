# REQ-074 补充静态审查（215）

结论：**partial / unknown，0 confirmed，0 candidate，原完整验收 open。** 只读核验 1 条角色选包→callee→版本/hash及项目安装 enforcement 链，另记录任务冻结、撤销 helper 与运行适配器的已读局部。没有将缺失的 task/worker caller 桥拼接为真实 E2E。

权威为 [215 authority:1120](<D:/dev/copypaste/企业agent/analysis/development-215/additional-authority-bindings.json#L1120>) 的 REQ-074 完整对象（1119–1409），完整原对象逐字段保存在 [本报告 JSON:1](<D:/dev/copypaste/企业agent/analysis/development-215/supplemental-REQ-074.json#L1>) 的 authority.requirement_row_verbatim。SRS 由精确 grep 定位后实际读取 [01-srs.md:196](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L196>)：

> 可执行技能组合：每个角色绑定精确版本的必需/可选 Skill、工具、输入输出、流程及验收；发布验证包、依赖和运行约束，不能仅靠角色提示词或换名称构成专业模块。

## 原开放范围原样保留

下列 owner、acceptance 与 current 为原 row 的原值；本轮只附加静态证据，不改 authority。

```json
{
  "owner": "客户专业签收人＋产品/角色负责人",
  "acceptance": {
    "original_bounded": {
      "status": "open",
      "scope": "original_requirement",
      "reexecuted_this_round": false,
      "revoked": false
    },
    "full_scope": {
      "status": "open",
      "closed_this_round": false,
      "original_TC095_acceptance_retained": false,
      "scope": "original_full_acceptance_or_conditional_scope_not_signed_off"
    }
  },
  "current": {
    "status": "已有实现/证据；原完整验收未全部闭合",
    "implemented": "19角色/50Skills与累计12/12代表样例不等于至少12角色专业合格",
    "remaining": "至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。\n19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。",
    "close_criteria": [
      "至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。",
      "验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。"
    ],
    "evidence_scope": "repository_static_review_and_historical_receipts",
    "runtime_reverified_this_round": false
  }
}
```

102/32/89、未定061–072、optional059、REQ095原12accepted均不变；acceptance delta=0。固定 Codex 真 E2E、原生实际加载以及客户专业签收继续 open，不执行。

## 有界 caller → callee → enforcement

1. [agent-templates.ts:395](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L395>) 的模板依赖检查调用 catalog.boundSkills(role)；种子模板还固化 key/version/content_hash/required、工具、输入、步骤、交付与验收字段（94–132）。
2. [catalog.ts:741](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L741>) 的 boundSkills 精确比较 role binding 的 key/version，缺包抛 SKILL_MISSING，随后真正调用 verifySkill。[catalog.ts:634](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L634>) 约束 realpath 在包目录，并比较读取内容 SHA-256；不匹配抛 SKILL_INTEGRITY_FAILED。本轮只读该算法，没有运行 hash。
3. [skill-lifecycle.ts:20](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L20>) 的版本 ID 从 key/version/sha 派生。[agent-templates.ts:397](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L397>) 要求数据库版本 verified、content_hash 精确匹配，并以 input.project_id 查询最新 installation；移除/禁用不报告 ready。无安装在此是可供 provision 的状态，不能误报无安装绕过。
4. [skill-lifecycle.ts:80](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L80>) 的 provisionRoleSkills 以 project 锁和 project_id+versionId 查询/自动配置从未安装的依赖；已移除或撤销及新任务 disabled 拒绝。[skill-lifecycle.ts:164](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L164>) 的 freezeTaskSkills 用 task tenant/project 固化 installation、skill version 和 hash，并与 agent 精确绑定比较。
5. [runtime.ts:255](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L255>) 确实将 ctx.skills 内容写入工作区技能文件，并生成 type:skill/name/path；[runtime.ts:675](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L675>) 的 turn/start 输入是 [...skills, text prompt]。技能通过 turn RPC 输入；spawn CLI 参数是 app-server --stdio --strict-config，不能写成 CLI 参数携带技能。

**切边：**task configured skill bundle 的构造及调用 runtime.start 的生产 caller 没有进入本次范围；因此步骤4至5只分别证明局部行为。项目权限 helper 的实现、DB RLS/约束及 task 来源也未读，projectAccess 的名称不证明完整隔离。

## 负向与撤销（全部为静态推演）

| 条件 | 已读拒绝门 | 限度 |
| --- | --- | --- |
| 绑定的 key/version 包缺失、内容 hash 不一致 | boundSkills / verifySkill 拒绝；[catalog.ts:741](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L741>) | 未执行包加载 |
| 安装已移除、撤销、新任务 disabled | provisionRoleSkills 拒绝；[skill-lifecycle.ts:107](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L107>) | 未执行 DB/任务 |
| agent installation/version 变化 | freezeTaskSkills 抛 AGENT_SKILL_BINDING_CHANGED；[skill-lifecycle.ts:179](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L179>) | 上游身份授权 unknown |
| 冻结后安装撤销、包状态不verified、当前hash漂移 | assertTaskSkills 重查并抛403 SKILL_REVOKED；[skill-lifecycle.ts:217](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L217>) | 是否在每次运行/工具调用前必经及在途时序 unknown |
| 安全撤销操作 | change 有 tenant/project manage 调用、project一致性与版本门，写 revoked+enabled=false；[skill-lifecycle.ts:456](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L456>) | helper本体未读；未执行请求 |
| 已接受任务的普通 disabled | forNew=false 与 assertTaskSkills 不因 enabled 改变旧冻结任务；[skill-lifecycle.ts:163](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L163>) | 属已读设计，不能等同security revoke |
| 跨项目复用或错配 | 已读安装查询/冻结含project、路由project一致性 | 完整授权/RLS未读，不确认为已防或已绕过 |

[agent-templates.ts:464](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L464>) 明确返回 qualification_state: unverified。技术包存在、ready、显式 skill 输入和能力样例均不自动构成实际 native 加载、专业角色资格或完整验收。固定版本比较见 [runtime.ts:94](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L94>)，本轮不执行。

## Unknown 与停止理由

- **U01 freezeTaskSkills/assertTaskSkills -> task configured skill bundle -> CodexRuntimeAdapter.start(ctx)**：调用这些helper及组装ctx.skills的task/worker caller不在五文件范围，未继续扩图；未证明生产启动和每次业务动作必经重检。
- **U02 项目隔离**：观察到projectAccess与project_id限定及冻结project；access实现、DB RLS/约束、上游task来源未读，不能从名称推定跨项目/跨tenant隔离已闭合。
- **U03 安全撤销时序**：撤销更新与assertTaskSkills拒绝逻辑可静态对应；在途撤权、旧native会话、后续命令与每次模型/工具请求重检caller未审，仍unknown。
- **U04 固定Codex真实原生加载**：写包和显式skill turn输入是静态能力证据；没有执行回执，不能证明native实际发现、加载、遵循或真实E2E。保持open且不exec。
- **U05 角色包/专业资格全范围**：未读实际role/package定义、发布验证资料或真实业务资格记录，不枚举角色数，不将目录/技能数或代表样例转换为资格。

无可确认新缺陷候选；没有独立反证，因此不标 confirmed。以上 unknown 均来自未读调用边和本次禁止运行的证据边界，不以函数名称、读取失败、超时或未读文件宣称 absence。

## 审查范围与控制材料纠正

实际 spec/source **5/7**：[01-srs.md:196](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L196>)、[agent-templates.ts:87](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L87>)、[catalog.ts:630](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L630>)、[skill-lifecycle.ts:18](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L18>)、[runtime.ts:28](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L28>)。仅对这五文件读取有界行；不扩展 task/worker/access/role/package 图，不枚举 REQ073 角色数。

初次误定位到 [214同名控制材料:1](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-214/evidence/scope/additional-authority-bindings.json#L1>)，并读取其指向 [206历史074记录:24648](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L24648>)；已向 lead 报告并按其指定纠正到215 exact authority。旧控制材料不替代本轮原row，也不是产品缺陷。一次 runtime 子目录的 skill-lifecycle 读取失败后，按已读 import 改用现有根 src 路径；不作absence结论。

本轮未运行 tests/build/app/DB/API/进程/网络/浏览器/虚拟化，未产品/tests/QA写改，未全树hash，未检查或依赖remote SHA。唯一写入本Markdown及配套JSON。
