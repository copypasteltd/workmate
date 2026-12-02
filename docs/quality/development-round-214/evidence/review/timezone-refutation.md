# REQ051-C1 时区反证核验 — FINAL

**结论：INCONCLUSIVE。** 静态证实“香港业务过滤＋默认宿主时区展示”的条件性日期差异，但必要显示契约、完整后端字段链和真实UI证据未闭合。不晋级 TRUEPOSITIVE，也不将未证实当作 FALSEPOSITIVE。

审查者 r214-timezone-refuter；已加载 fp-check、security-review。时间 2026-12-02T10:43:45.000Z 至 2026-12-02T10:52:54.987Z，约 550 秒（9分10秒），超过8分钟预算70秒；本次时限未达成，不作限时完成声明。六个产品actual文件：spec2＋ui＋usage＋main布局＋data-mode全局提示。原scope JSON与技能材料为控制/方法材料，不计这6个产品文件。

没有启动app、run tests、DB/API/browser/network；未改prod/tests、旧证据或已发布213代码。仅新增本次Markdown/JSON。复杂业务逻辑按反证分阶段独立门控；此处不宣称安全漏洞，安全exploit门槛也不代替产品合规判断。

## 精确命题与原范围

候选是：合法ISO时间在非香港宿主下可显示另一日，而账务选择/分组仍按香港日；界面是否清楚区分两者。合法本地偏好本身不能直接判错。

[01-srs.md:173](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L173>) 要求繁中/英文、HKD、时区和指标语言明确，并未要求所有timestamp一律香港时间；同文件230要求计算先确定时区口径。[additional-authority-bindings.json:399-434](<D:/dev/copypaste/企业agent/analysis/development-214/additional-authority-bindings.json#L399-L434>) 保留existing/mandatory/confirmed、原group25，bounded/full均open；457–465记录时区/语言仍部分覆盖。current438–441夹带性能文字，保留不改，不据其推出时区契约。

[30-admin-posting-period.md:3-15](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/30-admin-posting-period.md#L3-L15>) 规定香港时间期间、逐笔香港日期分组、摘要/列表/明细/CSV相同投影。这约束业务选择口径，尚不足推出所有日期展示必须同一时区。链接的机器契约/开发说明未读，不能推断无补充规定。

## 六文件预算及已读范围

| actual文件 | 覆盖 |
| --- | --- |
| [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>) | Read125-189; bounded grep within file; relevant173/230. |
| [30-admin-posting-period.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/30-admin-posting-period.md>) | Read all1-34. |
| [ui.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx>) | Read requests1-375,270-389,89-148,179-243; initial structured display abbreviated. Explicit relevant Preferences27-87, useData89-130, Modal194-215, PageHeader218-239, DateText300-311. No review claim for unrelated helpers. |
| [usage-reports.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx>) | Read full1-118 with explicit90-118 continuation. |
| [main.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx>) | Read1-634; file-local targeted grep. Other implementations635-3022 unread. |
| [data-mode.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/data-mode.tsx>) | Read full1-18. |

路径发现未做无限全repo审计。过宽glob超时、错误main/admin路径查找失败、一次截断读取JSON解析失败均已停止原操作，改用正确独立admin目录/有界read；失败不作文件不存在证据。

## 已证实的调用和过滤边

1. [main.tsx:180-193](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L180-L193>) 包裹Preferences/DataModeNotice；569–583将usage路由接入AdminUsageReports。
2. [usage-reports.tsx:14-32](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L14-L32>) 默认/查询解码固定+8，datetime-local输入追加+08:00解析并toISOString；76–79明确“期間依據 · 香港時間 / Period basis · Hong Kong time”。94说明香港日分组。
3. [usage-reports.tsx:102-116](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L102-L116>)：明细按钮记录work/report/selection；WorkDetail读取数据，合并ledger/refunds，直接传r.created_at和可选original_charge_posted_at给DateText。该JSX没有调整日期或说明本地时区。
4. [ui.tsx:300-311](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L300-L311>) 使用new Date(value).toLocaleString("en-HK",{dateStyle:"medium",timeStyle:"short"})，没有timeZone或区名/title。en-HK是locale，不等于Asia/Hong_Kong；正常Intl缺省timeZone为宿主默认区。此为标准API语义判断，未运行产品或联网。
5. [ui.tsx:27-87](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L27-L87>) 已读Preferences只配置语言/主题；[main.tsx:436-630](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L436-L630>) 已读shell/topbar/footer只有管理/审计说明；[data-mode.tsx:1-18](<D:/dev/copypaste/企业agent/workmate/admin/src/data-mode.tsx#L1-L18>) 全局提示只有模拟数据/上游/审计说明。这里没有本地时区声明；不可从grep未命中推断全产品都不存在。

前端调用闭合：route→report→detail selection→WorkDetail→ledger/refund fields→DateText。过滤闭合：form→+08:00→ISO→post边界。useData89–130直接保留API数据的前端边已读；API实现、后端字段生产/序列化/投影及实际部署未读未验，因此不称完整端到端call已完成。

## 合法日期条件算式（未执行PoC）

| 上下文 | 分量或区间 |
| --- | --- |
| 输入 | 2026-01-01T16:30:00Z |
| host default UTC | 2026-01-01 16:30 |
| 香港+08业务日期 | 2026-01-02 00:30 |
| 香港Jan2左闭右开过滤 | [2026-01-01T16:00Z,2026-01-02T16:00Z) |

16:00Z≤16:30Z<次日16:00Z；若后端返回该合法ISO记录且按读过的香港契约筛选，它可归香港Jan2而在UTC宿主显示Jan1。精确标点/小时制没有实测，不能当截图证据。该条件例不改变instant、金额或授权，不证明服务端账务统计错误。

负例：host为Asia/Hong_Kong/该时刻同+08偏移时差异消失。若有合法且清楚说明的本地显示偏好，两种日期可同时正确。

## 反证与门控

| 门控 | 判断 |
| --- | --- |
| Necessary contract | UNRESOLVED |
| Frontend caller | PASS_STATIC_FRONTEND_ONLY |
| Math trigger | PASS_CONDITIONAL |
| Environment | CONDITIONAL |
| Impact | UX_RISK_ONLY_NO_SECURITY_PROVEN |
| Runtime PoC | NOT_EXECUTED_BY_CONSTRAINT |

- Host-local display is valid user preference：Not refuted by two read specs; absence of timeZone alone is not defect proof.
- Hong Kong time label modifies period filters only：Plausible; posting spec is about selected-entry projection.
- Global settings/layout explains local display：Not authored in inspected Preferences/shell/DataModeNotice; imported settings/recovery/CSS/HTML/bootstrap not read. Do not infer global absence from grep.
- Backend normalizes fields/periods：Unread; valid ISO example conditional; a Z/offset instant still formats in host zone normally.
- Only Hong Kong hosts supported：Not established; if true divergence does not occur in that environment.

fp-check清单实际适用：已查条件/调用/合法数据源/API语义/数学及环境负例；边界溢出、TOCTOU、并发不是本命题。没有证明攻击者控制数据、越权/泄露/执行或真实安全影响；模式识别不足以报告漏洞。必要契约和runtime证据不全，依用户允许保留INCONCLUSIVE，而非套用安全二元门槛误判合规。

## 未读边及资格

- API implementation/backend timestamp provenance, serialization and HK selection/projection
- Actual deployed asset identity and supported host/user timezone policy
- Imported AuthenticatorSettings and revision-recovery implementations
- CSS/HTML/bootstrap/polyfills or global Intl overrides
- Product policies outside two selected specs and their linked machine contracts
- main.tsx other page implementations635-3022

**截图资格=open；真实UI资格=open；REQ051原bounded/full scope保持open。** FINAL只表示本次审查完结，不表示原需求验收完成。

- Clarify product HK-versus-host display/disclosure policy without inferring timezone from locale.
- Under separate runtime authorization, capture same valid instant on UTC/HK hosts with complete layout/preferences and same HK-period selection.
- Trace backend-returned timestamp fields and selected-day projection before whole-path promotion.

此次结论不授权自动修复、修改prod/tests或重开已发布213；下一步证据须保持独立、有界。
