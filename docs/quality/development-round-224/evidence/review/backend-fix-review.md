# Development 224 backend fix review

结论：**STATIC_PARTIAL_NOT_ACCEPTED**。本次是有界静态审查，未执行运行验证，不能给出 PASS 或 full acceptance。已确认安全漏洞 0 项；这不代表没有漏洞，fp-check 的完整运行/PoC 门槛未完成。

依据 [implementation-contract.json](<D:/dev/copypaste/企业agent/analysis/development-224/implementation-contract.json>)；加载 security-review、audit-context-building、fp-check。只读 7 个源码文件，预算 8 文件/8 分钟。只写本报告和配套 JSON；未改 prod/tests/types，未跑 tests/build/type checks，未访问 app DB/process/browser/network/虚拟化。

## 实际读取边界

- [171-desktop-workflow-child-repair.sql](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql>)：complete 1-129。
- [170-desktop-recovered-first-turn-repair.sql](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql>)：complete 1-119。
- [desktop-repair-scope.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts>)：complete 1-112。
- [desktop-repair-continuation.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts>)：complete 1-201。
- [desktop-workflows.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-workflows.ts>)：1-340; focused re-read of lock and advance。
- [desktop-executions.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts>)：selected sections 256-405,1110-1254,1320-1384,1480-1544; targeted grep including line651。
- [schema-compatibility.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/schema-compatibility.ts>)：complete 1-34。

## 核对结果

### source-freeze — STATIC_EVIDENCE_ONLY

SQL recomputes current workflow source and compares complete JSON to persisted workflow_source once a record exists. run id/root/cursor/revision/definition/input plus role/input_context/results and native identities are pinned. known_charge_micros, child fencing_token, task lease, child execution state and repair state are excluded from the digest.

证据：[171-desktop-workflow-child-repair.sql:61](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L61>)；[171-desktop-workflow-child-repair.sql:83](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L83>)；[desktop-repair-continuation.ts:120](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L120>)。

限制：root_fence is included at SQL171:64. It is distinct from the child fence rotated by continuation. No root fence rotation on this repair path was observed; do not report child-fence hash invalidation or spec breach from this field alone.

### root-current-authority — STATIC_EVIDENCE_ONLY

SQL checks root running/active/not-cancelled, lease/credential expiry/startup admission, tenant/project/actor/native family/device/workspace/runtime and both reserved holds. authorize recursively authorizes the parent then checks current project access/native session/federation/catalog role hash/skills/execution plan/content sources and hold.

证据：[171-desktop-workflow-child-repair.sql:33](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L33>)；[171-desktop-workflow-child-repair.sql:46](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L46>)；[desktop-executions.ts:317](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L317>)；[desktop-executions.ts:330](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L330>)；[desktop-executions.ts:384](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L384>)。

限制：Dependencies implementing role/permission/content-source/hold guards were not read; SQL isolation and privilege behavior not executed.

### child-family-session-special — STATIC_EVIDENCE_ONLY

Child startup1/task attempt1, role/hash/budget match the codex step; root and child share family/device/workspace/runtime but local_session_id must differ. task/execution/input/run special metadata is rejected with narrow workflow field allowances.

证据：[171-desktop-workflow-child-repair.sql:20](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L20>)；[171-desktop-workflow-child-repair.sql:40](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L40>)；[171-desktop-workflow-child-repair.sql:49](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L49>)；[171-desktop-workflow-child-repair.sql:53](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L53>)；[desktop-workflows.ts:328](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-workflows.ts#L328>)。

### derive170-preservation — PARTIAL_UNKNOWN

171 derives the current 223 guard produced by 170, requires exact anchor counts (name1/scope2/return1), changes name and scope target and appends insert source validation. 170 derives current 211 and preserves startup/recovery checks via counted substitutions.

证据：[171-desktop-workflow-child-repair.sql:106](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L106>)；[170-desktop-recovered-first-turn-repair.sql:81](<D:/dev/copypaste/企业agent/workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L81>)。

限制：Original 168/169 guard bodies and live pg_get_functiondef were not read/executed. Full preservation of all original constraints and to_jsonb immutability cannot be certified.

### app-private-rls — PARTIAL_UNKNOWN

Private source and scope helpers revoke cp_app/public/queue; only control can execute. App gets boolean wrapper, checking session tenant/actor/private owner/content state before calling scope. SECURITY DEFINER pins search_path and row_security=on.

证据：[171-desktop-workflow-child-repair.sql:70](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L70>)；[171-desktop-workflow-child-repair.sql:90](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L90>)。

限制：Actual roles/BYPASSRLS/RLS policies/pool session settings and db.tx authority implementation not read. No cross-owner leak established; no complete RLS acceptance.

### before-insert-self-read — STATIC_EVIDENCE_ONLY

Scope explicitly accepts absent repair row, with fresh workflow source separately compared to NEW on insert. checkpoint captures source, updates child to repair_suspending, then inserts state suspending. Hash excludes this changing child state.

证据：[171-desktop-workflow-child-repair.sql:83](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L83>)；[171-desktop-workflow-child-repair.sql:118](<D:/dev/copypaste/企业agent/workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L118>)；[desktop-repair-continuation.ts:120](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L120>)；[desktop-repair-continuation.ts:126](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L126>)。

限制：App path is coherent statically; complete inherited trigger execution is unverified.

### actual-lock-order — STATIC_EVIDENCE_ONLY

own calls lockNativeWorkflowParent before current task/execution FOR UPDATE. Parent helper takes root task/execution FOR SHARE then workflow_run FOR SHARE. authorize later reacquires locks already held. workflow register binds own(write=true,lock=true), so advance locks root before run UPDATE lock and child UPDATE locks. SQL171 helper/scope/matches use read-only SELECTs and acquire no late parent locks.

证据：[desktop-executions.ts:281](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L281>)；[desktop-executions.ts:651](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L651>)；[desktop-workflows.ts:49](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-workflows.ts#L49>)；[desktop-workflows.ts:255](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-workflows.ts#L255>)；[desktop-workflows.ts:270](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-workflows.ts#L270>)。

限制：This is checked application-path ordering, not a proof for every repository caller/trigger. Do not report late-lock inversion based on authorize in isolation.

### close-cancel-settlement — PARTIAL_UNKNOWN

Cancellation/finish use closureOnly ownership and closeDesktopRepair without calling live repair scope; sweep acquires parent(active=false), closes and settles. Closed/cancelled source should therefore not be rejected by an explicit TS live-source check on these read paths.

证据：[desktop-executions.ts:1157](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1157>)；[desktop-executions.ts:1210](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1210>)；[desktop-executions.ts:1491](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1491>)；[desktop-executions.ts:1520](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L1520>)；[desktop-repair-continuation.ts:82](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-continuation.ts#L82>)。

限制：Inherited SQL record guard closed-state escape and settlement/content-cancellation triggers not read; cannot conclude end-to-end closure remains unblocked.

### advance-wait-freeze — STATIC_EVIDENCE_ONLY

Real repair suspending/waiting/preparing/turn_admitted with running/needs_input child checks frozen source and returns wait before failure logic, cursor/results mutation and enqueueTask. A mismatched source throws without an explicit run update. Ordinary needs_input without legitimate repair falls into existing failure handling.

证据：[desktop-workflows.ts:269](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-workflows.ts#L269>)；[desktop-workflows.ts:279](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-workflows.ts#L279>)；[desktop-workflows.ts:294](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-workflows.ts#L294>)；[desktop-workflows.ts:323](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-workflows.ts#L323>)。

限制：Concurrent root closure, lease expiry and pending unknown behavior were not runtime tested.

### schema171 — STATIC_EVIDENCE_ONLY

requiredSchemaVersion is171 and boot check demands complete range/count1..171.

证据：[schema-compatibility.ts:5](<D:/dev/copypaste/企业agent/workmate/backend/src/schema-compatibility.ts#L5>)；[schema-compatibility.ts:26](<D:/dev/copypaste/企业agent/workmate/backend/src/schema-compatibility.ts#L26>)。

## 判定边界与反证

- 不把 authorize 对父锁的重取误报为 child 后首次锁 parent：实际 own/advance 注册路径先锁 root→run→child。SQL helper 仅查询，不在 scope 校验时晚锁父行。
- 不把 child fence 旋转或 known charge 更新误报为摘要漂移：当前摘要没有这两个字段。摘要含 root_fence；它绑定运行中的原 root，本次子任务修复路径未观察到旋转 root fence。父 task 不参与本次 repair，root_fence 属于需冻结的 source；仅排除 child fence 才允许 continuation B→C，不能据此声称契约违约。
- SQL171 的替换形态保留原 guard 主体，但未读原168/169及RLS。不能将注释或派生成功断言替代完整约束证据。
- TS closureOnly/close/settlement 路径没有显式活跃 source gate；closed/cancel 的完整 SQL guard 是否放行，仍需原 guard 或运行证据。

## 后续验证要求

- Read original 168/169 immutable record guard and 133/RLS definitions in a separately authorized bounded review; do not infer them from comments.
- Execute owner migration171 and verify counted derive guard plus before-insert absent row and child suspending cases.
- Run role-separated cross-owner boolean/private-function denial and record RLS cases.
- Run repair known-charge updates and child-fence rotation while run tuple remains frozen.
- Run root close/cancel/expiry settlement and concurrent advance-vs-checkpoint/continuation lock interleavings.

## 具体限制

- 源码扩展在 7 文件时停止；首次双报告落盘约用时 8 分 26 秒，总耗时超过 8 分钟约 26 秒。停止后没有读取第 8 个源码文件。
- Root glob discovery timed out repeatedly before exact paths arrived, consuming review time; no content from those timed-out searches was treated as evidence.
- Stopped source expansion at7 files before budget expiry; 8-file ceiling was not exhausted, and no extra repository audit performed.
- No runtime tests, builds, type checks, application DB access, process/browser/network/virtualization operations; no production or test file changes.
- fp-check deep runtime/PoC gates are not complete under this task authorization, therefore no all-clear or confirmed vulnerability verdict.
