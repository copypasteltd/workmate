# 213 · 工程ZIP预览、明确期限与原生读取收尾

## 最终限定验证

后端 **0.5.20**，schema **169**。完整类型检查通过；**53项取消／ZIP／文件句柄义务＋34项真实业务／ZIP／恢复回归＋42项原生渲染＝129项不重复限定检查**，全部0失败、0取消、0跳过。六端类型／源码构建 **20步骤通过**。原生PostgreSQL保持fsync、full_page_writes与synchronous_commit全on，最终正常停机、三份fixture的workers退出与文件系统回收确认，1110份源码before/after哈希一致。

- 同次GET只生成一次预览，但归档后仍重新校验当前成员、项目版本、实际来源字节、品牌、固定字体及许可，并比较完整manifest。预览是本次请求的私有副本，不是跨请求授权缓存。
- 180000ms期限不变；合作式边界与显式首个取消原因区分504超时和499断连。同步native操作不承诺强抢占。
- ZIP reader显式持有FileHandle，join目录读取/callback、在途open及成员流后关闭。关闭失败保留首个primary，临时目录保留恢复，不冒称已回收。路径、stored-only、manifest、checksum、来源、字体及证据校验全保留。

[汇总](<evidence/summary.json>) · [原字节manifest](<evidence/manifest.json>) · [精确34项用例](<evidence/scope/expected-native-cases.json>) · [实现契约](<../../development/213-request-package-previews.md>) · [未闭合范围](<remaining-work.json>)

## 失败历史不被覆盖

首轮类型注解失败、取消首因26／27、旧ZIP所有权49／50、两次渲染41／42与31／42，以及原生批次超时/Presentation重复restore422的原记录均保留。历史原生批次正常停止数据库，但fixture回收仍记unknown。该422在原ZIP离线CRC/manifest核查、产品reader三次重读、单项原回归及最终34项回归中未复现，**具体历史根因仍unknown**，不把后续源码修复倒填为当次原因。诊断探针不追加至129计数。

## 实际产物，非专业验收

下面是本轮保留的真实工程ZIP中的原始PNG成员，未改像素。来源是首轮保留归档，不冒称最终验收截图；最终34项另已验证实际文件、hash、恢复、同键回放及再交付。

![实际工程归档预览](<evidence/actual-output/page-01.png>)

[原始产物来源](<evidence/actual-output/provenance.json>)。此图不证明外部Office排版、设计专业水准、客户内容质量或跨机器一致性。

## 原资格保留

原始模板准入与真实Codex用例仍原地可运行，字节未改。隔离副本仅对已有合成模型case采用公共Agent创建，精确核对selected role/tool/Skill/hash/version/installation/runtime/capabilities；ZIP/恢复业务断言经逆映射还原原字节。它们不替代公司固定Codex E2E。

原 **102项／32组／89 mandatory**、12项未定建议、1项optional及REQ095十二条件有界accepted保持。49local source slices＋REQ034 spec-only＋39条尚无local slice不是49条完整验收。侧栏按站点授权及NativeHost会话／设备定义仍INCONCLUSIVE，专业／外部／跨机器、生产、安装矩阵与所有原owner/remaining/closecriteria继续开放。

Source qualification only; not whole-objective completion, pinned-native-Codex readiness, professional design acceptance, production deployment or installer release.
