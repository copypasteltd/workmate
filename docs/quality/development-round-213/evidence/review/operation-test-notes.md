# Operation test notes — development 213

- Scope: only `workmate/backend/tests/creative-package-operation-213.test.ts` plus this optional analysis note. No production, other test, QA, documentation or package changes.
- Read actual 56-line helper contract before writing. Uses existing `node:test` / `node:assert/strict` tooling; no dependencies added.
- Whole batch contains 27 expanded obligations. The finite 1–20-page domain is exhausted with varied binary payloads; private snapshot isolation is checked after mutating original generator input, first-return names, buffers and arrays.
- Scope isolation checks actor, tenant, project, creative and version independently on both empty and prepared state. These values model fresh live validation; helper tests do not prove or replace native route/auth/revocation regression coverage.
- Covers changed dependency identity, one-use consumption, idempotent clear, busy concurrent rejection, clear during await, original generation error identity and independent requests. Busy rejection does not claim to invalidate the legitimate already-running generation.
- Security bounds are independently pinned: 20 pages, 100MiB aggregate preview bytes, 180000ms operation budget. Exact byte acceptance and aggregate +1-byte rejection use actual Buffers with shared fixture backing to limit memory.
- Cancellation covers already-aborted input (zero generator calls), abort/deadline while awaiting and abort before cached delivery. Native `AbortSignal.timeout` is intercepted with `t.mock.method`; tests never wait 180 seconds.
- Mocked Date.now checks the CPU-only 179999ms / 180000ms boundary. First deadline versus first disconnect remains 504 versus 499 after both abort. Unrelated errors, DOMExceptions and TimeoutError-name impostors retain exact identity while the operation is live.
- Execution status: written only. No tests, typecheck, formatter, build or native auth suite executed; caller lead owns whole-batch verification.
