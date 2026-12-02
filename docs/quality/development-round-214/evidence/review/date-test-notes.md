# DateText 214 SSR 回归说明

## 交付与执行状态

本轮仅新增 [日期回归测试](../../workmate/admin/tests/date-text-214.test.ts) 与本说明。读取了实际 [DateText 独立组件](../../workmate/admin/src/date-text.ts)（8 行），并沿用 [native-task-notice 测试](../../workmate/admin/tests/native-task-notice.test.ts) 的 node:test、React createElement、renderToStaticMarkup 及 .js 导入后缀约定。未修改生产代码、其他测试、QA、包或金额逻辑。

**未执行**测试、类型检查、格式化、构建、应用、DB/API、网络、浏览器或虚拟化；测试是否通过尚待 lead 在 wholebatch 结束后统一验证。可由 lead 在 admin 分支目录使用现有环境运行 `node --import tsx --test tests/date-text-214.test.ts`，并按既定流程统一检查类型；本轮没有运行该命令。

## 九项有意义的回归

1. 同一 instant 在 UTC、Asia/Hong_Kong、America/Los_Angeles、Europe/London 四个宿主时区显式指定香港时区后，完整 SSR 输出一致；同时覆盖冬夏，并断言实际 getTimezoneOffset，防止 TZ 设置未生效而产生假覆盖。
2. 合法 15:59:59Z / 16:00:00Z 输入跨香港午夜；两种 locale 均检查完整输出，以及独立 UTC 表达的香港墙上时间 fixture。
3. 12 月 31 日香港午夜跨入下一年 1 月 1 日。
4. 2 月 28 日跨入 2024 闰日，2 月 29 日跨入 3 月 1 日。
5. zh-HK / en-HK 各自与 Intl.DateTimeFormat 的香港完整预期一致，且两种 locale 的输出不同；未传 locale 保持 en-HK。
6. null、undefined、空字符串保留 em dash；有无显式时区均检查完整 span 与 title。
7. Date 实例、Z 字符串、+08:00 和 -08:00 ISO 字符串代表同一 instant，且两种 locale 下完整渲染一致。
8. 不传 timeZone 时与旧 new Date(value).toLocaleString(locale, options) 完全相同，无新增 title；显式 undefined 与省略一致；四宿主输出确实不同，防止默认被意外固定成香港时区。
9. 显式 timeZone 的 title 经 React 转义引号、尖括号和 &，精确校验完整标记，不能形成新事件属性或 script。该用例使用空值绕过 Intl 的合法时区检查，仅验证真实组件的 title 输出边界，不宣称非法时区可用于日期格式化。

## 隔离与安全边界

使用 describe({ concurrency: false })，所有修改 process.env.TZ 的回调同步完成，通过 try/finally 恢复旧值；原先无 TZ 时使用 delete 恢复缺省状态。采用原生 Windows Node 24 支持的运行时 TZ 切换，不启动 child，不引入额外 TS loader 或 Buffer 类型处理。

已应用 [security-review 技能](<C:/dsh/data/skills/security-review/SKILL.md>) 中 React 内建 XSS 防护的检查方向。测试通过 React 创建组件和预期 span，未使用 raw HTML、dangerouslySetInnerHTML、秘密、网络或新增依赖；安全检查限于本次 title sink，未执行全库安全审计。

范围是独立真实组件的纯 SSR 文本与属性回归，不构成截图、完整 UI、调用方页面、浏览器 hydration 或跨 ICU 版本固定文案验收。完整 Intl 预期避免依赖局部日期子串，也不锁死不同 ICU 的空格或日期标点。未覆盖金额：生产金额代码不在本次变更范围内。
