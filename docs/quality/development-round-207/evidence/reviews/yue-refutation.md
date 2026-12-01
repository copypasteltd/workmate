# 207 粤语转录语言合同：只读反证小报告

## 结论

**静态确认语言合同不一致；不是专业质量验收，也未证明安全漏洞。** 合法的 managed transcription 配置可声明 `yue-HK`，但验证器发出 `language=yue`，网关只接受 `en/zh`，故在授权 dispatch 与 provider POST 之前失败。生产路径却发 `zh`。本轮按负责人要求仅报告，不实施。

## 最短静态链

1. [capability-verification.ts:30–31、55–57](<../../workmate/backend/src/capability-verification.ts#L30-L57>) 接受 `locales: ["yue-HK"]`；[capability-audio-plan.ts:25–34](<../../workmate/backend/src/capability-audio-plan.ts#L25-L34>) 为每个声明 locale 生成 WAV/MP3 × JSON/可选 verbose_json 探测，不改 locale。
2. [capability-audio-verification.ts:125–143](<../../workmate/backend/src/capability-audio-verification.ts#L125-L143>) 持久化计划；[execute:187–209](<../../workmate/backend/src/capability-audio-verification.ts#L187-L209>) 读原 spec，203 行把 `yue-HK` 变为 `yue`，207–209 行直接调用 `internalAIRequest`。**中间无 normalization。**
3. [internal-ai-gateway.ts:308–339](<../../workmate/backend/src/internal-ai-gateway.ts#L308-L339>) 仅取 FormData 值，不改 language；333 行限定 `["en","zh"]`，339 行抛 `AI_AUDIO_SPECIFICATION_CHANGED`。连接 resolver 只收到身份/模型/操作，不收到 payload，不能在这里修正请求。
4. [authorize:514–518](<../../workmate/backend/src/internal-ai-gateway.ts#L514-L518>)、[dispatch/fetch:560–573](<../../workmate/backend/src/internal-ai-gateway.ts#L560-L573>) 均在该检查之后。因此到达该分支的合法 yue-HK 探测**从不派发 provider POST**，不是上游服务拒绝。
5. [生产 execute:201–223](<../../workmate/backend/src/audio-production.ts#L201-L223>) 215 行映射 en→en，其余已允许 locale→zh；这不是验证器的调用入口，无法救回验证探测。
6. [失败处理:301–323](<../../workmate/backend/src/capability-audio-verification.ts#L301-L323>) 将未派发探测记 cancelled/known zero units 并记 suite error；[finish:234–261](<../../workmate/backend/src/capability-audio-verification.ts#L234-L261>) 不产生 passed 发版资格。先前成功探测的真实费用不被抹掉。

## audioLimits 权威边界

[capabilityBody:66–78](<../../workmate/backend/src/capability-verification.ts#L66-L78>) 从冻结定义调用 [transcriptionLimits:62–67](<../../workmate/backend/src/audio-production-model.ts#L62-L67>)，只含 max_input_bytes、max_duration_ms、mime_types、locales、response_formats、pricing_unit。**没有 locale→provider-language 映射。** [gateway 类型:284–305](<../../workmate/backend/src/internal-ai-gateway.ts#L284-L305>) 明确 audioLimits 是可信冻结服务器数据，非模型 body；[转录校验:331–339](<../../workmate/backend/src/internal-ai-gateway.ts#L331-L339>) 使用它决定 verbose_json 是否获准，不据其 locales 扩 language 白名单。配置允许 locale 不等于授权任意 wire code。

## 反证与范围限定

- “schema 禁止 yue-HK，所以不可达”不成立：[能力 schema](<../../workmate/backend/src/capability-verification.ts#L30-L57>)、[生产 schema](<../../workmate/backend/src/audio-production-model.ts#L13-L30>)、[配置:52–57](<../../workmate/backend/src/config.ts#L52-L57>) 均接受它。
- “网关前已有共享正规化”不成立，见上述直接调用链；生产映射是另一条路径。
- “换一个支持 yue 的模型即可”不成立：本地硬校验先于 provider POST。不得因此换模型。
- 不扩大成所有粤语操作不可用：限定 managed transcription 验证 yue-HK；speech、已有生产 capability 是不同路径。
- 这是能力验证/发布可用性合同缺陷；未证明权限提升、数据泄露或质量认证绕过，不能作为安全漏洞 TRUE POSITIVE。

## 原规范与最小共享映射建议（不实施）

[原音频接口说明:7–13](<../../workmate/main/docs/technical/84-internal-audio-production.md#L7-L13>) 区分公司模型、获准 locale 和真实质量；[后台验证矩阵:23–26](<../../workmate/main/docs/technical/108-managed-audio-capabilities.md#L23-L26>) 要求每个声明语言 × WAV/MP3。本次检查的这两份正文**没有明文要求 language 必须用独立 ISO code yue**；不能据此声称整个原始规范不存在该要求。

最小方案：在已有双方都导入的 [audio-production-model.ts](<../../workmate/backend/src/audio-production-model.ts>) 或极小协议模块中定义一个显式有限共享函数，输出类型为 `"en" | "zh"`：

`en → en; zh-HK → zh; yue-HK → zh`。

两条请求路径复用该函数；运行时未知 locale 拒绝，不能泛化成“非 en 全是 zh”。用户/计划/回执 locale 仍保留 yue-HK，注明这是公司现有 OpenAI 转录协议 language hint，不是粤语准确率保证。保留网关 en/zh 白名单、冻结矩阵、输入/媒体/时间戳校验、授权/预算/指纹/已知费用和独立发布审批；不修改旧失败或 unknown 回执，后续按正常流程新建验证。模型别名和连接不动，quality_scope 始终 protocol_only。

**待决策条件：** 若另有原合同要求独立 `yue` wire code，则 zh 映射不算满足该合同；应由负责人明确协议/profile/供应商/模型兼容性与真实粤语验收标准，再受控验证。不得擅自扩白名单到任意 ISO code，不得降级验证或静默换模型。

## tests 建议（全部未运行）

1. 有限共享映射单测：3 个合法输入与未知/大小写变体拒绝；检查两条路径复用。
2. 现 [capability-audio-verification.test.ts:29–32、152–171](<../../workmate/backend/tests/capability-audio-verification.test.ts#L29-L171>) 的转录默认只有 en；yue-HK 仅在 speech schema/plan 用例。补三个 locale × WAV/MP3 × timestamps 矩阵：false 共6例，true 共12例；检查出站 en/zh，持久 spec locale 不变，每项真回应解析/解码合格才 verify。
3. 固化当前失败边界：raw language=yue 即使 audioLimits.locales 含 yue-HK 仍在 authorize/dispatch/provider POST 前拒绝 AI_AUDIO_SPECIFICATION_CHANGED；修复共享映射后保留这项白名单负例。
4. 生产/验证相同 locale/mime/timestamps 发同 language，模型、限制、用户语义保持；不得伪造 provider segments。
5. 缺失/非法 segments、媒体无效、权限撤销、冻结计划/指纹变化、未知 POST、取消及原费用负例保持；映射不能制造 passed。协议 fixture 永远不能成为粤语质量证据。

## 执行声明

仅静态读取和写本报告/结构化结果；未改源码，未运行测试、服务、API、浏览器或虚拟化环境。不存在实测通过结论。
