# 220 · 联系字段安全投影与用户列表列选择

**限定代码修复已验证；总目标与完整原验收仍开放。** Backend **0.5.23**、Admin **0.5.5**，schema **169**。

## 实际修复

1. 仅有 users.read、没有逐行 contact.read 的管理员不能再从系统默认 email-local 姓名＋保留域名的掩码恢复完整邮箱。目录列表、详情、搜索、用户导出和账户控制共用安全姓名投影，SQL过滤发生于LIMIT之前；审批预览只清洗对外副本，内部原冻结快照和乐观比对不改。
2. 空名、大小写等价的邮箱前缀、含邮箱的姓名在无联系权限时用基于 user ID 的稳定别名。安全公开昵称和有权限原值保留。历史数据无法识别默认与自选同值来源，后者也保守投影；不是声称姓名来源已被识别。存储姓名、认证历史、字段权限、显式deny和财务事实均未改。
3. 用户主表提供原生details/label/checkbox可见列选择和恢复默认；名称列保持，表头/数据消费同一列集。选择不扩字段、不改export/API、分页或行选择。没有把跨会话保存、拖拽或列宽自造为额外must。

[开发说明](<../../development/220-contact-projection-columns.md>) · [原剩余范围](<remaining-work.json>) · [精确原证据](<evidence/manifest.json>) · [验证汇总](<evidence/summary.json>)

## 整批验证

| 门 | 真实结果 |
| --- | --- |
| 完整Backend／Admin类型 | exit0 |
| Admin全部11文件 | **40／40**，含6列选择回归；256有限输入只计1case |
| 原生PostgreSQL／注册HTTP目录、导出、账户、隐私完整4文件 | **52／52**，精确标题multiset、0skip/cancel/todo |
| 六端类型与源码构建 | **20／20步骤**，非安装包、生产部署或客户专业验收 |
| 原生清理 | fsync/full_page_writes/synchronous_commit全on；正常pg_ctl停机；4份夹具实际回收；1117源码哈希before/after一致；三个精确原进程gone，所有后续action:none |

总计 **92个不同测试标题**通过，旧轮次重复运行、静态审查、输入枚举数量、截图和构建步骤不加作新测试。[原生回执](<evidence/native/final-native-evidence.json>) · [精确用例](<evidence/scope/expected-native-cases.json>) · [20步骤原构建](<evidence/build/receipt.json>)。

## 原失败与断言保全

首次类型TS7053动作索引收窄错误已修正。首次原生批次 **48通过／4失败**并正常停止/回收：旧文档相对路径不适用独立clone；两旧普通审批测试使用builtin最高管理员而现行160允许其直执行；新raw-source负控错误假设改姓名不升version。没有改产品审批政策或禁触发器。

修正仅为准确文档路径、同业务权限但非builtin的普通审批actor、以及合法非版本/非公开投影的registration_source事实变化。新负控还要求fresh sample深相等、version不变后依旧PREVIEW_STALE。旧账户12个测试标题和全部assert经白名单逆向恢复原字节。

[首轮原结果](<evidence/failed-native-v1/result.json>) · [独立夹具复核](<evidence/review/fixture-correction-review.md>) · [逆向保全](<evidence/scope/account-test-preservation.json>) · [原测试字节](<evidence/scope/admin-accounts-before-fixture.ts>)。

## 实际页面交互，合成数据与视觉限制明确

![实际用户表，已选用户保持且显示5列；合成数据，夹具未映射Logo](<evidence/visual/screenshots/users-en-five-columns-fixture-no-logo.png>)

[默认8列实图](<evidence/visual/screenshots/users-en-default-fixture-no-logo.png>) · [截图与资源关闭来源](<evidence/visual/provenance.json>)。真实完整Admin组件经过选择用户→隐藏3列→5列表头/数据→选择仍1→恢复8列的实际操作；没有像素编辑。初始fixture没有映射brand-mark，故原图含broken Logo；最终仅修分析server映射，但浏览器断连未取得补拍。不能将此图当完整品牌/繁中/OS/读屏/缩放或生产认证验收。所有本次owned窗口、tab、loopback服务和前台daemon均已关闭，保留用户原页。

## 原身份与覆盖不缩水

原 **102项／32组／89 mandatory／12未定建议061–072／optional059**不变，REQ095原十二条件有界accepted继续保留。本批汇总最后12个bounded报告，原89mandatory现在均有至少一个local source slice，**不是89条完成或完整通过**。原owner、remaining、closecriteria与未读cut-edges仍在原authority和各报告中，0条完整验收被本轮自动关闭。

[89身份索引](<evidence/scope/supplemental-index.json>) · [十一条原始权威整行](<evidence/scope/final-original-scope-readback.json>) · [REQ034原权威](<evidence/scope/REQ034-authority-binding.json>)。REQ034实际题为“外部写入幂等”，不是猜测的只读工作区；所查publication worker单次dispatch/unknown不重放链为partial。原专业、客户、生产、安装、全OS和其他未读连接器仍unknown。

公司固定Codex SHA不匹配、特殊修正父链/恢复2、强TOCTOU/任意断电/旧peer、真实企业IdP、至少12专业角色客户签收、三笔供应商历史unknown和NFR／灾备／长期SLA继续开放。没有更改服务器网络、调用真实模型/付款或调度Docker／WSL。

Source qualification only. Not full-objective completion, all-path security assurance, pinned-Codex E2E, professional/customer acceptance or production/installer release.
