# R213 archive 422：有界只读诊断

**结论：已定位“同 key 第二次 restore 的 replay 前重复校验”；实际 reader 失败原因仍未证实，不能从 generic 422 判成超时或坏包。**

- 工作根：D:/dev/copypaste/企业agent。技能已加载 security-review、audit-context-building；受委派深度/写域限制，在本子代理内做有界上下文记录，没有再委派或创建额外 dossier。
- 只读四个指定源码文件和原失败日志；未接触 DB/runtime/browser/network，未运行 tests/repro，未控制或查询正在运行的 native job，未改产品/tests/QA。
- 只写本报告及 [JSON 报告](<analysis/development-213/archive422-review.json>)。源码结论针对本次当前文件；未核对失败发生时的源码版本，不宣称版本完全相同。

## 1. 确定事实与调用顺序

1. [原日志:781–800](<analysis/development-213/native-v1-047e0f45-c648-417b-a153-9b266c11a75b/tests.stdout.log#L781-L800>)：presentation portable ZIP 用例失败，235118.0956 ms；实际抛出位置为 test:117，返回 422/CREATIVE_PACKAGE_INVALID，文案 “This is not a complete supported CopyPaste creative project archive”。[Vector 同例:775–780](<analysis/development-213/native-v1-047e0f45-c648-417b-a153-9b266c11a75b/tests.stdout.log#L775-L780>) 成功，189807.5272 ms。
2. [test:109–117](<workmate/backend/tests/editable-project-packages-isolated-213.test.ts#L109-L117>)：114 行 prepare（包含上传与 POST preview）已完成；115 行**第一次 restore** 已成功；116 行已断言新 ID 和 imported_assets=2；117 行是**相同 body + 相同 key 的第二次 restore / 幂等重放断言**。不是“首次 restore 失败”。[prepare:68–76](<workmate/backend/tests/editable-project-packages-isolated-213.test.ts#L68-L76>) 把 preview 响应写入 body。
3. [POST:703–744](<workmate/backend/src/creative-packages.ts#L703-L744>) 所有 preview/brand-preview/restore 都先执行 openUploaded。其 [627–700](<workmate/backend/src/creative-packages.ts#L627-L700>) 重新复制原 ZIP、校验总字节和选择 digest、调用 reader，再验证 editable 字体；直到 [826–839](<workmate/backend/src/creative-packages.ts#L826-L839>) 才做 preview_hash 比较和 replay。故失败请求是该流程的**第三次上传 reader 调用**（preview → restore1 → restore2）；“第二次 restore”不等于“第二次 reader”。
4. [reader:15–51](<workmate/backend/src/creative-package-reader.ts#L15-L51>)：日志文案与 reader 的 invalid() 一致；同时服务于显式结构拒绝及被归一化的非 Problem 异常，不能据相同 code/message 唯一定位 predicate。上传复制大小/digest失败在 [646–670](<workmate/backend/src/creative-packages.ts#L646-L670>) 则有不同文案。
5. [POST:723–730](<workmate/backend/src/creative-packages.ts#L723-L730>) 每请求单独组合 180000 ms timeout、request aborted、reply close；[finally:1073–1078](<workmate/backend/src/creative-packages.ts#L1073-L1078>) 清理监听和目录，没有 GET 的 operation.rethrow。整条测试时长还含 fixture、GET export、preview、首次 restore，**不是失败请求时长**。
6. [GET:498–565](<workmate/backend/src/creative-packages.ts#L498-L565>) 建立并使用 request-local previews reuse；[607–613](<workmate/backend/src/creative-packages.ts#L607-L613>) 处理 operation/reuse 清理。POST 没有使用该 memo。仅这份 GET 改动不能解释为 POST reader 已被缓存或问题已修复。

## 2. 最多三个具体分支 / 后续采样点（本次均未加 instrumentation）

### A. 已证实：duplicate restore 在 replay 前再次进行完整上传验证

- **位置**：[POST:715–740](<workmate/backend/src/creative-packages.ts#L715-L740>) → [openUploaded:627–700](<workmate/backend/src/creative-packages.ts#L627-L700>) → [replay:826–839](<workmate/backend/src/creative-packages.ts#L826-L839>)。
- **含义**：前一次成功并不保证后一次会到 replay；第二次仍依赖重复磁盘读取、临时文件写入、reader 和 font verification。已证实控制流，不等于已证实性能根因。
- **最小采样**：解冻获准后，用 request_id + 同 key 指纹/请求序号关联，单调计时 request/openUploaded/reader/fonts/replay 开始与结束，记录验证过的 archive digest/byte count；不记录正文或绝对临时路径。
- **拒绝条件**：如失败时版本不同，或关联 trace 证明先进入 replay 再失败，则拒绝用当前顺序解释该次事件；没有阶段耗时就不下“重复读取导致 deadline”结论。

### B. 已证实可丢失原因：entry/stream fail 将非 Problem 错误改写为 generic invalid

- **位置**：[reader:20–45](<workmate/backend/src/creative-package-reader.ts#L20-L45>)，特别是 27 行 fail；pipeline 带 signal，wx 写临时成员。ZIP open/openReadStream 回调同样折叠底层错误。
- **可能但未证实**：AbortError/TimeoutError、底层 read/write/open 错误在对应路径可丢失类型。**不能说所有 abort 都变成 422**：close listener 在 signal.aborted 时 reject(signal.reason)，可能先 settle；entry catch 与 close 的事件次序决定保留哪一个；23/47 行的 throwIfAborted 也不经过 fail。
- **最小采样**：reader open、entry catch/fail、ZIP close/abort 的 stage/member ordinal、elapsed_ms、原 error.name/code（脱敏）、signal.aborted、reason.name、abort 来源、first settlement；只保留类型/计数，不输出原始内容。
- **拒绝条件**：原异常为非 abort 且失败瞬间 signal=false，则拒绝 timeout 归因；原因是 request-aborted/reply-close 则拒绝具体“180000 deadline”；没有原 error 就拒绝认定磁盘满、权限或 EEXIST。整体 235 秒不是证据。

### C. 仍需区分：真实结构/内容 predicate 拒绝与上述错误归一化

- **位置**：[entry 约束:25–37](<workmate/backend/src/creative-package-reader.ts#L25-L37>)、[schema/manifest/SHA256SUMS:48–65](<workmate/backend/src/creative-package-reader.ts#L48-L65>)、[reference/evidence/signature:66–96](<workmate/backend/src/creative-package-reader.ts#L66-L96>)，schema 在 [model:26–37](<workmate/backend/src/creative-package-model.ts#L26-L37>)。
- **最小采样**：内部固定 tag 区分 entry-policy/size、JSON/schema、manifest/checksum、reference/evidence、content-signature；只记录失败 tag、计数、预期/实际字节或 hash、abort 状态；schema 仅 path/code，不带值。
- **拒绝条件**：preview 和首次 restore 已通过同一 selection，且 reader 前重新验证 archive digest，因此无特定 predicate/byte mismatch 就不能判“确定性坏 ZIP”。[model:56–65](<workmate/backend/src/creative-package-model.ts#L56-L65>) 对同 source_version_id 去重，role/digest冲突另有明确文案；[reader:79–84](<workmate/backend/src/creative-package-reader.ts#L79-L84>) evidence_ids 用 Set；[fixture:56–64](<workmate/backend/tests/editable-project-packages-isolated-213.test.ts#L56-L64>) 的双页相同 scene 不能单独证明重复引用错误。若 reader 成功而 fonts 失败，字体 helper 未读，保留未知，不冒充本分支已证实。

## 3. 结论边界与冻结建议

**不接受**：same generic = same root；整测 >180s = 单 POST timeout；GET memo = POST restore 修复；向上调 timeout 或弱化 validation 就能解决；幂等成功意味着 replay 前不会读包。

**尚缺**：原异常与失败 predicate、请求分段耗时、abort 来源/事件序、失败版本与当前源码一致性、四文件外 font helper/全局错误映射内部行为。当前仅有日志与静态代码，未提供新运行证据。

保持产品冻结，等待 lead 当前 wholebatch；不启动复现、不改变 tests/QA/产品。之后只有明确授权才做一次有界关联采样（A/B/C），不为让重放通过而直接绕过 archive/权限校验，不基于本报告更改 180000。
