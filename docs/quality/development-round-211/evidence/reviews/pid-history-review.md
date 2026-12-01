# R211 历史 PID admission 独立复核

## 结论
**限定通过：最终历史 admission helper/caller 无 open finding。** 已加载 security-review / audit-context-building；只读检查，只写本报告及 [JSON证据与selftest_cases](<analysis/development-211/pid-history-review.json>)。本结论不是 DB/产品全测通过，也不是 kill/rm 权限。

## 原 gate 与固定历史事实
- 已读 [V3 requireGone:156–165](<analysis/development-211/qa-host/prepare-native-fixture-211-v3.mjs#L156-L165>)、[原历史 gates:580–615](<analysis/development-211/qa-host/prepare-native-fixture-211-v3.mjs#L580-L615>)；L592 的 currentgone-only 把数字 PID 当永久身份，造成历史准入错误。不能为通过 gate signal 无关 conhost。
- [历史 recovery:1–104](<analysis/development-211/qa-host/recovery-r211-v1-readback.json#L1-L104>) 实读，实际 SHA-256 `12ef5e74f378bc789c0bc9f3df2478233d309822382c0b5747b7fdda752dd520` 与原 pin 相符；at=2026-12-01T19:11:48.194Z，旧 PID126908/126924/126740/127348/136824 均 gone，fixture recovery passed，workers_exited/actual_filesystem_checked 严格 true。
- [V3失败读回:1–33](<analysis/development-211/qa-host/preflight-failure-r211-v3-readback.json#L1-L33>) 记 PID126740 current created=134406304116159727、conhost.exe；这是已存证样本，不声称实时宿主状态。该次在 attempt 创建/DB启动前退出。

## FILETIME 精确数学
公式 `BigInt(Date.parse(strictUtcIso))*10000n+116444736000000000n` 得历史毫秒 floor H=134406259081940000。ISO 无亚毫秒信息，采用 upper=H+9999=134406259081949999；拒 current<=upper，H+10000 首个下一毫秒才可接受。实值 current 比 H 晚45034219727 ticks，即4503.4219727秒；BigInt 全程不经 Number(FILETIME) 丢精度。

## 最终实读与修复闭合
- [最终 helper:1–21](<analysis/development-211/qa-host/historical-pid-admission-v4.mjs#L1-L21>) SHA-256 `e67c0dda806f1ad9a2e540eef5ec281b55d9a251176d9ade51a7c91da100ef60`。
- [实际 caller:167–186](<analysis/development-211/qa-host/prepare-native-fixture-211-v4.mjs#L167-L186>) 先验证固定 [proof manifest](<analysis/development-211/qa-host/historical-pid-proofs-v4.json>) SHA `4b894eba86f307215afe3abfdecbcd3d2a81f632e548ee025746da8bcf0f6680`，逐份重新读历史字节校验hash、strictISO/time、strict cleanup boolean，随后 fresh inspect，校验行数及 PID 对位。11个 manifest 条目的实际结构已只读对照。
- **保留实际反例记录**：初版 at=0001-01-01T00:00:00.000Z 产生负 FILETIME -504911232000000000，synthetic valid proof 曾返回 reused_not_owned；当即发 lead+QA。最终要求正uint64并回放拒绝。此是 helper 输入域问题，真实 pin 固定2026历史不受影响，未证明攻击者能改hash。
- 同毫秒 H+1/H+9999 均已拒，H+10000 可接受；原 created 数值 BigInt 相等（含leadingzero）拒。严格 boolean 不接受字符串、数字、null。

## 两个分支与原身份可证性
1. **fresh currentgone**：known safe owner PID + fresh current.pid相等/state严格gone + caller_history_validated===true（caller先验历史固定hash/time/cleanup未减）。这是当前不存在事实，不需要捏造最早 initdb 的 same-PID 旧 gone 行。action=none。此前“gone也必须samePID历史行”意见按 lead 最终契约收敛，不能据此永久阻塞。
2. **currentrunning**：必须 samePID authenticated historicalgone（恰好一行）+ cleanup严格真 + created正uint64、<=now、>H+9999 + image非空；original.created若有须有效、<=历史floor且与current数值不同。不需旧worker完整created：固定过去该PID已gone而现进程在之后创建，即足以证明原identity退出；绝不把新PID占用者认作owned。缺旧行/unknown/invalid/反序/未来/仍同identity一律拒。返回 reused_not_owned/action=none。

## 纯 JSON 实际执行
独立把最终 helper 作为纯data模块载入：回放 QA [v3 selftest记录](<analysis/development-211/qa-host/historical-pid-admission-v4-selftest-v3.json>) 21例，并补28例严格boolean域及1例实际固定126740历史组合，**50/50 对预期通过**。完整输入、expected、actual、action见 [JSON selftest_cases](<analysis/development-211/pid-history-review.json>)。未执行会写额外报告的 QA test入口；未启动 DB/API/服务或访问网络，未调用宿主进程检查/kill/rm/虚拟化。

## 当前 PG 权限未减与非声明
[当前 requireGone:157–166](<analysis/development-211/qa-host/prepare-native-fixture-211-v4.mjs#L157-L166>) 与 V3 对应函数逐字相同；[current adopt:713–728](<analysis/development-211/qa-host/prepare-native-fixture-211-v4.mjs#L713-L728>) 仍需新鲜 canonical PGDATA stamp/port/startwindow 和 launcher/owner creation；[current stop:775–782](<analysis/development-211/qa-host/prepare-native-fixture-211-v4.mjs#L775-L782>) 仍核 exact current owner.created、完整 unchanged stamp、PID/port/PGDATA，再走原 pg_ctl stop；未改为历史 helper 授权。

只通过历史 admission 改动：不宣称任意killpermission，不宣称原 reclaimer PID-only 已修，不认证当前unrelated process，不替代最终 frozen/native DB 复验。
