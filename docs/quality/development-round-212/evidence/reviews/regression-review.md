# 212 独立回归审查（只读）

## 结论

**静态审查通过最小 if 修复；未发现阻断集成的真实 test-oracle mismatch。** 未执行测试、renderer、typecheck/build、DB、API、服务、浏览器或全 Unicode 扩展；这不是运行通过结论。只写本报告和配套 JSON，不修改产品、测试或 prepared draft。

审查覆盖 prepared 182 行草案及已集成 182 行测试、source-edit、实际 renderer/model、fixed-font cmap 校验路径、字体 provenance 与本机实际 pinned TTF。已集成 renderer 的唯一目标分支为 [renderer:164–171](../../workmate/backend/src/editable-design-render.ts#L164-L171)。

## 事实与 oracle 对账

1. **原缺陷证据成立，不是 test 构造误报。** [211 runtime evidence](../development-211/font-runtime-probe-before.json#L4-L40) 记录 40px Regular 的 i=10.999984741210938、中=39.999969482421875、盒宽20；单中报422，但 i中成功并输出第二行中。这是已有证据；本审查未重新运行。
2. **designText 不 trim、不 NFC/NFD normalize。** [model:7–16](../../workmate/backend/src/editable-design-model.ts#L7-L16) 只设长度和非法 Unicode/control refine；[text schema:52–57](../../workmate/backend/src/editable-design-model.ts#L52-L57) 的 min(1) 拒绝整个空串，不拒绝空段。CR/LF 不在禁用 control 范围内。[wrap:159–174](../../workmate/backend/src/editable-design-render.ts#L159-L174) 才把 CRLF/CR 转 LF，并保留 split 的首/中/尾空段。case212-5 的五行预期正确，12px 时 required height=83.28<224。
3. **状态/异常 oracle 正确。** [test:39–43](../../workmate/backend/tests/editable-design-font-wrap-212.test.ts#L39-L43) 严格断言 Problem+422+code+精确 wide message；[video-font:130–146](../../workmate/backend/src/video-font.ts#L130-L146) 对缺失 codepoint 报 VIDEO_GLYPH_MISSING 422，并先于 wrap；U+10FFFF 不属于模型的 surrogate/FFFE/FFFF 禁用项，能到此字体拒绝。i\ni 的 required=109.6→ceil110，case212-7 的 details 对得上原实现。
4. **SVG extractor 对当前生产格式正确。** [serializer:215–229](../../workmate/backend/src/editable-design-render.ts#L215-L229) 真实产生带 data-layer-id 的 text 和按行顺序的 tspan；[test:68–87](../../workmate/backend/tests/editable-design-font-wrap-212.test.ts#L68-L87) 解析 probe，保留空 tspan，反向 XML escape 次序最后处理 ampersand，避免双重解码。当前固定 serializer 无嵌套文本/CDATA，不能把泛 XML regex 限制升格成现存失败。断言 lines.join 对比的是 schema 输出原文，仅移除规范化换行；没有偷偷 trim。
5. **measurement family 与 float bounds 一致。** [test:51–61](../../workmate/backend/tests/editable-design-font-wrap-212.test.ts#L51-L61) 与 [renderer:478–493](../../workmate/backend/src/editable-design-render.ts#L478-L493) 均用相同 pinned static-face bytes、独立 alias、相同 400/700 和 font-size、默认 canvas context。测量 oracle 不复制 wrap 算法。nextDown 对有限正 binary64 用 bit-pattern 减1，40px 中的 w 大于1，w 和 nextDown(w) 均为模型允许的 finite float，布局使用严格 >，所以不得为了绿加 epsilon/round/整数化。
6. **实际 pinned 文件一致。** 本次仅按字节读并 SHA256：Regular 7,149,244 bytes / f12f41d51287b45b636d9b1232e50c1ee03118c1ab65d713f8fe3468e88bf391；Bold 7,143,772 bytes / a06b8d91e4211d2a8ed90e70a50425ed3423f154fb691d08451f422b5a80feb1。均匹配 [manifest](../../workmate/backend/assets/fonts/copypaste-sans-tc/source.json#L12-L24)、草案和 renderer。返回 static_faces 顺序也匹配。[renderer:619–628](../../workmate/backend/src/editable-design-render.ts#L619-L628)
7. **grapheme case 不应强迫不支持 emoji 通过。** 对所列 codepoints 作有限 cmap 原始字节检查（不加载 native font、不执行产品）：VF、Regular、Bold 均含 U+0065/U+0301/U+4E2D，不含 U+FE00/U+263A/U+FE0F/U+1F469/U+200D/U+1F4BB/U+10FFFF。因此当前 font 域至少有 e+combining acute 这个正向候选；其余三 cluster 会按现有 cmap 规则拒绝，case212-6 的 422-only admission catch 正确。cmap format14/variation semantics 不在这次扩展范围；不改其字体策略。

## 最小 if 的 invariant 论证

令 M(s) 为同一 pinned face/context 的 measureText(s).width，盒宽 W。每段开始 current=空串。迭代有两条路径：

- M(current+g)≤W 时直接赋 combined，所以新 current≤W。
- M(current+g)>W 时，补丁先保证 current 非空且 M(g)≤W，才 push 旧 current（归纳已≤W）并赋 g。

段末 push current 仍≤W；空段 width=0。故成功返回的**每个 emitted line 的测量 advance width≤W**。该证明不要求字宽可加、不要求 M 单调，也不受负 kerning、ligature、multi-glyph shaping 的宽度非加法影响。对数学证明的假设是固定有效 font/context 的有限确定测量；不是外部编辑器像素 ink-bounds 或全 Unicode 专业排版证明。

注意区别：某个独立 grapheme 的 M(g)>W 并不普遍推出整段必须拒绝（如果负 kerning/context 让组合仍≤W，外层 overflow 分支不会进入）。这不违反每行 invariant，也不是补丁漏检。case212-8 当前只枚举 i/中 的四个短串，不能把 containsWide predicate 扩成全字符通用 oracle；不扩大该声明即可。

## 非阻断建议（不删 case，不松 oracle）

- **MEDIUM / coverage guard:** case212-6 允许 admitted=0 仍绿，虽 diagnostic 已诚实声明边界，但 pinned cmap 已确认 e+U+0301 为现有正向域。建议单独保证这个已支持 cluster 的正向覆盖，或显式断言 admitted>0；不要为绿 skip/drop 它。当前没有证据显示它实际失败。
- **LOW / fixture-root portability:** [test:22,46–65](../../workmate/backend/tests/editable-design-font-wrap-212.test.ts#L22-L65) 的 backend 从 import.meta.url 的 parent 导出，源 tests 下路径正确。本次 fs.realpath 确认 backend 位于授权企业agent/workmate/backend，.data 非 symlink；字体 realpath 也在该根。若以后改从 dist/tests 执行，parent 会是 dist，并非源码 backend（产品有 assets fallback，fixture 没有）；请固定现有源码 runner 或明确 resolve project root，不应拿 compiled-path ENOENT 判断为字体回归。
- **LOW / isolation evidence:** test fixture 自己的 UUID aliases 和 production UUID aliases 各自持有 FontKey、finally 只 removeBatch 自有 keys；目录仅删除自有 UUID subtree，未见 removeAll/共享目录删除。concurrency:false 只约束本测试层级，不证明整个同进程 registry 隔离；loadVideoFont 的 VF 注册是模块级有意缓存，不被本 fixture 还原。不要声称全局状态零变化；后续统一验证若要证明隔离，应检查自有 alias 清理而非清空所有字体，不要破坏其他消费者。
- **LOW / assertions:** file Map 的 nonnull assertions 与 layer cast 不会绕过 strict compiler 设置，但输出缺失时会先出现 TypeError 而非明确缺文件 assertion；可用 assert.ok 加清晰诊断。只改善失败解释，不构成当前 oracle 误判。

## 范围与交付约束

最小补丁只在原已触发 overflow 的分支新增独立 g 宽度检查；原成功且该分支不满足新条件的路径保持原赋值、source text、SVG 顺序和输出构造。未修改严格空值设置、原始 output/source A 或任何无关源文件；未独立验证其字节 golden。最终集成 diff 与统一 test/build 由 lead 后续执行。未取得运行结果，不用本报告代替验证。
