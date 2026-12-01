# 207 有界开发修复与未闭合范围

## 状态

Backend0.5.14/schema167、Desktop0.7.20为本轮候选；六项implementation_done / validation_scoped，full_acceptance=false，总目标仍open。当前覆盖不是全代码确认无缺口。见[摘要](<../quality/development-round-207/README.md>)、[机器台账](<../quality/development-round-207/remaining-work.json>)和[剩余工作](<../quality/development-round-207/remaining-work.md>)。

## 修项

| # | 项 | 有界实施事实 |
|---|---|---|
| 1 | TRACE01 耐久公平workflow claim | schema167独立control-only maintenance table；以coalesce(checked_at,created_at),created_at,id排序，全池SKIP LOCKED，只更新巡检元数据，不改业务created_at/revision/state，也不是执行lease。原权限、来源、定义、child状态重验保留。 |
| 2 | TRACE02 手动共享流程冻结 | 受理时原子冻结definition/version/role_hashes，包括assistant历史hash；旧未冻结或历史不可用明确fail closed，不伪造历史、不偷换current，当前撤权守卫保留。 |
| 3 | MEDIA-207-01 真实empty timed转写零cue交付 | 实际provider明确空text+空timed segments时保留raw/transcript及零cue SRT/VTT，不伪造时间/文字，不抹确定费用、不重放unknown；provider未识别不是独立证明音源静音，不承诺所有no-speech必成功。 |
| 4 | MEDIA-207-02 yue-HK验证与生产有限wiremap一致 | 验证/生产同样有限映射provider wire language=zh，semantic locale仍为yue-HK；不扩任意gateway语言，不认证粤语质量。 |
| 5 | NATIVE05 root approval / child execution receipt双身份 | root保留审批身份，child精确task/session绑定execution receipt及Codex expected key；cached receipt exact binding、root撤权及旧root=root保留。不放宽task/grant/owner/epoch。 |
| 6 | NATIVE04 durable pending UI只读protocol展示 | 真实durable protocol allowlist metadata、精确ref、failed/unknown分列、分页、显式copy；坏JSON与非标量enum strict拒绝，不提供retry/authorize/clear或假continuation。 |

独立反证与final review固定在各自读取时点。Backend final静态qualified不等于运行通过；Native final的JSON enum coercion为修前发现，原文保留。空timed反证是qualified/needs_decision，不改写成规范强制所有静音成功；实际修复只处理provider明确empty timed响应。yue有限wiremap对齐不认证质量。

## 实际执行与失败保留

最终Desktop51files375/375、0fail/0skip，并同runner通过typecheck/build；backendprotocol23/23；首轮音频两file子集4+9=13pass；workflow第三轮3file15/15=4fair+1upgrade+10manual，0skip/0cancel。唯一有界合计426=375+23+13+15。六端21stepsbuild另为构建记录，不换算测试数；不加初版372、最终UI11重跑、首轮原27或native44。
首轮27/23/4保留3fixturemissingCodex与1新增assertquarantine410误预期。第二轮五filetimeout rawunknown/no finalsummary保留；13audio+4fairness打印pass不整体pass。后续exactPG/launcher/test/hostgone及273bee18…4fixture恢复清理confirmed只追加cleanup。第三轮host rawunknown exit2（helper ancestry拒绝stop）保留，后续exactPGowner+pgctlstop exit0+3fixture dirsreadbackconfirmed。
375/1280真实React组件synthetic截图不是真实Electron/账号E2E；page2heading未手动证明。bskstop和ownedservers/daemon清理为lead报告，不声称文档作者亲自运行或独立核验。

## 下一批

1. NATIVE03 confirmed_open：按[设计](<../quality/development-round-207/evidence/reviews/native-continuation-plan.md>)在finish/settle前保留原task/operation/reservation/累计预算/deadline，受控一次correction；仍未实现。严禁清ledger、放宽taskId、新task/新预算、unknown重放或settled复活。
2. TEST-LAYOUT open：旧audio33/defaultnativeE2E路径；新增当前布局版本入口并保留全case身份/断言和strictkernelpin，不skip最后case。
3. NATIVE-PIN open：npmSRI完全match与officialexeSHA一致但不等companyexpected；failclosed不执行不改pin。native44静态未执行，不算skippedpass。需原artifact认证或另获授权runtime资格变更，之后才能全native验证。
4. 全mandatory本轮收敛尚not_assessed；102/32身份、89mandatory/12建议/1optional、REQ095有界accepted、B01–B12/DEC01–06及所有fullopen沿[206当前台账](<../quality/development-round-206/verified-audio/current-scope.md>)继续，不新增无证据absent。

## 证据与范围

[207证据根](<../quality/development-round-207/evidence/>)下build、desktop-final、backend-protocol、db-first、db-timeout、db-workflows、native-blocked、ui、reviews目录已逐SHA归档原始证据；[精确计数](<../quality/development-round-207/evidence/summary.json>)与[组件源码身份](<../quality/development-round-207/component-sources.json>)分别绑定。执行数经lead逐回执复核，文档作者只读指定review与206台账并新增本轮四文件，未运行任何tests/build/service/API/browser/虚拟化，不动source/schema工具/206历史/requirements/index/rootREADME，不提交推送。
