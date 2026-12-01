# 207 Native · 只读复核

## 结论

- 固定 Desktop HEAD：`f9934f8de3523a83e60269159f07ff7da94de3e9`（[remote-heads-final.txt:4–4](<D:/dev/copypaste/企业agent/analysis/development-206/remote-heads-final.txt#L4>)）；起始工作树干净。
- **最强候选 N207-NATIVE-01：workflow child 的成功程序回执被真实 main adapter 记为 root session，子 Codex 校验要求 child session，必然变成 unknown。** 为完整源码调用链证据，未运行实测；独立反证已请求，未返回的部分不冒称已确认。
- 另有2项源码支持的范围/界面候选；3项资格化观察不升级必修。**0项 absent、0项本轮运行确认。206真实账本已实现，不能照旧status称缺整个协议；206工程closed亦不代表全目标关闭。**
- 已先加载 spec-to-code-compliance、security-review、audit-context-building。只读源码/测试源码/文档；未运行服务/测试/业务模型API/虚拟化，未用生产数据、未改源码、未提交推送。仅写本报告与[native-review.json](<D:/dev/copypaste/企业agent/analysis/development-207/native-review.json>)。

## 候选及反证

### N207-NATIVE-01 · Workflow-child approved-program receipts use approval/root session instead of child native session

- **结论/资格：** `partial`；`strongest_source_supported_candidate_independent_pending`。P1 functional/receipt attribution；high for deterministic source mismatch; no runtime execution。
- **需求：** [current-scope.md:38–38](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L38>) — DEV-01 all supported native tools have persistent per-call receipts, unknown not replayed, costs/partial files preserved.；[README.md:3–5](<D:/dev/copypaste/企业agent/workmate/desktop/README.md#L3-L5>) — Native outcomes bind session/task/turn/call and permissions; do not manufacture success.
- **真实调用路径：** `executeWorkflowChild -> createPrograms -> io.program -> main LocalProgramController.session({sessionId: approvalSessionId}) -> run -> receipt(sessionId=root) -> child LocalCodexSession.programEvidence(sessionId=child) -> unknown/fatal`。

| 精确来源 | 证据 |
|---|---|
| [local-agent.ts:1921–1933](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1921-L1933>) | Child local_session_id is a UUID and is explicitly required to differ from r.id. |
| [local-agent.ts:2030–2076](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2030-L2076>) | When r.programToolsVersion===1, workflow child gets createPrograms(child task, child local_session_id); child Codex binding and outcomePort use child local_session_id. |
| [local-agent.ts:1883–1893](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1883-L1893>) | Program factory receives sessionId=child and approvalSessionId=r.id. |
| [main.ts:245–250](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L245-L250>) | Actual factory passes only approvalSessionId as LocalPrograms.session sessionId, dropping child invocation session identity. |
| [local-programs.ts:162–169](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L162-L169>) | status is keyed to invocation task and session. |
| [local-programs.ts:177–193](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L177-L193>) | run receipt.sessionId comes from invocation.sessionId, hence root/approval r.id. |
| [local-codex.ts:542–562](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L542-L562>) | programEvidence requires receipt.sessionId===this.binding.sessionId; mismatch returns unknown even on succeeded/exitCode=0. |
| [local-codex.ts:634–670](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L634-L670>) | Unknown evidence is persisted and fatal; runtime becomes uncertain and closes. |

**潜在破坏序列（未执行）：**
1. User authorizes a full-access root local session and approves an executable.
2. A supported local workflow starts a distinct child native session with programs enabled.
3. Child calls copypaste_programs.run; original program actually completes successfully with exit code 0.
4. Real main adapter returns a receipt attributed to root approval session; child Codex expects child session and rejects it as LOCAL_PROGRAM_RECEIPT_UNCONFIRMED.
5. Ledger retains unknown; workflow cannot legitimately report completion. Partial files and real costs can exist; no duplicate execution is required for the failure.

**searched：**
- [local-agent.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts>)：`createPrograms|executeWorkflowChild|programOwner` → read :1883–1907,1921–1933,2030–2076
- [main.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts>)：`program:|localPrograms.session` → real adapter :246 uses approvalSessionId
- [local-programs.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts>)：`session|receipt|status|key` → read :136–209; receipt stores invocation session
- [local-codex.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts>)：`programEvidence|outcomeFinish|reconcileProgramReceipt` → read :542–574,634–670

**独立反证要点 / 边界：** `requested_pending_at_write`
- Disprove child!=root: code :1926 explicitly rejects equality.
- Disprove program availability: :2041 gates on existing programToolsVersion===1 and :2072 advertises them.
- Disprove real adapter: main :246 is actual Electron production composition, not an injected fixture.
- No authorization bypass claimed; successful execution is conservatively misclassified unknown.
- 已有反证：Ordinary root runs have matching session IDs and are not affected.
- 已有反证：Ledger/unknown-no-replay behavior is intentionally safe; fix identity mapping rather than weakening the gate.
- 已有反证：Existing 206 program fixture verifies a failed exit but synthesizes matching receipt.sessionId; it does not compose the actual child/main adapter.

**最小修复/判定：** Carry distinct approved/owner session identity and native invocation session identity through ProgramInvocation and immutable receipts. Continue looking up approvals against root, but attest receipt to exact child session/task/grant. Alternatively validate an explicit trusted root-to-child mapping; do not delete or relax the session equality check.

**回归建议（本轮未运行）：**
- Compose actual main program adapter with workflow child where child ID differs from root; successful exit0 must yield one succeeded child ledger entry and no second process.
- Foreign child/session/task, changed grant/epoch, forged root receipt and expired permission must still fail closed.
- Nonzero exit, cancellation, missing terminal receipt and unknown must remain non-success with partial files/cost facts retained.

### N207-NATIVE-02 · Persistent session-level failures cannot be precisely repaired after a completed customer turn creates a new task

- **结论/资格：** `partial`；`source_supported_candidate_scope_qualification_independent_pending`。P1/P2 recovery usability; confirm intended original-task continuation；high for source behavior, medium for scope interpretation。
- **需求：** [205-call-scoped-delivery.md:5–17](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/205-call-scoped-delivery.md#L5-L17>) — Exact repair only within original task/permission/budget; unresolved obligations survive new native turns; no phantom obligations.；[current-scope.md:38–38](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L38>) — DEV-01 exact native repair, new turn/wait/restart/log cleanup do not lose obligations.
- **真实调用路径：** `A send/task -> pre-effect repairable error -> completed native turn/failed report -> finish clears A operation -> B send/newtask -> exact old ref rejected by canRepair -> session-wide final gate remains failed`。

| 精确来源 | 证据 |
|---|---|
| [local-codex.ts:653–668](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L653-L668>) | Known pre-effect validation error becomes failed/not_performed/repairable and returns exact outcome_ref. |
| [local-codex.ts:878–900](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L878-L900>) | Turn with unresolved repairable failure ends failed but checkpoint ready. |
| [local-agent.ts:832–866](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L832-L866>) | Each send creates a new operation/createKey; not a continuation of previous task. |
| [local-agent.ts:1452–1471](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1452-L1471>) | New operation admits and stores a new company task_id. |
| [local-agent.ts:1762–1788](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1762-L1788>) | Controller invokes one runtime turn then closes and settles it. |
| [local-agent.ts:1432–1444](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1432-L1444>) | After finish, operation is cleared; retry requires an operation. |
| [native-tool-outcomes.ts:127–146](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L127-L146>) | canRepair requires equal task/grant; gate checks all session entries without task filtering. |
| [native-tool-outcomes.ts:172–176](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L172-L176>) | Correct old outcome_ref in new task is rejected. |

**潜在破坏序列（未执行）：**
1. Within task A, a browser input validation error is correctly recorded as not_performed/repairable.
2. Native turn finishes before a correction; checkpoint is ready and task A is finished failed.
3. Customer follows up in same local session; controller creates task B with its own budget.
4. A precise correction using old outcome_ref is denied because task IDs differ. Unrelated B success also does not clear A.
5. Session keeps failing until a new session is created; that preserves A but is not an in-session repair.

**searched：**
- [local-agent.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts>)：`send|retry|operation =|runtime.turn` → read :832–892,1378–1471,1762–1813; no original finished-task continuation found in these exposed paths
- [native-tool-outcomes.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts>)：`canRepair|taskId|nativeOutcomeGate` → read :127–146,172–176
- [local-agent.tsx](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/local-agent.tsx>)：`retryable|send|retry` → read :353–360; retry only while operation exists

**独立反证要点 / 边界：** `requested_pending_at_write`
- Requirements deliberately require same task/permission/original budget; cross-newtask repair must not simply be allowed.
- Reducer tests intentionally reject foreign-task repair and preserve pending across tasks.
- NativeSession can perform multi-turn same-task in isolation, but controller exposed path closes after one .turn.
- If product scope only promises same-turn repair, classify documentation/continuation limitation rather than automatic new feature.
- 已有反证：Same native-turn precise repair exists and is tested.
- 已有反证：Input wait resumes same active turn and is not the failing boundary.
- 已有反证：A new separately authorized session is documented in gate comments as independent-work path; not evidence old obligation is repaired.

**最小修复/判定：** First decide/document the original-task continuation boundary. If recovery is mandatory, expose explicit authenticated original-task repair continuation with unchanged task identity and approved budget, not arbitrary cross-task anchor acceptance. Keep old failures intact and do not auto-replay unknowns.

**回归建议（本轮未运行）：**
- Use real controller flow, not only reducer: error in A, end A, customer follow-up; assert a defined repair or clear blocked guidance without extra unrelated charge.
- Task B/other session/grant cannot silently resolve A; same active original-task exact repair may close only A.

### N207-NATIVE-03 · Durable unresolved native metadata is exposed by main process but not consumed by the native UI after event pruning

- **结论/资格：** `partial`；`source_supported_ui_candidate_independent_pending`。P2 traceability/recovery；high source wiring; no browser/visual run。
- **需求：** [205-call-scoped-delivery.md:8–10](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/205-call-scoped-delivery.md#L8-L10>) — Pruning does not erase pending obligations; Desktop shows per-item failures and safe support refs.；[204-runtime-delivery-and-lease.md:9–11](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/204-runtime-delivery-and-lease.md#L9-L11>) — Clear tool issues/recovery state and critical feedback must not be displaced by text events.
- **真实调用路径：** `ledger -> main view.nativeOutcomes -> IPC list -> renderer type/UI ignores field; UI instead events.slice(-40)/NativeExecutionRecords(events) -> original reference pruned/hidden`。

| 精确来源 | 证据 |
|---|---|
| [local-agent.ts:479–484](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L479-L484>) | view exposes nativeOutcomes.pending/coverage independently of events. |
| [local-agent.ts:1737–1741](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1737-L1741>) | Native event list is pruned to 500. |
| [local-agent.tsx:26–36](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/local-agent.tsx#L26-L36>) | Renderer session type omits nativeOutcomes. |
| [local-agent.tsx:341–343](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/local-agent.tsx#L341-L343>) | Activity displays last40 events then filters deltas; only generic uncertain guidance persists. |
| [local-agent.tsx:361–363](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/local-agent.tsx#L361-L363>) | Results/NativeExecutionView receive events/current task, not pending ledger. |
| [native-execution-state.ts:5–30](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-execution-state.ts#L5-L30>) | Records derive solely from supplied events/current task and known kinds; native-outcome metadata is not used. |

**潜在破坏序列（未执行）：**
1. Record repairable native failure with outcome_ref.
2. Produce >40 later events (or >500 over session lifetime) and/or restart with pruned persisted events.
3. Independent ledger still blocks completion, but customer cannot retrieve exact pending tool/ref/state from UI; original error may be absent from current-task views.
4. Generic failed/review billing guidance remains; do not claim ledger data itself was deleted.

**searched：**
- [src](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src>)：`nativeOutcomes|local.native-outcome|native-outcome` → 0 matches across renderer source
- [src](<D:/dev/copypaste/企业agent/workmate/desktop/src>)：`events[.]|events =|clearLog|clear-log|clearHistory|clear_history` → event-prune writes found; no explicit ledger-clear operation found
- [native-execution-state.ts](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/native-execution-state.ts>)：`nativeExecutionRecords` → read complete 40-line module; event-only source

**独立反证要点 / 边界：** `requested_pending_at_write`
- Main process has durable metadata; therefore absent ledger/data-loss allegation is false.
- Shared DeliveryQuality shows cloud tool outcomes, but raw native outcome_ref is not submitted to backend finish and native UI consumes events only.
- No explicit user log-clear UI was established. Natural bounded pruning suffices for this visibility sequence.
- Potential support tooling can still inspect encrypted journal via authorized channels; no such customer read path was established.
- 已有反证：Recent native-outcome event remains readable in raw activity pre when within last40.
- 已有反证：Overall status remains fail-closed; no fake-success defect claimed.

**最小修复/判定：** Type and render a bounded sanitized read-only pending-native panel from main-owned nativeOutcomes, including exact ref/tool/task/permission and known effect classification. Preserve owner checks and distinguish repairable from unknown; no new replay button for unknown.

**回归建议（本轮未运行）：**
- Prune >500 events and reload; exact pending metadata remains available to authorized current account.
- Grant/owner change cannot expose prior account metadata or authorize a repair; arbitrary commands/URLs/diffs not added to ledger UI.

### N207-NATIVE-04 · Unknown program receipt status reconciliation exists but original-task route is difficult to reach after fatal stop

- **结论/资格：** `undecidable`；`qualification_only_not_mandatory_feature`。not assigned；undefined。
- **需求：** [205-call-scoped-delivery.md:7–17](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/205-call-scoped-delivery.md#L7-L17>) — Unknown needs original receipts, never replacement or replay.
- **真实调用路径：** `unknown run -> runtime stop/uncertain -> controller no new send -> same-task status hook not reachable through ordinary composer`。

| 精确来源 | 证据 |
|---|---|
| [local-codex.ts:564–574](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L564-L574>) | Status can finish exact unknown run using original receipt/key within same task/session/grant. |
| [local-codex.ts:638–670](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L638-L670>) | Unknown evidence stops runtime. |
| [local-agent.ts:832–844](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L832-L844>) | uncertain session send prohibited. |
| [local-programs.ts:136–143](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L136-L143>) | Manual review changes reviewedAt only; never fabricates success. |
| [local-programs.tsx:61–64](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/local-programs.tsx#L61-L64>) | UI explicitly states reviewed original outcome remains unknown. |

**潜在破坏序列（未执行）：**
1. Only qualifies if immutable original receipt later genuinely proves succeeded/failed and persisted ledger is still unknown.
2. Manual customer acknowledgement or permanently unknown result is not such proof and requires no automatic reconciliation feature.

**searched：**
- [local-programs.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts>)：`status|review|unknown|receipt` → read :136–209; separate reviewedAt not terminal evidence
- [local-codex.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts>)：`reconcileProgramReceipt|outcomeFinish` → only explicit exact original receipt reconciliation :564–574

**独立反证要点 / 边界：** `requested_pending_at_write`
- No demonstrated late succeeded receipt sequence was executed in this review.
- unknown-no-replay and manual review preserving unknown are intended, not defects.
- Root/child actual-session mismatch is the concrete source-supported defect, split as N207-NATIVE-01 rather than broadening this claim.


**最小修复/判定：** No mandatory fix on current evidence. If a late immutable terminal receipt path is independently proven, consider a read-only exact original-receipt sync tied to owner/task/grant; never run again.

**回归建议（本轮未运行）：**
- Terminal immutable receipt sync must not create invocation or infer success from present files/customer review.

### N207-NATIVE-05 · Reducer terminal duplicate comparison omits some metadata; real event path mostly binds it by result hash

- **结论/资格：** `undecidable`；`not_promoted_no_reachable_false_success_proof`。not assigned；undefined。
- **需求：** [205-call-scoped-delivery.md:7–17](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/205-call-scoped-delivery.md#L7-L17>) — Immutable originals and no replay; conflicting duplicate metadata must not fabricate certainty.
- **真实调用路径：** `terminal reducer.finish(same core fields, differing un-compared metadata) -> original returned; production kernel hashes full item`。

| 精确来源 | 证据 |
|---|---|
| [native-tool-outcomes.ts:179–189](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L179-L189>) | Terminal duplicate compares state/effect/code/resultHash only, not partial/repairable/receiptId/key/exitCode/outputBytes; returns original unchanged. |
| [local-codex.ts:738–755](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L738-L755>) | Kernel completion resultHash covers complete item; changed output/status metadata normally changes hash and is rejected. |
| [local-codex.ts:591–599](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L591-L599>) | Dynamic duplicates use exact entry ref and cached result or prohibit dispatch, rather than finish with arbitrary caller evidence. |

**潜在破坏序列（未执行）：**
1. Synthetic reducer caller could re-finish with equal core fields/hash but changed partial/repairable/receipt metadata; reducer silently returns original.
2. This review did not establish a trusted production caller can supply such contradictory metadata with equal resultHash, nor any overwritten success or repeated effect.

**searched：**
- [local-codex.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts>)：`outcomeFinish` → read all seven call sites; kernel item hashes full item; dynamic result metadata derived from actual serialized result
- [native-tool-outcomes-206-v1.test.ts](<D:/dev/copypaste/企业agent/workmate/desktop/tests/native-tool-outcomes-206-v1.test.ts>)：`same ID|RECEIPT_CONFLICT` → read :52–61; tests contradict core receipt but not each metadata field

**独立反证要点 / 边界：** `requested_pending_at_write`
- Metadata is not overwritten, so silent mutation allegation is false.
- Kernel duplicate changed metadata normally changes resultHash; actual completion path is stricter than reducer subset.
- Receipt gate receives trusted main-process evidence, not model-supplied evidence object.


**最小修复/判定：** Optional hardening: compare canonical complete evidence for terminal idempotency; do not represent it as a confirmed exploitable bug without reachable caller proof.

**回归建议（本轮未运行）：**
- Identical duplicate idempotent; each changed terminal evidence field either explicitly rejected or documented immutable-original handling; no false success or replay.

### N207-NATIVE-06 · Same call ID in different turns is rejected within one task, but ordinary product send changes task

- **结论/资格：** `undecidable`；`not_promoted_protocol_identity_boundary_unproven`。not assigned；undefined。
- **需求：** [README.md:3–5](<D:/dev/copypaste/企业agent/workmate/desktop/README.md#L3-L5>) — Exact native identities include task/turn/call.
- **真实调用路径：** `only if same task reuses a callId across native turns -> ref differs but uniqueness lookup collides -> conflict/coverage unknown`。

| 精确来源 | 证据 |
|---|---|
| [native-tool-outcomes.ts:102–125](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L102-L125>) | Validation uniqueness key excludes thread/turn; computed ref includes them. |
| [native-tool-outcomes.ts:160–165](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-tool-outcomes.ts#L160-L165>) | Begin rejects equal task/session/kind/callId with different turn/thread. |
| [native-tool-outcomes-206-v1.test.ts:52–61](<D:/dev/copypaste/企业agent/workmate/desktop/tests/native-tool-outcomes-206-v1.test.ts#L52-L61>) | Tests intentionally require cross-turn ID conflict. |
| [local-agent.ts:1452–1471](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1452-L1471>) | Ordinary next send admits a new task, so task ID prevents this particular collision. |

**潜在破坏序列（未执行）：**
1. A true protocol producer would have to reuse callId in distinct turns of the same task and native session.
2. No real producer evidence established that case. Standard product send creates a new task and controller uses one .turn/task.

**searched：**
- [DynamicToolCallParams.json](<D:/dev/copypaste/企业agent/workmate/desktop/contracts/codex/DynamicToolCallParams.json>)：`callId|turnId` → schema names both fields but does not establish uniqueness semantics
- [local-codex.native.test.ts](<D:/dev/copypaste/企业agent/workmate/desktop/tests/integration/local-codex.native.test.ts>)：`call_id|same local thread` → fixture generates unique request-count call IDs; raw fixture bindings omit durable v1 hook (:133–138)

**独立反证要点 / 边界：** `qualified_by_native_qa_message`
- r207-native-qa confirmed existing native test does not add cross-turn reused-callId cases and will not expand it.
- Native QA reported a pin mismatch and did not execute the binary; no true-protocol callId uniqueness observation is available.
- Do not weaken identity conflict merely based on a fabricated frame.
- 已有反证：Foreign-turn frames are ignored by observedTurn scope guard local-codex.ts:805–856.
- 已有反证：Duplicate same exact call remains cached/no re-dispatch.

**最小修复/判定：** No mandatory change without real protocol uniqueness evidence. If protocol permits turn-local IDs, use one consistent composite (task/session/thread/turn/call/kind) and update handler caches and durable keys together, retaining owner/grant binding.

**回归建议（本轮未运行）：**
- Captured real protocol ID semantics; distinct turns vs same-turn argument collision vs foreign frames; never replay unknown.

## 已复核的安全边界与未测范围

- owner/grant：[local-agent.ts:303–344](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L303-L344>) 在 begin 前检查epoch/generation/operation/task/session/grant；撤权后的原回执留存不授予新工具权限。
- recovery ready：[local-agent.ts:246–283](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L246-L283>) 在展示恢复状态前保存pending→unknown；[local-codex.ts:315–327](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L315-L327>) 拒绝非ready checkpoint；[local-codex.ts:878–885](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L878-L885>) 在unknown时保存uncertain。未证实通用ready绕过。
- 日志prune不是ledger清除；UI可见性缺口不可写成持久数据丢失。未要求任意断电自动继续。
- 真实Codex旧integration [local-codex.native.test.ts:133–138](<D:/dev/copypaste/企业agent/workmate/desktop/tests/integration/local-codex.native.test.ts#L133-L138>) 的raw binding没有206 durable port；不能用其通过数替代新ledger真协议接线。206 doubles确实覆盖reducer/dispatcher/owner，限定范围见[native-runtime-outcomes-206-v1.test.ts:14–15](<D:/dev/copypaste/企业agent/workmate/desktop/tests/native-runtime-outcomes-206-v1.test.ts#L14-L15>)。
- 独立native QA回传：获取字节与合同pin不符，fail-closed未执行，故本报告没有真实工具表/call-ID唯一性实证。
- 外部账号、待签收、未确认建议不升级必修；本原生切片不替代全专业/全设备/生产验收，也不关闭总体目标。
