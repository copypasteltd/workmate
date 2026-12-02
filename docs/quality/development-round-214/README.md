# 214 · 消耗报表明确时区与原账务回归保全

## 已验证的限定改进

后端 **0.5.21**、Admin **0.5.3**，schema **169**。消耗报表的快照、到期、扣费、退回和原扣费追溯日期使用冻结快照的 **Asia/Hong_Kong (UTC+08:00)**，显示繁中或英文。缺少或不一致的时区拒绝展示并要求重建；其他日期调用者保留宿主本地时间，不全局强制香港时区。后端只从原有权限／会话／摘要校验后的快照返回时区。金额字符串、期间筛选、账本、CSV和授权规则不变。

原组件在UTC、香港和洛杉矶三个独立原生Node进程中复现宿主时区差异。独立审查未将“所有日期必须强制香港时间”判为已确认需求违约；本次是明确的报表显示范围改进，不倒填为全局安全漏洞。

## 完整本轮验证

| 检查 | 结果与计数边界 |
| --- | --- |
| Backend／Admin完整类型 | 均exit0 |
| Admin全部10测试文件 | 34／34，0失败／取消／跳过 |
| 原生PostgreSQL五份完整账务文件 | 34／34，精确标题multiset一致；两份历史套件重复9标题，只有25个不同标题 |
| 六端类型／源码构建 | 20／20步骤，非安装包或生产发布 |
| 原生清理与来源 | fsync/full_page_writes/synchronous_commit全on，正常pg_ctl停机，5份夹具退出并回收；1111份源码before/after哈希一致；三个精确原进程gone，不发终止信号 |

合计 **68次通过的测试执行、59个不同测试标题、9次历史重复执行**；不称68项独立义务。组件SSR／合成数据界面也不替代真实供应商、客户、生产和全OS验收。

[原始汇总](<evidence/summary.json>) · [150份原字节证据manifest](<evidence/manifest.json>) · [精确用例](<evidence/scope/expected-native-cases.json>) · [正常停机与回收](<evidence/native/final-native-evidence.json>) · [未闭合范围](<remaining-work.json>) · [开发说明](<../../development/214-report-timezone.md>)

## 保留失败，不弱化账务约束

首轮原生批次 **25通过／9失败**。九项在旧v1夹具的before hook失败：历史charge裸插未提供当前约束要求的结算来源，原文23514“Settlement sources must equal the confirmed charge”。独立复核后，只将历史charge构造块改为与既有v2等值的同事务lot／wallet实际借记和等额source。原九项测试文件及83个assert调用点字节不变，触发器、金额事实和退款边界未改。最终五份原文件完整复验34／34。

[首轮原结果](<evidence/failed-native-v1/result.json>) · [夹具独立复核](<evidence/review/legacy-fixture-review.md>) · [逆向与原SHA保全](<evidence/scope/fixture-preservation.json>)。截图夹具首次字体打包失败未涉及产品源码；只修本地静态映射后获取以下实图。

## 实际组件截图，合成数据而非财务签收

![English actual Admin report, synthetic data](<evidence/visual/screenshots/report-en.png>)

![繁中实际后台报表，合成数据](<evidence/visual/screenshots/report-zh.png>)

[实际扣费／退回日期](<evidence/visual/screenshots/detail-en-dates.png>) · [英文明细](<evidence/visual/screenshots/detail-en-top.png>) · [繁中明细](<evidence/visual/screenshots/detail-zh-top.png>) · [原图与页面来源](<evidence/visual/provenance.json>)。没有像素编辑；本次创建的浏览器窗口、tab和loopback夹具进程均已关闭，用户原有页面保留。

## 原范围不缩水

原 **102项／32组／89 mandatory**、12项未定建议061–072、optional059及REQ095原十二条件有界accepted原样保留。**57 local source slices＋REQ034 spec-only＋31尚无local slice，不是57条完整验收。** 本轮八条追加静态记录均保留原owner、remaining、closecriteria；未读依赖不被当作不存在。REQ042独立报告只复制原row主要字段，缺少updates/evidence/latest字段的事实已在lead-binding明确；完整原row另保存在authority-bindings，不声称其独立报告整row精确相等。

[索引](<evidence/scope/supplemental-index.json>) · [四条原始权威整行](<evidence/scope/authority-bindings.json>) · [另四条原始权威整行](<evidence/scope/additional-authority-bindings.json>) · [REQ051独立反证](<evidence/review/timezone-refutation.md>) · [REQ052独立反证](<evidence/review/render-isolation-refutation.md>) · [本次接线复核](<evidence/review/report-timezone-review.md>)。REQ052没有建立P95／DoS／运行时失败，不改渲染器；两条可选computer工具已有实际实现，模板准入差异不在本轮被强行开启。

固定公司Codex SHA不匹配、真实企业IdP、三笔供应商unknown凭据、完整专业／客户／生产／安装／OS矩阵、特殊修正父链及恢复2、强TOCTOU／任意断电等原剩余仍开放。没有生产部署、安装包发布、服务器网络修改或Docker／WSL。

Source qualification only. Not whole-objective completion, production financial acceptance, native pinned-Codex readiness, or full customer/OS qualification.
