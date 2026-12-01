# 207 Media 只读审查

## 结论与边界

- Backend基线：`ab3f59e7be6eeae07b648f13f053e6815eff1a8c`，与[206远端头指针](<../development-206/remote-heads-final.txt>)一致；审查前后backend工作区clean。已先加载 spec-to-code-compliance、security-review。
- **最强候选 MEDIA-207-01：合法空timed转写已经记完成和确定费用，但缺少SRT/VTT，整工具固定拒交付。** 已在10分钟窗口内先向lead汇报；lead已派独立反证人，写此报告时尚未收到其结论。未独立确认前不标confirmed。
- **另一有界候选 MEDIA-207-02：yue-HK转写验证构造language=yue，却被gateway仅en/zh白名单网络前拒绝；生产同locale反而发zh。** 此候选尚未独立反证，不自动升级必修，更不新增“真实粤语质量已具备/必须上线”承诺。
- 当前206的false准入、shadow capability、failed结果gate和unknown不重放防线有真实源码，不沿历史status误报缺失。无absent判定，无全目标关闭。
- 只读源码/测试原文/git事实；不改源码、不跑测试/服务/DB/模型API、不使用生产数据或虚拟化、不提交/推送、不用浏览器。仅写本报告及[结构化报告](<media-review.json>)。

## MEDIA-207-01：空timed转写付费后合同矛盾

**分类**：partial候选，静态路径高置信，P2候选；非运行复现，独立反证待整合。

### 需求与完整调用链

1. [REQ-021](<../../workmate/main/docs/requirements/01-srs.md#L143>)要求音频语言、时序和结果版本；[205条5](<../../workmate/main/docs/requirements/205-call-scoped-delivery.md#L5-L9>)要求转写原稿+两种字幕、实际文件与确定用量；[原音频技术合同](<../../workmate/main/docs/technical/84-internal-audio-production.md#L11-L27>)禁止猜时序、重放未知POST或把未知费用填零。
2. [公司audio_produce handler](<../../workmate/backend/src/task-business-tools.ts#L743-L761>)→[206工具准入](<../../workmate/backend/src/audio-production-model.ts#L25-L38>)→[prepare cap/source/proposal](<../../workmate/backend/src/audio-production.ts#L113-L163>)→[独立客户confirm](<../../workmate/backend/src/audio-authorizations.ts#L102-L130>)→[verbose_json执行](<../../workmate/backend/src/audio-production.ts#L207-L255>)。
3. [parseAudioTranscription](<../../workmate/backend/src/audio-production-model.ts#L85-L105>)允许完整非空JSON响应 `{text:"",segments:[]}`：只有**非空text但无segments**才拒绝。有效有时长静音音频不被[原生音频验证](<../../workmate/backend/src/audio-production-media.ts#L10-L31>)禁止。
4. [execute](<../../workmate/backend/src/audio-production.ts#L257-L278>)先写completed、usage_known=true、按quoted input毫秒计费，再存raw_response/transcript；[subtitleArtifacts](<../../workmate/backend/src/audio-production.ts#L303-L308>)仅cues.length>0才写SRT/VTT，却仍设delivery_state=available。
5. [交付gate](<../../workmate/backend/src/tool-outcome-ledger.ts#L97-L116>)三文件检查必拒；[runtime](<../../workmate/backend/src/runtime.ts#L492-L514>)记unverified不可修正义务，[ledger](<../../workmate/backend/src/tool-outcome-ledger.ts#L48-L85>)阻止同工具重新付费执行。**这是拒绝整工具成功，不是false-success，也不是允许自动retry。**

### 潜在破坏序列

获准的正时长WAV/MP3→timestamps:true、已验证verbose_json能力→原客户确认精确source/hash/报价→唯一上游POST返回200 application/json空原稿+真实空segments→解析成功→completed/确定费用/两文件available→三文件gate必拒。实际费用、raw和原稿保留，但当前路径不能完成整工具交付；不得重发POST、造时序、抹费用来“修复”。

### searched与反证要点

- 搜索后端audio生产/工具/验证和全部audio测试的 parseAudioTranscription、segments、empty/silence/silent、timestamps；读取上述producer和gate，不靠名称推断。
- [旧empty测试](<../../workmate/backend/tests/audio-production.test.ts#L331-L336>)的原文是“text-only transcription never fabricates subtitle times or empty timed exports”，但明确timestamps:false；它不覆盖timed空segments。
- [206缺失cues测试](<../../workmate/backend/tests/audio-tool-admission-206-v1.test.ts#L204-L225>)是非空原稿而缺segments/来源撤权，应继续unknown或blocked，不能用空文件绕过。
- [206API兼容测试](<../../workmate/backend/tests/audio-tool-admission-206-v1.test.ts#L139-L158>)和[schema兼容测试](<../../workmate/backend/tests/audio-tool-schema-206-v1.test.ts#L77-L84>)支持旧text-only两文件；必须保留。
- 独立反证由lead指定r207-empty-audio-refuter，尚未返回；本作者的上述反证不冒充独立意见。触发不依赖“每家provider都对静音返回空”；仅需现有parser明确接受此完整结果。

### 最小修提案与回归

只为**成功解析的provider-timed、原稿trim空、实际cues空**结果保存真实零cue SRT与只含WEBVTT头的VTT，保留精确原稿和timing_source；不动206准入及统一gate，不给非空原稿缺时序开口，不动timestamps:false两文件合同。若恢复既有charged结果，只补同一原操作交付，绝不再POST。

静态兼容证据：[saveAsset](<../../workmate/backend/src/storage.ts#L310-L317>)与[保存正文](<../../workmate/backend/src/storage.ts#L337-L354>)、[实际存储](<../../workmate/backend/src/storage.ts#L438-L454>)无0字节拒绝；[SQL001](<../../workmate/backend/migrations/001-foundation.sql#L71>) bytes>=0，[SQL058容量](<../../workmate/backend/migrations/058-enterprise-seat-and-storage-quotas.sql#L100-L120>)只拒负数。[序列化](<../../workmate/backend/src/audio-production-model.ts#L107-L114>)对零cue得到SRT空字符串/VTT头；[preview](<../../workmate/backend/src/audio-production.ts#L336-L347>)可base64空串，[下载](<../../workmate/backend/src/assets.ts#L246-L301>)支持Content-Length=0。[Extension验证](<../../workmate/extension/src/audio-production.ts#L22-L30>)只比length/hash；[Web空原稿文案](<../../workmate/web/src/audio-production.tsx#L102-L117>)、[Extension空原稿文案](<../../workmate/extension/src/audio-production.ts#L74-L77>)已有明确无识别文字状态，[共享Desktop下载](<../../workmate/desktop/renderer/src/audio-production.tsx#L180-L184>)沿普通asset下载。**这些是源码证据，不是已测兼容。**

建议回归：真实公司handler/独立confirm→empty timed四文件及已知费用；SRT零字节sha256与下载0长度、VTT精确头、零cues无伪造；保留text-only两文件；非空原稿缺segments/坏时间/坏UTF-8/HTTP错误/撤权取消仍失败且不重放；同call/spec恢复不增POST不抹费用。

## MEDIA-207-02：yue-HK转写验证/生产wire mapping矛盾

**分类**：partial候选，静态协议拒绝高置信，P2候选；无独立反证，不标必修。

需求为[REQ-021](<../../workmate/main/docs/requirements/01-srs.md#L143>)语言/版本及[独立协议与验证语言边界](<../../workmate/main/docs/technical/84-internal-audio-production.md#L7-L13>)；此处不从粤语配音按需开放推导“粤语转写必做”。已有[capability schema](<../../workmate/backend/src/capability-verification.ts#L30-L57>)接受转写yue-HK，[plan](<../../workmate/backend/src/capability-audio-plan.ts#L17-L34>)逐locale出WAV/MP3×timestamp case，[verification](<../../workmate/backend/src/capability-audio-verification.ts#L196-L220>)发language=yue；[gateway](<../../workmate/backend/src/internal-ai-gateway.ts#L320-L339>)却只允许en/zh，并在[dispatch/fetch前](<../../workmate/backend/src/internal-ai-gateway.ts#L513-L573>)抛AI_AUDIO_SPECIFICATION_CHANGED；[advance](<../../workmate/backend/src/capability-audio-verification.ts#L301-L321>)记未派发已知0并使suite失败。[生产mapping](<../../workmate/backend/src/audio-production.ts#L210-L216>)同一locale发zh。

潜在序列：合法yue-HK transcription draft→授权启动验证→生成yue case→gateway本地确定拒绝→该广告配置无法验证通过；既有显式ready配置却走zh不同协议。不是外部服务无账号、不是已知费用漏账。

searched：以上配置/计划/序列化/白名单/advance完整链及全部audio测试yue-HK/language/TRANSCRIPTION_LOCALES。现有[managed转写测试](<../../workmate/backend/tests/capability-audio-verification.test.ts#L25-L32>)仅en；[206fixture](<../../workmate/backend/tests/audio-tool-admission-206-v1.test.ts#L29-L30>)转写en/zh-HK；[206yue schema循环](<../../workmate/backend/tests/audio-tool-schema-206-v1.test.ts#L50-L73>)在非法timestamps入口已拒绝，不证明yue网络协议。

反证/限缩：本地wire矛盾不依赖真实粤语识别质量；如yue转写故意不支持，应一致拒schema/config，不必新增功能；真实language=yue是否公司协议支持未确定，不能自行扩大gateway白名单；未做独立反证。

最小fix：共享、明确且单一的locale→wire language映射，使验证与生产相同；若公司合同按zh处理yue-HK则复用该映射，若真支持yue则生产和gateway一同显式变更并重新验证，若不支持则前置明确拒绝。回归逐accepted locale通过synthetic gateway实际序列化，核验证/生产一致，非法locale前置拒绝，原company-only/时间戳/费用门不变。不把此源码回归当真实粤语质量验收。

## 已实现/已反证的指定检查

| 检查 | 当前证据与结论 |
|---|---|
| 206 false准入与跨API | [工具专用parser](<../../workmate/backend/src/audio-production.ts#L80-L89>)、[true refinement](<../../workmate/backend/src/audio-production-model.ts#L33-L54>)存在；旧lower-level仍兼容false。历史同名候选不能继续判缺。 |
| shadow cap / 历史job | [capability返回](<../../workmate/backend/src/capability-bindings.ts#L311-L352>)会隐藏未验证cap；[prior检查](<../../workmate/backend/src/audio-production.ts#L119-L142>)阻止旧job/proposal被改成fresh ToolInputFailure；[pending边界](<../../workmate/backend/src/audio-production.ts#L100-L109>)和[事务回滚](<../../workmate/backend/src/db.ts#L55-L60>)保留历史。未证实可利用零效果降级。 |
| speech/transcription/video failed不能成功 | [audio失败处理](<../../workmate/backend/src/audio-production.ts#L245-L291>)留unknown；[video协议](<../../workmate/backend/src/video-job-protocol.ts#L38-L65>)与[wait](<../../workmate/backend/src/video-jobs.ts#L404-L415>)可返回failed receipt但[video handler](<../../workmate/backend/src/task-business-tools.ts#L788-L797>)、[audio handler](<../../workmate/backend/src/task-business-tools.ts#L759-L760>)和[runtime gate](<../../workmate/backend/src/runtime.ts#L495-L514>)均再验证；未发现reviewed path误成功。 |
| unknown不重放 | [audio精确重放](<../../workmate/backend/src/audio-production.ts#L138-L142>)、[只prepared执行](<../../workmate/backend/src/audio-production.ts#L194-L197>)、[恢复](<../../workmate/backend/src/audio-production.ts#L388-L399>)不再POST；[ledger](<../../workmate/backend/src/tool-outcome-ledger.ts#L48-L70>)不把unknown当可修正。 |
| input metadata/源依赖 | [source scope](<../../workmate/backend/src/audio-production.ts#L37-L46>)、[实际字节/hash/完整decode/read lineage](<../../workmate/backend/src/audio-production.ts#L146-L152>)、[产物DB来源/私有/revision绑定](<../../workmate/backend/migrations/101-internal-audio-production.sql#L63-L79>)存在；非仅信任上传metadata。 |

## 覆盖限制

无运行结果，无全项目absence证明，无真实provider音质/粤语质量/外部费用账单/专业签收/生产长期验收。206工程关闭≠原102项/完整目标完成。按lead要求在强候选后收口，不扩大到无关provider或旧status清单。完整字段、searched和回归见[机器报告](<media-review.json>)。
