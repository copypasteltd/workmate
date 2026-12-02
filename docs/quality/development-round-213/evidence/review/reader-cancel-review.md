# Reader cancellation review — development-213

## Scope and verdict

只读 source review；已加载 security-review / fp-check，并按异步 deep-verification 的数据流、负向序列、反证与 gate 思路检查。仅读取 3 个项目源文件：[reader](../../workmate/backend/src/creative-package-reader.ts)（实际 106 行）、[POST/caller](../../workmate/backend/src/creative-packages.ts)（实际 1080 行，POST 703–1080）、[model](../../workmate/backend/src/creative-package-model.ts)（101 行）。额外只读 skill 说明；未读依赖实现、测试或运行记录。未修改生产代码，未执行 tests / DB / API / application runtime / network / Docker / WSL。唯一输出为本 Markdown 与同目录 JSON。

**结论：3 个可由源码确定的所有权/分类缺口（其中 race 的实际文件系统后果仍有条件），另有 1 个 unexpected-close 的条件性 settlement 缺口。均不能直接认定为历史 Presentation 第二次 restore 422 根因，也未证明可利用安全漏洞。** 当前 reader 确有 fixed-stage 诊断；题述旧失败为 generic，不能将今天的 stage 倒填进旧请求。

调用边界：登录/限流 [caller 350–360](../../workmate/backend/src/creative-packages.ts#L350-L360)，目标项目 write 与固定 archive 版本校验 [70–108](../../workmate/backend/src/creative-packages.ts#L70-L108)；两路全局并发/单 actor 一个任务 [716–722](../../workmate/backend/src/creative-packages.ts#L716-L722)；180s deadline 与客户端中断 [723–730](../../workmate/backend/src/creative-packages.ts#L723-L730)；受限上传 copy、字节数与 SHA-256 校验后进入 reader [627–672](../../workmate/backend/src/creative-packages.ts#L627-L672)。因此不是“任意匿名攻击者可任意读写路径”。

## RC-1：open 成功后、try 前的 already-aborted 所有权洞（确认）

证据：[reader 25–30](../../workmate/backend/src/creative-package-reader.ts#L25-L30)、[finally 105](../../workmate/backend/src/creative-package-reader.ts#L105)。先 await yauzl open 获得 ZipFile，再在 try 外 throwIfAborted；抛出时 abort listener 尚未安装，finally 尚未进入，代码没有 close 该对象的路径。

可反证序列：
1. 上传 copy 已完成，调用 reader，open 尚在异步执行；此时 180s timeout 或 disconnect 令 signal.aborted=true。
2. open callback 成功返回 lazyEntries ZipFile，reader 继续执行第 29 行。
3. throwIfAborted 抛出；第 30 行 try 从未进入；caller 到 [1073–1077](../../workmate/backend/src/creative-packages.ts#L1073-L1077) 清目录，但没有 ZipFile 引用。
4. 未 readEntry，自然 end/autoClose 不能被本文件保证发生。**确认的是取得资源后有确定的未释放路径；真实 fd 滞留时长、yauzl/OS 对 open handle 的行为未运行验证。**

负向/反证：若 signal 在第 29 行尚未 aborted，本特定洞不触发；正常 end 会走 finally。不是 JS 在 throwIfAborted 与 addEventListener 两个同步语句间必然抢占的问题，而是前一个 await open 的窗口。若依赖有可证明的独立回收契约，可缩小 fd 后果；本次未读取该契约。单纯在 open 前再 check 不能修复 open pending 中 abort。

最小保证：一旦拿到 zip，立即进入 owning try/finally，在其内部先 check signal，再注册监听、再读取；可另加 open 前 check 避免无谓打开。open callback 失败若 signal 已 abort，也应先保留 signal.reason。finally 的资源释放应可等待其完成，而不只是发出 close。

## RC-2：非 end / 非 error、signal 仍 live 的 close 不会 settle（条件性缺口）

证据：[reader 32–34](../../workmate/backend/src/creative-package-reader.ts#L32-L34)：只有 end resolve、error fail、且 aborted 的 close reject；live close 分支无动作。

可反证序列：处于 entry enumeration 的 pending Promise → zip 发出 close，未发 end/error 且 signal.aborted=false → close once callback 被消耗但没有 settle → 没有后续 entry/entry-task 错误来救场时 await 挂起。稍后 timeout 并非可靠救援：interrupt 只再次调用 zip.close，已关闭对象不保证再发第二个 close，原 once listener 也已消耗。由此 caller finally 与 inFlight release 可能一直到不了。

**真实 gap 是 terminal-event 覆盖不全；“特定 ZIP 在当前 yauzl 必然触发此 live close”仍 UNKNOWN。** 本文件中主动 close 的三处分别是 abort、fail（自身会 reject）、finally（已离开 await）；没有找到必然造成 live、未 settle close 的内部主动调用。常规 end→autoClose 已先 resolve，不算 bug。若实际依赖能证明所有此类 close 前必有 end/error，部署可达性结论会被反证；不能仅凭漏分支认定当前 422 或任意恶意 ZIP 的 DoS。

最小保证：显式记录 ended / terminal reason / settled 状态；未见 end 的 close 必须先按 signal.reason（若已取消），否则以稳定 unexpected-close 错误终止；正常 end 后 close 只做收尾。exactly-once settlement 不等于 drain 完成，仍需 RC-3。

## RC-3：entry 异步工作未 join，外层 reject 可能早于写流 quiescence（确认结构缺口；后果有条件）

证据：[reader 35–51](../../workmate/backend/src/creative-package-reader.ts#L35-L51) 用 void async handler + catch(fail)，未保存/await entry-task Promise；entry 包含 openReadStream 与 pipeline，pipeline 自带 signal。close handler 可单独 reject 外层；[105](../../workmate/backend/src/creative-package-reader.ts#L105) 不 join task/不 await close；caller [1073–1077](../../workmate/backend/src/creative-packages.ts#L1073-L1077) 删除 inFlight 后立即 await rm(directory)。

具体可反证 interleaving：
1. E = entry task 已进入 await openReadStream callback，或 output write/close 尚未完成的 await pipeline。
2. signal abort：interrupt 发出 zip.close；pipeline signal 开始 destroy。**发出 close/destroy 不等于 output 已 closed 或 E 已 settled。**
3. 若 zip close event 先于 E 的 settled/catch，close handler 以 signal.reason reject outer Promise，reader finally 返回。
4. openUploaded/POST unwind，rm 临时目录，与仍在收尾的 output/open callback 竞争。可能是 Windows sharing violation / EBUSY / EPERM、清理失败、后续打开得到 ENOENT；不是证明一定遗留或跨目录写入。
5. E 后续失败只会再次调用 fail，已 settled 的外层不会等待它；提前释放 inFlight 也不能表达“全部 IO 已结束”。

反证与边界：如果当前 yauzl ref-count/close 事件和 Node pipeline 保证 writable close 与整个 entry Promise 都先于 zip close，此 abort-close 序列不会造成实际 race；本次没有读这两个依赖实现，不能伪造事件顺序。即便 archive fd 关闭必须等 input 结束，也不能仅凭这个事实推出独立 output writable 已完全关完。正常 lazy entry 串行路径是在 pipeline 完成后才 readEntry（第 50 行），故**不能**把正常 end 误报成必然 racing pipeline。输入大小/串行 entry 限制降低工作量，却不补父任务 join。

最小保证：跟踪每个 entry 的完整任务（包括 pending open callback 与 pipeline/output close），取消时记录终因、停止新 readEntry、请求 streams/zip 停止；在 reader 最终 resolve/reject 之前 await 所有已启动任务 settled，且不产生新 IO，再允许 caller rm。保持 error listeners 到 drain 完成，防 late error 成 unhandled；drain 的次级错误不得覆盖最先确定的取消原因。caller 的 inFlight 释放放在 cleanup 完成后的 finally 中（即 cleanup 失败也最终释放），不能依靠 rm 成功才释放，也不能提前释放后假称工作已全停。

## RC-4：non-Problem catch 将 cancel 归为 422，结果受事件先后影响（确认）

证据：[reader 33–34](../../workmate/backend/src/creative-package-reader.ts#L33-L34)：fail 对非 Problem 无条件包装 invalid(entry_stream)，虽附 aborted/reason/io，但并没有保留 cancel 语义；close 则仅在自身先到时 reject signal.reason。open 失败 [26–27](../../workmate/backend/src/creative-package-reader.ts#L26-L27) 与 entry-open [45](../../workmate/backend/src/creative-package-reader.ts#L45)、metadata catch [57](../../workmate/backend/src/creative-package-reader.ts#L57) / evidence catch [85](../../workmate/backend/src/creative-package-reader.ts#L85) 也需遵守统一边界规则。

序列 A：abort → pipeline 以原生 AbortError reject → entry catch 先调用 fail → fail reject Problem(422, CREATIVE_PACKAGE_INVALID, stage=entry_stream, aborted=true) → 后来的 close reject(signal.reason) 无效。
序列 B：abort → close 先调用 reject(signal.reason) → 后来 pipeline fail 无法替换结果。二者可来自同一取消操作；stage 诊断不能消除分类竞争。

反证：若错误先在 signal live 时终止，按损坏归为 422 可以合理；仅凭 error.name=AbortError（不核对 signal）也不应把真实错误一律吞掉。metadata/evidence 当前 readFile 没有传 signal，故不能声称这些 catch 现在必然收到 AbortError；只要求 signal 已 abort 时不要继续把并发 IO/parse 失败当 archive 损坏。操作系统 IO 真失败亦不等于损坏；safeIO 是受限诊断，不是完整错误因果证据。

最小保证：每个转换边界（含 open callback、entry-open、fail、metadata/evidence catch）先判断 signal.aborted，若 true 选择 signal.reason，再考虑既有 Problem/固定 invalid；终因只记录一次，收尾后按该因 settle。在返回加载结果前及重要 awaited validation 后补 check，避免取消后继续成功/把次级错误伪装为主因。不能把全部 IO/abort 重新包装为 422；不得暴露原始异常 message、路径或归档内容。固定 stage、枚举化 abort/reason 与 allowlisted IO code 可保留。

## 不得为修 cancellation 而删除的 strict checks

- [reader 26–27](../../workmate/backend/src/creative-package-reader.ts#L26-L27)：lazyEntries、validateEntrySizes、strictFileNames；[22 / 31–43](../../workmate/backend/src/creative-package-reader.ts#L22-L43)：文件 allowlist、重复名、stored-only、禁 encryption、只许 regular/无 mode、compressed/uncompressed 一致、安全整数、单项/metadata/总量/entry-count 限制。
- [44–50](../../workmate/backend/src/creative-package-reader.ts#L44-L50)：服务端生成 member 文件名、wx/0600、实际流字节一致与 digest；[56–71](../../workmate/backend/src/creative-package-reader.ts#L56-L71)：strict schema、brand validate、manifest 完整覆盖、逐项 bytes/SHA-256、完整 checksum 覆盖与 README。
- [72–102](../../workmate/backend/src/creative-package-reader.ts#L72-L102)：固定 source key/role/digest、media 唯一与覆盖、MIME/后缀/大小、chart evidence ID 完整性、签名/PNG 尺寸、必要字体；[model 25–42](../../workmate/backend/src/creative-package-model.ts#L25-L42)：strict manifest/restore 以及分享与媒体权利明确确认。
- [caller 70–108 / 634–672](../../workmate/backend/src/creative-packages.ts#L70-L108)：项目权限/可用性、固定版本和整个 ZIP 字节/SHA-256；[696–700](../../workmate/backend/src/creative-packages.ts#L696-L700)：editable 字体验证不能跳过；[827–892](../../workmate/backend/src/creative-packages.ts#L827-L892)：preview hash、导入证据和品牌明确 review；[1014–1040](../../workmate/backend/src/creative-packages.ts#L1014-L1040)：原授权重检/audit 等也保留。
- 全部 untrusted archive ID 只能作为已验证引用，不能变成权限；[model 71–84](../../workmate/backend/src/creative-package-model.ts#L71-L84) 的 remap 与重新验证不能删。

## Presentation 第二次 restore 422：仍 UNKNOWN

当前存在 Presentation mapping 是可见事实：[caller 893–970](../../workmate/backend/src/creative-packages.ts#L893-L970) 构建 source_version_id / asset:version mapping，保存后带新 asset_version_id/SHA；[model 56–65](../../workmate/backend/src/creative-package-model.ts#L56-L65) 解析 editable 固定源；[72–84](../../workmate/backend/src/creative-package-model.ts#L72-L84) remap image/chart 并 cleanEditableInput。**存在代码映射 ≠ 当时执行该分支 ≠ 当时 payload/archive key 完整 ≠ 所运行 build 就是今天源码 ≠ 第二次恢复已经成功。** 更不能倒推 422 必由 mapping 或 cancellation 产生。

reader 可在许多 stage 拒绝；上游 copy/整体 digest 也能 422；model 的 fixed-source role/digest 冲突也用 CREATIVE_PACKAGE_INVALID 且无 reader stage；reader 后尚有未展开的 fonts/brand/createEditable 等边界。题述旧 generic 响应不包含当前 stage，既不能排除也不能确认 abort。要归因，负责人未来需授权取得同一次第二 restore 的完整 status/code/受限 diagnostic、archive/selection hash、请求条件与部署 build 对应关系；不须记录秘密或原始包内容。本轮明确不访问这些运行证据，不重试，不伪造 test/security metadata。原全部 tests 与安全 metadata 留给主 agent 后续写。

## FP-check gates / 限制

可执行 PoC、测试、依赖事件契约验证、运行环境与历史日志均不在授权范围；只给上述 pseudocode interleavings 和负向条件。确认的是源码控制流，不是已观察到的运行故障。reachability 只证明受权限保护的调用路线，不证明无权输入路径；impact 目前为资源/可用性/错误分类可靠性，不证明 RCE、越权、泄露或实际 DoS；环境与跨组件事件顺序仍有未知。故 **0 项可授予完整 security TRUE POSITIVE，亦不把证据不足说成漏洞已排除**。最小修复建议需负责人另行实现并在授权后覆盖：abort-before/during-open；live unexpected close；abort during openReadStream 和 slow writable teardown；fail-vs-close 两种先后；正常 end；原严格拒绝条件不回退。本轮没有运行其中任何项。
