# REQ-016 — 第211轮补充只读 slice

## 结果

**0 confirmed / 1 candidate（独立反驳待回） / partial；unknown 保留。** 不是完整REQ验收、不是全审，无执行通过声明。

已加载 spec-to-code-compliance / audit-context-building / security-review。限定真实字体渲染及独立文字源版本链；未修改产品、测试、scripts、catalog或此前005/007/011/014报告。没有运行tests/DB/API/services/browser/nativePG/虚拟化/push，不启动第二进程或数据库。

## 权威原文与身份（只提自己的ID）

[原SRS:138](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L138>)：准确排版：真实字体渲染，文字可独立修改；繁中、英文混排、换行和溢出可检查，字体来源有记录。

[current-scope 的 REQ-016](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L5530-L5589>)（JSON定点requirements.find，只提REQ-016）：P0 / confirmed_mandatory；owner **设计/媒体负责人＋客户**；original_bounded与full_scope均open。原102需求 / 32组 / remaining89与REQ095 accepted保持不变；本上下文不读取/重新分类其他ID。

remaining（原样）：
> 字体授权/缺字/中英长文与不同纵横比的专业排版质量、跨机器一致性和全约定输入矩阵签收。
> 模板工程跨环境恢复重做、成片字幕/音轨/帧率等约定规格及全特效目录专业质量验收。
> ‘专业抠像/修复’应先明确是否超出现有色键/确定性清理的承诺能力；不得自动认定需要新AI服务。

close_criteria（原样）：
> 约定中英字体与版面无溢出，矩阵局部失败/修改保留兄弟完成项；工程在承诺环境恢复并实际重渲染；成片全帧解码、字幕/音轨与品牌合格，全目录效果有样例及专业签收。

## 8个有界 proof 包（实际片段与已有断言，只读）

### P1 spec
[01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L138>)

```text
REQ-016 | P0 | 准确排版：真实字体渲染，文字可独立修改；繁中、英文混排、换行和溢出可检查，字体来源有记录。
```
原始需求，不是验收结论。

### P2 caller
[task-business-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L403-L411>)

```text
inputSchema: z.toJSONSchema(vectorInput); run: txTool((tx, a) => renderVector(tx, this.storage, t, a), vectorInput, "vector_render")
```
结构化vectorInput进入真实renderVector，非从标题或依赖名推断。

### P3 font_bytes_and_callee
[editable-design-render.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-render.ts#L245-L270>)

```text
const metadata = await loadVideoFont(texts); ... bytes = await readFile(..."NotoSansTC-VF.ttf"); ... if (hash(bytes) !== metadata.sha256) throw ...; ... if (hash(value) !== face.sha256) throw ...; faces.push({...face, bytes:value});
```
解析的是实际bytes，path备选只是源码/编译目录定位，不是换字体fallback。

### P4 layout_branch
[editable-design-render.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-render.ts#L155-L190>)

```text
if (context.measureText(current + part.segment).width > layer.w) { if (!current) throw unavailable(...); lines.push(current); current = part.segment; } ... lines.push(current); ... if (required > layer.h) throw new Problem(422,"DESIGN_TEXT_OVERFLOW",...,{layer_id,required_height,available_height});
```
按grapheme真实measureText换行；高度overflow显式报错；候选为换行后单glyph未二次宽度检查。

### P5 render_to_true_output
[editable-design-render.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-render.ts#L473-L521>)

```text
const font = await editableFontFiles(texts); ... GlobalFonts.register(face.bytes, families[face.weight]); ... lines.set(l.id, wrap(l, families[l.weight])); ... const outlined = outlineCanvasText(svg); ... new Resvg(outlined, {font:{loadSystemFonts:false}}).render().asPng();
```
真实字体注册→版面→字形路径→PNG bytes；非提示词/文件名支持判断。

### P6 layers_versions_and_delivery
[editable-design-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-tools.ts#L631-L701>)

```text
body={schema:editableDesignSchema,kind,input,input_sha256:hash(canonical(input)),sources:checked.sources,font:rendered.font,pages:rendered.pages}; ... manifest={revision_of:input.revision_of??null,font:rendered.font,...files:rendered.files.map(f=>({bytes:f.bytes.length,sha256:hash(f.bytes)}))}; ... await save(...f.bytes...); ... state:"delivered",files:saved,editable_source:{asset_version_id:editable.asset_version_id,sha256:editable.sha256}
```
保留独立text层input、源摘要、revision_of、字体来源及实际保存的版本ID/bytes/digest；保存函数L492-526调用saveAsset并读回a.version.id/version/sha256。

### P7 read_only_test_assertions
[editable-design-render.test.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-render.test.ts#L26-L72>)

```text
assert.match(svg, /<text/); assert.doesNotMatch(outlined, /<text\b/); PNG.sync.read(...); assert.equal(png.width,1200); ... PDFDocument.load(...).getPageCount(); ... assert.equal(hash(Buffer.from(zip["fonts/NotoSansTC-VF.ttf"])),result.font.sha256); ... /SIL OPEN FONT LICENSE/i; ... hash(static face)===face.sha256
```
已有可编辑文字、真实PNG/PDF及字节/字体来源断言；只读不声称本轮passed。

### P8 read_only_test_assertions
[editable-design-render.test.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-render.test.ts#L151-L172>)

```text
input.scene.layers=[{kind:"text",id:"overflow",w:80,h:18,text:"Too much text for this tiny area",font_size:24,...}]; await assert.rejects(renderEditableDesign("vector",input,empty(),"simulated"),(e:any)=>e.code==="DESIGN_TEXT_OVERFLOW");
```
实际高度overflow反向断言；不是候选ASCII窄glyph后接较宽glyph的宽度案例。

## caller → callee → 受约束可达序列

1. TaskBusinessTools vector_render uses vectorInput via txTool （见上述proof及JSON行号引用）.
2. renderVector checks fixed brand, replay and optional exact revision, then calls deliver （见上述proof及JSON行号引用）.
3. Choose a valid task with no fixed brand or a current authorized builtin binding, no replay, no revision, and a single text layer. resources permits empty images/charts; input.brand is optional (tools303-371, model159-174).
4. Schema permits width/height page256..1920; layer w/h1..4096 bounded inside page, text font_size12..180, line_height1.1..2 (model18-21,47-59,99-158).
5. deliver → renderEditableDesign → editableFontFiles/loadVideoFont → register actual face bytes → wrap → pageSVG → outlineCanvasText → Resvg PNG (tools617-630; render155-270,453-522).
6. render emits SVG/PNG and PDF/HTML review; deliver stores actual bytes/hash and source version IDs (render525-570; tools631-701).

补充读取但不增加proof结论：[字体cmap/来源实现](<D:/dev/copypaste/企业agent/workmate/backend/src/video-font.ts#L96-L154>)拒绝missing codepoints并返回font_id/sha256/license/source_commit；[字形路径callee](<D:/dev/copypaste/企业agent/workmate/backend/src/brand-font.ts#L220-L230>)转换后若仍有text则失败。[源读取/版本约束](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-tools.ts#L208-L243>)校验input digest并返回可改的结构源；[renderVector caller](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-tools.ts#L704-L724>)以exact revision/source约束进入deliver；[实际asset版本保存](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-tools.ts#L492-L526>)返回保存版本ID/hash/bytes。

已有[缺字反向断言](<D:/dev/copypaste/企业agent/workmate/backend/tests/video-render.test.ts#L215-L218>)要求U+1FAE8被VIDEO_GLYPH_MISSING拒绝，防未记录fallback；已有[修订与原bytes保留断言](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools.test.ts#L523-L550>)核对revision引用、旧bytes不变、新digest改变。它们都**未运行**，不是本轮passed。

## 待独立反驳候选 REQ016-C1（不可升confirmed）

[wrap:159–173](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-render.ts#L159-L173>)只在current为空时拒绝单glyph超宽。条件为supported glyph a,b满足 measure(a) ≤ w < measure(b)、measure(a+b)>w，且合法字号、足够两行高度及画布几何约束。文本a+b先保留a，再push(a)、current=b，循环末push(b)，未检查b本身宽度；高度可通过，随后会进入SVG/原生PNG/源稿审阅文件交付。**没有测得任何具体glyph宽度或实际渲染结果。**

已立即send lead；lead已派r211-font-refuter独立代码+规格反驳。此处只记pending candidate1。不能当漏洞：SRS原文是“溢出可检查”，不是“一律拒绝”；[真实审阅输出](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-render.ts#L525-L570>)及原始文字box可能已经满足人工可检查；工具description的“Text overflow is rejected”较强承诺与REQ语义应分开。现有高度overflow断言不证明此条件成立或不成立。

## Unknown / 不得硬报

- No runtime tests, database, API, service, browser, nativePG, virtualization or push executed.
- Actual fixed-font glyph-width witness and candidate behavior remain unmeasured.
- Full Traditional Chinese/English long-copy, line breaks, aspect-ratio, cross-machine/editor and missing-glyph matrices not signed off here.
- Font license/professional acceptance are retained external open boundaries, not new vulnerabilities or absence findings.
- Canvas/custom brand fonts/video frontend editing paths outside this bounded source slice; no universal support/absence inference.
- Independent refutation outcome pending.

**保留原owner/remaining/close_criteria和open验收状态；字体授权、专业矩阵、跨机器或Office签收不是本次新增缺陷。**
