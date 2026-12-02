# Development 224 failure refutation

结论：指定四个失败中，**1 个 TRUE POSITIVE（45：撤回来源后仍接受成功终态）**；**3 个不得计为已证实产品漏洞（42/43/46；把这些失败直接解释成授权绕过属于 FALSE POSITIVE）**。后 3 项的 fixture 缺少持续 heartbeat 已由 helper 证实；“此次各自一定因 parent 45 秒 lease 到期失败”仍是有依据但未直接观测 lease 时间线的解释，不冒充已证实根因。

审查严格只读 6 个实际源码文件，原日志单列为非源码 artifact；未运行测试、typecheck、build、进程命令、数据库调用、浏览器或网络。只写本 Markdown 与同名 JSON。加载 security-review、fp-check，按逻辑授权/状态机的深核验路径人工执行；受委派深度及只读授权限制，不启动分析子代理或动态 PoC。到第 6 个源码立即停止读取。无需批准、也未提出额外批准。

## 证据边界

6 个源码：

- [desktop-executions.ts:268](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L268>)：owner/family/scope 与 authorize；finish 1200–1309；heartbeat 1105–1138。
- [desktop-workflow-repair-224.test.ts:77](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L77>)：rootFixture/workflowFixture/waiting；测试 344–457。
- [desktop-video-fixture.ts:13](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-video-fixture.ts#L13>)：videoCall/videoOK/nativeVideoFixture 的真实认证路由注入。
- [desktop-repair-scope.ts:57](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L57>)：workflow repair scope 调用 matches 谓词。
- [desktop-repair-continuation.ts:59](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L59>)：repair admission/live 检查与 closeDesktopRepair。
- [171-desktop-workflow-child-repair.sql:6](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L6>)：SQL171 source、scope、matches 及权限。

原生 batch 日志：[tests.stdout.log:1104](<D:/dev/copypaste/企业agent/analysis/development-224/native-v2-07e6b7de-f49e-42bb-a854-7c4d37f7f8d5/tests.stdout.log#L1104>)。本轮未读取编译 JS，也未把日志映射伪装成同一时刻源码快照。日志的编译 JS 行号与当前 TS 行号不同；以测试标题、错误文案及当前源码对应断言定位。读取期间日志行数继续增长，故这是进行中的日志观测，不是完整 batch 最终总计。范围仅四个指定 224 失败；日志中其他测试失败未审查、未纳入计数。

## 45 — TRUE POSITIVE：workflow repair 成功终态越过来源撤回

**精确定义与威胁模型。** 已获得自己任务/原生 family 权限的客户端，在原 child 的 corrective turn 已获 admission 后，固定输入被授权侧撤回/隔离；此时其继续报告 completed，服务仍将任务标为 succeeded 并保存 output。这里没有声称未认证访问、跨租户访问、RCE 或再次付费推理。问题是来源撤回这条主授权边界在成功交付提交时失效；把客户端可信 owner 身份等同于当前内容来源仍可用，违反该测试明示的撤回契约。

**实际证据。** [desktop-workflow-repair-224.test.ts:399](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L399>) 的三变体中，admitted 变体先 repair-turn-admission，再隔离 input asset；[desktop-workflow-repair-224.test.ts:408](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L408>) 要求 source=null/scope=false，并先证实 continuation、turn admission、inference、workflow advance 均拒绝，之后才以 completed 提交 finish。[desktop-workflow-repair-224.test.ts:415](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L415>) 的文案明确允许诚实终结，但不允许成功交付。[tests.stdout.log:1161](<D:/dev/copypaste/企业agent/analysis/development-224/native-v2-07e6b7de-f49e-42bb-a854-7c4d37f7f8d5/tests.stdout.log#L1161>) 记录同一文案的 notStrictEqual 失败，actual=succeeded、operator=notStrictEqual。日志未独立打印 HTTP status，但当前断言只在 HTTP 200 时执行，因此当前对应源码的失败分支给出 200+succeeded；不能把 YAML 的 expected='succeeded' 误读为本来期望成功。

**完整限定路径。** finish 有 requireUser、幂等 key、report schema；own(...,false,true,true) 仍验证 project read、task owner、actor、native family，且会锁 workflow parent，但**没有调用 authorize**（[desktop-executions.ts:268](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L268>)、[desktop-executions.ts:1209](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1209>)）。authorize 原本递归检查 parent、live authorization、role、skills、plan、content sources，并对 repair 调用 scope（[desktop-executions.ts:317](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L317>)）。finish 只要求 completed 的 repair_state 为 none/turn_admitted；随后 closeDesktopRepair 将 repair record 与 execution.repair_state 关为 closed（[desktop-executions.ts:1215](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1215>)、[desktop-repair-continuation.ts:82](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L82>)）。close 后再次 own 的第二事务仍没有 source-proof 检查；当 usage known、child lease 未过期、未 erase/cancel/interrupted 时，仅凭 completed 选择 succeeded，output 也保留（[desktop-executions.ts:1234](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1234>)、[desktop-executions.ts:1241](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1241>)、[desktop-executions.ts:1252](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1252>)）。SQL171 source 明确要求 live child/root/workflow/source，quarantine 会令 proof 无效，现有 source 谓词没有进入此成功提交路径（[171-desktop-workflow-child-repair.sql:25](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L25>)、[171-desktop-workflow-child-repair.sql:36](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L36>)、[171-desktop-workflow-child-repair.sql:43](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L43>)、[171-desktop-workflow-child-repair.sql:48](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L48>)）。这不是假设一个微秒并发窗口：该测试撤回发生于 finish 前，顺序执行即可触发。

**反证检查。** owner 身份检查防跨用户，不证明来源持续可用；其它入口拒绝证明撤回保护存在，也反衬 finish 遗漏。允许 closureOnly 在撤回后完成计费是合理契约，但不是保留成功 output 的授权。expired child lease 可使结果 reconciling，因此不是任意 revoked 报告都成功；触发所需条件是 admitted repair、child 仍 live、known usage、无 cancel/erase。workflow 输出 capture 被 advance 拒绝，日志不证明已形成 workflow asset，本结论仅限 task 成功/output 污染与撤回边界。fixture 以 control UPDATE 制造 quarantine 是模拟授权侧撤回，不是外部攻击者直接写 SQL 的攻击前提；固定输入正式撤回入口及外部滥用可达性未在 6 文件范围外追踪。现有 PoC 对明确的产品契约违例成立；不升级成未证明的外部入侵。

**修复意见（仅评估，未改源码）。** 第一阶段对拟成功的 workflow repair 在 close 前验证 authorize + 冻结 source 一致性，区分“可关闭计费”与“可成功交付”。第二阶段 closeCompanyCalls/closeGateway 后、写 succeeded/output 前再次验证 source，以覆盖两事务之间的撤回。现 SQL171 排除 d.state='stopping'（[171-desktop-workflow-child-repair.sql:26](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L26>)），所以直接将现有 live-admission 谓词用于第二阶段会误拒绝正常终结；应有仅 finalization 可用的 stopping+closed 原 record proof，不得扩大 inference/repair admission。保持原 source、run revision、owner、parent、budget、source availability 约束；不重新 freeze 新 proof 覆盖旧 source。mismatch 用原 report key/hash 收敛到 failure、output=null，保留 server-known charge；不新增重放 key、不自动再次推理、不丢弃已发生花费。收尾不能因 authorize 抛错就永远无法结算。幂等完成状态与首阶段 report hash 应保留。

## 42 — FALSE POSITIVE（作为“已证实产品漏洞”的解释）；fixture 前提失败

[tests.stdout.log:1105](<D:/dev/copypaste/企业agent/analysis/development-224/native-v2-07e6b7de-f49e-42bb-a854-7c4d37f7f8d5/tests.stdout.log#L1105>)：约 89.71 秒；NATIVE_WORKFLOW_UNAVAILABLE，409!=200。堆栈为 videoOK -> workflowFixture -> 测试，发生在正常 fixture 的 advance，尚未进入该 case 的 wrong-run/cursor/owner mutations（[desktop-workflow-repair-224.test.ts:344](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L344>)）。因此没有观测到 wrong identity 或 frozen-source 绕过。

[desktop-workflow-repair-224.test.ts:77](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L77>)、[desktop-workflow-repair-224.test.ts:92](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L92>) 没有为运行中的 root 或 child 安排 heartbeat；[desktop-video-fixture.ts:13](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-video-fixture.ts#L13>) 只是一次 authenticated app.inject，不会自动续租。源证明明确要求 root lease>clock_timestamp()、root state running、child lease/deadline live（[171-desktop-workflow-child-repair.sql:25](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L25>)、[171-desktop-workflow-child-repair.sql:36](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L36>)）；heartbeat 的当前契约是鉴权后才续 45 秒（[desktop-executions.ts:1105](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1105>)）。日志总耗时大于 45 秒与该缺口相容，但不能据 case 总时长精确推导失败瞬间 root 的最后续租时间。结论是 setup 未满足 live parent 前提，禁止据此报新漏洞；lease 到期为待补时间线的主假设。

## 43 — FALSE POSITIVE（作为“过期可续租漏洞”的解释）；负例准备先失败

[tests.stdout.log:1130](<D:/dev/copypaste/企业agent/analysis/development-224/native-v2-07e6b7de-f49e-42bb-a854-7c4d37f7f8d5/tests.stdout.log#L1130>)：约 76.03 秒；waiting helper 的 repair-checkpoint 收到 DESKTOP_REPAIR_SCOPE_UNSUPPORTED，409!=200。[desktop-workflow-repair-224.test.ts:363](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L363>) 必须先创建 f 与 waiting，再在 370 行刻意置 expired。观察到的失败位于刻意 expiry 前，未到 deadline mutation/expired heartbeat 断言。scope 本就检查 SQL source（[desktop-repair-scope.ts:62](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts#L62>)），source 允许拒绝 expired parent/child；不能把此 409 解读成 expiry 被绕过。缺失 fixture heartbeat 与慢调用一致，确切 lease 到期因果未从该日志直接观测。

## 46 — FALSE POSITIVE（作为“SQL 权限或不可变性漏洞”的解释）；matches=true 前提不成立

[tests.stdout.log:1180](<D:/dev/copypaste/企业agent/analysis/development-224/native-v2-07e6b7de-f49e-42bb-a854-7c4d37f7f8d5/tests.stdout.log#L1180>)：约 99.32 秒；actual=false，expected=true，编译 JS:523。当前对应正断言为 [desktop-workflow-repair-224.test.ts:444](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L444>) 的 ownMatch.matches===true。此前已检查多项 mutation 不可变/跨租户不可见；case 后半权限断言可能尚未运行，不能由此宣称它们失败或已全通过。

SQL [171-desktop-workflow-child-repair.sql:91](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L91>) 的 matches 是当前 tenant/actor 的 boolean 并调用 scope；[171-desktop-workflow-child-repair.sql:81](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L81>) 重新生成 live source。它**不承诺“拥有 task 即永久 true”**：root lease 到期、child 到期、source 撤回、run/cursor 改动等都应 false。当前 test 在 ownMatch 前又创建 other root（[desktop-workflow-repair-224.test.ts:441](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-workflow-repair-224.test.ts#L441>)），没有为原 root/child持续 heartbeat；99 秒耗时与 live 前提消失相容。此 false 不是 source 泄露，也不是 cp_app 可直接执行 control source 函数的证据。SQL171 明确 REVOKE source/scope 给 cp_app、cp_queue，仅将 boolean matches 授给 cp_app/cp_control（[171-desktop-workflow-child-repair.sql:70](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L70>)、[171-desktop-workflow-child-repair.sql:86](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L86>)、[171-desktop-workflow-child-repair.sql:102](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L102>)）。精确 root-lease 因果仍待时间线，不据此保证所有 immutability/privilege 断言均正确。

## fixture 修订意见与保留断言

仅建议独立负责人实施：从 root admission 后开始每 10 秒用现有 authenticated videoCall/HTTP heartbeat 维护 root；child start/admission 后同样维护 child，串行化每个 owner 的 heartbeat 以避免堆积。helper 只调用真正服务器鉴权续租路径，不 UPDATE lease 延命、不延 startup_deadline/deadline、不修改 server expiry 容忍度。记录 heartbeat 的 status/error 与服务返回 lease；若 heartbeat 在 expiry 后才到，服务必须继续拒绝，不将 409 吞成成功。

expiry 负例在 deliberate expiry 前停止目标 owner 的 pump、等待其已发 heartbeat 清空，再沿原负例使目标 expired；另一个 owner 可保持 live，以隔离被测条件。这样服务器的 heartbeat 仍应拒绝已 expired 目标，绝不通过人工续租让负例变正例。revocation 负例也应停止被撤回链的续租或显式记录拒绝，保持 withdrawal -> denied inference/capture/finish 不成功的全部断言。完成/cleanup 前停止并等待全部 heartbeat，不创建后台泄漏。

## 核验门与剩余局限

- 数据流/可达性：45 有原日志与顺序 HTTP 断言路径；42/43/46 未跨过对应目标断言的必要前提，不能按漏洞计。
- 主授权边界/影响：45 为 withdrawn source 仍能持久化成功 output；无新增 provider spend、workflow capture、跨租户或 RCE 证据。
- PoC：仅消费已有 synthetic native attestation 的真实服务路由测试证据；没有运行新 PoC，未把 synthetic fixture 称为真正 Codex/浏览器本机执行。
- 数学/时间：45 无须并发；42/43/46 总时长分别 89.71/76.03/99.32 秒均超 45 秒 lease，但不能以总时间代替每 owner 的 lease 观测。
- 防护：auth/family 校验仍在；live checks 在正常 authorize/heartbeat/scope 上有效，finish 的成功分支绕开该 source 检查。
- 反证：允许 finalization 与接受 succeeded 必须分开；SQL stopping+closed 扩展仅 finalization 使用，不能放宽普通 admission。未审查未列入的其它失败。

6 文件限额已达；报告是此有界证据的最终结论，后续如需动态复验由 lead 按其已有授权处理。
