# Legacy posting fixture 精确兼容复核

结论：支持仅修复旧 v1 fixture 的历史 charge 构造块，使其与 v2 的同账户真实资金来源构造等值。本次未实施补丁，旧 v1 套件及其 fixture 均保持原始字节；不能把 v2 通过当成旧套件已经修复。此结论只覆盖 fixture compatibility，不构成生产财务正确性或全账本验收。

执行边界：使用 security-review；完整读取四个实际源文件，仅 grep 两个迁移文件的相关约束。未运行测试、DB、应用或网络，未操作父级正在运行的 bash305...；未改 prod/tests/QA 或触发器。父级提供的“v1 before fixture 23514、v2 全过”为输入事实，本次未重新运行。

## 精确失败原因

[admin-posting-period-fixture-172-v1.ts:22](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-posting-period-fixture-172-v1.ts#L22>) 直接以 control.query 新插入 charge，缺少同事务 settlement source，且没有扣真实 funding_lot / wallet。[admin-posting-period-172-v1.test.ts:20](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-posting-period-172-v1.test.ts#L20>) 才是 before 中调用 fixture 的位置；测试文件第 22 行是 after hook，应与 fixture 第 22 行区分。

[041-billing-settlement-sources.sql:55](<D:/dev/copypaste/企业agent/workmate/backend/migrations/041-billing-settlement-sources.sql#L55>) 定义 balance_settlement_sources：以 -ledger.amount_micros 为 confirmed charge，以同 tenant/charge 的 source 正金额总和为 allocated；不相等抛 23514，精确文本为 “Settlement sources must equal the confirmed charge”。精确 constraint trigger 名为 ledger_settlement_balanced（第 66 行）及 settlement_sources_balanced（第 67 行），均 DEFERRABLE INITIALLY DEFERRED。v1 独立 charge INSERT 到事务提交时 allocated=0，与 200001 / 300002 不等，足以解释 fixture 初始化失败。历史 created_at 和 simulated 模式不豁免本次新 INSERT。

[129-dedicated-cloud-runtime.sql:285](<D:/dev/copypaste/企业agent/workmate/backend/migrations/129-dedicated-cloud-runtime.sql#L285>) 替换同名 balance_settlement_sources，区分 runtime source；该普通 task fixture 的 billing_settlement_sources 分支仍要求相同等式（第 293、295 行）。未扩大到 runtime 或迁移全审。

## 九个测试及业务断言保全

两个实际 test 文件各 117 行、9 个 test、83 个 assert 调用点。逐行比较仅第 12 行 fixture import 版本不同；只归一化该 import 后全文完全相等。所有 business assertions、测试标题、权限/时间/金额/快照/CSV/精度检查均相同。

| v1/v2共同起始行 | 保留的业务契约 |
|---|---|
| 34 | 实际入账/退款与当前负债分离 |
| 43 | 香港午夜分日；汇总/详情/CSV一致 |
| 58 | 纯退款负净额与期间外原charge追溯 |
| 67 | 半开边界、分组上下文及无关条目隔离 |
| 77 | 旧请求省略time_basis的精确重放契约 |
| 88 | 后续canonical退款不改变旧快照 |
| 93 | 项目scope、deny及完整导出权限 |
| 102 | 独立身份、当前MFA、用户访问与session归属 |
| 110 | 大整数精度及lifetime units不重复 |

## 最小补丁边界（仅建议，未应用）

只将 [admin-posting-period-fixture-172-v1.ts:22](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-posting-period-fixture-172-v1.ts#L22>) 原第 22–24 行的 charge 构造替为 [admin-posting-period-fixture-172-v2.ts:22](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-posting-period-fixture-172-v2.ts#L22>) 第 22–34 行等值构造；保留原 v1 loop、charges.push、函数接口、全部前置事实及退款块。每笔在同一 db.tx 中：按同 tenantWallet 锁可用实际 lot → lot.remaining 扣相同金额 → wallet.balance 扣、spent 加并推进 version → 插入负 charge → 插入正金额相等且绑定该 charge/lot/kind/tenant/account/task 的 billing_settlement_sources → 返回 entry。不能仅补 source 行而不扣资金，不能凭空造资金，也不能将两步拆到独立事务。

v2 在无足额 lot 时显式失败；本次未读额外 helper，不认证初始资金数量，也未审 db.tx 实现。现有 v2 通过仅为父级运行证据。此限制不改变“旧 v1 裸 INSERT 缺同事务 source”的精确诊断。

禁止删除、skip、替换旧测试，禁止将旧 import 改为 v2 以制造绿色；禁止改断言、金额、触发器或 constraints。原 test import 应继续指向 v1 fixture，未来补丁应发生在 v1 fixture 自身。

## 历史事实一致性

两版除该 charge 构造块外全文一致。task.charged_micros 仍是 500003，两笔 ledger 仍为 -200001/-300002，其正值和 500003；并非两笔金额彼此相等，而是两版本的对应金额相等。charge 分别位于同一香港午夜 -1s/+1s，退款为午夜 +61s 的 100001，仍引用 charges[0] 对应的 consume journal（原 charge 200001）。

因此九测试中的历史 summary 500003 / 100001 / 400002、前日 200001/0/200001、次日 300002/100001/200001、纯退款 -100001 及原 charge 时间/ID 追溯均保持原契约。跨 HK 日、半开区间、创建时间及退款插入路径未改变。

## 原始 SHA-256（原始文件字节）

| 文件 | SHA-256 |
|---|---|
| [admin-posting-period-172-v1.test.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-posting-period-172-v1.test.ts>) | b2cafd3cadad80e022b1a3fe4e81ec64008c8c1b2acd55279c078df469090004 |
| [admin-posting-period-172-v2.test.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-posting-period-172-v2.test.ts>) | 27ea4192f9d30dfd6336bc3babbb0ab715dfc928ef73c86ff13445741a9d0f10 |
| [admin-posting-period-fixture-172-v1.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-posting-period-fixture-172-v1.ts>) | a633f27bafd6a2d1c253021809db51c36fc759f2f6a92d6f36ace2668e04b9f7 |
| [admin-posting-period-fixture-172-v2.ts](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-posting-period-fixture-172-v2.ts>) | 7abbc250584f4a7e5bf54e44a554270980b8f03d742a362b12196a5e632115ac |

SHA 由 sha256sum 只读取得；双报告写入后复核四个原始 SHA 完全不变。未生成或应用 fixture/test patch。fixture diff 的 git diff --no-index 返回 1 表示存在预期文本差异，未产生修改。报告 JSON 与本 Markdown 为唯一写入产物。
