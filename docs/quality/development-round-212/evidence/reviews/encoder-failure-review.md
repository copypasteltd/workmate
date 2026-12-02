# R212 encoder failure review（只读诊断）

## 结论

**已实际复现的首个阻断是固定 FFmpeg 不支持 scale 的 force_divisible_by 选项，不是 fps_mode / vsync / loop 猜测。** 当前 effects 的所有源都会进入同一个 normalization graph（[源代码:389–412](<../../workmate/backend/src/media-effects-render.ts#L389-L412>)）；原始日志的十个 effects 失败均在 native render 调用处以通用 422 暴露（[原始日志:109–253](<checks/render-regression-v1/stdout.log#L109-L253>)）。16×16 合成 PNG 的一次有界 native encode 复用了该图和输出参数，exit 1、78ms、未生成输出，实际 stderr 为：

```
[Parsed_scale_3 @ 000001d343fba440] Option 'force_divisible_by' not found
[AVFilterGraph @ 000001d343fce180] Error initializing filter 'scale' with args '16:16:force_original_aspect_ratio=decrease:force_divisible_by=2'
Error initializing complex filters.
Option not found
```

见 [probe stderr:1–4](<encoder-probe-a6e71a94-4937-444f-96cb-b4a1718ce0b4/native-encode.stderr.log#L1-L4>)；完整 binary/argv/exit/stdout/stderr 见 [probe evidence](<encoder-probe-a6e71a94-4937-444f-96cb-b4a1718ce0b4/evidence.json>)。这是本次缩小重现的实际 stderr，**不是从历史测试恢复出来的原始 stderr**。

另一个独立 capability 缺口：相同 binary 的 -h filter=xfade 正文为 **Unknown filter 'xfade'.**（[原文:1](<encoder-probe-a6e71a94-4937-444f-96cb-b4a1718ce0b4/xfade-help.stdout.log#L1>)）。该 help 调用 exit 0，不能仅凭退出码认定支持。crossfade/slide-left/wipe-right 的实现需要 xfade；dip-black 使用 fade+concat，不需要 xfade，但仍经过上述公共 scale 图（[源代码:415–429](<../../workmate/backend/src/media-effects-render.ts#L415-L429>)）。仅删除 force_divisible_by 不能使完整 effects 能力成立，也不建议在此次诊断中更改该图。

## 工具身份与候选排除

| 项目 | 实际证据 |
|---|---|
| encoder 路径 | [.tools/media-206/ffmpeg-4.1.0/ffmpeg.exe](<../../.tools/media-206/ffmpeg-4.1.0/ffmpeg.exe>) |
| encoder 自报版本 | N-92722-gf22fcd4483，2018；目录名不作为 capability 证据 |
| encoder 文件 SHA-256 | c8abc49e7be62dde8e12972af373959e0076a7b8dc8040eb45978e0608f8781e |
| probe 路径 | [.tools/media-206/ffprobe-5.1.0/ffprobe.exe](<../../.tools/media-206/ffprobe-5.1.0/ffprobe.exe>) |
| probe 自报版本 | 2023-02-13-git-2296078397-essentials_build-www.gyan.dev（不把目录名 5.1.0 当真实版本） |
| probe 文件 SHA-256 | f28c4751e7367205267025aaf0fcfc921e34d9b7edaa46bd9c8abaf367fc9051 |
| image2 -loop | [demuxer help](<encoder-probe-a6e71a94-4937-444f-96cb-b4a1718ce0b4/image2-help.stdout.log>) 列有 -loop；实际 encode 已解析 PNG 输入并到达 scale 初始化，故本次不是 loop 参数拒绝 |
| -vsync | [完整 help](<encoder-probe-a6e71a94-4937-444f-96cb-b4a1718ce0b4/full-help.stdout.log>) 列有该项；当前 effects encode argv 未使用 |
| -fps_mode | 同一完整 help 未列出；当前 effects encode argv 未使用，因此不是本次错误根因 |

本次 shell 没有继承 FFMPEG_BIN/FFPROBE_BIN 值，因此诊断**直接显式选择用户给定的两个固定路径**，未修改环境变量或 pin。已知 .tools/media-206 的 exe 清单只有上述两个；未寻找全盘替代工具、未下载。

## 为什么 video 9 pass / preflight pass 不冲突

- [原始日志:31–39](<checks/render-regression-v1/stdout.log#L31-L39>) 确实是九个 video pass；这只能证明该既有 video 路径的既定验收，不能证明 effects 新图所需 scale 子选项和 xfade 可用。此诊断不把旧版本或 video 旧能力判为功能错误。
- [原始日志:27](<checks/render-regression-v1/stdout.log#L27>) 的 effects preflight pass 验证了它自己的合同。实际 [preflight:280–324](<../../workmate/backend/src/media-effects-render.ts#L280-L324>) 检查 request/source/font/媒体和 profile；注释明确不渲染，未执行效果图。
- [profile:67–83](<../../workmate/backend/src/media-effects-render.ts#L67-L83>) 仅运行两个 -version 并 hash **版本输出 stdout**，并非对 exe 文件作 hash，更不等于 capability 探测。它可以发现所比较 profile 改变，但稳定地固定一个不具备所需 filter 的 encoder，仍会在实际 render 失败。
- [run:31–64](<../../workmate/backend/src/media-effects-render.ts#L31-L64>) 对非 ENOENT、非取消的 native failure 统一映射为 EFFECT_MEDIA_INVALID / media_or_encoder_error，未保留 stderr；因此原始 422 本身不能区分损坏媒体与工具缺能力。

## 正确工具 / capability 方案（建议；未实施）

1. **保持旧 pin、旧 renderer 版本、旧 digest 和已通过 video 能力不动。** 不全局覆盖 FFmpeg，不用去除关键参数、替换效果或降低验收来制造通过。
2. 为当前 effects 工具定义独立、显式、版本化 capability contract；用公司批准的 native encoder/probe 工件，记录固定路径、可信来源的预期 SHA-256、实际文件 SHA-256、自报版本、构建配置、capability 清单。此处只记录实际 SHA，不声称已与公司可信 expected digest 比对通过。
3. 必须核验 scale.force_original_aspect_ratio + force_divisible_by、xfade 的 fade/slideleft/wiperight，以及实际 graph 的 trim/setpts/fps/pad/setsar/format/settb/fade/concat/overlay/colorkey/color/hqdn3d/unsharp/eq；还须 image2 PNG loop、mov/H.264 decode、libx264、yuv420p、MP4 faststart 与实际 CLI 参数。ffprobe 可解析媒体不证明 ffmpeg filter 可用；只看版本号或 -h exit 0 不足。
4. 在进入付费 admission 前，用固定本地小 canary 验证实际图/编码/输出媒体合同（需单独批准后实施），或在只读 capability 检查发现缺项时将**该 effects 工具**标记为不具能力并给明确 encoder-capability-unavailable 诊断。当前运行没有更改 admission、错误映射或任何产品逻辑。
5. 所有 future profile/capability 变化继续走现有 reviewed request 失效/重新 review 边界；不能静默借现代 binary 绕过审核。具体安装与升级另立授权，不将“装了新版”作为十个行为验收全部通过的证明。

## 观察与限制

- 十个 effects 失败共享同一 native 调用和 common graph，已复现的 scale 缺项足以解释首个公共阻断；尚未逐例重新执行，也未证明排除其后的其他错误。xfade 缺失是另一个实际 help 证据，不是修复后全通过保证。
- 本次仅一次 native encode：16×16、1s、最多 24 帧，单次进程 timeout 10s、输入输出仅 UUID 自有目录、shell:false，file/pipe whitelist；其余调用仅 version/help。该 encode 在图初始化即失败，未生成成品。
- 仅写本报告、[JSON 报告](<encoder-failure-review.json>) 和独占 [probe 脚本](<encoder-probe-a6e71a94-4937-444f-96cb-b4a1718ce0b4/probe.cjs>)/证据。最初 probe runner 有一次 JS 语法错误，解析失败在任何 native spawn 或媒体写入前发生；修正后唯一一次 encode 计入上述证据。
- 没有运行整 tests、DB、API、服务、浏览器、虚拟化、网络或下载；未改产品/tests/pin。加载 security-review 与 audit-context-building；按委派深度限制不再委派；此为工具兼容性与失败上下文诊断，不是安全漏洞结论。
