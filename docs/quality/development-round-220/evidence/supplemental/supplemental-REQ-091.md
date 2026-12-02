# REQ-091 supplemental — FINAL

**partial / 0 candidate / unknown；whole acceptance delta = 0，不是 whole pass。**

## Authority
已精读 [REQ-091 authority整row](<D:/dev/copypaste/企业agent/analysis/development-219/authority-bindings.json#L878-L1168>) 与 [SRS:213](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L213>)。完整row程序解析保存在 [JSON](<D:/dev/copypaste/企业agent/analysis/development-219/supplemental-REQ-091.json>) 的 authority_binding.row；owner、current.remaining、close_criteria、acceptance及历史原文未手抄改写。本轮原验收仍open。三项指定skill已加载。

## Actual caller → callee → enforcement（局部正向，不是candidate）

1. [admin-content:366–411](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content.ts#L366-L411>)：POST action入口requireAdmin、严格action/version/reason输入、find锁定目标，按tenant/project调用permit，再检moderation_version和永久deleted拒绝。
2. [admin-access:259–315](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259-L315>)：bindings实时查询active/enrolled、auth_version匹配且未过期的角色授权，matches限定scope；permit显式deny优先、无allow拒绝。restore同样先走此当前Admin权限门，不直接依赖历史授权。用户/来源恢复全矩阵未核验。
3. [admin-content:470–508](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content.ts#L470-L508>)：restore写active、delete写deleted、其余写quarantined并递增moderation_version；非restore资产撤销现有shares。
4. [admin:292–362](<D:/dev/copypaste/企业agent/workmate/backend/src/admin.ts#L292-L362>)：download按tenant/project再permit、拒绝deleted；storage.stream后，在send前第二次permit并重新查询当前state，失败destroy流。模型读取与assertsources未读，不能由admin下载替代。

## 静态负向与反证

- 永久deleted后restore在 [406–411](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content.ts#L406-L411>) 被CONTENT_DELETED拒绝；version过期在400–405拒绝。
- 当前Admin绑定失效/无allow/显式deny时，[permit/bindings](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259-L308>) 在state写入前拒绝restore；撤权写入入口与并发事务时序未读，不声称运行证明。
- 先quarantine撤shares再restore：[482–508](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content.ts#L482-L508>) 非restore分支才触发shares撤销，restore不重启旧share；消费者全路径未核验。
- 下载首次检查后权限撤销或永久删除：[329–352](<D:/dev/copypaste/企业agent/workmate/backend/src/admin.ts#L329-L352>) 在返回bytes前第二门拒绝并destroy；并发未执行。
- Admin下载仅见deleted状态拒绝，不将其隔离读取直接报缺陷：这是特权Admin治理入口，尚未读普通客户/模型消费者与产品例外语义，缺少合法越权序列及反证，不构成强candidate。

## 删除保留边界

[固定tables:20–41](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content.ts#L20-L41>) 不含财务/审计表，是此Admin action路由范围内排除通用删除的正向证据，不扩张为全系统排除。
[572–585](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content.ts#L572-L585>) 返回deletion_jobs id/state；未读worker进度、失败项持久化和失败子集恢复，不抹除partialfailure，也不宣称已验收。

## Unknown（全部保留）

- **U091-01 model / list / search / index / assert sources**：只核对admin控制和admin下载，未读模型读取/来源断言与全部列表检索索引实现，不作absence。
- **U091-02 restore full current authority**：已见当前Admin permit/bindings门；客户主体、来源及跨端撤权/恢复全矩阵未知。
- **U091-03 financial/audit exclusion**：admin-content.ts20–41的固定tables不含财务或审计表，为本路由正向排除证据；其他generic删除入口未核验。
- **U091-04 deletion task progress / partial failure**：admin-content.ts572–585返回deletion_jobs的id/state；进度持久化、失败项保留及失败子集恢复worker未读，不能闭合。
- **U091-05 backup/disaster recovery and production full matrix**：原authority完整开放范围不变；本轮未运行任何测试/应用/DB/API/网络/进程/虚拟化。
- **U091-06 replay/auth/storage internals**：replay/requireAdmin/storage.stream实现及事务隔离未读，仅确认调用点与其后显式许可/状态门；不扩张为全链通过。

## 定位与限制

最初两个提示basename的exactgrep为OS error2，限定src的两项glob空；不作为absence。lead随后提供actual路径，本报告已替换先前路径-only结论，实际正文读取三个源文件及SRS；另有 access.ts:154 的grep-only无关命中，保守计5/7源规格文件。模型/assertsources不因没读而判absence。

没有强candidate；先告lead实际局部正向链与未知范围，不把正向链当candidate。时间记录：硬上限21:03:09+08:00，最终双报告实际写完21:03:52+08:00，超43秒；不声称限时内完成，不再扩读。

更正历史：21:01:33初版为path-only/spec-only，0candidate且不能计local slice；收到lead实际路径后更正为当前有actual caller链的bounded local slice。初版路径未解析事实在本节及JSON revision_notes保留，非产品absence。未运行tests/build/app/DB/API/process/network/browser/virtualization，未全树hash，产品/tests/QA均零修改。唯一输出 [MD](<D:/dev/copypaste/企业agent/analysis/development-219/supplemental-REQ-091.md>) / [JSON](<D:/dev/copypaste/企业agent/analysis/development-219/supplemental-REQ-091.json>)。

原102/32/89、061–072未定、059 optional、09512 accepted不变；215 readiness gate已验证54cases/六端20为继承事实，未重验且冻结未改。原backup灾备/导出分享索引模型读取全矩阵未知/open保持不变。
