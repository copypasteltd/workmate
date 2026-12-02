# REQ-076 补充静态审查 — FINAL

**结论：partial；本轮 runtime_pass=false。** 7/7 个实际源代码/规格文件内，正向 caller→callee→enforcement 及负向拒绝/撤销链已有静态证据。未知响应后关闭并重开弹窗的操作身份丢失列为 C076-1 候选，已先发 lead，未独立反证、未运行复现；不晋升已确认问题。

只输出本报告及 [supplemental-REQ-076.json](<D:/dev/copypaste/企业agent/analysis/development-216/supplemental-REQ-076.json>)。未改产品/tests/QA；未运行 tests/build/app/DB/API/进程/网络/浏览器/virtual，未全树hash。达到7文件上限即停止扩图。6分钟目标未达，至双报告写入约9分48秒（含读取截断恢复与报告写入失败恢复）；已停止扩图，未把超时当absence。

## 权威与保留

先精读 [authority-bindings.json:296](<D:/dev/copypaste/企业agent/analysis/development-216/authority-bindings.json#L296>)–586完整行并保存，再读产品源码。JSON保留 authority_row 与逐行原文。[01-srs.md:198](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L198>) 原文：

> 角色选择与创建：首页、Agent 页面、能力中心共用分类/搜索目录，展示能力、示例、产物及缺口；使用已发布版本时实例化并绑定允许依赖，缺资料在原会话补齐，重复操作不重复创建。

owner：客户专业签收人＋产品/角色负责人

current.remaining 原值：

> 至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。
> 19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。

current.close_criteria 原值：

- 至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。
- 验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。

acceptance 原值：

```json
{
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
}
```

原102/32/89、061–072未定、059 optional、095的12 accepted均未改。该行内original_TC095_acceptance_retained=false按原样保存，不据此改其他REQ/TC。214已发布PG34/Admin34/六端20仅作为委派给定历史边界，本轮未读日志/重跑，不转记runtime pass。可创建与专业合格分开；073独立查中，不全禁create。

## 唯一正向主链与负向/撤销链

1. [main.tsx:1130](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L1130>) 首页实际渲染 RoleCards(limit=4)，同文件1171–1220角色目录传入filter/search，经真实wrapper到 [role-templates.tsx:168](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L168>)，220–240构造project/category/q并fetch同一目录；后端 [agent-templates.ts:493](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L493>)–549对同一目录表过滤。此处依据import/render/fetch/SQL，非组件名重复。
2. [role-templates.tsx:435](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L435>) 固定所选template.version；449–488分开preflight/create的body-key slot。[agent-templates.ts:655](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L655>) 先projectAccess(write)，669–680再replay；682–699按精确版本重新检查依赖，非ready409，再708–729调用createSpecialist。
3. [persistent-work.ts:93](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L93>)–231固定Codex/profile/version、role_hash、skill version/hash/installation、tools角色子集、template版本/hash，并写agent/version及调用skill binding。安装/绑定callee未读，不用函数名代替其全部enforcement。
4. 同文件387–497冻结agent_version/role_hash并按旧版本解析；909–947设置编辑追加版本，绑定变化要求ADOPTION_PREVIEW_REQUIRED。[runtime-profiles.ts:156](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime-profiles.ts#L156>)–224对pin、禁用、fallback及capability撤回/变化拒绝。队列/worker/resume callee未读，旧run全生命周期仅partial；pin mismatch不伪造执行。

- [access.ts:7](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L7>)–78读取active membership/authVersion/project写权，在实例handler的replay之前执行。并发撤权、session撤销、运行中撤权unknown。
- [access.ts:99](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L99>)–150按actor/action/key加锁；canonical input不匹配409；revoked_at墓碑410且不重跑。实例input含tenant/project/template_version/overrides，action含模板id。缓存响应跳过依赖重查不等于新创建/运行授权。
- [agent-templates.ts:329](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L329>)–465的新create检查role/runtime/capability/skill，缺项非ready，693–699在insert前拒绝。[role-templates.tsx:513](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L513>)–523资格提示与620–649依赖预检创建分开。

## 候选 C076-1：未知创建响应后的弹窗重开

状态 candidate_pending_independent_refutation；已先发lead（messageId 92d3dff1-c4d7-4060-8c2f-7b3cd2f98295）。

1. Authorized actor selects same tenant/project/published template version and settings; ready preflight.
2. instances commits agent and replay server-side but browser does not observe response.
3. User closes setup and reopens same template with identical settings.
4. New setup ref produces new Idempotency-Key; new key invokes another create effect.

具体缺门：[role-templates.tsx:372](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L372>)–377条件挂载并以onClose清空selected；404–408的replay仅useRef；449–468新ref生成新UUID；474–488未知错误只在当前挂载保留key。后端 [access.ts:107](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L107>)–135只保护同actor/action/key，新key进入effect；[persistent-work.ts:193](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L193>)–221每effect INSERT新agent/version。SRS198“重复操作不重复创建”在未决操作跨弹窗恢复场景可能不成立。

反证已考虑：同弹窗同body重试复用key，lock防重复点击，后端同键lock/replay阻止重复effect；合法创建多个同名专家不应禁止。本候选仅指服务端提交但客户未知结果的操作恢复。API wrapper/外部持久化身份机制未读，lead需独立反证；未读不能当absence。

## Unknown 与验收界限

- **U1 Unknown response same-key recovery — partial。** Mounted retry and backend same-key replay are read; close/reopen/reload durable identity unresolved (C076-1).
- **U2 Permission revocation — partial。** Current membership/authVersion/project write checks precede replay; concurrent timing, live session invalidation and runtime in-flight revocation unread. Cached replay skips dependency reassessment but does not create again.
- **U3 All three directory entry points — partial。** Home and /app/roles real render/fetch chain read. /app/specialists route/import only; its implementation and capability-center caller unread; no absence claim.
- **U4 Missing business information completed in original conversation — unknown。** Conversation message context and enqueue call read; task tool/dependency input completion handlers unread. Same conversation route alone does not prove full behavior.
- **U5 Old-run identity after profile change — partial。** Frozen agent version/context, append-only version creation and pin/capability guards read; task persistence/worker/resume consumers unread. Legacy unbound versions return null at runtime-profiles:185; no universal lifecycle or runtime pass.
- **U6 Allowed skills and published version enforcement closure — partial。** Version selection/rejection and bound data/calls read; catalog, plans, skill lifecycle, runtime adapter and DB transaction implementations unread. No runtime state or DB constraints inferred.

完整owner/current.remaining/close_criteria/acceptance均保留。无本轮runtime通过、全角色专业资格或完整验收关闭结论。

## 实际文件预算

|#|实际源/规格文件|读取行段|
|---|---|---|
|1|[01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)|195–199|
|2|[role-templates.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx>)|1–663|
|3|[main.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx>)|1–95,630–704,857–886,1100–1244|
|4|[agent-templates.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts>)|1–737|
|5|[access.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts>)|1–157|
|6|[persistent-work.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts>)|1–300,379–523,876–970,1164–1310|
|7|[runtime-profiles.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime-profiles.ts>)|1–27,152–224|

权威JSON、两份报告及已加载技能指引不计产品源/规格预算；glob只发现路径不作为内容证据。完整权威首读受返回字节截断而解析失败，后exact296–586完整恢复保存；一次已读文件grep失败，不支持任何absence结论。

## 静态证据索引

- **E1 observed_static。** Home and /app/roles have actual import/render→shared catalog fetch→backend catalog SQL, not duplicate-name evidence. [main.tsx:28](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L28>)；[main.tsx:871](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L871>)–875；[main.tsx:1122](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L1122>)–1131；[main.tsx:1171](<D:/dev/copypaste/企业agent/workmate/web/src/main.tsx#L1171>)–1220；[role-templates.tsx:168](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L168>)–240；[agent-templates.ts:493](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L493>)–549
- **E2 observed_static。** Exact selected version, project write gate, scoped replay, current dependency assessment then non-ready rejection before createSpecialist. [role-templates.tsx:435](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L435>)–482；[agent-templates.ts:206](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L206>)–215；[agent-templates.ts:321](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L321>)–465；[agent-templates.ts:648](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L648>)–730
- **E3 observed_static_with_unread_callees。** agentDefinition fixes Codex/profile/version, role hash, skill digest/version/installation, allowed tool subset; createSpecialist records template provenance; persistSpecialist writes agent/version and invokes bindAgentSkills. [persistent-work.ts:93](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L93>)–231
- **E4 observed_static。** Membership/project write gates precede cached replay; actor/action/key lock plus canonical input conflict guard; deleted saved responses retain non-rerunnable tombstone. [access.ts:7](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L7>)–78；[access.ts:89](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L89>)–150；[agent-templates.ts:655](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L655>)–680
- **E5 partial_static。** Settings append a version, changed bindings require explicit adoption; context freezes agent_version/role_hash and resolves exact version; fixed runtime/capability mismatch rejects. Queue/worker/resume consumers unread. [persistent-work.ts:260](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L260>)–293；[persistent-work.ts:387](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L387>)–497；[persistent-work.ts:909](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L909>)–947；[persistent-work.ts:1245](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1245>)–1280；[runtime-profiles.ts:7](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime-profiles.ts#L7>)–24；[runtime-profiles.ts:156](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime-profiles.ts#L156>)–224
- **E6 observed_static。** Creation eligibility and professional qualification are separate: UI evaluation warning and dependency-checked create; no blanket ban on unqualified roles. [role-templates.tsx:513](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L513>)–523；[role-templates.tsx:620](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx#L620>)–649；[agent-templates.ts:295](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L295>)–308；[agent-templates.ts:452](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L452>)–465
