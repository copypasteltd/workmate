# 207 剩余工作 / Remaining work

**总目标仍open，full_acceptance=false。** 当前覆盖不是全代码确认无缺口。原102需求/32组的身份、remaining、owner、收口标准、fullopen及REQ095有界accepted通过[206机器台账](<../development-round-206/verified-audio/current-scope.json>)完整继承，不复制改写为新范围。

## A. 已实施六项，仅有界验证

| 项目 | implementation | validation | full |
|---|---|---|---|
| TRACE01 耐久公平workflow claim | implementation_done | validation_scoped | false |
| TRACE02 手动共享流程冻结 | implementation_done | validation_scoped | false |
| MEDIA-207-01 真实empty timed转写零cue交付 | implementation_done | validation_scoped | false |
| MEDIA-207-02 yue-HK验证与生产有限wiremap一致 | implementation_done | validation_scoped | false |
| NATIVE05 root approval / child execution receipt双身份 | implementation_done | validation_scoped | false |
| NATIVE04 durable pending UI只读protocol展示 | implementation_done | validation_scoped | false |

详见[本轮摘要](<README.md>)及[JSON](<remaining-work.json>)；界定6修不等于全部闭合。

## B. 下一批具名事项

### 1. NATIVE03 — confirmed_open

- 优先级：P1-next-implementation-batch；implementation=pending；validation=pending；full=false。
- 原task跨turn精确修正仍未实现。已读设计A：finish/settle前保留原operation/task/reservation、累计预算余额和deadline，显式一次correction turn；新增checkpoint/admission与持久journal。设计不等于实现。
- 收口：同原task/原reservation/原累计预算/原deadline受控continuation实现
- 收口：exact repairOf及一次admit，取消/并发/lostACK/crash/撤权/费用/截止回归
- 收口：独立反证及真实有界执行证据
- 禁止：清native ledger
- 禁止：放宽taskId/grant/owner校验
- 禁止：以新task/新预算修旧ref
- 禁止：自动重放unknown或旧付费turn
- 禁止：复活finished/settled task
- 禁止：重置startup admission或延长过期lease/deadline

### 2. TEST-LAYOUT — confirmed_open

- 优先级：P1-next-integration-batch；implementation=pending；validation=pending；full=false。
- 旧audio33及默认nativeE2E paths仍引用copypaste-desktop布局；不是外部账号问题，也不是产品没有适配器。
- 收口：新增版本化当前布局helper/suite/runner
- 收口：保留全部原33case身份/断言/失败，明确逐case映射，不skip最后真实内核case
- 收口：保持真实kernel版本/SHA gate；路径修复不算专业音频验收

### 3. NATIVE-PIN — confirmed_open_fail_closed

- 优先级：P1-verification-precondition；implementation=pending；validation=pending；full=false。
- npm SRI完全match，取得的exe SHA与official release一致但不等于公司expected；已fail closed，不运行、不改pin。不证明恶意、签名差异或旧pin错误。native44仅静态预计，未Node枚举、未执行，不算skippedpass。
- 收口：独立认证公司原固定artifact和同包依赖，或另获授权执行受审runtime资格/pin变更流程
- 收口：严格gate满足后实际执行native协议/E2E，保留原失败

### 4. MANDATORY-CONVERGENCE — not_assessed

- 优先级：P1-continued-inventory；implementation=not_assessed；validation=pending；full=false。
- 尚未完成所有89确认mandatory的本轮开发收敛检查。当前覆盖不是全代码确认无缺口，不从open/未配置/not-run推导absent；继续有界源代码/需求/独立反证。

### 5. INHERITED-FULL-SCOPE — open

- 优先级：original-scope-preserved；implementation=not_assessed；validation=pending；full=false。
- 102需求/32组身份和原remaining/owner/close_criteria全部通过206当前台账继承，B01-B12与DEC01-06及全部外部/专业/生产范围仍open；不擅改optional/建议/排除身份。

NATIVE03的[设计A](<evidence/reviews/native-continuation-plan.md>)只对native completed且全部待修为同原task failed/not_performed/repairable/!partial、无pending/unknown/storageFault/coveragegap等严格资格成立后开放一次显式correction。需要新server checkpoint/admit、controller journal、fence/credential与预算/lease重验；现有thread/resume可复用，不等于现成原task续接口。B也只能在settle前保留同hold，不允许settled复活。

## C. 验证覆盖和失败不清零

- 最终Desktop51files375pass、Backendprotocol23pass、第一DB音频子集13pass、第三workflow15pass：唯一有界426，不加旧372、重跑UI11、原DB27或native44。最终typecheck/build通过亦不替代fullacceptance。
- 首轮DB27/23/4原失败保留；后续13audio子集pass不能改写其总状态。
- 第二DB五files超时rawunknown，无finalsummary；即使13audio+4fairness打印pass也不整体通过。后补exactidentitiesgone及273bee18…4fixture恢复清理confirmed不改测试unknown。
- 第三workflow15/15真实pass；原host rawunknown exit2保留，后补exactPGowner+pgctlstop exit0+3fixture dirsreadbackconfirmed，只追加cleanup。
- Native44仅静态，pin mismatch没有执行，不是skippedpass。官方npmSRI与officialexe一致不授权更换companypin。
- 修前Native final的non-scalar enum coercion P2发现原文保留；lead后续strictsource与375完整pass不冒称独立reviewer运行。
- UI375/1280真实React+synthetic fixture，非Electron/账号/全无障碍E2E；page2heading未手证。

## D. 原范围仍开放

89mandatory（88历史open+REQ095原accepted）、12未确认建议、1optional；各项full_scope仍open，所有32组原owner/remaining/closecriteria保留在[206当前视图](<../development-round-206/verified-audio/current-scope.md>)。REQ059仍optional、REQ061–072仍unconfirmed、REQ079仍mandatory。
外部B01–B12：公司视频、真实语音转写、Google、Meta、专业样本、实机客户端、IdP、历史费用凭证、完整生产规模窗口、默认公网长期证据、生产资格、台账责任均仍open。DEC01–06沿原范围等待产品/客户决定。不把未配置外部服务判为缺适配器；签名、SMTP、macOS、商店、CMS、生态导入等不擅自加必修。
全部mandatory完整收敛检查为not_assessed。本轮后端final只读限定无新增具体finding不是全库安全证明；真实crash/双worker重叠/重复reservation和并发definition更新等覆盖仍不足以作全量承诺。

## E. 归档

[证据根](<evidence/>)的build、desktop-final、backend-protocol、db-first、db-timeout、db-workflows、native-blocked、ui、reviews目录由lead复制真实raw并绑定最终source/cleanupreceipt；当前链接是指定归档目标，不是假造回执。文档作者未运行测试/构建/服务，不提交推送。
