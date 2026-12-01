# Desktop 207 · 独立只读 Native final review（qualified）

## 结论

**预修复 verdict：REQUEST CHANGES；1 个 source-confirmed P2 blocker。** 已立即报 lead；lead 已确认将由作者最小修复 strict-string 校验并补 malformed-state 回归。**本报告保留 pre-fix 发现，pending lead 对修后版本复验关闭；不表示修后仍存在，也不冒称本人复验。**

approval root / execution child、cached receipt 的 exact binding、Codex key、root 撤权、旧 root=root、UI allowlist/scope/no-retry 在限定源码检查内无其他具体 blocker。不是全局安全或完整运行证明。

- 已加载 security-review；审查指定工作树源码及回归源码，并 read_image 两张既存 UI 证据。
- **未改源码、未运行任何测试/服务/API/虚拟化/提交。46 tests passed 仅 lead 转述，绝非本人独立执行证据。**
- 不扩大原任务 continuation、任意断电恢复或上层剩余工作。
- 仅独占写本报告与 [JSON](<D:/dev/copypaste/企业agent/analysis/development-207/native-final-review.json>)；实际目录为 development-207（带横杠）。

## N207-FINAL-UI-01 · Non-scalar enum coercion 造成失真摘要

**等级 P2；source-confirmed / runtime-unexecuted；pre-fix finding / pending lead revalidation。**

[native-outcome-view.ts:38-42](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-outcome-view.ts#L38-L42>) 使用 `includes(String(v.state))` 校验 envelope enum；[native-outcome-view.ts:63-64](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-outcome-view.ts#L63-L64>) 在无 rows/coverage/storageFault 时直接断言原始 v.state 返回。

可由 JSON 表达的坏 metadata（纸面追踪，未执行）：
```json
{"protocol":1,"state":["completed"],"pending":[],"coverage":[],"storageFault":false}
```

String(["completed"]) 为 "completed"，故接纳为 ready；state 实际仍为数组，invalidCount=0。[native-outcome-panel.tsx:24-25](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-outcome-panel.tsx#L24-L25>) 对数组既不匹配 unknown 也不匹配 failed，落入“目前無未解項 / No pending items reported”。无 metadata-invalid 提示，违反 bad metadata 归 unknown 的验收要求。**不声称因此能使 native ledger 完成、越权或自动 replay；这是只读摘要信任缺口。**

同类窄范围旁证：[native-outcome-view.ts:48-56](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-outcome-view.ts#L48-L56>) 的 kind 用 String(r.kind)；`kind:["browser"]` 可不标 invalid，随后投影成 null 却保留 failed，而非整行 unknown。

最小建议：state/kind 均先 typeof===string 再精确 enum/Set 比较，禁止 String coercion；补 state 数组/对象/非标量与 kind 数组，要求 envelope invalid 或 row invalid+unknown。[native-outcome-view-207-v1.test.ts:17-29](<D:/dev/copypaste/企业agent/workmate/desktop/tests/native-outcome-view-207-v1.test.ts#L17-L29>) 原有 hostile/missing metadata 测试未覆盖此非标量路径。Lead 已认领最小修复与复验，本人未查看修后版本。

## 限定检查矩阵

| 要求 | 静态结果与关键证据 |
|---|---|
| approval root 与 execution child 拆分 | 通过。[program-session-adapter.ts:7-20](<D:/dev/copypaste/企业agent/workmate/desktop/src/program-session-adapter.ts#L7-L20>) 固化 owner 副本并分别绑定 approvalSessionId 与 child sessionId，独立比较 actor/epoch/tenant/project/workspace；[main.ts:245-247](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L245-L247>) 使用同一 adapter。 |
| child/task 来自可信入口 | 通过。[local-programs.ts:152-158](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L152-L158>) UUID 检查，child!=root 必须 trusted verifier，工具参数不能选择身份；[program-child-binding-207-v1.test.ts:155-168](<D:/dev/copypaste/企业agent/workmate/desktop/tests/program-child-binding-207-v1.test.ts#L155-L168>) 回归源码覆盖 owner/payload substitution。 |
| cached receipt exact task/session/root/grant 重验 | 通过限定静态检查。[local-programs.ts:165-187](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L165-L187>) 内存命中前后 authorize/root grant/parent/program/bound owner；[local-programs.ts:195-221](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L195-L221>) status/durable run 校验 task/execution-session/approval-root/owner+grant/digest，await 后 check。 |
| key 保持 Codex expected | 通过。[local-programs.ts:213-220](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L213-L220>) 仍是 hash(JSON.stringify([actorId,epoch,taskId,callId]))，与 [local-codex.ts:547-553](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L547-L553>) 完全相符；没有放松 reducer。 |
| 撤权影响所有 child | 通过限定静态检查。[local-programs.ts:315-319](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L315-L319>) root withdrawal fence 与 root/child active selector；[local-programs.ts:132-140](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L132-L140>) program revoke abort 所有该 program active；已有 cached calls 仍执行 check。[program-child-binding-207-v1.test.ts:135-152](<D:/dev/copypaste/企业agent/workmate/desktop/tests/program-child-binding-207-v1.test.ts#L135-L152>) / [program-child-binding-207-v1.test.ts:187-195](<D:/dev/copypaste/企业agent/workmate/desktop/tests/program-child-binding-207-v1.test.ts#L187-L195>) 覆盖相关回归源码。 |
| 旧 root=root 兼容 | 通过。[local-programs.ts:154-158](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L154-L158>) legacy 映射双 root；缺失 approvalSessionId 的旧 receipt 仅回退自身 sessionId，不能伪变 child；[program-child-binding-207-v1.test.ts:122-132](<D:/dev/copypaste/企业agent/workmate/desktop/tests/program-child-binding-207-v1.test.ts#L122-L132>) 静态覆盖旧 receipt 无重放。 |
| helper/panel 不输出 args/path/funds | 通过限定投影检查。[native-outcome-view.ts:11-23](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-outcome-view.ts#L11-L23>) 窄 identity/ref/tool/code 格式；[native-outcome-view.ts:53-60](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-outcome-view.ts#L53-L60>) 仅复制 allowlisted metadata，panel 不渲染 raw JSON/args/path/output/billing，也无执行 bridge。 |
| owner/session 变更不闪旧 pending | 通过限定静态检查。[local-agent.tsx:109-142](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/local-agent.tsx#L109-L142>) 将 loaded metadata 绑定 navigation identity；[work-navigation.tsx:9-11](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/work-navigation.tsx#L9-L11>) identity 含 user/epoch/tenant/project；[native-outcome-view.ts:30-33](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-outcome-view.ts#L30-L33>) render-time gate，panel 双 key 同步清状态。无新浏览器/E2E执行。 |
| 不提供 retry / clear | 通过。[native-outcome-panel.tsx:17-23](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-outcome-panel.tsx#L17-L23>) / [native-outcome-panel.tsx:39-46](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-outcome-panel.tsx#L39-L46>) 只有明确 copy-ref/分页按钮；文案不承诺 original-task continuation。 |
| badmetadata 不 drop/false completion | **pre-fix blocker**（见上）。行/重复保留、最多10项分页、oversized 明确 invalid 设计无另外具体问题；非标量 state/kind 仍需 strict type 修复。 |

## 既存视觉证据（本次仅 read_image）

- [375px 暗色 fault](<D:/dev/copypaste/企业agent/analysis/development-207/ui-evidence/outcomes-mobile-dark-fault.png>)：已看；storage fault/coverage/折叠 pending 可读，截图无明显横向溢出。
- [桌面展开](<D:/dev/copypaste/企业agent/analysis/development-207/ui-evidence/outcomes-wide-expanded.png>)：已看；精确 ref、task/turn、failed 与 unknown 分离，只读建议未虚构 continuation。
- [既存交互记录](<D:/dev/copypaste/企业agent/analysis/development-207/ui-evidence/interaction-checks.json#L14-L37>) 自限于 synthetic/static fixture，page2 heading 未手动证明。不能升级为本人执行或真实客户/Electron E2E。

## 关闭条件

Lead 对最小 strict-string patch 与精确 malformed enum 回归取得其授权执行证据后，才能关闭 N207-FINAL-UI-01。其余矩阵为本次 pre-fix 工作树静态 qualified-pass，不是无漏洞证明或全目标 closed。
