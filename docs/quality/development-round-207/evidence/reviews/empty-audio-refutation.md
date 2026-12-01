# r207：空转录独立反证

**结论：qualified；处置：needs_decision。** Backend `ab3f59e7`；仅静态源码/规范复核，未跑测试、服务、API、浏览器或虚拟化，未改源码。

## 1. 可以确认的当前行为

已独立确认以下完整链，但不能把它升格为“规范承诺无 speech 必须成功”的结论：

1. 公司工具接纳的转写请求必须 `timestamps:true`，未来返回的 `{text:"",segments:[]}` 不会在输入阶段被拦。[解析器](../../workmate/backend/src/audio-production-model.ts#L33-L37)对实际响应允许空文本与空数组；非空文本缺 segments 才报缺时间戳，[85–105](../../workmate/backend/src/audio-production-model.ts#L85-L105)。这是 **provider 报告没有识别文本**，不等于独立证明音源真的静音。
2. [公司工具](../../workmate/backend/src/task-business-tools.ts#L743-L761)统一执行 prepareTool → execute → assertDeliveredToolResult；请求仍需要原用户独立确认、原预算与真实有权限输入。转写计费单位是实际输入时长，[145–161](../../workmate/backend/src/audio-production.ts#L145-L161)。
3. 解析成功后先持久提交 completed / usage_known=true / billable_units=quoted_units，再写交付产物，[245–278](../../workmate/backend/src/audio-production.ts#L245-L278)。empty JSON 自身不是零字节响应。
4. [subtitleArtifacts](../../workmate/backend/src/audio-production.ts#L294-L308)保存精确原 JSON 及归一化 transcript，却因 cues.length=0 不保存 SRT/VTT；仍可置 delivery_state=available。[metadata / preview](../../workmate/backend/src/audio-production.ts#L166-L180)只从真实绑定的资产行返回，正文读取有[字节及 SHA 验证](../../workmate/backend/src/audio-production.ts#L336-L347)。
5. [交付门](../../workmate/backend/src/tool-outcome-ledger.ts#L97-L117)坚持 transcript+srt+vtt，抛 TOOL_DELIVERY_UNCONFIRMED，映射为 unverified、不可修正；它是交付未确认，不证明实际计费未知。普通改参/换 key 不能绕过[原义务](../../workmate/backend/src/tool-outcome-ledger.ts#L48-L60)。
6. 云 [runtime](../../workmate/backend/src/runtime.ts#L479-L515)记录 failed outcome，并在 [684–723](../../workmate/backend/src/runtime.ts#L684-L723)阻止仍有未解决交付的 completed；[worker](../../workmate/backend/src/worker.ts#L731-L735)继续读取独立持久状态，最终[1057–1074](../../workmate/backend/src/worker.ts#L1057-L1074)仍检查并保留实费。[SQL166](../../workmate/backend/migrations/166-call-scoped-tool-outcomes.sql#L41-L75)令此义务跨回合保留。Desktop 的[独立三件套门](../../workmate/desktop/src/company-tool-delivery.ts#L3-L11)也不能把该结果当成功。
7. 正费用来自正输入毫秒与正费率，[SQL101](../../workmate/backend/migrations/101-internal-audio-production.sql#L21-L30)；现行 [SQL122 receipt](../../workmate/backend/migrations/122-audio-evidence-accounting.sql#L192-L201)保留已知费用。不能把“没字幕”改成免费/未派发。

所以“当前 company audio_produce 收到该响应后无法按三件套成功完成”静态成立；**不主张每个合法输入都必须成功，也不主张这本身是计费违规**。没有实际执行此用例。

## 2. 规范是否承诺空音频成功？

- [REQ-021](../../workmate/main/docs/requirements/01-srs.md#L143)要求内部音频、授权来源、语言、字幕时序和版本，不写无 speech 的业务语义。
- [原84](../../workmate/main/docs/technical/84-internal-audio-production.md#L11-L27)要求保留真实正文/时序，禁止猜时间；[59–63](../../workmate/main/docs/technical/84-internal-audio-production.md#L59-L63)规定按输入时长计费，保留已发生费用，并允许历史无时间戳路径只显示文字。没有“所有无 speech 必须成功”或“无 speech 必须退款”条款。
- [205 §5](../../workmate/main/docs/requirements/205-call-scoped-delivery.md#L5-L11)明确：转写成功须含原稿和两种字幕；失败/取消/被阻止作业不算成功。它定义成功门，而不是保证所有合法空识别都成功。[§3/7](../../workmate/main/docs/requirements/205-call-scoped-delivery.md#L5-L11)还要求保留原费用、原义务，禁止把未知操作自动重做。

**允许明确的 no-speech 业务结果/失败，并不天然违反上述条款；但当前 generic unverified failure 并没有实现这样一个已定义的 no-speech 合同。** 是否要成为“成功的零 cue 转写”或“终结的业务非交付”是 needs_decision，不硬造功能或成功例外。

## 3. 现有 tests 的真正反证

- [84 empty timed exports 测试](../../workmate/backend/tests/audio-production.test.ts#L331-L337)是 timestamps:false、非空识别正文、cues=[]，故意只交原 JSON/transcript。**不是 timestamps:true + 空正文的 no-speech 用例**，不能用它排除本候选，也不能据其标题禁止所有零 cue 字幕。
- [206 schema 测试](../../workmate/backend/tests/audio-tool-schema-206-v1.test.ts#L77-L84)明确下层 API text-only 仍合法，公司工具禁止 text-only；也是非空正文。
- [206 admission 测试](../../workmate/backend/tests/audio-tool-admission-206-v1.test.ts#L191-L213)覆盖正常非空真实时序及缺 segments 的未知使用，不覆盖空正文+显式空数组。
- [206 blocked-delivery 测试](../../workmate/backend/tests/audio-tool-admission-206-v1.test.ts#L215-L224)预期 completed + 已知正费用 + blocked，且工具失败。它直接反驳“付费后不能交付一律是 bug/收费违规”的泛化；付费失败有合法情形。
- 对音频 tests 的 empty/no speech/no_speech/segments/空 text 检索未找到该空对组合；此为有界检索结论，不声称全仓所有测试不存在。所有测试均只读，未执行。

## 4. 空字幕真实格式、零字节与最小修复选项

现有 [audioSubtitles](../../workmate/backend/src/audio-production-model.ts#L107-L114)对 [] 确定返回零字节 SRT 与仅含 WEBVTT\n\n 的 VTT，不需虚构任何 cue 或时间。内部 [Storage.put](../../workmate/backend/src/storage.ts#L45-L61)与 [saveAsset](../../workmate/backend/src/storage.ts#L310-L317)保存真实 Buffer 和摘要；[存储写入](../../workmate/backend/src/storage.ts#L438-L454)不转正大小 upload 路径。[资产 schema](../../workmate/backend/migrations/001-foundation.sql#L69-L73)允许 bytes>=0，[quota](../../workmate/backend/migrations/058-enterprise-seat-and-storage-quotas.sql#L100-L106)也接受 0。**“内部存储不能保存空 SRT”这一反证不成立**；但空 SRT 的实际消费端/格式兼容本轮未验证，不冒称普遍播放器保证。

选项 A（若决定空识别属于成功转写）：仅在真实验证的 timestamps:true 空识别路径生成实际零 cue SRT/VTT 与原 JSON/transcript，并保持精确版本、SHA、来源及费用；不改三件套门，不为 timestamps:false 全局补空字幕。不往空字幕塞伪造的 00:00 时间或“无语音”cue。后续授权阶段覆盖真实下载、零字节校验、空 SRT 消费兼容及云/桌面完整工具路径。

选项 B（若决定无识别文本为业务非交付）：保留真实 empty raw/normalized JSON 和已发生公司费用，定义绑定原 job 的 typed no_speech 结果、明确终结业务状态/人工选择，并在合同说明其不是 transport unknown、不是未执行、不是已有三件套成功。若要允许该业务结果解除原义务，需明确修订义务终结/客户端语义，不能简单取消 gate、抹账、自动重放或无授权退款。

**建议当前评审保留为 qualified / needs_decision，而非已确认的强制新功能缺陷。** 根因边界与空结果费用/状态组合已确认；义务是成功交付空字幕，还是诚实终结的 no-speech 业务结果，现有有界规范没有替负责人作决定。

## 范围

约5分钟聚焦反证；仅写本报告与[结构化记录](empty-audio-refutation.json)。无全媒体审计，无运行测试/服务/API/虚拟化，无源码改动。
