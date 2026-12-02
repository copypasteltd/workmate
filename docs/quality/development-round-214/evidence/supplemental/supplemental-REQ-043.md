# REQ-043 — 补充独立静态 spec 检查（FINAL）

**verdict: partial；candidate_count: 0；whole_requirement_accepted: false。**

本轮只检查 REQ-043 的一条实际音频内部服务调用链，不是全仓安全审计；未运行 tests/build/DB/API/host/browser/network/Docker/WSL，未 hash 全树，未修改产品、测试、依赖、旧证据。所有观察均为静态源码，不是运行时/生产验收。三项指定技能已加载；本任务本身就是 lead 委派的单 REQ leaf，不运行会生成额外文件的通用 workflow。

## 1. 权威 spec 与当前 scope

- SRS：[01-srs.md:165](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L165>)。原文：统一 AI 路径：文本、图片、视频、语音、向量等所有 AI 请求经内部服务；工具脚本与后台执行同样受控。
- 完整 CLIENT01 已读：[03-client-execution-amendment.md:1–98](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L1-L98>)；第40、48、58、66–75行优先于旧 Desktop 云端默认。本机运行 Codex ≠ 本机部署模型；本机文件/命令 full-access 仍是要求，不能仅因有 full-access/shell 就报 AI 绕过。
- Scope 仅消费 [current-scope.json:14628–14921](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L14628-L14921>) 的 requirements.find(id === "REQ-043")。owner/remaining/close_criteria/acceptance **原样保留**。历史回执不当本轮重跑。
- 原102项/32组/89 mandatory、未定建议061–072、optional059、REQ095原十二条件 accepted 边界均不变；不按 priority 或后文新条目关闭任何范围。

### 原身份与开放项（不改归属）

```json
{
  "id": "REQ-043",
  "title": "公司统一 AI API",
  "priority": "P0",
  "origin": "existing_requirement",
  "optional": false,
  "mandatory": true,
  "confirmed_scope": true,
  "scope_identity": "confirmed_mandatory",
  "scope_decision": "confirmed_requirement",
  "mapping": {
    "original_group_ids": [
      "24"
    ],
    "suggested_group_ids": [],
    "view_group_ids": [
      "24"
    ],
    "status": "original",
    "note": "沿用205原有组映射。"
  },
  "owner": "产品＋SRE/安全",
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
    "implemented": "schema166已部署；保留测试邮箱、本地存储可选；生产资格/轮换/容量/故障需独立签收",
    "remaining": "生产准入决策：requirements185明确用户保留测试收件箱，该模式不需SMTP；确认现有测试配置可接受的场景与正式production profile的边界，不能未经决策将SMTP或删除测试邮箱列为必修开发。\n若正式外部邮件/生产profile获准，再由运营配置并验收邮件投递、凭证轮换、依赖变更、容量与故障处置；当前凭证保持不变只证明发布保全，不证明轮换已验收。\n本地文件存储合法可选，需证实持久卷容量、备份耐久性、告警与故障处置；S3不是唯一合格方案。\n已有能力注册/依赖提示不替代全部工具/媒体/账号/离线设备及数据流向验收；本次未发现可确认的新代码缺口。",
    "close_criteria": [
      "选定配置模式有产品签认；生产场景对应受限身份、真实邮件/依赖、存储容量、轮换/故障/告警和数据流向证据齐全，明确版本、日期、负责人；就绪页面不再混淆配置就绪与完整生产资格。"
    ],
    "evidence_scope": "repository_static_review_and_historical_receipts",
    "runtime_reverified_this_round": false
  },
  "development_round_206": {
    "status": "documentation_implemented_pending_unified_verification",
    "work_item_ids": [
      "DEC-05"
    ],
    "does_not_close_full_acceptance": true
  },
  "external_open_item_ids": [
    "B11"
  ],
  "decision_open_item_ids": [
    "DEC-05"
  ],
  "historical_remaining_scope": "所有新增工具、媒体、后台和出站分支的完整约束验证。"
}
```

原 scope 的 current 描述涉及广义生产准入；本轮不会因名称看似不匹配擅改 owner/remaining/close criteria，也不会用局部网关源码替这些原关闭条件签收。配套 JSON 保留完整原 REQ-043 row（包括所有历史 updates/evidence，不复制其他 requirements）。

## 2. Read/search 记录及 coverage

**8/8 个唯一实际源码/规格文件；仅同文件定向行补读，无根 glob；非穷尽。**
- [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)：150–169。REQ-043 row165; adjacent context only, not acceptance of other REQs
- [current-scope.json](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>)：14628–14921。Only requirements.find(id===REQ-043) retained; initial 14620-14859 delivery included neighboring boundary lines, not used
- [03-client-execution-amendment.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md>)：1–98。complete CLIENT01; historical test claims treated as historical, not rerun
- [internal-ai-gateway.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts>)：1–200, 275–439, 485–589, 668–795, 1047–1085。targeted ranges; 590-667,796-1046 and dependencies not fully read
- [runtime.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts>)：1–200, 269–344, 480–524, 600–623, 779–789。targeted cloud Codex routing, tool invocation, cancel/cleanup only
- [task-business-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts>)：725–774。actual audio_produce registration/run only; explicit 734-766 reread
- [local-codex.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts>)：1–145, 254–271, 393–444, 655–759, 1030–1089。supervisor policy, provider overrides, tool-hook authority and revoke/close only
- [audio-production.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts>)：35–72, 185–294, 374–405。actual audio operation and failure/recovery; preparation/authorization helper implementations unread

搜索均为上列准确单文件（不搜索全树）：
- [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)：`SRS165|REQ-043|CLIENT01|本机模型|主 Key|主Key|内部 AI|内部AI` → REQ-043 at165; CLIENT01 pointers107/109; other matched rows not reviewed as requirements。
- [current-scope.json](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>)：`REQ-043` → 14629 chosen; 40505/40512 other collections not consumed。
- [03-client-execution-amendment.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md>)：`CLIENT01|模型|供应商|网关|主.*[Kk]ey` → led to complete1-98 read。
- [internal-ai-gateway.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts>)；[runtime.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts>)；[task-business-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts>)；[local-codex.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts>)：`gatewayCall|gateway.call|InternalAi|internalAi|modelProviderRoute|allowedLocalDiagnostics|audio|synthesize|transcribe|credentials|allowlist` → audio_produce743-760 and gateway audio operations; runtime no hit for that case-sensitive pattern is not absence。
- [runtime.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts>)：`startScopedInference|model_provider|base_url|env:|AI_API_KEY|finally|close|abort|network` → corrected successful search; previous close( regex rejected before search, not negative evidence。
- [local-codex.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts>)：`baseURL|model_provider|env:|OPENAI|validateProfile|companyOrigin|revoke` → targeted routing/cleanup line ranges read。
- [audio-production.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts>)：`internalAI|AIRequest|execute|authorize|cancel|abort|audio.speech|transcriptions|MODEL_CONNECTION` → actual gateway caller220-246 and cancel/recover374-405。
- [internal-ai-gateway.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts>)：`modelConnectionFetch|permit|Authorization|redirect|signal:|export async function startScoped|allowedLocal|close:|baseURL:|token` → targeted dispatch/scoped-token ranges read; no global absence inference。
- [current-scope.json](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>)：`"id": "REQ-044"` → 14923 boundary only, next requirement not consumed。
- [development-214](<D:/dev/copypaste/企业agent/analysis/development-214>)：`glob:supplemental-REQ-043.*` → empty before creation; scoped output existence check, no root glob。

首次 runtime 搜索包含未闭合 close(，ripgrep 拒绝；随后用 close 修正成功。该失败不算无匹配。初次大段输出有宿主截断；用于结论的关键音频/网关/配置行已单独定向重读。没有把未读/搜索未完当 absence。

## 3. 实际 caller → callee → enforcement 及失败/撤销链

选择真实注册工具 audio_produce 的 speech/transcription 路径，不以测试名称或 mock 证明生产通过。

1. Runtime 在已接受、当前 turn、工具已注册且未 abort 时调用 tool.run；失败返回明确反馈，未知外部效果不重放。
2. speech.generate.internal 角色注册 audio_produce，依次 prepareTool → execute，沿用原 authorize 与 signal。
3. AudioProduction.execute 从已冻结 job/model/capability 生成 audio.speech 或 audio.transcriptions；经 internalAIRequest。dispatch permit 在事务内再次检查 task origin、auth_version、权限/角色/Skill/capability、prepared/noncancelled、容量，才记 dispatched。
4. 网关接收 operation/body/authority，不接受工具自带 URL/header；固定路由后由服务端插入 AI_API_KEY。旧配置路径有独立 AI_ALLOWED_HOSTS 与 production HTTPS/no redirects；per-model 路径的 host 与 key 来自 MODEL_CONNECTION_RESOLVER，独立验证落在未读 resolver/modelConnectionFetch，不能据此宣称全量 allowlist 已证明，也不能直接列绕过。
5. signal/permit 在 fetch 前再次检查。供应商结果需验证后才能交付；交付前再查 origin/cancel。撤回可使 delivery blocked，但仍保留已知/未知原费用；prepared 取消=cancelled/0，已派发取消=unknown/null；recover 不重新 POST。

### Desktop 补充片段（明确不拼接未读边）

本机 supervisor 验 companyOrigin 与 /v1 URL、固定 copypaste_internal、以 CLI overrides 覆盖项目 provider 配置、使用 COPYPASTE_LOCAL_INFERENCE_TOKEN，shell 环境排除该 token。companyTool hook 有授权/撤销前后护栏和 shutdown.signal；revoke→close→abort→interrupt/退出本任务 child→清空内存 credential。**local-agent/controller 的真实 HTTP bridge 与 token 发行未读，不能把这个 hook 自动连成已完整验证的 Desktop audio chain。**

Cloud runtime 只给 native child 随机 scoped credential；内部供应商 key 在 gateway 服务端 header。Desktop credential 来自外部受信 controller，发行实现未读，因此这里只证明已读配置/环境片段中不是直接引用供应商主 key，不能扩大为全客户端绝不下发主 key。

## 4. 实际证据数组

- **E01** [01-srs.md:165](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L165>) — All AI requests including scripts/background execution must use internal service. 支持：normative invariant。
- **E02** [03-client-execution-amendment.md:48–75](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L48-L75>) — Local Codex/files/commands are required; model/media inference remains company gateway. Local Agent is not local model. 支持：CLIENT01 precedence; full-access alone is not a bypass finding。
- **E03** [task-business-tools.ts:743–763](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L743-L763>) — Role speech.generate.internal registers audio_produce; run awaits AudioProduction.prepareTool then execute with original authorize callback and AbortSignal, then delivery gate. 支持：actual tool caller, not test mock。
- **E04** [audio-production.ts:196–246](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts#L196-L246>) — AudioProduction.execute builds frozen speech/transcription body and calls internalAIRequest; authority binds job/task/capability/model/operation. dispatch rechecks original authorization, task origin and job prepared/noncancelled state before recording dispatched. 支持：actual media callee to gateway + dispatch fence。
- **E05** [audio-production.ts:52–72](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts#L52-L72>) — origin checks active task/lease/fence/actor/auth_version, project access, role/skills/capability and gateway fingerprint. 支持：revocation failure chain; called helpers and SQL function bodies remain unverified。
- **E06** [internal-ai-gateway.ts:106–168](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L106-L168>) — endpoint accepts fixed operation suffixes, configured allowlisted hostname, no URL userinfo/query/fragment; legacy production path requires HTTPS. speechFields limits fields/model/voice/speed/WAV. 支持：bounded URL/body allowlist; perModel HTTPS exception must not be hidden。
- **E07** [internal-ai-gateway.ts:307–339](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L307-L339>) — MODEL_CONNECTION_RESOLVER receives task/capability/model/operation; a returned connection replaces baseURL/apiKey and derives AI_ALLOWED_HOSTS from its hostname. Callers supply no URL/header. Transcription body fields constrained. 支持：provider route is server resolver boundary; resolver validation itself unknown。
- **E08** [internal-ai-gateway.ts:490–573](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L490-L573>) — Server inserts Bearer AI_API_KEY; authorize/permit and abort checks precede dispatch. Per-model modelConnectionFetch is delegated with allowPrivateNetwork and NODE_ENV===test; fallback fetch redirect:error. 支持：actual gateway dispatch; not proof of transport helper or production config correctness。
- **E09** [audio-production.ts:247–293](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts#L247-L293>) — Response validation occurs before artifact delivery. origin/cancel rechecked before delivery; failure blocks delivery. Owned dispatched failures stay unknown; non-dispatched failures cancelled. No automatic resubmit in execute. 支持：failure and late-revocation chain with financial unknown retained。
- **E10** [audio-production.ts:374–405](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts#L374-L405>) — cancel distinguishes prepared cancelled/0 from dispatched unknown/null. recover marks inactive prepared cancelled or dispatched unknown without reissuing synthesis/transcription POST. 支持：cancel/restart no-replay path。
- **E11** [runtime.ts:269–344](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L269-L344>) — Cloud Codex configured copypaste_internal at scoped gateway URL, shell disabled/read-only, explicit minimal child environment with COPYPASTE_RUNTIME_KEY=gateway.credential rather than supplier API key. 支持：native provider configuration and secret boundary。
- **E12** [internal-ai-gateway.ts:686–793](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L686-L793>) — Scoped gateway creates independent random secret/grant, timing-safe token check, TTL/cancel checks, POST exact grant/responses path, bounded concurrency, then internalAIRequest with combined task/stop/disconnect signals. 支持：scoped runtime token is not upstream master key。
- **E13** [runtime.ts:480–516](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L480-L516>) — Actual current-turn registered tool dispatch awaits tool.run; failed calls return safe failure feedback and forbid replay of unknown operations. 支持：runtime caller to registered audio tool; worker registration outside this slice unread。
- **E14** [runtime.ts:600–623](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L600-L623>) — Task abort interrupts turn then terminates kernel if needed; finally779-789 closes scoped gateway. 支持：cloud task cancellation and cleanup as static code only。
- **E15** [local-codex.ts:254–271](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L254-L271>) — Desktop profile validates companyOrigin equality, /v1 path, no URL userinfo/query/fragment and HTTPS except loopback. 支持：Desktop profile URL fence; source/controller trust of companyOrigin not followed。
- **E16** [local-codex.ts:393–444](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L393-L444>) — Local native process is explicitly copypaste_internal with profile.baseURL and COPYPASTE_LOCAL_INFERENCE_TOKEN; command-line overrides project provider settings. Child env is whitelisted; inference token excluded from shell environment. 支持：local Agent != local model; credential issuance unread, so no universal secret-no-leak claim。
- **E17** [local-codex.ts:655–725](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L655-L725>) — Local company tool path checks grant, closed/revoked/abort and hooks.authorize, requires registered tool/hook, calls companyTool with shutdown.signal; post-call revoke fence and unknown-outcome handling. 支持：Desktop hook authority fragment; actual hook to backend audio HTTP bridge not read。
- **E18** [local-codex.ts:1031–1086](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L1031-L1086>) — revoke closes session, aborts shutdown signal, interrupts/ends owned child, waits for exit, seals unfinished outcomes unknown, clears in-memory credential. 支持：Desktop revocation handling; not runtime observation。
- **E19** [internal-ai-gateway.ts:1051–1083](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L1051-L1083>) — Scoped URL returns independent credential; close sets closed, aborts stop signal and closes owned connections/server. 支持：runtime finally revokes scoped token path。

## 5. 未读依赖、可反证边界与裁决

- MODEL_CONNECTION_RESOLVER implementation, model-provider registration/publish validation, URL/DNS/private-network/HTTPS enforcement in modelConnectionFetch were not read. Derived per-model allowlist is not independent evidence of an approved company route, nor proof of a bypass.
- Desktop local-agent/controller and real companyTool HTTP bridge/token issuance were not read; cannot join Desktop supervisor hook to backend audio with an invented edge, nor prove every delivered credential is scoped across the whole product.
- prepareTool input/confirmation helpers (AudioAuthorizations), capability/skill/plan helper implementations, SQL authorization functions, response audio validator, delivery assertion and storage helper are unverified dependencies.
- Vector, all image/video variants, Extension implementation, background scheduler, approved-program script network egress and remaining local full-access shell branches were not expanded. Universal all-AI-and-scripts coverage therefore remains unknown.
- allowedLocalDiagnostics and NODE_ENV test/mocks are not treated as production bypasses. No tests or test mocks were read or executed, and no production configuration was inspected.
- No static source evidence is runtime, deployment, external provider behavior, actual revocation timing, actual secret issuance, billing reconciliation or production acceptance evidence.

**partial / 0 candidates**：所选实际音频调用链可见内部 gateway 与失败/撤销护栏；本轮未建立违反 SRS165/CLIENT01 的强候选，也未建立全量实施或验收。候选数组为空，不是“全仓无 bug”。不把外部 connector 的普通 fetch 一概算 AI，不把 test 参数/allowedLocalDiagnostics 或 full-access 自身列为生产 bypass。

后续只需沿原边界补读 resolver/transport 独立 URL 约束、Desktop hook/令牌发行，再选择一条实际后台或脚本 AI caller；先有有界合法调用 sequence、缺失 enforcement 与可反证点再升级候选。不为找 bug 无限扩 graph。

## 6. 交付边界

仅新增本报告及 [supplemental-REQ-043.json](<D:/dev/copypaste/企业agent/analysis/development-214/supplemental-REQ-043.json>)。JSON 包含 original_requirement 完整原 row、actual_evidence 数组、read/search/coverage、未读依赖、0候选及 whole_requirement_accepted:false。
