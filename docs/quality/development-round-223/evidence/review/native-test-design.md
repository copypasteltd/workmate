# 223 native test design — authored, not executed

已写入[新增测试](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-repair-recovered-startup-223.test.ts>)，共 **9 个 focused cases**。本次只写新增测试及这两份设计报告；既有 production、migration、fixture 与 208 casefile 没有被本代理修改。**没有执行 tests/types/build/app/DB/API/process/browser/network/virtualization；不存在本轮通过结果。** 完整冻结 batch 由 lead 统一运行。

依据是[implementation contract](<D:/dev/copypaste/企业agent/analysis/development-223/implementation-contract.json>)、[backend review](<D:/dev/copypaste/企业agent/analysis/development-223/recovery-backend-review.md>)、[208 实测结构源码](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-repair-continuation-208.test.ts>)及[startup recovery fixture](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-startup-recovery.test.ts>)。共成功读取 10 个项目文件及 2 个技能资源后停止新源码读取；一次错误 169 文件名查找没有读到内容，随后以有界 glob 定位[SQL169](<D:/dev/copypaste/企业agent/workmate/backend/migrations/169-desktop-repair-sequential-scope.sql>)。详单见[JSON 报告](<D:/dev/copypaste/企业agent/analysis/development-223/native-test-design.json>)。

| Case | 关注边界 | 主要断言 |
| --- | --- | --- |
| P1 | Paid recovered first-turn repair complete lifecycle | same task, sole original hold, task attempt1, startup attempt2, original budget/contract/deadline/credential expiry/startup turn key; 30 known charge at waiting, 60 once at finish, one ledger charge; checkpoint/permit/turn exact key-body replays; A/B credentials denied; C rejected before corrective admission, accepted after admission; source2 metadata frozen, SQL digest equality, recovery target B while current C still scoped true |
| N1 | Wrong step and source binding | checkpoint before original recovered turn admission rejected; old A/random fence and altered contract rejected; no record or provider dispatch |
| N2 | HTTP known-not-performed input boundary | unknown/performed/partial/nonrepairable rejected; caller recovery metadata/hash/new budget rejected by strict schema |
| N3 | Once and exact key/body binding | changed ledger/checkpoint key refused; another startup attempt refused; different correction key/body refused; old B corrective admission refused; different corrective turn key/body refused; another checkpoint refused |
| N4 | Rights revocation at current C | archived project denies continuation replay and repair admission; no provider dispatch or consumed corrective turn; restored original rights admit frozen source B continuation |
| N5 | Deadline and lease authority | cannot extend original startup or repair deadline; expired waiting lease cannot heartbeat or continue; original recorded deadline unchanged |
| N6 | SQL metadata immutable | cannot rewrite source startup attempt/hash/fence; cannot change original budget/grant; cannot alter ready recovery proof; raw mutation transactions rollback without disabling triggers |
| N7 | No-ready proof and helper privilege boundary | existing startup1 with no recovery returns NULL digest; attempt2 forgery via cp_app transaction rejected by SQL133; missing task helpers false; cp_app cannot execute digest/scope helper |
| N8 | cp_app own-row read and writes boundary | same owner repair record readable; foreign tenant record invisible; startup-source boolean false for foreign owner and true for owning actor; private authority update/delete denied |

测试 self-contained 复制原 before/after、auth/native PKCE、隔离 native PostgreSQL 与 buildApp helper；请求只用真实 app.inject 路由，不 stub 业务 guard。成功 source2 必须先 POST startup-recovery 再 POST turn-admission。合成 SSE provider 只在 lead 执行测试时绑定 127.0.0.1，正费用为每次 10+20 tokens 对应 30 micros，waiting 累计 30，finish 累计 60 且只一条 charge。runtime identity 明确是 synthetic pin：不 exec Codex，不 attestate 真实 native binary，不接生产 provider。

P1 同时覆盖 checkpoint/permit/corrective turn 的 exact key+body ACK replay、原 task/hold/budget/contract/startup deadline/credential expiry/startup turn key 不变，task attempt=1、startup attempt=2。repair 后 current fence=C，recovery target 仍为 B；直接查询 SQL helper 并随后真实 HTTP admission/inference，要求以 frozen repair.source_fencing_token=B 持续接受 scope，不允许把 current C 误当 recovery target。公有 metadata 的 source_startup_attempt=2 与 lowerhex recovery hash 在 waiting、heartbeat、preparing、admitted 各阶段冻结，并与 SQL digest 一致。

lead 提供的 SQL170 函数签名为 desktop_repair_startup_source_223(uuid)、desktop_repair_scope_223(uuid)、desktop_repair_recovery_digest_223(uuid,uuid)。最后权限契约是 source boolean 对 scoped cp_app 与 control 开放，scope/digest 仍只 control 可执行；测试对应 cp_app 正常 owner true、错误 owner false，以及 scope/digest 执行拒绝。没有重新读取 SQL170。source2 无 ready recovery 不能通过 honest HTTP 构造，旧 SQL133 trigger 也拒绝伪造 startup_attempt=2；N7 用真实 startup1 无 recovery 的 NULL digest、缺失 task false 及 cp_app rollback mutation 拒绝覆盖该边界，没有停用 trigger 或持久伪造授权状态。

已加载 security-review 与 property-based-testing，并读取生成策略说明。选用状态不变量、幂等性和有界恶意输入表，经真实 HTTP/SQL 接口约束结果；没有新增 PBT 库，没有把有限样例称为随机域穷举，也没有跑生成器或技能审计命令。

仍未证明：raw AI request 存储的 attempt 字段没有读取，因此未猜列名。已读取 request.attempt=t.attempt 的 scope 检查，新增测试在 recovered2 付费 HTTP inference 前后要求 tasks.attempt=1；raw DB 字段 coverage 仍 unknown。实际超时 startup deadline 未通过 time travel 伪造，覆盖的是原期限不可延长与 waiting lease 过期。真实 Codex pin 接受、真实用户 correction UI 与完整 native 验收均在本产物范围外。所有运行结果待 lead 冻结 batch 后验证，不能降低断言换取 pass。
