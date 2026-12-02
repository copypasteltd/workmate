# REQ052-C1 独立反证 — FINAL

结论：**INCONCLUSIVE（违约未证实），不确认为 engineering gap，也不判 FALSE POSITIVE。** 默认标准 HTTP 启动路径会在同一事件循环执行同步帧绘制与 PNG 编码，这一静态事实成立；它不足以单独证明 REQ-052 的交互响应承诺已违约。未声称 P95、可用性或运行时失败。

本次为独立有界静态核验，开始于 2026-12-02 18:46:46 +08:00；完成时间 2026-12-02T10:55:21.892Z。仅独读 6 个实际源码/规格文件；配置及标准 start 的补充证据由 lead 实读后提供，明确为二手。未运行产品、测试、构建、DB、API、浏览器、网络、进程、Docker/WSL。只创建本报告及 [render-isolation-refutation.json](<D:/dev/copypaste/企业agent/analysis/development-214/render-isolation-refutation.json>)。

## 判定依据

[01-srs.md:174](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L174>) 明确“长媒体任务不阻塞交互查询，目标及负载条件见 NFR”。[02-nonfunctional-and-service-levels.md:9](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/02-nonfunctional-and-service-levels.md#L9>) 要求执行器与业务 API 独立限并发、避免媒体挤占查询和取消；同文第 3 行说明数字基线尚未压测/合同确认，第 15 行给出普通列表 P95 目标。原 [additional-authority-bindings.json:702](<D:/dev/copypaste/企业agent/analysis/development-214/additional-authority-bindings.json#L702>) 的 REQ-052 为 confirmed_mandatory，original_bounded/full_scope 仍 open；第 746/778 行禁止把未验收直接改写成新缺陷。

这不是因缺少生产调用链而降级。[server.ts:123](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L123>) 的 options 默认为 {}；第 188 行创建本地 Worker，第 189 行创建 Fastify，第 559 行注册视频路由，第 589–590 行在条件满足时启动 Worker；第 615–621 行直接 CLI 调用 loadConfig → buildApp(c) → app.listen。lead 提供 [config.ts:135](<D:/dev/copypaste/企业agent/workmate/backend/src/config.ts#L135>) 的原文 WORKER_ENABLED: bool.default(true)，loadConfig 在第 172 行解析 env；该配置原字节 SHA-256 为 9ecb08acd86cddd435a2150adf8e6362dd0f0afc9ae338f47f2c433a2e234035。lead 同时实读 [package.json:17](<D:/dev/copypaste/企业agent/workmate/backend/package.json#L17>) 的 start 为 node dist/src/server.js。**本代理没有独读这两个补充文件，亦没有观察实际 production 环境。** 测试 options.worker=false 不是标准启动的反证；显式 env=false 或独立部署角色仍可能存在，未对此作全仓不存在断言。

严格看规范，已读 NFR 要求的是独立限并发和响应结果，没有明定必须使用 worker_threads/子进程，也没有给出单个同步 CPU 片段的上限。现有全局 2/企业 1 槽与真实 yield 不能被忽略。把任意非零同步绘制都视为长媒体违约，会把普通请求必有的有界同步工作也无差别判成缺陷。该语义和实际延迟尚不足以从本次静态阅读闭合，因此保留候选，不上报确认违约。

## 一条最强链

1. [server.ts:615](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L615>) 的标准 CLI 调用 buildApp(c)；同文件第 188/559/589–590 行同进程创建 Worker、注册视频 HTTP 路由并按默认 true 配置启动 Worker。
2. [worker.ts:175](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L175>) 的 Worker 是普通 class。第 217–238 行 start 注册定时器并 dispatch；第 295–309 行直接调用 advanceVideoProjects，renderer 参数传 undefined。后台 Promise 不等于线程/进程 offload。
3. [video-projects.ts:1077](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L1077>) 默认 renderer = renderVideoProject；第 1114–1128 行领取全局 2 / 企业 1 的合法任务；第 1277–1285 行在原调用者中 await renderer。
4. [video-render.ts:519](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L519>) 构造时间线区间 bounds；第 539–552 行先调用 drawFrame，再 await writeFile。第 303–362 行 drawFrame 调用 drawStill 并同步返回 canvas.toBuffer(image/png)；第 196–301 行 drawStill 和第 150–177 行 drawText 同步完成。
5. [video-projects.ts:784](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L784>) 的普通授权 GET 列表经 requireUser / projectAccess 查询同一 app 的视频项目；路径在第 639 行。若 GET 的 JS 处理正好在该 drawFrame/PNG 片段执行期间就绪，必须等同步调用返回后才有机会执行。**只证明等待这个片段，不证明等待完整任务或超过响应预算。**

本链四个源文件中针对 worker_threads / node:cluster / spawn / fork / execFile / WORKER_ENABLED / options.worker / renderVideoProject 的有界搜索，没有发现本链绘制前的 offload；实际看到的子进程 API 是媒体原生命令使用的异步 execFile。此结论不外推整个仓库或部署。

## 合法样例与数学修正

用户及原 [supplemental-REQ-052.json:19](<D:/dev/copypaste/企业agent/analysis/development-214/supplemental-REQ-052.json#L19>) 给定样例：1280×720、30 fps、1800 frames = 60 秒；20 个连续 90 帧场景，短且可放入的对比色文字，无图片/Logo/音频/字幕/转场，合法写权限和当前版本，排队容量充足。像素帧预算 1280×720×1800 = **1,658,880,000 < 2,100,000,000**。本代理受 6 文件上限约束，没有读取模型 schema，也没有执行校验，样例合法性的来源明确为用户/既有候选证据。

对这个无字幕/转场样例，第 519–535 行得到 21 个边界，所以第 539 行只有 **20 次 drawFrame**；全部 1800 个输出帧路径经第 553–560 行的异步硬链接复用。不能写成 1800 次逐帧全量绘制，更不能把总像素帧预算换算为连续 CPU 时间。一个有界交错是：writer 正常创建并 enqueue → Worker 合法领取 → 一个区间进入 drawFrame/toBuffer → 普通 reader 的 GET 就绪 → 同步片段返回 → 文件 I/O yield 后查询可继续；未执行该场景或测量时间。

## 反证结果

| 反证 | 实读证据与含义 |
| --- | --- |
| 区间间 await、静帧复用 | [video-render.ts:539](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L539>) 到第 560 行逐区间 await writeFile、逐帧 await link，否定完整 60 秒连续阻塞。它不会让区间内部同步 PNG 调用自动 offload。 |
| FFmpeg 是异步子进程 | [video-render.ts:45](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L45>) 的 promisified execFile 带 timeout/maxBuffer/signal；第 696 行才调用编码。编码 CPU 不在 Node 同步 JS 段内；之前 Canvas 绘制仍在父调用栈。 |
| 工作受限且可回收 | [video-projects.ts:334](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L334>) 的每项目 pending 20、记录 100、同视频单任务；第 1114 行全局 2/企业 1，第 1240 行 180s abort；[video-render.ts:543](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L543>) 的中间字节预算、输出 100MB 预算和第 847–854 行 finally 清理。不能宣称无限资源耗尽；定时 abort 也不会抢占同步调用。 |
| factory / 部署可禁用 | [server.ts:589](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L589>) 支持禁用，标准 start 和 lead 提供的默认 true 证据成立。未读取任何 options.worker=false 测试，也不以它否定生产默认。实际部署是否覆盖为 false 未观察。 |
| 规范没有指定 offload 技术 | [02-nonfunctional-and-service-levels.md:9](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/02-nonfunctional-and-service-levels.md#L9>) 的字面独立限并发已有实现。[01-srs.md:174](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L174>) 的非阻塞目标仍需接受口径；单次同步工作不足以证明可感知阻塞或 NFR 数字失败。 |

## FP-check 门与范围

上下文、信任边界、合法入口、直接 callee、预算、负向条件和反证均已完成静态复核。调用可达性在标准默认源码路径成立；实际部署和最大样例 schema 没有由本代理运行验证。PoC 仅为上述静态交错，无执行文件、无新测试。资源回收/限制确实存在；影响门只闭合“同 loop 单段不能并行处理 GET”，没有闭合用户响应失败或安全 DoS。因此安全 TRUE POSITIVE 为 0，也不将“缺少运行时证据”错误等同 FALSE POSITIVE。

原始 NFR 固定负载、P95/错误率、公平性、大列表、月度可用性、长期回收及完整资源矩阵继续 open。RPO/RTO、灾难恢复和 OS/兼容性没有运行时验证，保持原 open，不作修改。若后续获准，先明确非阻塞接受口径，再在原 NFR 固定机器/数据/负载下记录区间 CPU、事件循环延迟和独立列表/取消的响应；本报告不以这项待验收自动立缺陷。

6 个独读 actual/spec 文件、SHA-256、读取区域、查询模式、二手配置证据及约束核对保存在 [render-isolation-refutation.json](<D:/dev/copypaste/企业agent/analysis/development-214/render-isolation-refutation.json>)。没有修改任何产品、tests 或 QA 文件。
