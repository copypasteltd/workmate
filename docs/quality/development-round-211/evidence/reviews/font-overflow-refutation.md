# REQ-016 字体溢出候选：独立反证（静态限定）

## 结论

**qualified / static-confirmed：换行分支存在缺少单 grapheme 自身宽度复检的确定性控制流缺口；尚未证明当前 native canvas/render 对具体输入实际通过。不是安全漏洞，不宣称 runtime pass。**

- 反证未发现覆盖该分支的精确横向诊断或 text-box clip/canvas pixel check；现有高度错误不是横向错误。
- REQ-016 本身仅要求“繁中、英文混排、换行和溢出可检查”，不能仅据此推出“必须拒绝”；已有 PNG/PDF/HTML 审阅是实质反证，不能声称完全不可检查。
- 但更精确的当前设计技术契约和工具描述明确承诺“溢出拒绝”。因此保留**排版正确性/契约一致性观察**，不升级为安全问题。
- 当前字体实际字节与 hmtx 已独立静态读取。**未调用 measureText、Intl.Segmenter、render 或 native 库；hmtx 派生值绝不冒充实测**。依照禁止运行约束，不给 fully-confirmed actual-input verdict。

## 范围与约束

根为 D:/dev/copypaste/企业agent；仅读取源码、规范和固定字体字节；仅本报告及同名 JSON 写入 analysis/development-211。没有产品、测试、host、catalog 修改；未跑 tests/DB/API/服务/browser/虚拟化/push，未执行产品/原生 renderer。未触碰 NativePG21 QA V4/source 冻结。完整 skill 已加载：fp-check、security-review、audit-context-building；因子代理深度限制及人指定静态/限时范围，未再派生代理。

## 证据与调用链

1. [模型边界](<../../workmate/backend/src/editable-design-model.ts#L18-L21>)：坐标有限 0..4096，w/h 有限 1..4096。[文字字段](<../../workmate/backend/src/editable-design-model.ts#L47-L59>)：字体 12..180、400/700、line_height 1.1..2。 [scene 校验](<../../workmate/backend/src/editable-design-model.ts#L99-L158>)只检查声明的 box/stroke 完整位于页面，不测实际 glyph。
2. [入口 schema 与交易](<../../workmate/backend/src/task-business-tools.ts#L231-L259>)实际 parseToolArguments；[vector_render/slides_build/slides_render](<../../workmate/backend/src/task-business-tools.ts#L402-L433>)共享模型 schema，前两者的描述明确说 Text overflow is rejected；无更严格的最小文字框宽度。
3. [wrap](<../../workmate/backend/src/editable-design-render.ts#L155-L190>)用真实注册 family 的 canvas measureText 测量 current+segment；仅在 current 为空时抛 glyph-wider 错误。current 非空时 push(current)，直接 current=part.segment；段末直接 push(current)。175..189 仅用行数算 required_height，不复检每行横向宽度。
4. [页面 SVG](<../../workmate/backend/src/editable-design-render.ts#L207-L244>)给 text/tspan x/y/font/anchor，无 text box width、clipPath、textLength 或每行横向告警；root 仅 page viewport，不能把位于页内的窄框边界当作 clip。1x1 canvas 用于 measureText，不是像素验收或文字框裁切。
5. [渲染](<../../workmate/backend/src/editable-design-render.ts#L489-L518>)注册完整性校验后的静态字体，wrap -> pageSVG -> outlineCanvasText -> Resvg -> PNG；[outliner](<../../workmate/backend/src/brand-font.ts#L217-L230>)检查生成的 SVG 和 text 是否转为 path，不接收文字 box，也不做字形/box 比较。未知 native 内部几何行为不伪称已执行，但 JS 数据流没有把 box 交给横向校验器。
6. [源稿/交付](<../../workmate/backend/src/editable-design-tools.ts#L548-L702>)build 与 deliver 均调用同一 renderEditableDesign，没有第二套 measured width/pixel test；[最终 slides 渲染](<../../workmate/backend/src/editable-design-tools.ts#L726-L755>)重查固定源与授权后仍进入 deliver。renderer 的 [PPTX 校验](<../../workmate/backend/src/editable-design-render.ts#L428-L449>)检查尺寸/ZIP 页数/XML/外部关系，不核对文字边界。
7. [runtime output validator](<../../workmate/backend/src/tool-outcome-ledger.ts#L95-L108>)仅对 audio_produce/generated_video_create 做完成结构校验，设计工具直接返回；[worker 完成门](<../../workmate/backend/src/worker.ts#L1057-L1065>)要求无 unresolved delivery outcome，并非独立测量/像素检查。读取范围中未找到完成后补检这一横向条件，不能把“无失败回执”当作文字几何正确。

## 固定字体：静态实际字节，不是实测

[来源清单](<../../workmate/backend/assets/fonts/copypaste-sans-tc/source.json#L1-L25>)说明固定 Noto Sans TC 派生、wght=400/700，无 glyph 编辑。[runtime 装载](<../../workmate/backend/src/editable-design-render.ts#L245-L270>)核对静态 faces 哈希；[glyph 覆盖检查](<../../workmate/backend/src/video-font.ts#L130-L147>)只拒绝字体 cmap 缺字，不判断字宽。

本次直接读取 [Regular 字体](<../../workmate/backend/assets/fonts/copypaste-sans-tc/CopyPasteSansTC-Regular.ttf>) 的 head/cmap-format12/hhea/hmtx，SHA-256=f12f41d51287b45b636d9b1232e50c1ee03118c1ab65d713f8fe3468e88bf391，与源码固定 hash 一致。unitsPerEm=1000：

| 字符 | glyph ID | hmtx advance | 40px 理论 advance |
|---|---:|---:|---:|
| i (U+0069) | 74 | 275 | 11 |
| 中 (U+4E2D) | 2792 | 1000 | 40 |
| W (U+0057) | 56 | 878 | 35.12 |

以上只是当前二进制字体表事实及线性换算，不是 canvas measureText 结果、ink bounding box 或 Resvg 像素结果；没有导入产品模块或调用 native 字体库。canvas shaping/默认特性、设备字形栅格化等仍未执行。不能拿固定宽度假设替代当前实测。

## Intl.Segmenter 与最小合法序列

源码明确使用 zh-HK + granularity=grapheme，而非按 word 分段。对裸 i + 中，二者既非 combining、ZWJ、CRLF 或 RI 等连接序列，按 Unicode grapheme 的默认边界语义预期分成 [i, 中]；locale 不把简单 ASCII+CJK 混排合为单一 grapheme。**本机 Node/ICU 的实际 segment 列表未运行/采样**，因此以下是由 API 语义和静态字体支持的有界候选，不是已执行通过的 reproducer。

静态合法 vector 参数（不执行）：


defaults omitted: weight=400, align=left, line_height=1.4

title=Font overflow probe; locale=zh-HK; purpose=Static candidate only
scene: width=256, height=256, background=#ffffff
layer: kind=text, id=probe, x=32, y=32, w=20, h=128,
       font_size=40, text=i中, color=#000000


schema 中该 text 长度/Unicode、box、字体、页面约束均成立，无 brand/images/charts/revision/外部资源需求。理论 advance 条件：measure(i)<=20，measure(中)>20，measure(i中)>20；hmtx 支持 11/40/51 的名义关系，但后两者仍需当前 canvas 实测确认。

若实际 measure 满足这些不等式且分段如上：

- 第一 segment i：current 为空，combined<=20，得到 current=i。
- 第二 segment 中：combined>20 且 current 非空，push(i)，current=中，绕过 glyph-wider 分支。
- 段末 push(中)，无独立 measure(中) 或 max(line widths) 检查。
- 两行 required_height=40*1.08 + 40*1.4 + 40*0.26=109.6<=128，高度异常不触发；声明 box 的 x+w=52、y+h=160 均<=256。
- 逻辑上的第二行 advance 超过框宽；实际 glyph 墨迹/PNG 外溢和最终 delivered 尚未运行，不能宣称已观察。

负例：单独 中 时 current 为空，应走 glyph-wider 诊断；给足 w 则无该前提；h 太小会被高度检查挡住。因此不是所有 CJK 或所有窄框都静默通过。

## 规范强度与反证结果

- [SRS REQ-016](<../../workmate/main/docs/requirements/01-srs.md#L138>)仅“真实字体渲染，文字可独立修改；繁中、英文混排、换行和溢出可检查，字体来源有记录”。不能从“可检查”偷换为必须拒绝。
- [当前精确设计技术规范](<../../workmate/main/docs/technical/92-editable-brand-and-presentation.md#L36-L44>)第39行则明确“固定字体按实际字形测量，溢出拒绝，不裁掉正文或自动缩到不可读大小”；该较强行为与上述分支不一致，作为 correctness 观察有依据。
- [HTML review](<../../workmate/backend/src/editable-design-render.ts#L272-L295>)确实嵌入整页 PNG，另有全文 transcript；[PDF/PNG/交付限制](<../../workmate/backend/src/editable-design-render.ts#L525-L595>)提醒在目标编辑器核对。故“完全没有溢出检查能力”被反证；人工图稿审阅不等于自动拒绝，也不在 wrap 前阻断。图层框本身不一定画出，不能承诺每次审阅必然发现。
- page viewport 有界可防页面以外像素被无限展示，但这不是 per-text-box 横向校验。候选框放在页内，不能用 page clipping 消除该 correctness 缺口；亦不能将 PNG 有限画布夸大为内存越界。

## 最终判定与剩余证据

- 根因：**static-confirmed**（分支未复检，明确源码证据）。
- 当前 native exact measure、ICU segment、实际 SVG/PNG、实际合法调用完整 delivered：**not run / qualified**；本轮不得执行，也不伪造通过。保留给未来单独授权的有限 QA 批，不因本报告解冻 source。
- correctness/契约：**qualified candidate**，有强技术规范支撑；SRS 单行不构成自动拒绝的充分规范。
- security fp-check：**FALSE POSITIVE as security finding**，gate 3（真实安全影响）不成立；没有代码执行、提权、数据泄露、跨租户或 DB/OS 改动证据。这只是文字框排版，不能冠以 buffer overflow/CVE。
- 本报告不提出/实施产品修复，不增加 tests，不运行服务，不影响 NativePG21 V4 准备。

覆盖限制：只追此候选的模型→工具入口→wrapper→SVG/outliner/Resvg→build/deliver→runtime/worker 完成门；未宣称穷尽全仓其他画布实现。最初宽 glob/technical grep 遇工具30秒超时，后改用有界 OPS glob 精确定位 source spec；不存在“超时即无保护”的推断。旧26号 PDF 技术文档不是此 editable 工具主契约，最终依据92号明确条款。
