# R212 recovery gate：独立 source-only 复核

- **结论：limited source-only / no open in-scope gate blocker；截至 2026-12-01T22:51:14.127Z 最后实读。** 已消除旧 fixture revision 待核条件；不是 API/test/build passed，不是启库授权。
- 只写本 Markdown 与配套 JSON；未改 QA host、products 或 tests；未运行 pg_ctl、DB/API、process inspect、tests、服务、浏览器或任何虚拟化。唯一命令为只读 source diff（exit 1 表示存在差异）。
- 有界覆盖：新 gate 17 行、proof/generator、V1/V2 最小 diff、adopt/current stop block、pure fixtures。未把 822 行历史宿主重新完整审计，也未审四个编排脚本全链。作者并发落盘期间最初未落的 fixture 没被判为 absent；已完成最终实读。

## 已落实的门

1. **只消费有效 v2 proof。** [v2 readback:20–33](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/recovery-readback-r212-v2.json#L20-L33>) 记录 short pg_ctl、exit3、no server running、stderr 空；[generator:7–10](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/recover-readonly-r212-v2.mjs#L7-L10>) 对 short/long exe 做 realpath 与 SHA 一致校验，并前后同 5 PID gone + 原 stamp SHA 保留。原 v1 的 Unicode invalid-binary 警告记录保留但不作为放行 proof。固定 proof SHA：
   `da18b816f6b462ee1e49ad67c425adeaa0c064587a76305c9f7de564d994d09e`。
2. **旧 stamp + 精确 cluster/data/port + 当前身份。** [gate:2–14](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/r212-v1-interrupted-recovery-gate.mjs#L2-L14>) 固定 proof、interruption、preserved-file 与 manifest hashes，保留旧 shutdown/cleanup unknown；[host:190–196](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/prepare-native-fixture-212-v2.mjs#L190-L196>) 绑定 canonical PGDATA、49889、原 stale SHA 和每次当前 5 PID 样本。cluster 为 `0b9429e4-c9a6-4503-b4fd-f312636aced5`。旧 stamp SHA：`45323639a3bab4afdca4d336a4c5b7c2f6d11be70ed1c0ea987e42c7cb44a42d`。新 admission 的 reused_not_owned 只有 action:none，不扩成 kill 所有权。
3. **PG 自行恢复，不 unlink。** [db-local:29–30](<D:/dev/copypaste/企业agent/workmate/backend/scripts/db-local.ts#L29-L30>) 明确 stale dead PID 走 PostgreSQL native recovery、不开 unlink。[host adopt/start:728–751](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/prepare-native-fixture-212-v2.mjs#L728-L751>) 原样交 PGDATA 给 native start；采纳时要求新 stamp SHA 不同、ready、port/loopback/canonical data 正确、stamp 在 start 时间窗内，且 current CreationTime >= launcher、> old postgres。这里只验证 source 门，未证明 WAL runtime recovery 已发生。
4. **新 stop 保持 exact authority。** 对比 [V1 stop:780–793](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/prepare-native-fixture-212-v1.mjs#L780-L793>) 与 [V2 stop:790–808](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/prepare-native-fixture-212-v2.mjs#L790-L808>)：live image/parent/CreationTime、exact unchanged stamp、PID、port、canonical PGDATA、short alias 均重验；stop 85s 和 tree_traversal:false 未扩大。历史 admission/recovery 无 action，不会加入 stop 的 known 所有者集合。

## 发现并已 source 修复的真实缺口 R212-RG-1

初读 adopt 把 identity 直接赋给 pgOwner 后才检查 CreationTime；若后两条 assert 失败，finally 因 pgOwner 已非空跳过再次 adopt，仍可进入 stop。已即时向 lead/作者报告。最终 [adopt:729–739](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/prepare-native-fixture-212-v2.mjs#L729-L739>) 改为 candidateStamp/candidate 临时变量，全部门通过后才发布 pgStamp/pgOwner；[fresh candidate gate:17](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/r212-v1-interrupted-recovery-gate.mjs#L17>) 做明确 creation 校验。此缺口本次最终 source 已关闭，未运行危险复现。

## Pure fixtures 与覆盖边界

- 最终 [fixture v2:1–5](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/r212-v1-interrupted-recovery-gate.selftest-v2.mjs#L1-L5>) 是 JSON-only 判断，加上 4 个拒绝不得发布 owner 的 case（same-old creation、before-launcher、missing creation、non-running）及 1 个合法新 owner case。
- 已落 [fixture result v2:1–8](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/r212-v1-interrupted-recovery-gate-selftest-v2.json#L1-L8>) 记 **23/23**，gate SHA 与本次最终计算一致：`1abb376a3dbddcd3e5e6d0683a2e1c5005960c4fa8daa67c81fb095bffce5988`；[host:275](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/prepare-native-fixture-212-v2.mjs#L275>) source catalog 已绑定 v2 fixture/source。**这是读取作者实际结果，不是本 reviewer 跑测试，也不是 API 23 通过。** 旧18/18记录仍是旧 revision，未冒充最终 helper 覆盖。
- 最后追加核验 [READY readback:26–94](<D:/dev/copypaste/企业agent/analysis/development-212/qa-host/preparation-r212-v2-readback.json#L26-L94>)，SHA bd1fb7c41b8032be4e3b799fa49cfbaa922f2d61dd4eaa3630cce81b9cb9fc1e：作者记录 7 个 node-check exit0、23 pure JSON；本 reviewer 仅实读并重算 host/gate/fixture output hashes，均与 READY 匹配。adopt 735–745 再读确认全检查后才发布 owner。已无 stale fixture output 条件。
- 所有晚于本次 source identities 的改动须再读最小 delta。需要 lead 冻结新 catalog/Type0/selection/wrappers 后另行决定执行；只读 recovery proof 与本 review 均不授 start。
- V1 job exit/all16/DB shutdown/fixture cleanup 继续 unknown；没有 old cleanstop0 的替代证据。本次不等也不宣称 source-pending 42-test/build/API pass。未来每文件 fresh DB/reclamation 属 owned runner 与实际执行证据，本次窄范围不证明、也不认可复用旧 suite DB。

配套 [JSON report](<D:/dev/copypaste/企业agent/analysis/development-212/recovery-gate-review.json>) 给出 reviewed hashes、scope、已关闭 finding、后续条件。
