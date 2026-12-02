# Development 215 — configuration gate unit tests

状态：FINAL，已落盘，未执行。按本轮约束，tests、types、build 及所有运行时验证由 lead 收齐完整批次后统一完成；本子任务未运行命令、测试、DB、app、process、网络、浏览器或虚拟化环境。未增加依赖。

唯一写入：

- [capability-configuration-215.test.ts](../../workmate/backend/tests/capability-configuration-215.test.ts)
- 本说明文件

实现依据：直接读取了实际 16 行 [capability-configuration.ts](../../workmate/backend/src/capability-configuration.ts)，以及 [catalog.ts:770](../../workmate/backend/src/catalog.ts#L770) 的共享 `usable` 调用与附近使用点。helper 的配置参数仅为 `Pick<Config, "DEMO_MODE" | "AI_BASE_URL">`；其他 catalog 可用性条件仍独立存在。本子任务未修改生产代码、其他 QA 或测试文件。已加载 property-based-testing、security-review，并采用有界独立 oracle、缺失输入 fail-closed、只使用合成凭据标记的设计。

## Oracle 与有界声明

lead 提供了 baseline-214 抽取前 `usable` 原表达式；测试中的 `oldCatalogUsable` 保留其 `v?.ready && !v.revoked && v.body.data_mode === expected && v.body.gateway_fingerprint === sha256(raw)` 表达式，并用 `!!` 将结果转换为布尔值。它不调用新 helper、不复用 issue 判断，也不从新 helper 的结果生成期望。

有限域包含 `DEMO_MODE` 两值，`ready`、`revoked`、data-mode 匹配、gateway 匹配各两值，以及四个基址代表：缺失、空串、常规 HTTPS、带端口与 query 的 HTTPS。总计 `2 × 2^4 × 4 = 128` 个输入，完整枚举这组布尔投影；它是 **1 个 node:test case**。这不是随机 PBT，也不证明任意 JS 值、所有 URL、全部配置或全系统行为的完备等价性。两种合法 data mode 和两种 demo 配置都在域内。

旧门直接访问 `v.body`：ready 为真且未 revoked、body 缺失时，旧门可能抛异常；新 helper 使用 `body?.`，返回配置不匹配并 fail closed。该边界单独测试，明确不声称异常语义完全等价。

## 九个有意义的顶层 case

1. 128 点有限布尔投影与独立旧门的布尔结果等价（完整 body）。
2. demo gateway 使用固定 synthetic identity，切换或缺失基址不改变它；实际基址的 hash 不能替代 synthetic identity。
3. configured 模式同 fingerprint 通过，changed/missing fingerprint 拒绝；缺失基址与空串沿用原 `?? ""` 规则。空基址 hash 匹配不代表 catalog 或上游可用。
4. 两种 data mode 接受自身，拒绝相反值与 missing mode。
5. missing record、null、空记录与未 ready 记录 fail closed；ready 且 revoked 返回撤销 issue。
6. legacy missing/null/空 body fail closed；多问题记录锁定 `NOT_VERIFIED → REVOKED → DATA_MODE_CHANGED → GATEWAY_CHANGED` 优先顺序。
7. raw URL hashing：九个固定 URL 两两比对（81 点，仍只计 1 case），涵盖默认端口显式写出、非默认端口、path/尾斜杠、query 值和参数顺序。原字节不同就保持 fingerprint 不同，不引入 URL normalization。
8. 配置、记录与 nested body 全部 freeze；成功与拒绝路径均保持输入的序列化内容不变。
9. 用抛错 getter 约束 helper 不读取 provider key、上游 verification/resolver 或 professional qualification；用合成 userinfo/query 标记验证 fingerprint 为 64 位 hex，helper 的 boolean/issue 输出不包含原 gateway 或该标记。这里不作全系统日志或密码学保密性证明。

## 验证边界与交接

测试只运行纯配置 helper，运行时 import 为现有 `node:test`、`node:assert/strict`、`node:crypto` 与被测 helper；不加载 catalog/app/DB，不建立连接，不访问环境凭据。所有 URL 使用 `.invalid` 以及固定合成字符串。未导入 property-testing 第三方库，没有随机数或外部 fixture。

静态核对了九个顶层 test 定义、128 点计数、独立旧门表达式、两种 data mode、raw-hash 与缺失 body 的声明边界。尚无 test/type/build 运行结果，不标记通过；最终执行结果以 lead 的整批验证为准。
