# REQ-058 — supplemental static review, round 215

**FINAL: partial / unknown. No confirmed new finding; original acceptance remains open.** Five actual specification/source files were read (plus one authority file). Stop was imposed at the time boundary; the seven-file ceiling was not exceeded. No runtime claim, full completion percentage, or qualification signoff is made.

## Authority and preserved scope

Authority is exclusively [additional-authority-bindings.json:6](<D:/dev/copypaste/企业agent/analysis/development-215/additional-authority-bindings.json:6>), requirements.find(id === "REQ-058"), complete row lines 5–402. [01-srs.md:180](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md:180>) actually states: “能力可用性：未接入媒体、未授权账户及离线设备准确标识；失败或未开放的能力不生成虚假的完成结果。” The companion JSON preserves the complete authority row, including owner, current.remaining, current.close_criteria and acceptance, without substituting historical overlay conclusions for original acceptance.

Owner: 产品＋SRE/安全；交付/台账负责人＋QA. original_bounded.status=open; full_scope.status=open. The 102 identifiers, 32 groups, 89 confirmed mandatory, undecided 061–072, optional 059 and REQ095 original 12 accepted are unchanged. Production/rotation/capacity/failure and professional acceptance remain separately open; retained test inbox and local storage remain legitimate choices. SMTP/S3 are not newly imposed requirements.

## One bounded static chain

1. **Page caller:** [operational-readiness.tsx:9](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx:9>) line 9 calls useData with the literal readiness endpoint. Lines 12/14/16/20 distinguish service configuration from professional/production acceptance and display model readiness. Mount and useData transport remain unread.
2. **Declared GET / callee:** [operational-readiness.ts:12](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts:12>) lines 12–16 declare the matching GET with requireAdmin and capabilityAuthority, then read current capabilities. ready is ready && !revoked per version. Lines 24–25 build a media summary from matching profiles and any ready version.
3. **Current selection / negative gate:** [catalog.ts:26](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts:26>) lines 26–60 reads current heads per transaction, rejects runtime-profile mismatch (45–50) and removes deleted profiles (53–59), preventing deleted profile fallback reactivation.
4. **Publication eligibility / revocation:** [capability-releases.ts:287](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts:287>) lines 287–327 requires a passed unexpired validation of the exact document, gateway, data mode, Codex version and binary. A revoked, unready or changed capability is rejected. This is read publication enforcement; it does not establish paid task admission.
5. **Failed verification result:** [capability-releases.ts:1250](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts:1250>) lines 1250–1272 only creates a ready version for passed authorized outcome; an already revoked fingerprint changes outcome to failed/CAPABILITY_VERSION_REVOKED; denied becomes cancelled; only passed gets validation expiry. No invocation occurred.

## Positive implementation evidence

- [operational-readiness.tsx:12](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx:12>) and [operational-readiness.ts:38](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts:38>) explicitly separate configuration/readiness from professional quality, continuity, recovery and production acceptance. These are implementation facts, not candidates.
- [operational-readiness.ts:27](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts:27>) lines 27–30 explicitly distinguish OAuth application configuration from customer authorization. Mail is test_only with the retained inbox. Lines 34–36 keep production qualification separate and support native filesystem storage. No runtime account authorization or device-health claim follows from configuration alone.
- [catalog.ts:769](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts:769>) lines 769–787 requires ready, nonrevoked, matching data mode and gateway fingerprint in the read availability path.

## Candidate only — C058-1

**Unverified hypothesis only: aggregate media readiness and exact execution eligibility use different predicates.** Exact source sequence (not a demonstrated legal-input path): [operational-readiness.tsx:9](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx:9>) lines 9/14/16 → [operational-readiness.ts:24](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts:24>) lines 24–25 → [catalog.ts:764](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts:764>) lines 764–787. The summary uses profile substring matching and any ready version; the read availability path uses exact internal profile keys and data-mode/gateway predicates. The missing verification is whether legal publication constraints and task admission permit any actual mismatched profile to reach a misleading card. No concrete legal profile/configuration trigger was established. An aggregate any-ready card does not promise every capability is ready; this predicate difference alone is not a requirement gap. Root review must determine whether any actionable candidate exists.

Counterevidence already read: page line 12 scopes its readiness label; GET line 16 excludes revoked versions; catalog line 45 rejects runtime mismatch; publication lines 287–327 enforces exact verification. Two independent refutations have **not** been completed (0/2). Therefore this remains an unconfirmed candidate, not a confirmed defect or security claim. Candidate and counterevidence were immediately sent to lead for independent review.

## Unknown boundaries and stop

Paid admission, final task failed/completed settlement, tenant account consent and offline-device enforcement were not followed. The selected chain reaches verification failure/revocation, not the full paid-task result. SQL current-head view predicates, bootstrap provenance, component mount and useData implementation remain unread. Native Codex templates remain unknown. No pin mismatch was executed. Renderer/lib/help or product configuration is not professional qualification. Unconnected/offline media was not described as working or completed.

Initial suggested readiness basenames returned not found; actual operational-readiness files were then located and read in the independent product clones. A preliminary analysis-scoped glob timeout was not treated as absence. Navigation-only grep hits outside read ranges are not implementation evidence.

No tests/build/app/DB/API/process/network/browser/virtualization execution, no product/tests/QA edits, no full-tree hashing, no remote-SHA dependency. Only the requested two supplemental report files are written.

## Read ledger

| File | Actual lines read |
|---|---|
| [01-srs.md:180](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md:180>) | 174–183; REQ-058 only used |
| [operational-readiness.tsx:9](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx:9>) | 1–23 |
| [operational-readiness.ts:12](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts:12>) | 1–40 |
| [catalog.ts:26](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts:26>) | 1–67, 755–799 |
| [capability-releases.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts>) | 1–65, 270–334, 1239–1289 |
| [additional-authority-bindings.json:6](<D:/dev/copypaste/企业agent/analysis/development-215/additional-authority-bindings.json:6>) | Complete REQ-058 row 5–402 |

Original owner and acceptance remain authoritative. This supplemental evidence does not close REQ-058 or change any other requirement.
