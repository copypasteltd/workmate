# 207 开发缺口当前覆盖 / Current development-gap coverage

## 中文摘要

候选 **Backend0.5.14/schema167、Desktop0.7.20** 的六项有界修复已实施；状态逐项为implementation_done / validation_scoped，**full_acceptance=false、目标仍open**。本页不是全代码“确认无缺口”，不宣称六修=全部闭合。102需求/32组身份、89mandatory/12未确认建议/1optional、REQ095原十二条件accepted及全部full open继承[206当前台账](<../development-round-206/verified-audio/current-scope.md>)，不新增无证据absent或替用户决定扩展。

## English summary

Six bounded fixes are implemented in Backend0.5.14/schema167 and Desktop0.7.20. Validation is scoped, not full acceptance or a production release. The overall objective remains open. All original 102 requirement identities / 32 groups and the original bounded REQ-095 acceptance remain intact. Current evidence does not establish that all code or all mandatory development gaps are closed. Failed, timed-out and unexecuted attempts are preserved.

## 1. 本轮修项

| # | 修项 | 实施边界 | 状态 |
|---|---|---|---|
| 1 | TRACE01 · 耐久公平workflow claim | schema167独立control-only maintenance table；以coalesce(checked_at,created_at),created_at,id排序，全池SKIP LOCKED，只更新巡检元数据，不改业务created_at/revision/state，也不是执行lease。原权限、来源、定义、child状态重验保留。 | implementation_done / validation_scoped；full=false |
| 2 | TRACE02 · 手动共享流程冻结 | 受理时原子冻结definition/version/role_hashes，包括assistant历史hash；旧未冻结或历史不可用明确fail closed，不伪造历史、不偷换current，当前撤权守卫保留。 | implementation_done / validation_scoped；full=false |
| 3 | MEDIA-207-01 · 真实empty timed转写零cue交付 | 实际provider明确空text+空timed segments时保留raw/transcript及零cue SRT/VTT，不伪造时间/文字，不抹确定费用、不重放unknown；provider未识别不是独立证明音源静音，不承诺所有no-speech必成功。 | implementation_done / validation_scoped；full=false |
| 4 | MEDIA-207-02 · yue-HK验证与生产有限wiremap一致 | 验证/生产同样有限映射provider wire language=zh，semantic locale仍为yue-HK；不扩任意gateway语言，不认证粤语质量。 | implementation_done / validation_scoped；full=false |
| 5 | NATIVE05 · root approval / child execution receipt双身份 | root保留审批身份，child精确task/session绑定execution receipt及Codex expected key；cached receipt exact binding、root撤权及旧root=root保留。不放宽task/grant/owner/epoch。 | implementation_done / validation_scoped；full=false |
| 6 | NATIVE04 · durable pending UI只读protocol展示 | 真实durable protocol allowlist metadata、精确ref、failed/unknown分列、分页、显式copy；坏JSON与非标量enum strict拒绝，不提供retry/authorize/clear或假continuation。 | implementation_done / validation_scoped；full=false |

详见[机器台账](<remaining-work.json>)、[剩余工作](<remaining-work.md>)及[开发记录](<../../development/207-development-gap-closure.md>)。

## 2. 实际验证与保留失败

- [六端build](<evidence/build/>)：21steps通过；最终Desktop同一runner的typecheck/build与51files **375/375、0fail、0skip**通过。初版372、修后UI11（旧8+新3）不重复加。见[最终Desktop证据](<evidence/desktop-final/>)。
- [Backend protocol](<evidence/backend-protocol/>)23/23；[第一DB](<evidence/db-first/>)只取audio4+audio2069=13实际pass及cleanupconfirmed，不把原27全判pass。原首轮27/23/4（3fixturemissingCodex+1新增assertquarantine410误预期）完整保留。
- [第三workflow DB](<evidence/db-workflows/>)只3files **15/15（fair4+upgrade1+manual10）、0skip/0cancel**；原host rawunknown exit2为helper ancestry拒绝stop，后续exactPG身份+pgctlstop exit0+3fixture dirs读回confirmed。不覆写rawunknown。
- 精确唯一有界通过 **426=375+23+13+15**；不加复跑、初版372、原27或native44。并非全产品通过数。
- [第二DB timeout](<evidence/db-timeout/>)13audio+4fairness打印pass但五file未完成、无finalsummary，rawunknown保留，不能整体pass。后续PG/launcher/test/host exactidentitiesgone与273bee18…4个freshfixtures恢复清理confirmed只提升cleanup。
- [Native pin](<evidence/native-blocked/>)：npmSRI完全match且official exe SHA=f7ab009c…e951a，但company expected=00c0f1e4…2d67c，failclosed不运行不改pin。native44静态未执行，不算skippedpass。
- [UI截图/交互](<evidence/ui/>)为375/1280真实React组件+synthetic fixture，不是真实Electron/账号E2E；page2 heading未手动证明。lead报告bskstop及owned servers/daemon终止。修前[Native final review](<evidence/reviews/native-final-review.md>)保留，后续strict JSON修复不伪称reviewer独立重跑。

## 3. 下一批优先级

1. **NATIVE03 confirmed_open**：按[continuation设计](<evidence/reviews/native-continuation-plan.md>)实施原task/原operation/原reservation/原累计预算与deadline内精确修正；严禁清ledger、放宽taskID、新task/新预算或已settled复活。设计不是实现。
2. **TEST-LAYOUT open**：旧audio33/default nativeE2E paths；版本化当前布局入口，原case/断言/失败与strict pin不减。
3. **NATIVE-PIN open**：认证公司原artifact及同包依赖，或另获授权完成runtime资格/pin变更流程，之后才可真实native全验。
4. **MANDATORY-CONVERGENCE not_assessed**：未完成全部89mandatory本轮收敛审查；继续按原102/32范围核对，不从本轮六修推定其它无缺口。
5. 外部B01–B12、DEC01–06和专业/生产full范围沿206仍open；签名排除、测试邮箱、optional/未确认建议等不擅改。

## 4. 证据与作者范围

相对证据目录由lead固定为[build](<evidence/build/>)、[desktop-final](<evidence/desktop-final/>)、[backend-protocol](<evidence/backend-protocol/>)、[db-first](<evidence/db-first/>)、[db-timeout](<evidence/db-timeout/>)、[db-workflows](<evidence/db-workflows/>)、[native-blocked](<evidence/native-blocked/>)、[ui](<evidence/ui/>)、[reviews](<evidence/reviews/>)，已归档真实raw并逐SHA核对。[精确426项汇总](<evidence/summary.json>)、[原字节清单](<evidence/manifest.json>)、[最终源码文件SHA](<evidence/source-files.json>)与[独立复核后修正关闭](<evidence/post-review-closure.json>)分别保存。全部组件提交身份另记[component-sources.json](<component-sources.json>)。文档作者未运行tests/build/service/API/浏览器/虚拟化，其执行数由lead逐回执复核；不将限定验证升级成总目标完成。
