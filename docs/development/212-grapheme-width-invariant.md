# 212 · 换行边界的真实字体宽度不变量

## 已复现根因

[211实际证据](<../quality/development-round-211/evidence/next-gap/font-runtime-probe-before.json>)确认固定Regular字体40px下 i≈11、中≈40、组合≈51。20px框中单个中被拒，但i中在刷新旧行后直接把中放入新行，缺少自身宽度复检，成功输出超过框宽的第二行。此为正确性与既有“溢出拒绝”技术契约的一致性缺口，不是安全漏洞。

## 最小修复

只在已发生组合溢出的分支内，要求旧current非空且新grapheme自身width≤box.w，才允许换行赋值。其他错误码、来源、字体、schema、垂直溢出、可编辑文件与输出流程不变；不缩小或剪切文字，不通过加epsilon掩盖边界。每条成功行的measured advance width≤box.w由分支归纳保证，不要求字符宽度可加。像素ink bounds、外部Office排版、所有语言和专业字体矩阵不因此完成。

## 首轮真实回归发现的集中修正

原生canvas按字体字节共享typeface，独立别名不是独立所有权；原逐请求finally注销会使别人的活跃别名失效。固定字重改为只有两份SHA核验静态字体的进程生命周期注册，保留受信固定名；渲染入口确认别名仍存在，必要时重新注册。测试的独立字节测量每次先确认注册存在，保留精确边界，新增其他消费者与有界别名回归；不宣称隔离第三方removeAll或同步native块真正并行。

旧QA编码器实际2018，不支持scale.force_divisible_by及xfade；旧字节与失败证据保留，新增单独目录的6.1.1按发布API摘要校验压缩包和exe后仅作本轮QA工具。专用已审阅特效请求在付费准入前核验固定滤镜、image2与libx264声明，所有特效调用执行前再次检查，缺项明确503；不改变原效果图与profile字段。通用Agent此前可能已有模型费用，仍如实记账，不声称全任务零费拒绝。help检查并不代替实际媒体输出资格与真实十效果回归。

## 运行验证门

四份完整native renderer文件、现有editable-design-tools与editable-projects完整API回归、六端类型／构建；新9case及4项能力合同包括单glyph、窄prefix+wideglyph、exactdouble边界、固定400/700、中英与alignment、CRLF空段、既有支持combining cluster强制正向覆盖、缺字与垂直溢出、24组有限域。原case不删、failure证据保留，不把bounded枚举称全Unicode fuzz。最终计数见[212证据](<../quality/development-round-212/README.md>)。

## 范围

原102/32/89、REQ095十二条件有界accepted及owner/remaining/closecriteria不变。41local source记录不是41条完整验收；1spec-only、47尚无local source slice。211原生修正/专用父治理等开放范围全部继承。
