# REQ-021 有界补充审查（213）

结论：**partial，0 finding**。原“合法 timestamps:false 成功产物会被205强制双字幕完成门判失败”候选，在实际公司 audio_produce 路径已得到局部反证：false 在工具入参阶段被拒绝，不能先成功产出再到该工具结果门。底层文字转写保留，但未建立其进入最终任务完成门后失败的完整合法 sequence；全局命题继续 unknown，不标 absent，也不宣告完整验收。

原文：[01-srs.md:143](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L143>)：“音频能力：配音、转写及相关 AI 调用走内部服务；记录授权音源、语言、字幕时序和结果版本。”

本次按 [current-scope.json](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) 的 requirements.find 己ID读取。owner仍为“公司能力负责人＋音频/Runtime”；remaining及close criteria原样保留，不因本报告改写。专业/外部/生产开放不当作 absent；REQ-102/032/089 的 owner/remaining/close criteria 与 REQ-095 bounded accepted 均不变。

## 实际调用与反证

1. 公司入口：[task-business-tools.ts:743–763](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L743-L763>) 中 audio_produce.run 依次 prepareTool → execute → assertDeliveredToolResult。[audio-production-model.ts:15–55](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production-model.ts#L15-L55>) 区分底层 boolean 与工具 superRefine / enum [true]；[audio-production.ts:84–182](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts#L84-L182>) 的 prepareTool 实际采用严格工具 parser。因此 false 不能合法通过此入口。
2. 双字幕门：[tool-outcome-ledger.ts:97–110](<D:/dev/copypaste/企业agent/workmate/backend/src/tool-outcome-ledger.ts#L97-L110>) 确实要求转写同时具备 transcript、srt、vtt，但其实际 caller 位于执行之后，属于公司工具交付契约。不能把底层允许 false 与该工具门拼接成一条实际 sequence。
3. 底层成功及 getter：[audio-production.ts:84–182](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts#L84-L182>) 的 prepare 使用宽请求 parser；prepareOnce 仍保留能力、音源、客户确认和固定 job。metadata SQL 从 ai_audio_job_artifacts 联结 assets / asset_versions，按 job_id 和可用性筛选，返回原 job state / delivery_state；没有自行要求 srt/vtt。[audio-production.ts:251–293](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts#L251-L293>) 的 execute 保存响应/转写，置 completed/available 后通过 metadata 返回；该段不进入工具断言门。
4. 既有文字断言：[audio-tool-admission-206-v1.test.ts:122–157](<D:/dev/copypaste/企业agent/workmate/backend/tests/audio-tool-admission-206-v1.test.ts#L122-L157>) 分别断言公司 false 请求零副作用，以及底层 prepare(false) → execute 的 completed/available、仅 raw_response/transcript、none timing/空 cues、原 audio.read assets 保留、json 请求无 segment 粒度。本轮只读，未运行。
5. 实际 UI：[audio-production.tsx:25–55](<D:/dev/copypaste/企业agent/workmate/web/src/audio-production.tsx#L25-L55>) 是确认已有 proposal；POST body 为 revision/hash/quote/授权确认，不带 timestamps。Text only 展示不能证明 UI 会创建 false 请求。Desktop仅做窄关键词定位，未读取其完整创建 caller，故不作该端路径结论。

## 纳入证据（8个连续片段）

- **E1** [01-srs.md:143](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L143>) — REQ-021要求内部音频服务以及授权音源、语言、字幕时序、结果版本记录；该句未要求每次文字转写都生成SRT/VTT。
- **E2** [audio-production-model.ts:15–55](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production-model.ts#L15-L55>) — audioProductionRequest的transcription.timestamps为boolean；公司audioProductionToolRequest在false时addIssue，工具JSON schema timestamps enum只有true。
- **E3** [task-business-tools.ts:743–763](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L743-L763>) — 实际audio_produce.run按prepareTool→execute→assertDeliveredToolResult执行；description明确false在source/proposal/reserve/dispatch前拒绝。
- **E4** [audio-production.ts:84–182](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts#L84-L182>) — prepareTool使用工具parser；prepare使用底层parser；prepareOnce校验能力/授权，按task_id/call_id/specification_hash重放，并调用prepare_ai_audio_job；metadata从ai_audio_job_artifacts联结assets/asset_versions按job_id读取可用产物，不要求必须有srt/vtt，返回job原state和delivery_state。
- **E5** [tool-outcome-ledger.ts:97–110](<D:/dev/copypaste/企业agent/workmate/backend/src/tool-outcome-ledger.ts#L97-L110>) — assertDeliveredToolResult(audio_produce)要求completed/available/confirmed_company_tariff，转写要求transcript+srt+vtt；其直接调用点在E3的execute之后。
- **E6** [audio-tool-admission-206-v1.test.ts:122–157](<D:/dev/copypaste/企业agent/workmate/backend/tests/audio-tool-admission-206-v1.test.ts#L122-L157>) — 既有断言分别覆盖false公司tool零副作用以及true修正；另一断言以底层prepare(false)→execute返回completed/available，仅raw_response/transcript，timing_source none/cues []，audio.read仍返回同一assets，provider请求json且无timestamp_granularities。本轮未执行。
- **E7** [audio-production.tsx:25–55](<D:/dev/copypaste/企业agent/workmate/web/src/audio-production.tsx#L25-L55>) — 该组件消费已有request.proposal；确认POST body只有revision/hash/quote及授权字段，不创建或提交timestamps:false。Text only是已有proposal的展示，不能证明创建false的实际UI路径。
- **E8** [audio-production.ts:251–293](<D:/dev/copypaste/企业agent/workmate/backend/src/audio-production.ts#L251-L293>) — execute按spec.timestamps解析响应，SQL置state completed；保存raw_response并经subtitleArtifacts存转写，随后置delivery_state available，最终通过metadata返回。未在此处调用assertDeliveredToolResult。

## 未闭合与保留项

- 未读到最终 taskBusinessCompletion 或同义实现的完整 caller/SQL；精确 symbol 无匹配仅是搜索结果，不是缺失证据。
- 未建立真实 UI → timestamps:false → 底层合法产出 → 最终任务失败的完整 sequence，故无强候选可确认；局部反证不覆盖所有入口。
- 原 remaining：“配置并验证真实speech/transcription能力及实际voice/locales；粤语/语音品质、转写准确率与完整专业交付。；以已授权音源验证字幕修改、原响应保留、失败/取消/未知费用和真实客户确认。；独立核对合法timestamps:false与205强制双字幕完成条件的契约；未完成反证前不作为已确认新bug。”
- 原 close criteria：“真实WAV可解码；授权来源、原转录、修订及约定字幕/时间戳可追溯，粤语和准确率达到约定标准。”；“客户明确确认费用，unknown保持不重做且核账一次；text-only合法交付与完成判定契约一致。”

## 冻结身份与执行边界

lead已澄清 ea2c188 是 [frozen-source-authorization-v2.json](<D:/dev/copypaste/企业agent/analysis/development-212/frozen-source-authorization-v2.json>) 的 catalog_sha256 前缀，并非Git提交。本子代理未读取/重算该目录清单；backend当前HEAD只读观察为80c46b7。最初以ea2c188作Git revision的只读比较失败后未重试、切换或fetch；不将其作为源码版本不符结论。既有无关产品修改保持原状。

已加载 spec-to-code-compliance、audit-context-building、security-review；本次为已分派的独立单REQ，用户指定的只读、5min、有界证据和仅两文件输出限制优先于技能的全库扇出/运行建议。无 tests、DB、API、provider、网络、OAuth、vault、browser、services、渲染、虚拟化、push；未使用 rootglob，未触碰212或产品/tests/scripts/catalog。仅写本报告和 [supplemental-REQ-021.json](<D:/dev/copypaste/企业agent/analysis/development-213/supplemental-REQ-021.json>)。
