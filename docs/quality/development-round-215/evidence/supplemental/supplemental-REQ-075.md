REQ-075 静态补充报告 — FINAL

时间约束偏差：采样起点20:13:59，双报告首次写成20:20:54（约6分55秒），超出6分钟约55秒；不声称满足时间上限，已停止扩图。

结论：partial（有界静态实现已证实，实际内核加载及完整专业验收仍开放）。本轮仅检查一条云端 caller→callee→enforcement 与负向/撤销链，达到保守计数 7/7 文件后停止扩图；没有执行 Codex、tests、build、app、DB、API、进程、网络、浏览器或虚拟化，没有全树 hash，也没有改产品、tests 或 QA。

权威为 [authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-216/authority-bindings.json#L5>) 的 requirements.find(id===REQ-075) 完整 row（5–295）和 [01-srs.md:197](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L197>)。完整 row 已原样保存在 [配套 JSON](<D:/dev/copypaste/企业agent/analysis/development-216/supplemental-REQ-075.json>) 的 authority_row。SRS 原文：

> Codex 技能执行：所有角色由 Codex 发现并在相应步骤加载绑定 Skill，固定内核/技能版本及摘要，记录实际加载/工具调用；客户无需逐包配置，缺失必需技能阻止该步骤，模板定制及恢复不得切换其他内核。

owner 原样：客户专业签收人＋产品/角色负责人

current.remaining 原样：

> 至少12角色逐个真实业务brief、修改和越权/依赖异常，真实文件/版本/费用与客户review/人工专业签收。
> 19角色/50 Skills完整资格矩阵仍按原范围保留；目录数、依赖可用数、样例通过数与专业资格数分列。

current.close_criteria 原样：

- 至少12个不同角色均有绑定版本的真实任务、交付、实际费用、修订及异常证据，客户review accepted并由专业人员签收。
- 验收记录可审计/撤回，目录/依赖/功能样例/专业资格四种计数不混用；完整19/50范围不自动关闭。

acceptance 原样：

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

一条已读正向链：

1. [Worker.run](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L457>) 只接 queued/cloud 任务，500–525 在 claim/start 前调用 ensureEnabled、assertTaskSkills 等门。[Catalog.boundSkills](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L741>) 按 key/version 找包，调用 verifySkill（621–649）验证路径约束、realpath 和内容摘要，缺包/变更立即抛错。
2. [worker.ts:683](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L683>) 取得 bound 后，685–691 先发 skills.loaded（key/version/sha256）。692–730 获取实际配置 context 并收窄角色工具。[resolveWorkContext](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L451>) 读取项目/专员上下文，483–497 调用 runtime 校验并显式拒绝 kernel≠codex 或 role_hash 不同，603–614 返回授权 instructions/role/digest。未读其所有下级 helper，不能把函数名当完整证明。
3. [worker.ts:731](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L731>) 实际调用的是 runtime.start，而非假设名称 runtimeAdapter.run；传入 task prompt、workspace、skills:bound、selection、signal、onEvent:emit 和 tools。
4. [runtime.ts:94](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L94>) 固定版本检查在187运行；255–266把每包写入 workspace/.agents/skills/<key>/SKILL.md 并构造 type:skill/name/path；[turn/start](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L675>) 的 input 真正包含这些 typed Skill 和文本。647–671 对 thread start/resume 回包检查 thread/model/provider，682记录 runtime.turn。这里证明真实静态调用接线，不是本轮运行成功。
5. [runtime.ts:480](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L480>) 从真实 item/tool/call RPC 取已注册工具，检查 accepted/current thread-turn/namespace/callId/abort，495调用 tool.run，再发 completed/failed/recovered 等事件；日志含 call_ref、arguments_sha256，成功事件位于返回并经 assertDeliveredToolResult 后。worker 的 emit（645–668）检查 fencing 并调用 event(tx,...)。event 持久化实现和 TaskBusinessTools 下级执行实现未读，边界保持 unknown。

一条负向/撤销链：

- 缺包、路径逃逸或内容变更：Catalog.boundSkills/verifySkill → SKILL_MISSING/SKILL_PATH_INVALID/SKILL_INTEGRITY_FAILED；Worker 启动前的 assertTaskSkills 也走此 callee。
- 平台停用：Catalog.ensureEnabled（674–695）→ ROLE_DISABLED → Worker 526–543 取消或 reconciling，未进入 adapter。
- 项目卸载/安全撤销：[skill-lifecycle.ts:438](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L438>) 的管理入口校验权限/版本，494–507 写 uninstalled/revoked 与 enabled=false；[assertTaskSkills](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L217>) 比对 frozen task bindings 与安装/包状态/版本/摘要，抛 SKILL_REVOKED。Worker 在501启动前、591 heartbeat、1139请求授权、854最终提交重复检查；heartbeat 613–637 abort，最终提交877–880取消并清空文本。请求授权 callback 接入已见，但下级业务工具实际调用此 callback 的 callee 受 cap 未读。
- 普通 enabled=false 与安全撤销有意区分：provisionRoleSkills（79–115）在 forNew 时拒绝新工作，冻结任务说明163及217–251保留已接受任务，不因普通 disable 自动改绑/撤销。不能把该正常保留语义报成缺门。
- 固定内核 mismatch：runtime.version 抛 CODEX_VERSION_MISMATCH，发生在技能落盘和 turn/start 之前；本轮没有运行或替换版本来制造通过。

加载日志能证明的事实与限制：

skills.loaded 是服务端已经解析/验证包的准备事件，其发出早于 runtime.start，不能单独证明 Codex 实际加载。typed input 证明调用方会提交 Skill；runtime.thread/turn 在真实观察时证明 RPC 进展，仍不是逐包加载/应用回执。runtime.tool.completed 是工具执行分支返回后的收集点，可记录特定 task/thread/turn/call 与参数摘要，但没有 Skill 归因，不能证明某一 Skill 被模型使用，更不能证明角色专业合格。本轮只读代码，没有取得真实 task event 日志或内核回执。已读 onLine（451–566）没有处理逐 Skill native load acknowledgement；这仅是该 dispatcher 范围的事实，不是全系统 absence。

候选 C075-01（已先发 lead，待独立反证，非确认安全漏洞）：合法序列是 bound 校验成功 → worker683–691写 skills.loaded → worker731进入 adapter → runtime94–105/187因固定版本 mismatch 退出 → runtime255–266及675–680均未到达。缺口为 skills.loaded 不依赖 native per-Skill 加载确认。反证是成功路径确实写盘并提交 typed Skill，工具调用也有独立事件；该事件可能本来只表示服务端准备，因此命名本身不构成漏洞。结论仅为不能用这一事件独立签收“Codex实际加载所有Skill”。

覆盖清单（保守把 authority 算入 cap）：

- [authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-216/authority-bindings.json>)：5–295；完整 REQ-075 authority row，原样保存。
- [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)：197–197；精确 SRS 需求。
- [worker.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts>)：457–563、568–637、645–761、830–880、1131–1257；实际 caller、事件出口、配置及撤销重检。
- [runtime.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts>)：94–105、108–187、195–234、250–281、451–570、625–687；固定内核门、技能落盘、typed input、RPC事件处理。
- [skill-lifecycle.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts>)：79–253、438–524；预装、冻结、缺失/撤销门与修改入口。
- [catalog.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts>)：621–649、668–695、741–755；实际 boundSkills/verifySkill/ensureEnabled callee。
- [persistent-work.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts>)：451–614；实际 resolveWorkContext 配置 callee。

保留边界：未读的 event/TaskBusinessTools/assertAgentRuntime 等下级调用保持 unknown；Desktop、extension、全部模板恢复分支、19角色/50Skills完整资格矩阵均未扩图。214已发布的真实 PG34/Admin34/六端20仅保留为用户提供的历史事实，未在本轮复跑，不作为216 runtime pass。原102/32/89、061–072未定、059 optional、095的12 accepted均未修改；REQ-075当前 authority row 中 acceptance.full_scope.open及original_TC095_acceptance_retained=false也原样保存，二者不能混用。

读取限制说明：一次宽读取的 authority 文本未覆盖全文，解析失败后改读完整5–295对象成功保存；一次 grep 正则被工具拒绝后改用简单表达式成功。均未解释为 absence。技能仅用于核对方法，未运行其脚本或增开输出。唯一落盘产物是本 Markdown 和配套 JSON。
