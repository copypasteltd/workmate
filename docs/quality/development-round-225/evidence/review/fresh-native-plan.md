# Fresh native Windows PostgreSQL 计划（未执行）

实际结果：只读检查达到 5 个 source files 后停止。仅写本报告及配套 JSON；未执行 Bash、tests、typecheck、app、DB、network 或 browser，未读取 fixture.env，未改 prod，未创建/启动/删除任何 cluster 或数据库。用户给出的旧 cluster 堆积、6 分钟 0 case、pg_stat_activity timeout 是输入背景，磁盘 fsync 是待验证假设；SELECT 1 尚无本次实测。

## 最小复用结论

优先复用 [prepare-native-fixture.mjs:745](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L745>) 的原生 initdb/pg_ctl 生命周期与角色初始化设计，再复用 [migration-runner.ts:4](<D:/dev/copypaste/企业agent/workmate/backend/scripts/migration-runner.ts#L4>) 作为应用 schema 初始化入口；现有 [native-test-environment.ts:140](<D:/dev/copypaste/企业agent/workmate/backend/tests/native-test-environment.ts#L140>) 已调用它。不要从历史 DB 克隆模板或手写 schema。

[db-local.ts:8](<D:/dev/copypaste/企业agent/workmate/backend/scripts/db-local.ts#L8>) 明确拒绝 production；它是本地启动器，并非生产初始化脚本。其 [db-local.ts:11](<D:/dev/copypaste/企业agent/workmate/backend/scripts/db-local.ts#L11>) 已有 owned UUID 目录 env 入口，[db-local.ts:63](<D:/dev/copypaste/企业agent/workmate/backend/scripts/db-local.ts#L63>) 使用原生 pg_ctl fast shutdown。[prepare-native-fixture.mjs:752](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L752>) 同时说明 Windows 提权 token 下需要 pg_ctl restricted-token 启动路径；因此目前证据不足以承诺直接运行 db-local 即可替代 206 路径。未另行寻找生产初始化脚本，以遵守 5 文件上限。

## 必需角色与数据库基线

|角色|fresh fixture 中的已有行为|
|---|---|
|cp_owner|initdb 管理身份；现有 bootstrap 校验 SUPERUSER、CREATEDB、CREATEROLE；仅 fresh 专属测试 cluster 使用|
|cp_app|LOGIN、NOSUPERUSER、NOCREATEDB、NOCREATEROLE、NOINHERIT、NOBYPASSRLS|
|cp_control|同 cp_app|
|cp_queue|同 cp_app，另获得对应数据库 CONNECT、CREATE|

角色证据：[prepare-native-fixture.mjs:789](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L789>)、[prepare-native-fixture.mjs:794](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L794>)。基础库是 copypaste，owner 为 cp_owner，cp_queue 获 CONNECT/CREATE（[prepare-native-fixture.mjs:796](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L796>)）。fresh native-child 的可见 bootstrap 不给基础库预建业务 schema。

每个 integration test file 通过 [native-test-environment.ts:116](<D:/dev/copypaste/企业agent/workmate/backend/tests/native-test-environment.ts#L116>) 新建 copypaste_suite_<32hex>，数据目录为 backend 下 .data/test-runs/<32hex>；四个 URL 只替换数据库名，并强制相同 host/port（[native-test-environment.ts:124](<D:/dev/copypaste/企业agent/workmate/backend/tests/native-test-environment.ts#L124>)）。随后由现有 migration runner 建 schema：按现有数字 SQL 文件排序，advisory lock 防同库并发，schema_migrations 保存 version/applied_at/source_sha256，逐 migration 事务执行并核对摘要（[migration-runner.ts:17](<D:/dev/copypaste/企业agent/workmate/backend/scripts/migration-runner.ts#L17>)、[migration-runner.ts:26](<D:/dev/copypaste/企业agent/workmate/backend/scripts/migration-runner.ts#L26>)、[migration-runner.ts:57](<D:/dev/copypaste/企业agent/workmate/backend/scripts/migration-runner.ts#L57>)）。默认完整迁移；测试明确传 throughVersion 时保持原选项，不改 checkpoint。没有证据要求导入历史数据或新增 seed。

## Env 与隔离

四个 fresh 连接变量分别是 OWNER_DATABASE_URL→cp_owner、DATABASE_URL→cp_app、CONTROL_DATABASE_URL→cp_control、QUEUE_DATABASE_URL→cp_queue；同一新保留 loopback 端口，初始 /copypaste。每角色密码与 MASTER_KEY 都重新随机生成，只在内存或受保护临时载体中传递，不复用或读取历史 fixture.env。见 [prepare-native-fixture.mjs:308](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L308>)、[prepare-native-fixture.mjs:311](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L311>)。

保留现有 fixtureEnv 的 NODE_ENV=test、HOST/PGHOST=127.0.0.1、PGPORT、PGSSLMODE=disable、PGCONNECT_TIMEOUT=5、fresh DATA_DIR、COPYPASTE_NATIVE_DATABASE_DIR=.data/native-qa/<newuuid>、COPYPASTE_NATIVE_DATABASE_START_ONLY=true、COPYPASTE_TEST_RECLAMATION_ID，以及原有 temp/cache/home/CODEX 占位隔离和外部 AI/SSO 禁用值。见 [prepare-native-fixture.mjs:292](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L292>)。保持 v2 reclamation 的 manifest/token/owner PID 协议，不凭空编造 token（[native-test-environment.ts:92](<D:/dev/copypaste/企业agent/workmate/backend/tests/native-test-environment.ts#L92>)）。这只是已见 bootstrap 的基线；未逐个枚举 full89 特有 env。

## 后续执行计划（本轮不执行）

1. 冻结相同源码、migrations、Node/tsx/compiler 参数与实际 backend CWD；保留同一现有 PostgreSQL18.4 二进制与 compiler 身份。206 脚本只显示包 pin 18.4.0-beta.17 和 root-local native 路径（[prepare-native-fixture.mjs:39](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L39>)、[prepare-native-fixture.mjs:215](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L215>)）；它不能单独证明当前 server18.4、二进制 hash 或编译器完全相同。
2. 在授权 backend .data/native-qa 下选全新不存在的 UUID，建立 own manifest 和凭据保护。206 native-child 的 PGDATA 是 UUID/pgdata；db-local 则把 UUID 本身当 PGDATA。二者择一并记录真实 -D，不能混用。历史 f7d... 与其他 DB 全部保留。
3. 沿用 206 的 initdb --locale=C --encoding=UTF8、SCRAM、pg_ctl Windows 生命周期与 loopback guards；执行层显式指定 fsync=on、full_page_writes=on、synchronous_commit=on。现有启动 options 可见仅有 host/port/log 设置（[prepare-native-fixture.mjs:759](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L759>)）；不能以“默认通常 on”替代 effective 设置证据。[types.d.ts:34](<D:/dev/copypaste/企业agent/workmate/backend/node_modules/embedded-postgres/dist/types.d.ts#L34>) 暴露 postgresFlags 接口，但已见 db-local constructor 未接收其 env override，不意味着可直接通过任意 env 设置。
4. 使用相同原有限时先独立执行 SELECT 1，记录真实耗时/错误；再核实 effective durability、loopback、server/compiler identity、exact executable/creation-time/PGDATA 所有权。此步是未来计划，无本次运行结果。不要延长任何 case/query/runner/shutdown timeout。
5. 只建立上述 4 roles 与基础库；保持 unmodified isolated helper + runner 逐库迁移。执行层 concurrency=1，保持选定 full89 测试源、断言、用例与限时。**v2 concurrency=1 的可用入口未在本轮核实**：现有 206 调用只传 test path（[prepare-native-fixture.mjs:585](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L585>)）。不能未经核验直接把 --test-concurrency 塞给可能只接受文件路径的 launcher。因文件上限，本报告不提供“已可直接执行”的一条命令。
6. 如实记录实际 case/file 数、fail/timeout/skip；0 case 不能报 pass。结束后只 graceful stop exact fresh-owned cluster、清理已证实 fresh-owned DB/目录；所有权不确定则保留并标记 unknown，绝不批量删除历史 DB。现有 helper 对自己的随机 DB 有精确命名校验（[native-test-environment.ts:29](<D:/dev/copypaste/企业agent/workmate/backend/tests/native-test-environment.ts#L29>)）。

## 本轮证据范围与未决项

恰好读取 5 个 source files：

- [prepare-native-fixture.mjs:18](<D:/dev/copypaste/企业agent/analysis/development-206/prepare-native-fixture.mjs#L18>) — Native UUID bootstrap; binary package pin and exact native paths; clean environment; pg_ctl Windows restricted-token startup; cp_owner superuser plus 3 unprivileged login roles; copypaste DB; fixed v2 launcher invocation.
- [native-test-environment.ts:14](<D:/dev/copypaste/企业agent/workmate/backend/tests/native-test-environment.ts#L14>) — Per integration file fresh copypaste_suite_32hex DB and .data/test-runs/32hex directory; same loopback host and port; cp_queue CONNECT/CREATE; existing migration runner; owned reclamation.
- [db-local.ts:8](<D:/dev/copypaste/企业agent/workmate/backend/scripts/db-local.ts#L8>) — Local-only launcher, production reject; COPYPASTE_NATIVE_DATABASE_DIR accepts .data/native-qa/UUID; NativePostgres owned graceful shutdown; locale C UTF8 and SCRAM. Only visible excerpt through line100 used for conclusions.
- [migration-runner.ts:4](<D:/dev/copypaste/企业agent/workmate/backend/scripts/migration-runner.ts#L4>) — Existing application schema initializer: advisory lock, sorted numeric SQL migrations, source SHA256 ledger, transactional migrations; optional throughVersion kept test-selected.
- [types.d.ts:4](<D:/dev/copypaste/企业agent/workmate/backend/node_modules/embedded-postgres/dist/types.d.ts#L4>) — Installed interface exposes databaseDir, port, user, password, authMethod, persistent, initdbFlags, postgresFlags; declarations do not prove actual runtime/binary version.

声明接口不是运行证明；db-local 结论仅使用输出可见前 100 行。没有读取 fixture.env、迁移 SQL 内容、v2 launcher 源码或独立生产初始化脚本；没有确认 full89 文件清单、migration 最大版本、所有业务 schema 对象、SELECT1、effective GUC、实际 server/compiler/hash。fresh+串行可排除历史 cluster 和并发 IO 的部分因素，但不能据此预报提速或测试通过。
