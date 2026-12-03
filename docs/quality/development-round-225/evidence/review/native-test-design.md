# DEV225 native recovered workflow repair — authoring report

Status: **authored only**. Runtime, compilation, SQL172 integration and pass/fail evidence are **unknown**. The lead owns the frozen unified execution batch.

Actual writes: **3 files**, including exactly **1 new backend test file** with **6 focused cases**. No existing tests, README, version, package, migration or another agent's source was edited. The implementation contract was read completely (61 lines). Applied skills: security-review and property-based-testing.

## Authored coverage

| Case | Assertions to execute in the lead batch |
| --- | --- |
| 1 | Actual authenticated HTTP root admission and workflow launch; child startup1 A remains unadmitted; real startup-recovery produces attempt2/B; admission then paid30; source2 checkpoint carries server-derived recovery digest and exactly seven workflow fields; correction rotates C on the same child; paid60, original holds and task attempt1/session/grant/contract/deadline, frozen pending parent, finish and output bytes/hash capture once. |
| 2 | Source1 old core224 equals core225 before/after checkpoint replay and correction; no-ready digest null and forged startup2 rejected; recovered ready-but-unadmitted cannot checkpoint or infer. |
| 3 | A/B tokens and old fences rejected; strict DTO rejects caller source hashes and unknown/partial/performed calls; exact body/key retries only; changed grant, second correction, third startup and second checkpoint rejected. |
| 4 | Parent/input/workflow/project withdrawal blocks further authority and creates no replacement child/output; child/parent expiry explicitly stops and drains the target heartbeat before expiring its lease. |
| 5 | All seven workflow fields plus recovery digest/source attempt/source fence/grant/budget/deadline/proof are immutable; cp_app cannot execute private helpers or mutate authority; cross-tenant rows remain hidden. |
| 6 | Accepted durable finish phase1 followed by source withdrawal fails phase2 with original canonical report hash, no delivery asset, cumulative60 charged once and frozen parent. |

## Fixture and trust boundaries

The new suite is self-contained and does not import any old test file, so it cannot register inherited test declarations twice. It copies the 224 fixture/helper definitions and imports the existing nativeTestHeartbeats224 helper unchanged. That helper sends authenticated POST heartbeat every 8000 ms and drains pending I/O on stop; the authored expiry cases await stop for the target before shortening its lease. No trigger is disabled and no lease is manually extended.

Runtime identity, native thread/turn, grant and sealed local failure are explicitly synthetic fixture attestations. Future execution uses a loopback synthetic SSE provider only. This authoring session launched no Codex, process, application, DB, HTTP request, browser, network or virtual environment.

The public 223/224 helper names remain unchanged. The new private core is desktop_repair_workflow_source_core_225(uuid,boolean); old core224 remains available as a source1 compatibility oracle. No checkpoint request supplies source or recovery hashes. The seven-field workflow_source and recovery digest are taken from server/SQL authority and compared across B to C. The interrupted finish helper follows the 224 durable phase1 transaction and phase2 uses the public finish HTTP route.

Property testing guidance is applied through finite invalid-input/mutation domains and before/after invariants. No dependency was added. Generated/fuzz execution evidence is unknown.

## Actual evidence and remaining verification

The implementation contract and the four named 223/224 fixture references were read; the three owned deliverables were actually written. Six test declarations were counted in authored text during the write operation, not executed. Actual test/type/build/app/DB/API/process/browser/network/virtual calls: **zero** each. Source expansion stopped at the lead's cap/freeze directive; no whole-repository glob was performed.

The lead must compile all migrations including172 and run the inherited native suites plus this new suite in its unified batch. All expected statuses, SQL privileges, cumulative charges and storage hashes above are unverified assertions, not claimed runtime results.
