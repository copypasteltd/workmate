# REQ-101 bounded supplemental static review

**partial · confirmed 0 · candidate 0 · runtime actual 0.** Read cap reached: 6/6 actual spec/source files. No more source reads.

Authority: [authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-221/authority-bindings.json>#L1578), exact JSON Pointer `/requirements/5`, complete row L1578–1868 parsed programmatically. Specification: [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>#L223). Full qualification and original acceptance remain open.

## Observed implementation chain

- Receipt recording/confirmation posts no credit. Receipt requires subject-bound active evidence, reference, amount and actual time; confirmation rechecks reference/version/digest. Same-person verification has an explicit enableSuperAdminDirect exception, not an unconditional two-person guarantee. Evidence: [admin-payments.ts:38-54,64-109,224-289,314-399](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-payments.ts>#L38); [payment-records.ts:27-51](<D:/dev/copypaste/企业agent/workmate/backend/src/payment-records.ts>#L27).
- Top-up calls confirmedPayment; callee rejects wrong account/mode, unconfirmed or already-posted receipt, unequal amount, invalid/changed evidence. Gift is a separate command; preview says no payment received. Actual fund implementation remains unread. Evidence: [admin-fees.ts:47-62,289-301,397-415,583-588](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts>#L47); [payment-records.ts:86-124](<D:/dev/copypaste/企业agent/workmate/backend/src/payment-records.ts>#L86).
- Refund write caller locks account, checks current authority and inspectRefund. Cash callee requires original posted confirmed top-up, matching account/mode/evidence and paid lot. Cumulative ceiling subtracts paid and held refunds; availability/reserves also limit it. Apply only reserves cash and returns reconciling. Evidence: [admin-fees.ts:157-201,335-336,601-690](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts>#L157); [billing-refunds.ts:41-125,271-320](<D:/dev/copypaste/企业agent/workmate/backend/src/billing-refunds.ts>#L41).
- Cash outcome requires known amount/reference/evidence/time; balance compensation is rejected as external cash. Closed/version/future-date checks apply; over-remaining or invalid observed outcomes become mismatch. Unknown/mismatch append events and remain reconciling. Only paid/not_paid release holds; paid appends negative ledger entry linked to original and closure. Evidence: [admin-refunds.ts:31-50,186-311,313-449](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-refunds.ts>#L31).
- Balance fallback requires original consumption and complete source attribution, caps cumulative refunds, handles unpaid credit cancellation or original repayment sources, appends compensation/source-part records, and separately expires already-expired gifts. It is represented as compensated, with no cash payout. Evidence: [billing-refunds.ts:127-269,322-385](<D:/dev/copypaste/企业agent/workmate/backend/src/billing-refunds.ts>#L127); [admin-refunds.ts:62-99,225-230](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-refunds.ts>#L62).

## Negative paths and revocation boundary

- Approval path rechecks reviewer authority and original actor authority, expiry, policy, frozen payload and source snapshot; reject cancels without apply. Lower permit/session helper internals and decision caller were not opened. Evidence: [admin-fees.ts:786-855](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-fees.ts>#L786).
- Refund outcome authority precedes replay and checks both reconcile/refund; stale or missing evidence is rejected by actual paymentEvidence callee. enableSuperAdminDirect is explicit counterevidence against asserting universally independent reviewers. Evidence: [admin-refunds.ts:193-216,238-270](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-refunds.ts>#L193); [admin-payments.ts:339-344](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-payments.ts>#L339); [payment-records.ts:27-51](<D:/dev/copypaste/企业agent/workmate/backend/src/payment-records.ts>#L27).
- Invalid source, spent/reserved funds, incomplete historical attribution, legacy credit and unallocatable credit are rejected rather than silently treated as cash/zero. Evidence: [billing-refunds.ts:48-110,127-154,173-257](<D:/dev/copypaste/企业agent/workmate/backend/src/billing-refunds.ts>#L48).

## Unknown and preserved boundaries

- funding-journal-lower-callees: billing.ts fund/billingAccount and billing-events.ts billingEvent not opened due six-file cap. Full append-only accounting, grant internals and every alternate funding entry point are unknown.
- authority-lower-callees: permit, requireSensitiveAdmin, lockAdminAccess, current actor/session validation, enableSuperAdminDirect and outer approval decision caller not independently read. Full revocation/concurrency guarantees remain unknown.
- database-runtime: No schema/migrations/transaction isolation/runtime inspected. Concurrent cumulative cap and rollback behavior are not dynamically verified.
- supplier-historical-three: Three historical supplier unknowns remain open. Only genuine request-specific supplier invoice/usage/amount/reviewer/final accounting evidence may close; no API or vault accessed.
- full-qualification: Full refund/revision/difference/reservation/plan/individual-enterprise/media-team/production financial matrix and original full acceptance stay open.

Positive implementation evidence is not a candidate finding. No concrete spec/source divergence was supported within this sample; no independent double refutation was performed, so no confirmed finding is claimed.

215 published 54/20, 220 privacy development, original 102/32/89, 061–072 undetermined, 059 optional and REQ095 original 12 accepted all remain unchanged.

Only these supplemental files were written. No tests/build/app/DB/API/process/network/browser/virtual/vault operations, production/test/QA edits or tree hashing. Authority first-read window and rejected read-limit deviations are recorded in the [JSON](<D:/dev/copypaste/企业agent/analysis/development-221/supplemental-REQ-101.json>); neither is treated as evidence.
