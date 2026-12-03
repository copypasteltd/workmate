# 226 native team repair test design — AUTHOR UNEXECUTED

Only the assigned new [test](../../workmate/backend/tests/desktop-team-repair-226.test.ts), this report and its [JSON companion](native-test-design.json) were written. The [implementation contract](implementation-contract.json) was read completely first. Nine existing source/helper files were read; no old test, product source, SQL migration or version was changed. Source reads stopped at the stated cap.

Baseline references supplied by lead: backend 6315478e4061079ed60841276c01b64999b8277d; desktop bce8df71d1412e5cb4f56a5250234f762e24016d; main docs 8027416832ce0ac962015311b968b882e3d6df0d. No commands were used to revalidate those references.

## Eight focused cases

| Case | Authored evidence |
| --- | --- |
| Member source1 | Actual team review/confirm/advance; initial turn admission; loopback paid30; checkpoint; explicit correction C turn; paid60 finish and advance. Original paused attempt0/prepared coordinator and independent member reserved hold remain fixed. |
| Sibling progress | Concurrent sibling finish/member heartbeat, then eligible follower allocation genuinely increases run revision. The member source/hash and original hold stay fixed, and correction proceeds successfully. |
| Coordinator | Cannot start while paused. All original nodes succeed, normal advance releases queued attempt0 coordinator, then original start1/checkpoint/correction pays60. Final approved team accounting is150. |
| Withdrawal | Sibling failed/cancelled, parent/team cancelled, group quarantined, actually read asset quarantined, original agent version quarantined, current project rights withdrawn. Continue/turn/inference/success output denied; no new task/output. Each variant runs real terminal cleanup. |
| SQL authority | All eight immutable coordinates; startup1/null recovery hash; private core/live/scope/finish denied to cp_app/cp_queue, owner-scoped matches true only for owner. |
| Strict request bodies | Caller authority fields and ineligible failure states400; correction/turn same-key ACK replay stable, second grants409, no second checkpoint/provider use. |
| Excluded scopes | Unadmitted checkpoint denied; attempted startup2 and workflow nesting hit existing guards or actual false scope/matches. No trigger bypass, fake private source or invented SQL helper. |
| Durable phase two | Real30+30 usage, closeDesktopRepair/stopping/original report hash, source withdrawal before HTTP finalization, failed/null output charged60; same-key retry retains hash and one ledger charge. |

## Fixture and provenance

The fixture creates an assistant coordinator plus assistant member agents, obtains native preflight and confirm approval, then allocates independent original tasks and holds through normal team advance. The plan does not inject unsupported context/input fields. A real admitted member asset_text_read request records an actual asset source; saveAsset only creates the fixture's harmless text input. No old test module is imported, so its test declarations cannot be duplicated. Existing environment/video/heartbeat helper imports are retained.

Public team_source is asserted to contain exactly group_id, run_id, coordinator_task_id, task_id, step_key, definition_sha256, version and source_sha256. Its hash is supplied only by the actual server/SQL. The test never implements or fakes the private full authority digest. The source startup attempt is1 and recovery hash is null.

Contract helper names are desktop_repair_team_source_core_226(uuid,boolean), desktop_repair_team_source_226(uuid), desktop_repair_team_source_valid_226(uuid), desktop_repair_scope_226(uuid), desktop_repair_team_finish_valid_226(uuid).

The imported native heartbeat helper sends authenticated HTTP heartbeat at8000ms. The member happy case waits8500ms only when lead eventually executes it and checks lease extension. Every actual60 snapshot assertion follows a successful authenticated heartbeat. Variant cleanup sends normal cancellation/failed finish and recovery, and asserts zero outstanding reserved holds and occupied execution slots. It never directly sets capacity, leases, terminal task states or settled flags.

All runtime identities, thread/turn receipts and local failure seals are explicitly synthetic; only the eventual loopback HTTP/SSE model is intended to run. No Codex binary, real provider or native OS/browser operation is claimed as tested.

security-review and property-based-testing were loaded. Security assertions focus on authenticated current authority, strict request fields, immutable server proof, ownership and payment idempotence. Property guidance is applied as finite invariant/metamorphic matrices rather than adding an unapproved random generator dependency.

## Execution and unknowns

Authoring only: zero commands, tests, types, builds, app starts, DB/API/process/browser/network or virtualization executions. Compilation and runtime outcomes are UNKNOWN. Lead must perform integrated review, freeze and unified execution.

The agent_versions content_state quarantine statement remains an exact-schema integration unknown because the nine-source-read cap was reached; it must not be reported as observed passing. Cleanup after content quarantine and phase-two stopping simulation likewise needs the real frozen migration/HTTP run. Source internals intentionally stay private. No secret was read by this author. All claims above describe authored assertions, not successful runtime evidence.
