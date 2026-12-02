# Development 224 client implementation

Implemented the ordinary desktop workflow child startup1 explicit correction path in the three owned source files and one new test file. This report is static author review only. Types, tests, builds, actual Codex, processes, DB, API, browser, network and virtualization were not run. Runtime acceptance remains UNKNOWN.

## Implemented behavior

- Real workflow_run company callback locates its exact durable company/workflow_run pending entry using task/session/thread/turn/call/grant, saves its ref+binding, and passes it to child startup1 and correction runtime bindings. No ledger owner changes and no standalone:true bypass. Root-owned nativeWorkflowRepairPending/nativeWorkflowOutcomeGate are used; the ordinary gate is preserved.
- Child workflow checkpoint stores original fields, parent outcome, frozen run id/version/revision/cursor/active_task/definition/input and the caller-supplied original step budget. Child runtime factory is reused for the correction turn, including repair protocol, contract hash and continuation binding.
- Original child turn must be native completed, durable, fully sealed, startup1 and entirely known not_performed/repairable/no partial. Runtime and owned resources close before checkpoint. No child finish or workflow advance occurs while the correction answer is pending. Parent operation remains native_running with its original heartbeat.
- First server checkpoint must contain exactly seven workflow_source keys. Client verifies public coordinates and stores the server source_sha256; subsequent receipts and coordinator admissions compare the frozen source, including the hash. Standalone and legacy metadata normalize to null.
- Waiting authorizes parent plus child repair_pending/needs_input and reads the exact current run. Existing waitForInput freeform workflow_correction accepts one bounded explicit answer. The original child, grant, contract, deadline and step budget remain fixed; no new task, hold or original prompt replay.
- Persist-before-launch and persist-before-turn consumption reuse LocalRepairTurnCoordinator. Admission or turn ACK ambiguity cannot launch another turn. Exceptions settle unknown/reconciling while retaining saved output and durable failures. Restart validates child journal, marks recovered and unknown/reconcile, and never asks or runs automatically.

## Static self review and tests authored

New local-workflow-repair-224.test.ts exercises the real candidate helper with real native ledger transitions, all seven source-coordinate mutation/deletion cases, extra-field rejection, fixed-run tuple mutation, child journal session/owner checks, bounded correction input, and the real LocalRepairTurnCoordinator persist/effect sequence with lost turn ACK and duplicate launch/turn attempts. It is authored but UNEXECUTED. No new PBT dependency was introduced; deterministic field-domain mutation covers the seven-key proof invariant.

Actual controller fake-I/O integration test was not authored within the 12-minute bound. Root should run original workflow/controller suites and the new test; existing workflow fixtures now need real durable workflow_run begin identity when exercising the production company callback. No old tests were edited. Backend SQL/TS and native/local-codex changes remain root-owned.

## Evidence and limitations

Read the complete implementation-contract.json and workflow-client-review.md before implementation. Repository evidence input was limited to 12 actual files including the four owned source/test paths; skill references were also read. No claim of passing types, tests, build or end-to-end workflow settlement is made. No source edits run in the background.
