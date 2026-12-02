# 223 recovery client 静态设计审查

结论：**可以最小支持，但目前不支持该合法序列；不能只把 startup_attempt 1 改成 1/2 即称完成。** 范围限普通 standalone 原 task 的原首 turn，在一次确证启动恢复 1→2 后，该 turn 完成且仅留下 exact failed/not_performed/repairable/nonpartial 调用，客户明确请求一次原 task correction。启动恢复与修复续行必须保持独立，不能重新创建 task、续预算、续 deadline、升级 grant 或把 unknown 当作未执行。

本次只读设计，未修改产品、tests、QA、中央文档；未执行 tests/build/DB/API/process/browser/network/virtualization。达到 7 个实际来源文件上限即停止读取并写本报告。未验证运行行为，未重验提交/工作区 clean。220 发布及 backend 028445eb/admin a350138c/main-docs b562f37b、八 clone clean、223 尚无产品修改，均为委派者提供的基线，不冒充本次核验。

## 权威要求与已读调用链

[206-development-gap-closure.md:17](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/206-development-gap-closure.md#L17>) DEV-01 要求逐调用持久 outcome；新 turn、等待、重启/日志清理不丢义务，独立成功不清别项，unknown 不重做，费用及部分文件保留。本审查不是整条 DEV-01 完整验收。

1. [local-agent.ts:1690](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1690>) 建立 startup coordinator；repair 分支单独建立 LocalRepairTurnCoordinator，1702 根据 repairing 选择 admission。[local-startup.ts:129](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L129>) 启动前持久 launchAttempt；仅 LocalCodexStartupFailure 且 saved.attempt===1、两项 cleanup 成功、owner/grant/deadline 仍有效才恢复。163–180 保存同任务恢复请求、expected_attempt:1，接受 attempt 2；[local-startup.ts:186](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L186>) 原首 turn 使用当前 startup fence/contract，独立持久 turnKey。
2. [local-startup.ts:56](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts#L56>) accept 允许 attempt 1/2，但新 journal 只接受 1；恢复只接受原 pending 恢复的 2，并要求原 contract/deadline、不相同 fence、credential expiry 等于原 deadline。92–108 网络恢复重复只沿用同一 durable request identity，并不分配新 launch。
3. [local-agent.ts:1928](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1928>) runtime.turn 前先持久 phase 并调用 startup 或 repair turn admission。1941–1963 关闭 runtime/resources 后从 durable native seal/ledger 生成候选，!op.repair 保证不会从修复 turn 再造 checkpoint；standalone 排除 team/member/geo/handoff/localHandoff/solution/dispatch/workflow/run。
4. [local-repair-continuation.ts:52](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L52>) localRepairCandidate 要求 native completed、durable、seal.task/session/thread/turn/contract 匹配 result，ledger hash 相同且无 storageFault/coverage；所有 pending 必须 failed、not_performed、repairable、非 partial，并同 task/session/thread/grant。**当前 pending 检查没有显式 e.binding.turnId===seal.turnId**。这是严格限制“原首 turn”时应补上的边界，而不是已经证明的跨 task 漏洞。
5. [local-agent.ts:1309](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1309>) prepareRepairCheckpoint 保持原 task URL、source fence、contract、source thread/turn、ledger hash、grant、exact failure refs；先持久 journal 后请求。同一 checkpoint 请求失联只读回同一记录，不另造任务或预算。[desktop-repair-continuation.ts:109](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L109>) 后端要求 running、repair none、startup turn_admitted、contract/fence 对齐且无 client_report；111 明确 startup_attempt!==1 → DESKTOP_REPAIR_PROOF_INVALID。因此上述 startup 2 合法客户端候选到 checkpoint 即被拒。
6. [local-agent.ts:1391](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1391>) correct 是显式入口，校验 checkpoint ID/revision、waiting、未消费 flags、原 grant、原 deadline、正剩余额度和原 ledger hash；fresh heartbeat 复核 owner 与状态，持久 correction/admissionRequested，再执行原 operation。[local-repair-continuation.ts:135](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L135>) repair accept 要求同 task、原 contract snapshot、同 deadline/credential expiry、新 fence、preparing revision、continuation key；**目前没有绑定来源 startup attempt 的字段或检查**。
7. [local-repair-continuation.ts:155](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L155>) 修复 launchConsumed 和 turnConsumed 在副作用前持久化；lost ACK 不执行 runtime.turn。[local-codex.ts:367](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L367>) native ready checkpoint/schema3/completedSeal、原 task/session/thread/turn/contract/ledger/grant 复核；consumedContinuationId 在启动前持久化，阻止第二次 correction。[native-tool-outcomes.ts:123](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L123>) ref 哈希绑定 owner/workspace/session/task/thread/turn/call/grant/kind；[native-tool-outcomes.ts:157](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L157>) begin 以 exact repairOf 校验原条目、工具/kind/同 task/session/grant，禁止 resolved 或已有 repair 子项。只有 succeeded repair 更新 exact original.resolvedBy；不相关成功不关闭失败。

## 建议的最小设计合同（未实施）

- 只在普通 standalone 已原首 turn admission 的 checkpoint 准入允许来源 startup attempt 1 或 2；attempt 2 必须由后端原记录中一次确证 1→2 startup recovery 证明，且 deadline/contract/owner/session/device/runtime/原 reservation 均未改变。不得信任客户端自报 attempt；不得修改 parent/team/workflow/scope guard，不扩大其他路径。
- 在客户端修复 journal 中固定 sourceStartupAttempt（1|2），与已有 op.startup 的 attempt/fence/contract/deadline、seal/task/thread/turn、原 grant、ledger hash、exact refs 一并保存。新修复 receipt 应证明同一个 source startup epoch；对 attempt 2 必须匹配原持久 recovery-ready 来源。当前 receipt 的 startup 对象不能被当成新任务/新 deadline/新 budget 的授权。建议在后端存储或派生不可变 source proof，并在幂等同键/摘要回放上保持同来源。
- 候选 pending 与 resumed native checkpoint pending 同时要求 task/session/thread/**source turn** 精确一致；exact ref 已包含 original callId，不应为纠错复用原 callId/重发原 frame。修复发起的是新 callId，携带 _workmate_repair_of=original ref；目标工具/kind/原 grant 不变。来源 refs 集合应由冻结 seal/ledger 导出并在 runtime 入口核对，prompt 的“仅纠正这些项”不能单独承担边界。
- 修复 continuation 保持现有独立 coordinator，原 startup.attempt/turnKey 不改；不要再次调用 /start 或 /startup-recovery。一次修复 permit 消费后，无论失败/失联/重启都不自动重启 paid turn。启动恢复 2 的修复流程不能解释为允许 startup attempt 3。
- lead 在本次报告落盘后补充其已读证据：SQL169 的 guard_scope 要求 startup_attempt=1，SQL168 的 guard checkpoint 也要求 =1。因此存在 API 加两处 SQL 门，不能只改 API。本子代理未直接读取这两份 SQL，以下作为 lead 提供的核验证据保留，不计为本子代理已读来源。建议 SQL170 保留旧函数，以唯一 anchor 派生新的 scope/guard；来源 attempt2 必须再核对 recovery ready proof、原 fence/contract，以及 same task/source turn、原预算/deadline。旧门与旧 migration 不回写，不将 attempt2 全局放宽。SQL170 是拟议增量，不是已存在或已实施文件；准确路径、定义及所有引用仍由 lead 的 SQL 审查负责。后端 reservation/capacity hooks、startup recovery 持久来源内部实现未由本子代理展开。
- 客户端 capture 本身没有 startup_attempt===1 门；实际拒绝点是上述服务端多层门。客户端工作是固定来源 attempt/proof 并在已读 journal/context/native validator 路径核对同 task/source turn/ledger/refs，不新增一条假想 capture=1 门，也不继续扩大未读调用图。

## 合法序列（目标设计，非已通过）

A. 普通原 task T 获固定 contract C、deadline D、预算 B、hold H、grant G、session S/device V/runtime R；startup1 fence F1。已知可恢复启动错误发生于原首 turn 之前，先关 runtime/resources；一次恢复的原幂等请求确认 startup2/F2，同 T/C/D/B/H/G/S/V/R。

B. startup2 只 admission 原首 turn U；调用 K 先持久 begin 后收到确证 failed/not_performed/nonpartial/repairable。turn completed 的 seal 固定 T/S/thread/U/C/ledgerHash，ledger 所有待修项均属于 U；不存在 unknown、coverage、pending、费用不确定或在途副作用。

C. 先持久单一 repair journal/source attempt2/F2/refs；checkpoint 原 T。后端原授权/scope/owner/live/idle/hold 检查后吊销原 credential，再确认 idle 并进入 waiting revision1；保持费用累计和 H。

D. 客户明确 correction + checkpoint ID/revision；原 G 未变、D 未过期，heartbeat 仍 waiting。单一 permit 进入 preparing revision2，credential/fence 换为 F3，expiry 仍 D；budget 是原 B 减真实累计费用，不增额、不重置 hold。

E. 客户端核对 source attempt2、原 C/D/冻结 runtime 合同、same T/S/V/R/G、source seal/hash/refs；持久 launchConsumed，native checkpoint 核验并持久 consumedContinuationId。持久 turnConsumed 后只请求一次 repair-turn-admission，确认 revision3 才 runtime.turn。新 call K2 携 exact ref(K)；仅 K2 确证成功才令 K.resolvedBy=K2。结算依旧 T/H/原费用账。

## 负向反证与保留门

| 输入/事件 | 静态证据与应有结果 |
| --- | --- |
| 当前 startup2 原首 turn 的合法失败 | [desktop-repair-continuation.ts:111](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L111>) 明确拒绝，不能声称当前已可用。 |
| unknown、pending、partial、storageFault、coverage 或非 completed seal | [local-repair-continuation.ts:57](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L57>) 及 64–68 不产生候选；[native-tool-outcomes.ts:197](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L197>) 重启将 pending seal 为 unknown；只能精确原 receipt 对账，不能 repair/replay。 |
| 别 task/session、同名工具无 exact repair ref、旧 grant、重复 call/frame | [native-tool-outcomes.ts:123](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L123>) 与 157–176；[local-codex.ts:640](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L640>) begin/缓存/seenDynamicCalls 检查，不会通过独立成功清账。 |
| 原失败属于旧 turn | 当前 candidate 只有 thread 过滤，须按建议增加 source turn；不把未检查的边界标成已保证。 |
| parent/team/workflow/solution/handoff/geo 等特殊上下文 | [local-agent.ts:1954](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1954>) standalone 排除，[desktop-repair-continuation.ts:74](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L74>) server standalone helper；实际 assertDesktopRepairScope callee 未展开，不能宣称其全部内部规则已覆盖。 |
| 无 hold、已知费用达到预算、未知费用/在途请求 | [desktop-repair-continuation.ts:63](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L63>) cost uncertain/violation/pending、reserved hold/tenant/budget 校验拒绝；不能因新 proof 重置累计费用。 |
| 改 device/session/workspace/runtime SHA | [desktop-repair-continuation.ts:71](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L71>) bound 拒绝；[local-agent.ts:1706](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1706>) pin/version/SHA/inference path 拒绝。 |
| deadline 续期、grant 修订、原 fence 或 permit 重用 | [local-repair-continuation.ts:100](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L100>)、135–145、155–185；[local-agent.ts:1404](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1404>)；[desktop-repair-continuation.ts:158](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L158>)、173–185 保留。新 sourceStartupAttempt 检查是额外约束，不替代这些门。 |
| lost checkpoint ACK | [local-agent.ts:1323](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1323>) 只能同一请求身份读回；不可创建新 task/new budget。 |
| lost continuation/turn ACK 或修复 launch 失败/重启 | [local-agent.ts:1342](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1342>)、[local-repair-continuation.ts:155](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts#L155>)、[local-codex.ts:385](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L385>) 已消费即需对账，不能自动第二次修复 turn。 |
| 固定 Codex pin mismatch | [local-agent.ts:1706](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1706>) 在 makeRuntime/start 前拒绝；[local-codex.ts:299](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L299>) startup 调用 verifyProfile。该 verifier 内部与具体 mismatch 实物未展开；本次绝不 exec、不改 pin、不 fake 通过，不把静态路径当运行回执。 |

## 覆盖与限制

7 个实际来源文件：[206-development-gap-closure.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/206-development-gap-closure.md>)；[local-agent.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts>)；[local-startup.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-startup.ts>)；[local-repair-continuation.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-repair-continuation.ts>)；[local-codex.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts>)；[native-tool-outcomes.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts>)；[desktop-repair-continuation.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts>)。只读有界相关范围，长文件未全读；read 返回过长内容已以定向范围补足关键 caller/callee，未读取任何 spill 文件。local-repair-controller.ts/local-repair-context.ts/native-outcomes.ts 是请求中的候选名称，本报告没有把它们当作已存在路径；实际修复 controller/context 位于已读 continuation 模块和 native/runtime 绑定中，不从定向未命中推导全仓库不存在。

本次加载 spec-to-code-compliance、audit-context-building、security-review。前两项技能推荐另起专门分析代理，但本会话已是委派子代理、depth=1 上限，且用户硬性 7 文件/5 分钟/固定输出约束优先；因此给出明确的有界静态证据与未展开依赖，不宣称技能完整并行/独立反证工作流已经运行。未请求额外权限。
