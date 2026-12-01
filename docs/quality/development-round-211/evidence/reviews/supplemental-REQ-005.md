# REQ-005 — 211只读补充核查

## 结论

**0 confirmed new finding / partial static slice。不是完整REQ验收，不是安全或absence结论。**

已加载 spec-to-code-compliance、audit-context-building、security-review。只读产品与现存测试；未运行tests/DB/API/服务/浏览器/虚拟化/push，未修改产品/测试/脚本/catalog。唯一nativePG复验归另agent。

权威：[01-srs.md:127](<../../workmate/main/docs/requirements/01-srs.md#L127>)；对照[current-scope.json](<../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>)中requirements[id=REQ-005]，仅提取此ID。

持续 Agent：保存名称、职责、品牌范围、工具范围及配置版本；后续任务能够复用，不依赖单一浏览器页面。

## 原身份不变

owner：隐私/数据负责人＋DBA/QA；原映射组22、B09及original/full acceptance open保留；102/32/89原身份计数不变。本补充不改台账或close criteria。历史删除/恢复/保留开放验收不能当作REQ005持续Agent代码缺失。原close criteria原样保存于[supplemental-REQ-005.json](<../../analysis/development-211/supplemental-REQ-005.json>)。

## 已核实际链

- 后端：构造name/instructions/role/tool subset/fixed brand/runtime refs → agents+agent_versions；现存conversation.agent_version → getAgentVersion → freezeWorkContext → enqueueTask → parameterized tasks.input_context。选定callee/SQL已读，不以函数名代替行为证据。
- Web：读取保存agents/version；按agent ID建立后续会话；delegate经保存的conversation绑定版本。
- Extension：恢复receipt/server conversation；先持久receipt再向/v1/tasks提交boundAgentId+conversation_id；canonical校验owner和agent一致性后读取会话固定版本。
- Desktop：实际conversations路由是LocalAgentWorkspace，cloud conversation ID是CloudWorkspaceLink。native create传role且保存session显示optional specialist；完整bridge/native saved-specialist链未追完，列unknown，不报缺失。

## Proof（8项，现存断言未执行）

| ID | 类型 | actualfile | 范围/结论 |
|---|---|---|---|
| P1 | actualfile | [persistent-work.ts:93](<../../workmate/backend/src/persistent-work.ts#L93>) | 93-231；Server constructs name/instructions/role hash/tool subset/brand/runtime refs and persists agents+agent_versions. |
| P2 | actualfile | [canonical-tasks.ts:428](<../../workmate/backend/src/canonical-tasks.ts#L428>) | 428-495；Owns conversation, rejects agent mismatch, reads conversation.agent_version, freezes context and enqueues. |
| P3 | actualfile | [task-service.ts:265](<../../workmate/backend/src/task-service.ts#L265>) | 265-311；Parameterized tasks INSERT stores conversation/private owner/input_context including options.context. |
| P4 | actualfile | [persistent-work.tsx:90](<../../workmate/web/src/persistent-work.tsx#L90>) | 90-108；Reads saved agent/version list and starts conversation by agent ID. |
| P5 | actualfile | [conversation.ts:292](<../../workmate/extension/src/conversation.ts#L292>) | 292-325；Persists receipt before mutation and delegates via /v1/tasks with boundAgentId and conversation_id. |
| P6 | actualfile | [main.tsx:830](<../../workmate/desktop/renderer/src/main.tsx#L830>) | 830-842；Actual specialists route is Specialists; conversations is LocalAgentWorkspace; cloud conversation IDs route to CloudWorkspaceLink. |
| P7 | actualfile | [local-agent.tsx:304](<../../workmate/desktop/renderer/src/local-agent.tsx#L304>) | 304-312；Native create sends tenant/project/role; saved session UI displays optional specialist name/version. Native binding chain not fully followed. |
| P8 | testassert | [persistent-work.test.ts:346](<../../workmate/backend/tests/persistent-work.test.ts#L346>) | 346-433；Existing assertions: append v2/history old instructions; CAS409; non-owner403; tool escalation400; other kernel400; old conversation v1; deduplicated task; persisted input_context.agent_version=1. |

P8只证明现存断言存在，不能称本轮pass。SQL表/FK schema和worker工具交集做过支持性有界阅读，但不增加proof条目，也不外推全部迁移/执行路径。

## 未查与边界

- No safety/vulnerability/absence verdict; 0 confirmed findings is not complete coverage.
- Desktop LocalAgentWorkspace -> bridge/native session -> desktop-executions saved specialist binding not fully audited; role-only create payload is not absence proof.
- No dynamic page close/restart/cross-client/version-adoption acceptance.
- All alternate copy/template/adoption/group/default assistant paths and later SQL migrations not exhaustively checked.
- Role/brand/runtime/skill callees beyond selected snippets not exhaustively checked.
- Existing tests read only; none run. Native PG owned by another agent and untouched.
- Historical deletion/backup/lifecycle open acceptance is retained metadata, not REQ005 code absence.
- No original close criteria or B09 closed.

## 反证与时间边界

new candidate=0；confirmed=0；没有可交独立反证的完整合法反例sequence或已证缺失guard。Desktop未追完仅为unknown。原冻结源码不据未知改动。

**时间说明：超过8分钟目标**（始03:34:29+08:00；收口2026-12-01T19:46:09.559Z）。原因包含报告准备及一次run_code解析失败；不冒充按时完成。已停止扩搜，唯一写入为本md/json。

机器记录：[supplemental-REQ-005.json](<../../analysis/development-211/supplemental-REQ-005.json>)。
