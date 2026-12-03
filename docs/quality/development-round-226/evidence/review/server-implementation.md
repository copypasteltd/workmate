# 226 Server SQL implementation — FINAL

Status: **actual product SQL authored; runtimeunknown; not executed**. Owner: r226-backend-sql. Full objective remains incomplete until integrated review/freeze and separately authorized execution.

## Owned deliverables

- [SQL173](<../../workmate/backend/migrations/173-desktop-team-repair.sql>): actual migration, not a NULL bridge or draft. No BEGIN/COMMIT wrapper, table-wide SELECT abort, historical SQL edit, new reservation or budget borrowing.
- [Machine-readable report](<server-implementation.json>): source ranges, interfaces, guarantees and explicit unknowns.
- [Implementation contract](<implementation-contract.json>): completely read, lines 1–85, before product authoring. Skills loaded: security-review and audit-context-building.

## Implemented boundaries

1. Core source plus private live getter, owner-scoped source-valid boolean, private finish-valid boolean, scope226 and guard226 are implemented.
2. team_source contains exactly group_id, run_id, coordinator_task_id, task_id, step_key, definition_sha256, version and source_sha256. The approved private identity payload stays function-local and only its SHA-256 is returned. Existing owner RLS SELECT is intentionally retained.
3. Live proof requires original startup1/taskattempt1, matching native family/device/workspace/runtime/session and owner/tenant/project/conversation, active retained run/group/version/approval, exact approved target role/body/context/budget and current content-source availability.
4. A member's governance parent is its original coordinator paused or normally unstarted queued, attempt0 and execution prepared. No ordinary succeeded-ancestor predicate is reused. Coordinator repair requires the original normally released task and every exact original member node's succeeded, active, completed terminal receipt; no source function releases the coordinator.
5. Original target and coordinator reservations must remain reserved at the original allocations. All original nodes, assigned tasks and holds must match their approved allocations; original totals must be within approved budget. Dependencies must be exact original succeeded active tasks. Failed/cancelled/reconciling/withdrawn siblings revoke proof.
6. Digest omits run revision, current lease, current fence, credential hash, known charges, target state and sibling progress/hold statuses. Current revocations/dependencies are revalidated, rather than embedded mutable state invalidating legitimate sibling progress.
7. Finalizing is separate: durable execution stopping, repair closed, saved row closed, client_report completed, then exact saved/current source comparison. Live proof rejects closed state and cannot borrow finalization authority.
8. Scope226 delegates nonteam to installed224. Guard226 derives installed224 with exact counted anchors: name1/scope2/conversation1/group1/return1. Both independent old conversation and agent_group vetoes gain only current-valid-team exceptions; cloud workflow exclusion remains. INSERT requires source1/no recovery/no workflow/exact current team proof; inherited to_jsonb guards make team_source immutable. Startup source223 is unchanged.

## Source evidence and read limits

Exactly ten specified backend sources were read, each read at limit <=120; no additional backend source file was opened. Detailed ranges are in the JSON report.

- [Native teams:35–44](<../../workmate/backend/src/native-agent-groups.ts#L35-L44>): shared run-before-task locking contract.
- [Native teams:121–146](<../../workmate/backend/src/native-agent-groups.ts#L121-L146>): original approved run, nodes and paused coordinator creation.
- [Native teams:244–305](<../../workmate/backend/src/native-agent-groups.ts#L244-L305>): failed sibling stop, completed receipt acceptance, normal coordinator release and exact member parent assignment.
- [Frozen groups:219–415](<../../workmate/backend/src/agent-groups.ts#L219-L415>): member availability assumptions, frozen contexts, original group hash and frozen revalidation.
- [SQL108:188–310](<../../workmate/backend/migrations/108-persistent-agent-groups.sql#L188-L310>): immutable exact task/body/budget assignments and original source dependencies.
- [SQL137:49–72](<../../workmate/backend/migrations/137-native-agent-groups.sql#L49-L72>): native team task/session binding.
- [SQL148:62–72](<../../workmate/backend/migrations/148-scope-erasure-team-guards.sql#L62-L72>): original approved preflight, retained definition/hash/budget/native binding.
- [SQL168:42–84](<../../workmate/backend/migrations/168-desktop-repair-continuation.sql#L42-L84>): original independent conversation/group vetoes and immutable record proof.
- [SQL169:48–75](<../../workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L48-L75>), [SQL170:49–119](<../../workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L49-L119>), [SQL171:121–144](<../../workmate/backend/migrations/171-desktop-workflow-child-repair.sql#L121-L144>): installed guard224 derivation and untouched source1 helper.
- [SQL172](<../../workmate/backend/migrations/172-desktop-workflow-recovered-repair.sql>): recovered workflow behavior retained through delegation, not composed into team source.

## Runtimeunknown / calleeunknown — do not treat as passing

- Original HEAD, installed schema and actual pg_get_functiondef output **runtimeunknown**. No commands or DB inspection. Anchor mismatch fails migration closed; no migration was applied.
- task_content_sources_available internals, canonical groupDefinitionHash implementation, getAgentVersion/catalog authorization, resolve/freezeWorkContext and enqueueTask/hold internals **calleeunknown** under the exact file cap. The implementation reuses current content-source predicates and immutable retained approval/version equality; it does not claim those unread internals were audited.
- Full current auth, HTTP capture, finalization savepoint, content locks, overall lock order and Desktop behavior are separate integration owners. This SQL report does not claim those files were inspected.
- SQL parsing/execution, test/type/build/DB/API/process/browser/network/virtual checks **not executed**, per instruction. No passing tests or runtime claims. Lead must review final source and integrated diff before freeze; later checks require authorization.

Authoring stopped; no further source discovery requested.
