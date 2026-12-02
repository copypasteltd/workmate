# Development 213 — owned ZIP helper unit notes

## Scope / execution status

- FINAL: authored helper-only regressions in [creative-package-zip-213.test.ts](../../workmate/backend/tests/creative-package-zip-213.test.ts); no tests, builds, typecheck, application/runtime, DB/API, network/browser, Docker/WSL or virtualization were executed. Execution / pass status is **not established**. Lead owns batch-end unified validation.
- Loaded `security-review` before inspecting code. Read the actual [creative-package-zip.ts](../../workmate/backend/src/creative-package-zip.ts) interface (`withOwnedPackageZip(signal, acquire, visit)`, `OwnedPackageZip.signal/next/openReadStream/entryCount`). Source observed in this session was 93 lines (not assumed from the 87-line task description). No production files were changed by this worker.
- Only the scoped test file and these notes were written. No real ZIP archive or filesystem cleanup fixture is used.

## Fixture / synchronization evidence

- `FakeZip` extends the real Node `EventEmitter`, fixes `autoClose = false`, counts `readEntry` / `close` calls, and implements callback-based `openReadStream`. Its `close()` requests completion; its own `close` event separately marks simulated fd completion. Held-close cases prove that a close request alone must not settle the owner. Unexpected-close uses that same explicit event.
- Only the narrow fixture boundary casts the structural fake to `ZipFile`; the adjacent comment explicitly limits this to the helper's observed surface. Entry objects carry only `fileName` because this helper passes entries through. This is not a parser/type-conformance or real fd-release claim.
- `Readable` with gated real `_destroy` callback and real `PassThrough` provide stream close behavior. The source-stream gate separates `destroyed` from callback/`close` completion.
- Every test has a bounded `node:test` 2000ms timeout. Deferred promises and explicit open/read/destroy/close events drive the races. `setImmediate` is only an event-loop checkpoint for already queued reactions; no sleep, arbitrary delay or polling loop is used.
- `observe` installs both fulfillment and rejection handlers immediately, including for an intentionally unawaited opening, so late rejections are observed without a process-global unhandled-rejection suppressor. Late EventEmitter errors are emitted with no fixture error sink masking the helper's owner listener.

## Authored coverage (13 cases, including both race orderings)

| Obligation | Assertions |
| --- | --- |
| Abort before acquisition | exact reason identity; zero acquire and zero visit calls |
| Abort while acquisition pending | eventual ZIP still closed exactly once; no visit; owner waits for explicit close event |
| Pending `next` cancellation | original non-Error reason retained; owner cannot settle or close fd before explicit pending-read `end`, then joins close completion |
| Unexpected live ZIP close | pending `next` rejects structured `unexpected_close`; no hanging / double close |
| Normal ZIP end | visitor value identity returned; repeated `next` after end does not read again; explicit close completion required |
| Sequential normal entries | correct names and real stream bytes; 2 entries → exactly 3 reads (including end) |
| Late opening callback after abort | owner joins pending opening even after visitor exits; late stream destroyed and closed; ZIP fd completion still joined |
| Slow active input destruction | owner and modeled directory-cleanup eligibility stay pending before destroy callback / close and before ZIP completion; event order asserted |
| Metadata failure | original `Problem` object survives secondary ZIP cleanup error |
| Cancel first, ZIP error second | cancel identity wins |
| ZIP error first, cancel second | structured `zip_error` identity wins |
| Late errors during drain | stream and ZIP error emissions do not throw unhandled EventEmitter errors; primary cancellation retained; stream/ZIP listeners disposed afterward |
| Listener ownership | caller's pre-existing ZIP and AbortSignal listeners survive; only helper listeners removed; abort after return does not re-close ZIP |

## Limits / lead handoff

- These are written, statically reviewed helper units, **not executed evidence**. No full auth/authorization/revocation/route/storage/runtime behavior is established. The directory-cleanup assertion models eligibility after the owner promise; it does not delete any directory or verify an OS-level fd.
- They do not prove yauzl ZIP parsing, compression/CRC handling, adversarial archive validation, production acquisition options, or complete application cancellation integration.
- Listener/error coverage is deliberately scoped to errors arriving while the owner is still joining live operations, followed by disposal; emitting new errors on a permanently closed object after owner disposal is not claimed to be supported.
- Lead handoff update: pending-read cancellation now explicitly requires physical `readEntry` drain (`end` emitted by test after abort) before owner settlement / fd close. This matches the lead-requested strengthened contract; the last 93-line source snapshot still rejected pending logical `next` immediately and had no separate physical-read gate, so the strengthened regression is intentionally pending lead implementation. Slow-input cancellation also explicitly completes the pending metadata read.
- Lead should integrate and run the focused test / typecheck only when authorized for the full batch. No worker execution result should be reported as a pass.
