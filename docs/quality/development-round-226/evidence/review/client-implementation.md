# Development 226 client implementation — FINAL authoring handoff

Status: implementation and dedicated helper tests authored; execution deliberately not performed. The lead owns integrated review, freeze and subsequent validation.

Only the five contractual client owner paths were modified, plus this report and its JSON companion. README and versions were untouched. Controller tests belong to the separate controller-test agent and were not edited here.

Implemented:

- Strict eight-key team source parser and seven-coordinate expected parser live in local-team.ts. local-repair-continuation imports only this dependency-free team layer; local-team-repair may import the existing repair projection without creating a runtime cycle.
- The dedicated candidate uses each record's own rootSessionId and complete outcome ledger. It does not use the workflow parent-pending filter or standalone=true. It accepts only original startup1, completed durable exact failed/not_performed/repairable/nonpartial outcomes.
- teamRecord freezes the original approved review, run coordinates, prepared/queued assignment, exact session, budget, dependencies and grant. No team_source is added to the start receipt or request body. No receipt task_attempt is assumed; the server remains task-attempt authority.
- The first validated server checkpoint supplies teamSource. The existing public parser freezes it across checkpoint, heartbeat, continuation and turn-admission receipts. Team journals require explicit startup1 and cannot use the legacy undefined-startup fallback. Ordinary/workflow contract snapshot serialization is unchanged.
- Loader checks teamExpected and teamSource against the original root review/run, root coordinator marker or exact child teamMember marker, startup contract/fencing/deadline, own session/task, agent identity, prompt and budget. Missing source after a checkpoint fails closed.
- Public correct is the only repair launch entry. It checks the root grant and obtains the current run before correction/admission and through repair active/tool authorization. Legal revision increases are accepted. Older GET snapshots receive one safe reread and then normal monotonic parsing rejects downgrade. The dispatcher discards an older overlapping advance response rather than applying its assignments.
- executeTeam schedules only original starting/settling operations. A valid same-operation repair_pending/repair_starting is retained without memberError or automatic launch. repair_pending+needs_input assignments require the exact existing checked journal through parseTeamAssignments and teamRecord. During explicit continuation, an older pending assignment may reference that same existing operation but cannot relaunch it.
- cancelTeam immediately marks repair operations stopped and aborts runtimes; dispatcher cleanup stops repair leases and interrupts live runtimes. Existing launchConsumed/turnConsumed persistence preserves no replay after lost ACK.

Authored helper regression cases: own member/coordinator ledger positive path; strict eight-key mutation/drop/extension domain; missing proof/startup marker; unchanged ordinary/workflow snapshot bytes; wrong task/session/agent/budget; normal coordinator release; legal parallel revision/progress; cancel and root grant revision withdrawal; paired pending assignments; unknown/partial/mixed ledger exclusion; single coordinator launch/turn and lost turn ACK.

Validation evidence is static authoring only. No tests, types, builds, applications, DB/API requests, shell/process execution, browser/network calls or virtualization were run. No pass count or runtime qualification is claimed. The helper test file contains eight top-level cases using existing node:test/assert patterns and finite property-style mutation domains; no dependency was added.

Known limits: execution and controller integration remain unverified until lead freeze and checks; server private source/authorization remains authoritative for hidden task attempt, active receipt/budget/hold state and special-source exclusions.
