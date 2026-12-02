# Package timeout review — FINAL

状态：**actual HTTP500 的根因 UNKNOWN；存在源码可证实的重复 renderer 调用与 signal 覆盖缺口。** 本次仅分析，不改产品、tests、QA 或旧记录。

边界：读取 4 个产品源码文件和 1 个已指定测试文件（共 5，未超过 6），另读指定 raw log；只写本报告和 [package-timeout-review.json:1](<D:/dev/copypaste/企业agent/analysis/development-212/package-timeout-review.json#L1>)。未操作原 QA job a11f5357b281470d，未访问 DB、API/browser 网络、虚拟化，未执行 tests、字体处理、渲染、FFmpeg、压缩或性能测试。未变更 deadline、业务作用域或 hash。用户指定的两项 skill 均已加载；采用“调用假设/保证/未知项”的有界方法，不展开全项目审计。

## 实际证据与调用链

1. [resume-newr212-batch-v2-tests.stdout.log:355](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/newr212-batch-v2/resume-newr212-batch-v2-tests.stdout.log#L355>)：vector 初始真实 render 测试通过（294880.284ms），presentation 通过（18532.4879ms）；357–360 记录 INTERNAL_ERROR/DOMException、vector portable 整个测试 221308.5632ms、以及 INTERNAL_ERROR/AbortError。360 行本次读取时未完整。父任务提供 actual HTTP500；日志这些行本身只含 code/error_type，未含完整 stack 或 endpoint。
2. [editable-projects-143-v6.test.ts:107](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-projects-143-v6.test.ts#L107>)：portable 测试串联 archive → prepare/preview → restore → restore 幂等重放 → 编辑后 render → 再次 archive。**221308ms 不是单次 archive 耗时；不能据此指定失败阶段。**
3. [creative-packages.ts:493](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L493>)：export 创建 disconnect controller 与 180000ms timeout 的 any signal（506–513）；523–535 先 selectProject，537–544 将 signal 传给 writer，545–554 再 selectProject，555 对比完整 canonical manifest，577 才最终 throwIfAborted。当前路径中未看到把 abort 转为明确 timeout Problem 的本地 catch。
4. [creative-packages.ts:110](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L110>)：selectProject 先做 projectAccess、tenant/project/active-retention、expected_version 检查，135–136 对 vector/presentation 调 helper。[creative-package-editable.ts:98](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L98>)：helper 每次检查 mode/profile、loadEditableResources、读取固定字体、renderEditableDesign，并只从结果保留 PNG previews（118–122）。其签名不接 signal。

因此在成功执行到后置校验的同一 export 中，**renderEditableDesign 调用两次**。第二次是为了获得 current.manifest；它还重复 resources/font materialization。这是源码观察，尚不能断言就是本次失败原因。**现有 deadline 到达后 selector 仍可能继续，直到之后的可观察检查点；180 秒不是已证实的硬 wall-clock 上限。** renderer 内部是否同步 CPU、是否另做嵌套 ZIP/PDF/PPTX 未读取，不能推断。

## ZIP、字体与重复校验的实际范围

- [delivery-package.ts:99](<D:/dev/copypaste/企业agent/workmate/backend/src/delivery-package.ts#L99>)：writer 在 103 入口检查 signal、注册 abort listener，105–107/126 的 pipeline 接收 signal；会 destroy active source/output。110 明确 **compress:false**。这是 disk-backed stored ZIP，不应把外层字体 deflate 当成本次原因。writer 同时检查 source byte/hash 并计算输出 hash；这些完整性检查应保留。
- [creative-package-reader.ts:19](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-reader.ts#L19>)：reader 只接收 compressionMethod=0、相同压缩/未压缩大小；有 member/entry/total 限额。30 逐 entry 检查 signal，40–42 流式写入并计算一次 member SHA，47 再检查；54–65 的 manifest/SHA256SUMS 只比较已算 digest，不是再次遍历字体 bytes 做 hash。
- [creative-package-editable.ts:133](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L133>)：verifyEditablePackageFonts 会获取 runtime profile/固定字体、再次 hash runtime bytes，再读 extracted bytes 做 equality；没有 signal 参数。它存在重复 I/O/hash，但承担“只认应用固定字型”的保障，不能直接删除。
- [creative-packages.ts:611](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L611>)：openUploaded 先对完整 input ZIP 验证 byte/hash（625–650，pipeline signal），然后调用 reader（656）与字体 verifier（684）。preview/brand-preview/restore 每个请求重开 reader；与 previewHash 和 restore 再授权的语义有关，不能简单信任上一次 preview 而跳过。
- 固定 VF、Regular、Bold、OFL 包含在 helper118–120，且 [editable-projects-143-v6.test.ts:109](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-projects-143-v6.test.ts#L109>) 明确要求全部字体。**本次未测 byte 数；无法称固定字体“过多”，也无法量化任何压缩/CPU 代价。**

## Deadline、取消与 authority 顺序

[creative-packages.ts:707](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L707>)：preview/restore 同样有 180000ms any signal，传入 openUploaded。725–728 进入 transaction 后 lockUserAuthorities → 重新 selectArchiveAsset(...,true) → throwIfAborted。[creative-packages.ts:835](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L835>)：恢复还执行 destination brand confirmation/review_hash 比较，并在每个 media 前检查 signal（880）。这些 live authority、源可用性、固定版本、内容 hash、目的品牌 review 约束必须保留。

writer/reader 的异步流取消是有效接线；**selector/render/font verification 没有沿用该 signal**。若这些阶段耗时或同步 CPU 阻塞，计时器/取消回调及最终 response 可能迟到；“同步 CPU 实际造成迟到”仍 UNKNOWN。raw DOMException/AbortError 可以来自超时或 disconnect 等源，不足以识别根因。raw code=INTERNAL_ERROR 与父任务提供的 HTTP500 支持“错误未明确呈现 timeout”的观察；全局 mapper 未读，不宣称所有取消均会映射 500。

## 最小 proposal（本次未实施）

1. **分离 materialization 与 live revalidation。** 首次做完整资源/字体/预览产物；后置依然重新授权、检查 tenant/project/private-owner、active/retention、expected version、资源 exact version/hash、renderer/font profile 和品牌要求，比较同样完整的 canonical manifest。仅在所有 identity 一致时复用已验证 materialized artifacts，避免为了 current.manifest 再调全量 renderer。不能把后置检查缩成仅 project.version，也不能从校验中拿掉原 content digest。
2. **保持 180000ms，补齐 cancellation 边界。** 将现有 signal 传入 selector/resources/font/render 可支持的边界，所有昂贵阶段前后及后置 revalidation 前检查。若 renderer 有同步 CPU，Promise race 不能停工，应使用真实可中断边界；本次不展开实现也不执行验证。
3. **明确 deadline 与 disconnect 错误。** 根据独立 deadline signal 的 reason/状态区分；deadline 到期映射到有意的 timeout Problem/code（如 504 CREATIVE_PACKAGE_TIMEOUT），保留 request_id、sanitized 公共消息与内部 phase/cause。不要把一切 DOMException/AbortError 都重命名成 timeout，也不要掩盖完整性/授权错误。全局 mapper 与 fullstack 需后续获授权时核对。

## 未解决事项

- 实际失败 endpoint/阶段与 Node fullstack/cause；当前只有整体测试 elapsed。
- 实际 font bytes/ZIP bytes、CPU/内存/阶段 timing；本次无测量。
- renderer 内部是否制作后被丢弃的 ZIP/PDF/PPTX、缓存与执行/取消模型。
- timer 是否曾被同步工作延迟；是否另有 storage/native/client/disconnect abort 来源。
- 全局 public error handler 与额外请求 deadline；未扩 graph。
- QA job 后续结果；本次未控制、查询、重试或另启任何 QA。

## 后续最小可复验计划（未执行）

父任务最新状态：两个原 QA jobs 已 lost，原运行末尾 Node 汇总/fullstack 永久不可取；本报告不等待该证据，不将缺失解释为 pass 或修复完成。

后续如解除执行冻结，应只对同一固定 source/hash 的单个 portable 请求做阶段诊断：记录 request_id、endpoint、deadline 来源、单调时钟阶段起止（select/materialize、writer、live revalidation、input copy、reader、font verify、restore）、输入/输出及字体 byte 数、abort reason；不记录敏感来源内容，不改业务 authority、manifest/hash，也不提高 180000ms。由第一次明确的失败 endpoint/phase 决定是否进入 renderer 内部，避免展开全面性能审计。

映射验收应分别覆盖 deadline 到期、客户端断开和普通完整性/授权失败，证明只有 deadline 呈现明确 timeout code，其他错误保持原类别，并证明取消后工作/临时目录按既有约束释放。包性能验收应确认每次 export 仅一次所需预览 materialization，同时后置 live authority/资源/profile/hash 校验与最终 canonical manifest 对比仍成立。所有运行和源修改均属于后续任务，本次未做。

重复 renderer 是明确 source candidate，运行时归因维持 **UNKNOWN**；不猜“只是 host 慢”，不延长 timeout，不将候选升级为 confirmed 根因。
