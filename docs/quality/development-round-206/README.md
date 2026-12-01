# 206 · 开发缺口源码候选与限定验证 / Scoped source validation

2026-12-01按当前企业agent独立分支布局完成整批实现后统一构建/回归。**本轮是源码提交，不是已部署205的生产更新、下载发版或完整产品验收。**

## 已实现与候选版本

|组件|源码版本|本轮|
|---|---|---|
|Backend|0.5.13|公司音频转写付费前必须timestamps:true和冻结已验证分段时间能力；speech/底层text-only兼容|
|Desktop|0.7.19|加密journal内逐调用结果、精确修正单链、未知不重放、controller最终闸门|
|Delivery|0.5.13|独立目录原生plan/execute、隔离源码构建、精确测试、取消/清理/日志上限|
|Web / Admin / Extension|0.5.14 / 0.5.2 / 0.5.7|运行源码未改；本轮重新类型检查、源码构建及现行顶层测试|
|main / docs|206文档|可重建102条/32组当前视图、14条补映射、REQ070纠正及原范围保留|

## 实际通过（不重复叠加复跑数）

六组件类型检查和源码构建均通过，共21个受控步骤（按最终receipt.completed逐项核对，纠正首版22的文字计数），含Windows原生C#助手、NativeHost bundle、前端/扩展资源校验。以下测试是本轮实际运行，不沿用205数量：

|范围|通过|失败|说明|
|---|---:|---:|---|
|Web当前20文件|76|0|状态/输入/设计/营销/费用等当前顶层回归|
|Admin当前8文件|22|0|模型/音频/财务/原生通知边界|
|Desktop当前49文件|356|0|含新增206账本、协议、权限和既有原生程序/Host/DPAPI/卸载验证|
|Extension当前13文件|93|0|原生会话/文件/交付恢复的受控单测|
|Backend选定3文件|20|0|新增audio完整handler准入零效果schema域、现行tool schema与205交付规则|
|Delivery206三文件|32|0|真实临时Git、生命周期取消/超时/清理未知/日志上限/资源缺失|
|Docs206独立单测|32|0|102/32/范围身份/14映射/095接受/070纠正/确定性/receipt约束|
|合计|631|0|仅上述独立范围；重复161/26/32等复跑不再累加|

[最终音频定向汇总](evidence/audio-targeted/summary.json) · [第一阶段集成汇总（历史）](evidence/summary-final.json) · [较早通过范围汇总（历史）](evidence/summary.json) · [原始计划/步骤/日志清单及SHA](evidence/manifest.json) · [最终验证回执](final-verification-audio.json) · [第一阶段验证回执（历史）](final-verification.json)。

## 最终新增音频定向复验：9/9通过（不扩大到旧媒体全套件）

补齐本机FFmpeg/FFprobe后，首轮新增9项为1通过/8失败。独立离线诊断确认测试宿主安全GUARD替换了Node execFile却未保留util.promisify.custom，导致原应返回{stdout,stderr}的调用变成字符串，产品严格解码门因此拒绝。仅修本机测试宿主的checked promisify兼容（禁止模型/虚拟化命令的门仍保持），不改任何产品源码、完成门或断言。

同一Backend提交ab3f59e7的新增9项真实PostgreSQL＋合成媒体整工具集成现为 **9通过、0失败、0取消、0跳过**，数据库/fixture回收confirmed。覆盖错误输入零效果、原任务预算纠正、冻结能力与派发前撤销、独立客户确认、真实原稿/SRT/VTT、缺时间戳不伪造、隔离阻断和speech兼容。

[新增9项实际日志](evidence/audio-targeted/tests.stdout.log) · [精确工具/SRI/SHA和清理汇总](evidence/audio-targeted/summary.json) · [首轮1/8失败原文保留](evidence/audio-targeted-first/manifest.json) · [全部四项工程/文档验证回执](final-verification-audio.json) · [验证后当前视图](verified-audio/current-scope.md)。

本轮不重复累计的限定通过数为 **647＝631＋数据库持久状态7＋新增音频定向9**。旧49项的7/42原始统计和旧33项媒体完整范围没有被重写；新增9通过只取代该九项先前setup/测试宿主失败，不代表旧33项、固定Codex新协议E2E、真实提供方或专业生产矩阵完成。

## 第一阶段集成复验（历史：缺FFmpeg前置，保留原证据）

新独立授权的connect30-v2将本机连接预算设为30秒后，原三文件真实进入执行并完成迁移。原始统计为 **49项：7通过、42失败、0取消、0跳过**；7项属于逐调用持久状态数据库回归。42项音频用例在共用before hook构造合成媒体时因 `spawn ffmpeg ENOENT` 连锁失败，并非42个已证实的业务断言缺陷；不移除用例、不计通过、不声称音频集成验收。实例/测试目录清理passed、PG关闭confirmed。详情见[最终机器汇总](evidence/summary-final.json)及[原日志](evidence/integration/resume-connect30-v2-tests.stdout.log)。

因此本轮实际限定通过数 **638＝上表631＋数据库持久状态7**，另有 **42项setup-blocked失败必须保留**。音频DEV02实现、类型和20项准入/合同回归通过，完整事务/媒体集成仍待带齐受控FFmpeg及固定运行时后复验。旧5秒连接失败和not_started回执只解释历史尝试，不再冒称最后一次状态。

## 历史前置尝试（原始状态保留）

**音频PostgreSQL事务集成未验证。** 已写入的三份选定集成文件（audio-tool-admission-206-v1、既有audio-production、tool-outcome-persistence-205-v2）没有进入断言执行，最终selected_tests=not_started。测试宿主先经历8.3模块后缀、初始化超时、Windows高权限直接启动限制和继承pipe等待；在本轮UUID受限PostgreSQL成功启动后，首次pg.Client连接5秒timeout expired，未到角色bootstrap/测试。不能计为通过/失败/跳过用例，更不能称DEV02完整回归。单位/协议20项通过和静态独立复核只证明各自范围。

原生实例只listen loopback，未连接或改动现有数据库。全部记录的本轮PG/descendants/launcher已确认停止，postmaster.pid absent；PID复用按CreationTime+image区分，保留无关conhost。原result未改，新resume/cleanup证据见[evidence/integration](evidence/integration/)。不提交fixture.env、原生QA数据或秘密。

## 失败与修复（不覆盖历史）

- 首次Git预检期限/临时目录不足和blocked退出等待：修复只读期限、scratch、诊断及生命周期，后续真实Git/取消/清理测试通过。
- 稀疏资源未检出：补取所需runtime public/fonts/audio，拒绝缺资源的假构建成功，不下载历史演示大目录。
- 首次Desktop9项程序测试失败：C# program host前置缺失；构建原host后原样161/161。扩大测试另1项失败为dist/native-host.cjs前置缺失，补既有构建后原样当前356/356。旧测试不修改。
- runner独立复核发现deadline失败清理、取消exit0竞态、无界日志及过宽生成资源豁免：集中修复，新增6项真实惰性子进程回归。初次其中1项Windows EBUSY是新fixture清理顺序，修复精确owned child先停止再rm后32/32；不改变unknown逻辑断言。
- 运行中plan input变更正确拒绝，旧回执保留；最终冻结后所有统计均绑定具体日志/摘要。

## 不扩大承诺

- kernel started/completed为通知后观察，不证明全部OS effect前持久授权；journal atomic rename不宣称断电fsync耐久或同权限密文防回滚。
- 新206真实固定Codex二进制E2E/安装包/OS设备矩阵未执行；源码构建不是安装或下载发布。
- 真实外部媒体/Google/Meta/IdP、专业角色签收、全业务权限/大文件、性能长稳/灾备/支持SLA与WorkBuddy盲评仍开放；没有改服务器网络/生产应用。
- [初始current-scope](current-scope.md)和[第一阶段验证视图](verified-review/current-scope.md)保留各自pending范围；[最终验证视图](verified-audio/current-scope.md)只推进DEV-01/DEV-02/DOC-01/DOC-02工程/文档，全部外部/专业/生产验收保持开放。

English: Round206 passes647 unique scoped checks:631 source/unit checks,7 database persistence checks and9 newly added audio admission integration assertions, plus six-component type/source builds (21 steps). Earlier49-test7/42 setup failures and the first targeted1/8 host-guard failures remain intact. Fixing only the local guard's checked Node promisify compatibility makes the same9 product assertions pass, without changing source or gates. Old33 media tests, live Codex206 E2E, installers/downloads and external/professional/production qualification remain open. All owned databases were stopped and fixture cleanup passed.
