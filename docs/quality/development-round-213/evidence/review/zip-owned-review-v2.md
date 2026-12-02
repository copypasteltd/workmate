# ZIP owned-helper delta review v2 — actual FINAL

- Reviewer: r213-zip-owned-review；核心读取快照 **2026-12-02 17:36:48 +08:00**；最终定点复读 **17:41:17 +08:00** 确认 file:77 的去重包装修复。
- [v1 报告](zip-owned-review.md) 与 [v1 JSON](zip-owned-review.json) 保留原样；没有把旧 93 行发现改写成 passed。
- lead 明确授权本次增加 [creative-package-file.ts](../../workmate/backend/src/creative-package-file.ts)，累计源码总数 5（原四文件 + 本文件），没有读第 6 个源码文件。仅增读/重读 helper、reader、file 及必要 yauzl index 部分。
- 无 source 修改，无 PoC、runtime、tests/build、network/browser/DB/API 或本地虚拟化。

## 总结

**当前 reader 的 native-owned FileHandle 路径：v1 F1/F2/F3 与 C1/C2 的核心反例在本次静态复核中已被切断。** 这不是动态测试通过、不是整个应用的安全通过，也不延伸到未接 closeFile 的所有 helper 使用者。

过程中发现并立即立报一项错误契约缺口（V2-F1）：同一次 native-close 失败被两层重复包装。lead 随即修正；17:41:17 定点复读 file:77 已确认：primary 已是 PackageZipCleanupFailure 时直接 throw 同一 wrapper，故直接 primary identity 反例已静态切断。**当前已读 native adapter 路径没有剩余 confirmed finding；这是有界静态结论，不是运行验证通过。** 下节保留该发现/修复证据，不抹去评审过程。

## v1 逐项 delta

### F1 — failed acquisition close 未 join：当前 reader 路径静态已修复

证据：[reader:25–26](../../workmate/backend/src/creative-package-reader.ts#L25-L26)、[file:59–77](../../workmate/backend/src/creative-package-file.ts#L59-L77)、[file:13–32](../../workmate/backend/src/creative-package-file.ts#L13-L32)、[file:47–55](../../workmate/backend/src/creative-package-file.ts#L47-L55)。

新 sequence：open 成功 → 应用构造 PackageFileReader → stat 完成 → fromRandomAccessReader metadata read → acquisition callback 报错 → withOwnedPackageZip 拒绝 → withPackageFile 外层 finally **await reader.dispose** → stopping=true 阻后续 readChunk → while(active) drain 物理 handle.read 及同步 metadata callback 链 → await handle.close → 最外层 owner 才 reject。

反证验证：不再走 yauzl.open 的 fs.close-then-immediate-callback 老路径。metadata callback 本身也被 track，回调若同步提交下一层 read，则下一层进入 active，while 不能只凭旧快照退出。open 前 aborted 无 IO；open 进行中 aborted 不会丢弃成功 handle，成功返回后 :67 检查进入 finally；open 失败 :62 优先抛原 abort reason，未获得应用 fd。stat 虽未列 active，但它被串行 await，dispose 不与本函数的 stat 并发。

### F2 — pending next 物理 read 未 join：当前 reader 路径静态已修复

证据：[helper:31–45](../../workmate/backend/src/creative-package-zip.ts#L31-L45)、[helper:60–67](../../workmate/backend/src/creative-package-zip.ts#L60-L67)、[helper:90–100](../../workmate/backend/src/creative-package-zip.ts#L90-L100)、[file:18–32](../../workmate/backend/src/creative-package-file.ts#L18-L32)。

新 sequence：next 建立 directoryRead drain → yauzl 目录 read A → abort 只 reject 应用 pending（directoryRead 不清）→ finally 设置 closing → await directoryRead → A 以及潜在第二段 B 完成 → onEntry/onEnd/onError **先 directoryDone**（即使 failure 已存在）→ openings/streams join → zip.close → closeFile/read.dispose → active callback drain → actual handle.close → 才卸 listener/owner return。

旧反例中“close callback 先于旧 A，卸监听后 A 再提交 B 到关闭 fd”的必要顺序已被两道独立屏障打断：directoryRead 在 close 前 join；native dispose 还追踪真实 read 及其 callback 链，并禁止新 readChunk。没有将“logical pending 被 reject”等同于“physical read 结束”。

### F3 — 将 close error 当 close completion / ZIP emittedError suppression：native hook 路径静态已修复

证据：[helper:27/40–42](../../workmate/backend/src/creative-package-zip.ts#L27-L42)、[helper:96–106](../../workmate/backend/src/creative-package-zip.ts#L96-L106)、[file:47–55](../../workmate/backend/src/creative-package-file.ts#L47-L55)、[file:69–77](../../workmate/backend/src/creative-package-file.ts#L69-L77)。

closeRequested 与 closing 已分离：cancel 后 drain 阶段的 ZIP error 不自动误判 native close 失败。有 closeFile 时 helper 不以 onError resolveClosed 推断句柄已关，而是 await native dispose；成功时 await handle.close 达成 authoritative barrier；失败时 throw cleanup failure，非正常关闭。yauzl :273 抑制第二个 ZIP error 不再让该 reader 等死在 ZIP close event，因为它走 :97–100 native hook。

反证/范围：helper 第四参数仍可省略；未提供 hook 的 fallback 仍依赖 closedPromise，一次 ZIP error 后随后 close error 被 dependency suppress 的通用旧反例并未由所有泛型调用契约统一解决。当前 reader 固定调用 withPackageFile 且传 hook，故不作为当前路径未修。route retainDirectory / safe code / rm-inflight 由 lead 负责，未在本次读限内检查，不声称其已验证。

### C1/C2 — late 方法 / end 后 live close：已读新字节静态修复

- [helper:40](../../workmate/backend/src/creative-package-zip.ts#L40) 在 next/openReadStream 新 IO 前拒绝 closing/closed；fail 已存在时先抛原 failure。visit 完成后尚未 end 也不能新调用 readEntry。
- [helper:62](../../workmate/backend/src/creative-package-zip.ts#L62) 对已 ended 的活跃 owner 返回 undefined，不调用 readEntry。
- [helper:42](../../workmate/backend/src/creative-package-zip.ts#L42) 对任何 !closing 的 close 都 fail unexpected_close；不再因 ended=true 忽略 visit 期间的意外关闭。

## 评审中发现并修复 V2-F1 — double cleanup wrapper 改变直接 primary identity（原 P3；最终 addressed-static）

证据：[helper:99/105](../../workmate/backend/src/creative-package-zip.ts#L99-L105)、[file:75–77](../../workmate/backend/src/creative-package-file.ts#L75-L77)。

修复前具体 sequence（17:36:48 快照）：
1. abort reason 为对象 R；helper fail 保存 failure.error === R。
2. native handle.close 失败 E，reader.dispose 的 cached closing Promise reject。
3. helper closeFile catch 设置 closeFailed，:105 抛 A = PackageZipCleanupFailure(R)。
4. withPackageFile :76 捕获 A，令 primary = A；outer finally :77 再 await 同一已 rejected dispose Promise。
5. outer finally 抛 B = PackageZipCleanupFailure(A)。最终 B.primary === A，**B.primary !== R**；原始 R 只在 B.primary.primary。

这不是理论上任意 throwable：closeFile 确实复用 reader.dispose cached Promise，所以同一次 close failure 正常通过两层 catch。无需新增攻击/假调用路径。没有执行 close-error 注入，事件发生率 unknown。

反证：原始错误没有彻底丢失，可以沿嵌套链取回；两层都保持 cleanup-incomplete 分类而非成功，因此不证明数据损坏/目录被误删/响应码错误。route 是否递归解包未读，不推断其失效。最终修复已实际读到：file:77 在 finally dispose 再拒绝时，若 primary instanceof PackageZipCleanupFailure 则直接 throw primary，否则才 new PackageZipCleanupFailure(primary)。上述 A 不再包成 B，A.primary === R，且不会用 truthiness 替换 undefined 原值。不是仅 lead-confirmed；本 reviewer 已定点复读确认，但未执行 close-error 测试。本 reviewer 无源码修改。

## 生命周期矩阵与剩余 unknown

| 情况 | 静态判断 |
|---|---|
| cancel before open/acquire | file:60 / helper:23 先 gate，无新 ZIP IO。 |
| cancel during successful open/stat/acquire | 不以 Promise.race 丢弃资源；完成后 gate；外层 finally dispose，物理资源先收回再 return。底层 IO 卡住多久未运行验证。 |
| cancel during next | 应用 Promise 及时 reject；directoryRead 独立 drain，见 F2。 |
| cancel during openReadStream | callback 先 track stream 再 reject；openings allSettled，stream close join；adapter header callback/handle read active drain。 |
| cancel between open callback/pipeline | helper error sink 早于 pipeline，abort fail 销毁已 track input；work.signal 交 pipeline，reader catch 原 reason 优先。 |
| cancel during pipeline | reader await pipeline；helper等 caller-visible input close，native dispose 再等物理 handle read，避免 endpoint close 被误当磁盘 IO 完结。 |
| normal complete/end | sequential next；autoClose:false；end 不释放 file owner；metadata/hash/schema/signature完成后 owner finally 收口。 |
| primary normal failures | fail box 保留第一个已观察/归一化对象；ZIP/open/IO 有意映射的 422 不是 raw Error identity。cleanup failure重复包装已按 V2-F1 的最终定点复读修正。 |
| late error listener | ZIP listener 留至 native close barrier；input sink 留至端点 close。旧 F2 late-directory-read 后 emit 的源被断开。 |

### caller-visible Readable close 与内部 generator close 的边界

helper 实际 track 的是 yauzl RandomAccessReader.createReadStream 返回的 AssertByteCountStream endpoint（[yauzl:973–1000](../../workmate/backend/node_modules/yauzl/index.js#L973-L1000)），finally 明确 join 其 close；destroy 会经 RefUnrefFilter 传播到底层 Readable.from generator（[yauzl:982–998](../../workmate/backend/node_modules/yauzl/index.js#L982-L998)）。adapter 只将物理 handle.read 和 metadata callback chain 放入 active，没有额外 join 底层 generator 本身的 close event（[file:34–51](../../workmate/backend/src/creative-package-file.ts#L34-L51)）。

因此**物理 fd read/close 及调用者可见 readable close 的 barrier 有静态证据**；不能把它夸大成“每一个内部包装/生成器流的 close event 都早于 owner return”已证明。destroy 后 generator 可有剩余 JS finalization，但 stopping 禁止其新 handle.read，已有 read 由 active drain，yauzl delayed error forwarding检查 destroyed。这未形成新的文件占用/late unhandled-error 已确认反例；内部所有 stream close 的严格时序仍 unknown，需后续受控验证或显式 join 才能签该更强命题。

## reader 策略与完整性未退化

已重读完整 reader（102 行）：
- :22/28–37：entry name/count/type/mode/compression/encryption/size/duplicate/total 规则均保留。
- :38–46：member-N、wx/0600、流式 SHA-256、最终精确 bytes 保留。
- :49–53：metadata 有界 read/abort、JSON/schema parse、brand 调用保留。
- :55–66：manifest bytes/hash/coverage 与 checksum格式/重复/coverage/README 保留。
- :67–85/96：media来源/role/MIME/path/size/hash、evidence schema/id coverage、references一对一覆盖保留。
- :87–94：PNG/WAV/MP3 header signature + PNG dimensions；:97 fonts coverage 保留。
- :98–100：最终 abort gate 与 canonical preview digest 保留。

未展开 schema/model 内部实现；不把现有 header 签名检查说成完整解码验证。不归因历史 presentation 422。

## 验收界限

本报告是已授权五文件总预算内的独立源码复核：核心旧 ownership gap 在当前 native adapter 路径已修；新 V2-F1 已立报并静态复读确认修复；当前有界路径剩余 confirmed finding 为 0。runtime顺序、内部 generator 所有 close、route integration 与 timeout行为仍 unknown。没有 tests/build 结果，没有全审计通过结论。
