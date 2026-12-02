# ZIP owned-helper 独立只读评审

- Reviewer: r213-zip-owned-review；2026-12-02 17:30:36 +08:00 源码快照。
- 根仅限 D:/dev/copypaste/企业agent；未作 root glob。加载 security-review（另加载相关安全/上下文指导，但未扩展 whole audit）。
- 只读四个源码文件：[creative-package-zip.ts](../../workmate/backend/src/creative-package-zip.ts)、[creative-package-reader.ts](../../workmate/backend/src/creative-package-reader.ts)、[yauzl/index.js](../../workmate/backend/node_modules/yauzl/index.js)、[yauzl/fd-slicer.js](../../workmate/backend/node_modules/yauzl/fd-slicer.js)。第四个文件仅用于确认实际 fd ref/close/read 语义。
- 无 source 修改、PoC、tests/build、运行目标代码、network/browser/DB/API、Docker/WSL/虚拟化。仅写本报告及配套 JSON。
- lead 正在接 POST operation 180s、499/504、first-cause、rm 后 inflight cleanup；未读 route，不因未接线报 bug。历史 presentation 422 不作任何自动归因。

## 结论

**不能无条件签收“所有 acquire/next/stream/fd 在 owner return 前完成”。** 正常顺序读取及成功 acquire 后 openReadStream 的 join 设计有实质保障；但以下三项当前源码仍有具体反例：acquire 失败未 join fs.close、取消 next 时丢失底层目录 read 的 join、close error 与 close confirmation 混用。已立即逐项通知 lead。另有两个 helper 通用契约缺口（late methods、end 后 unexpected close），当前 reader 无已确认攻击路径，单列不冒充漏洞。

下述是静态回调顺序推导，不是已运行复现。特别是 late EBADF 到无 listener 的错误需要特定 OS/libuv 调度；保留 needs-validation，不能声称已证进程 crash。

## F1 — acquire 失败路径在 fd-close callback 前结束 owner（静态确认，P2）

证据：[reader:27–28](../../workmate/backend/src/creative-package-reader.ts#L27-L28)、[helper:18–20](../../workmate/backend/src/creative-package-zip.ts#L18-L20)、[yauzl:76–80](../../workmate/backend/node_modules/yauzl/index.js#L76-L80)。

具体 sequence：
1. fs.open 成功，fromFd / EOCD 校验报错（例如截断/非法 ZIP）。
2. yauzl open 的 fromFd callback 先发 fs.close(fd, defaultCallback)，**不等 close callback**，立即 callback(err, zipfile)。
3. reader acquire Promise reject；helper 的 acquisition catch 抛 invalid(open) 或 signal.reason，此时还没建立 finally/closedPromise。
4. owner 已可 settle，而 fs.close callback 仍可尚未执行，调用方因此不能据 owner settle 认定删除目录前 fd 已关。

反证/边界：fs.open 自身失败没有 fd，不构成该项；成功 acquire 后 abort 会进入 owner finally，因此不能将所有 acquire cancellation 都说成泄漏。yauzl 有发起 close，**未证明永久泄漏**，实际 rm 冲突取决于时序/平台；确认的是没有 join，不是每次 rm 必败。当前 acquire():Promise<ZipFile> 接口在 reject 时不给 owner fd/close completion，因此仅 helper 内多加 finally 无法覆盖依赖失败内部资源。

## F2 — cancel during next 拒绝逻辑 Promise，但不 drain 物理目录读取（静态确认；late unhandled-error 影响待动态验证，P1 候选）

证据：[helper:26–39](../../workmate/backend/src/creative-package-zip.ts#L26-L39)、[helper:51–58](../../workmate/backend/src/creative-package-zip.ts#L51-L58)、[helper:79–89](../../workmate/backend/src/creative-package-zip.ts#L79-L89)、[yauzl:282–340](../../workmate/backend/node_modules/yauzl/index.js#L282-L340)、[fd-slicer:23–30](../../workmate/backend/node_modules/yauzl/fd-slicer.js#L23-L30)、[fd-slicer:41–55](../../workmate/backend/node_modules/yauzl/fd-slicer.js#L41-L55)。

最强具体 sequence（走当前 reader 的真实 sequential next，不要求误用 helper）：
1. reader await next；yauzl _readEntry 启动中央目录 46-byte read A。FdSlicer.read 只 pend.go/fs.read，**不 ref/unref**。
2. abort → fail(reason) 保存原对象、reject pending 并将其清空。work.signal aborted，但 yauzl.emittedError 未改变；A 没取消、也没有独立 drain Promise。
3. visit 因 next 拒绝退出。finally 等 openings/streams（此刻可为空），zip.close() 释放 base reader ref，FdSlicer.unref 直接启动 fs.close B，不等待 pend。
4. 若 B close 事件先于 A 的 JS callback，owner resolveClosed → off(error/entry/end/close) → settle。
5. A 若仍返回有效首段数据，yauzl:297 仅检查 emittedError，不知 abort/owner closed，继续 :339 发第二段目录 read C；C 此时可能 EBADF，:340 → emitErrorAndAutoClose → emitError（:272–275）。如果是首个 ZIP error，error listener 已移除，可触发无 listener error。

另一可能顺序：A 返回错误或第二段 read 在 B 前完成，则 onError/onEntry 在 owner 内处理，不出现上述 late unhandled error。正因为这些反证存在，**仅将 pending physical-read 未 join 判为静态缺陷，不将 crash 判为已复现**。

建议边界：应用-facing next 可及时 reject；另保留一个不会因 abort 被清除的 read-in-flight drain，直到 onEntry/end/error 确认该次底层请求终结，先 drain 再 close、最后卸监听。只加 closing check 只能阻止新方法调用，不能止住步骤 1 已启动的 A。drain 的完成必须在 failure 分支 onEntry 早退前处理。

## F3 — close error 不是 close confirmation；还存在 error suppression 导致永久等待的条件路径（P2，OS 错误可达性 unknown）

证据：[helper:33–34](../../workmate/backend/src/creative-package-zip.ts#L33-L34)、[helper:85–89](../../workmate/backend/src/creative-package-zip.ts#L85-L89)、[yauzl:239–245](../../workmate/backend/node_modules/yauzl/index.js#L239-L245)、[yauzl:262–275](../../workmate/backend/node_modules/yauzl/index.js#L262-L275)、[fd-slicer:47–54](../../workmate/backend/node_modules/yauzl/fd-slicer.js#L47-L54)。

sequence A：closing=true → zip.close → fs.close callback(err) → reader.emit(error) → ZIP emitError → helper onError **先 fail** 再 resolveClosed → owner 卸监听并抛 primary failure。closed 仍 false，依赖并没发 close。**这不是正常 success**，但其 wait 已将“close 尝试报错”当作“cleanup 可交还”，不能证明 fd 关闭，也不能向外层 rm 宣称 closure barrier 达成。

sequence B：先发生 ZIP 目录 parse error，使 yauzl.emittedError=true；finally close 时 fs.close 再报错；reader error 经 emitError 被 :273 丢弃，不向 ZIP 发第二个 error，也没有 close，helper closedPromise 永不完成。此时原始 primary failure 仍保存但 owner 无法 return。没有运行注入系统 close error，实际 OS 行为/频率不推定。

反证：正常 fs.close success 会发 close，owner 等到它才 return；onError(closing) 不会把失败 archive 判成成功。关闭抛错的 helper catch 同样 resolveClosed 后抛 failure，不是 fd-close 成功证明。修订应区分 close-attempt-settled / close-confirmed / cleanup-failed，保留 first cause 且把无法确认 cleanup 显式交还，而不是只靠 ZIP 一次性 error 通知完成。

## C1 — visit 结束后新方法仍能启动 IO（helper 契约缺口，不报 reader 可利用漏洞）

[check:32](../../workmate/backend/src/creative-package-zip.ts#L32) 只检查 failure/外部 abort，不检查 closing/closed。保存 owned 并使 visit 成功提前返回时，finally 设置 closing 后调用 next 仍可到 zip.readEntry；openReadStream 在关闭后仍可进 yauzl.readLocalFileHeader（:643 reader.ref），发生新 IO。若已收到 end，next 的 :53 正确返回 undefined，不调用 readEntry；但 openReadStream 不检查 ended。当前 reader 不保存 owned、每次 await 完成才进入下一步，因此该反例需 helper 使用者误用，不冒充现有上传利用链。lead 已表示将补 closing check；本快照尚未出现，未把口头计划标记已修复。

## C2 — end 后 live unexpected close 被忽略（helper 契约观察，触发来源 unknown）

[helper:34](../../workmate/backend/src/creative-package-zip.ts#L34) 条件 !closing && !ended。autoClose:false，end 仅说明目录遍历完成，不是 ownership 终结；若 metadata 校验仍进行而异常 close 到达，ended=true 令 onClose 不 fail。当前 reader 没暴露 close，且正常 FdSlicer 保留 base ref，不应自然走该事件，故缺少当前真实触发方，不列独立 confirmed security finding。

## 正向证据 / 排除误报

| 检查项 | 静态结果与反证 |
|---|---|
| autoClose:false + lazyEntries:true | reader:27–28 显式设置；yauzl:269/287 不自动 close；避免普通 end 抢先关 fd。 |
| sequential next | reader:31 串行 await、每个 pipeline 后才下一个 next；helper:54 拒绝第二个 pending next；正常 reader 无并发目录遍历。 |
| cancel before acquire | helper:18 throwIfAborted 在调用 acquire 前，零 ZIP IO。 |
| cancel during successful acquire | acquire 未 Promise.race 丢弃资源；完成后先装四个 listener/addAbortListener，再 check，发现 abort 后必进 finally，不会调用 visit。取消不能打断底层 fs.open/EOCD，延迟等其完成属清理取舍，不自动报超时错误。 |
| pending open join | openReadStream callback 先 track 后检查 abort；已有 failure 则 destroy 并 reject 原 failure；operation 已加入 openings，finally allSettled 再 destroy+await stream close。yauzl:643/706 的 header-read ref 在 callback finally 释放。没有发现成功 acquire 后 pending-open 逃逸。 |
| cancel between open callback and pipeline | track 先挂 error sink/close Promise；abort 同步 fail/destroy 已 tracked stream，pipeline 用 work.signal，reader catch throwIfAborted 优先原 work.reason。不会因尚未装 pipeline listener 就产生直接无 listener stream error。 |
| pipeline + readable close | reader await pipeline，helper 仍等所有 tracked input 的 close（不是仅 end）；fd-slicer stored ReadStream._destroy/_cleanup 幂等释放 ref。reader entry_policy 拒绝所有 compressed entry，故不套用 yauzl deflate endpoint 的不同 destroy 语义。 |
| first-error exact | fail 用 {error} box 保留第一个已观察/归一化 failure 的对象，即使该值是 undefined；后续 abort/cleanup 不改已存对象，work.abort 使用该值。外部 abort reason 按 identity 保留。但这不等于 raw yauzl Error identity：ZIP error 被有意替换 invalid(zip_error)，open callback error 替换 invalid(entry_open)，普通 pipeline IO 变 invalid(entry_stream)。acquire 前也尚无 first-cause latch；未声称绝对物理事件时间先后。 |
| unexpected live close before end | helper:34 会 fail invalid(unexpected_close) 或原 abort reason 并 reject pending，不会永等 next；end 后的区别见 C2。 |
| late error listeners | ZIP listener 持续至 closePromise，input sink 持续至 stream close join，正常已完成路径没有发现提前卸监听；但物理 next read 未 join 使此保证不完整（F2）。只读 Node 标准 stream 语义，未加载 Node internals，不能证明任意第三方 Readable close 后绝不 emit error。 |
| end 后 next | onEnd 设置 ended，next:53 返回 undefined，不再 readEntry。和“visit 提前结束且尚未 end”的 C1 不能混为一谈。 |

## reader entry-policy / hash / signature / schema 保留检查

以下均在完整读取的当前 reader 中仍存在，未因 owned helper 替换消失：
- :23/30–39：文件名全量 allowlist、entryCount 4–1645、重复 member、stored-only、禁加密、UNIX mode、压缩/未压缩等长、safe integer、每 entry 1..30 MiB、metadata 4 MiB 与 total 上限。
- :40–48：临时 member-N 命名，不用 archive member path 写盘；wx、0600；流式 SHA-256；超量与最终 bytes 严格相等。
- :51–55：metadata text 有界 + abort；JSON parse、packageManifest.parse、parseCreativeSource、brand validator 调用。
- :57–68：manifest 每项 bytes/hash 与重复/覆盖；SHA256SUMS 格式、重复、hash、排除自身以及全量覆盖；README 必需。
- :69–87/98：media 来源 key、role/mime/path/size/hash、一对一映射与 reference coverage；importedDesignEvidence schema、evidence id coverage、selectDesignEvidence 调用。
- :89–96：PNG magic/尺寸、WAV RIFF/WAVE、MP3 ID3/frame sync 检查；:99 video font coverage。
- :100–102：最终 abort gate 及 canonical manifest/project digest preview_hash。

这是当前调用与检查仍存在的确认，不是与历史 revision 的逐字 diff。schema/model/brand/evidence 实现未在四文件限额内展开，因此内部 schema 严格性仍 unknown；PNG 等是现有 header 级签名校验，不替其声称完整解码认证。

## 未覆盖 / 保留 unknown

未检查 route 180s/499/504 接线、DB commit/rollback、外层 rm/inflight、Node/OS/libuv 实际事件队列顺序、系统 close error/fd 状态、原 presentation 422 原因、未读 schema 内部、历史版本差异。没有运行测试或 build，所以没有 pass/fail 测试结果。所有 findings 对上方读取快照有效；lead 的并发修订必须由 lead 整 batch 最终复核，本报告不把未读修订当结论。
