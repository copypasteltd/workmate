# Privacy fix review — development-220

## Result

**STATIC REVIEW: no confirmed new security finding in the bounded six-file privacy batch.** The historical default-email-name leak is not reproduced by the currently reviewed projection. This is not runtime acceptance, a full admin audit, or evidence that all privacy variants are eliminated.

- Root: D:/dev/copypaste/企业agent. Review started from supplied time 2026-12-02 21:27:17 +08:00. Last source review was at approximately 21:31:33 +08:00 (256 seconds), then source inspection stopped at six actual files. Report writing finished at 21:35:24 +08:00 (487 seconds total): **the requested seven-minute total cap was exceeded by about 67 seconds in reporting overhead**; no investigation or source expansion continued after the source stop.
- Mode: local file read/grep only. No test, build, database, application, shell/process, browser, network, virtualization, or SQL-string mock was executed.
- Skills loaded: security-review, fp-check, variant-analysis. Their documentation references and existing control reports are not additional product source files.
- Product/test writes: **none**. Only this Markdown report and its JSON counterpart are written.
- Results: **0 new TRUE POSITIVES; 5 scoped hypotheses refuted by current source; 2 runtime/coverage holds.** A refuted hypothesis below means the named failure mechanism was blocked, not blanket security certification.

## Baseline and exact-match calibration

The historical control is [contact-code-refutation.json](<D:/dev/copypaste/企业agent/analysis/development-218/contact-code-refutation.json#L10-L14>), with the specification boundary recorded in [contact-spec-refutation.json](<D:/dev/copypaste/企业agent/analysis/development-218/contact-spec-refutation.json#L41-L74>). These are earlier reviewers' evidence, not a new read of authentication or specification source.

Original root cause: absent an explicit name, a system-derived email local-part was exposed as display_name alongside a masked_contact retaining the entire domain. Full contact could therefore be reconstructed despite contact.read being absent. A separate raw-name search could preserve a restricted-information oracle even after DTO redaction.

The exact old outward assignment is not present in the current directory DTO: it uses the SQL-authorized column and checks its type, [admin-directory.ts:162–175](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L162-L175>). Raw before.display_name remains intentionally internal in [admin-accounts.ts:268–280](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L268-L280>); it is not by itself evidence of an outward leak.

## Scope / evidence inventory (six actual files)

1. [admin-user-projection.ts:1–11](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-user-projection.ts#L1-L11>): complete helper.
2. [admin-read-scope.ts:1–79](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-read-scope.ts#L1-L79>): complete current ReadScope leaf.
3. [admin-directory.ts:1–619](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L1-L619>): directory imports/re-exports, DTO, list and detail; targeted late slices reconfirmed the main SQL.
4. [admin-data-snapshot.ts:1–157](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L1-L157>): complete capture/projection/fingerprint implementation.
5. [admin-accounts.ts:1–808](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L1-L808>): targeted imports, authority, publicAccountBefore, preview/compare, account-control/account-review. Not all account logic was re-audited.
6. [admin-data-jobs.ts:1–1032](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L1-L1032>): targeted imports, preview capture, sameTargets, confirmation recapture, fresh, and download. Unread regions are not certified.

The accounts file changed during this review (observed total 792 → 808 lines). Final cited regions were reread after publicAccountBefore landed; no transient raw-before hypothesis was promoted as a finding. No immutable release snapshot or repository diff was acquired.

## Findings / refutation details

### H1 — Reusing contact/display SQL could shift placeholders or inject search text

**FALSE POSITIVE for the reviewed construction; severity informational; confidence high for static allocation.**

- ReadScope.arg appends exactly one value and returns its numbered placeholder ([admin-read-scope.ts:8–11](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-read-scope.ts#L8-L11>)).
- Directory list builds contact once, then display from that SQL string at line 383; those strings can repeat in SELECT and WHERE without rerunning arg. One term placeholder is allocated for both public-display and authorized-email branches at lines 390–392; subsequent scope/asof/cursor/limit args continue on the same instance ([admin-directory.ts:382–405](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L382-L405>)).
- Detail likewise uses one ReadScope and its final values array ([admin-directory.ts:440–445](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L440-L445>)).
- Export search uses a sentinel in fixed internal SQL and replaces every sentinel with one allocated escaped term ([admin-data-snapshot.ts:58–75](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L58-L75>), [admin-data-snapshot.ts:131–142](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L131-L142>)). Repetition is intentional; no raw q or permission label is interpolated as SQL input data.
- publicAccountBefore allocates target id and historical name, then allocates the contact predicate on the same scope; the name is a text parameter in a derived u alias ([admin-accounts.ts:150–161](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L150-L161>)).

Attacker-controlled q/name cannot reach SQL syntax on these paths. This refutes parameter-index drift/injection here; actual PostgreSQL preparation/typing remains unexecuted.

### H2 — Redacted DTO but raw-name/email search still leaks the old local-part

**FALSE POSITIVE for the old known variant; severity informational; confidence high static / PostgreSQL execution unverified.**

The SQL helper preserves contact-authorized display behavior but replaces empty/whitespace names, ASCII-casefolded local-part equality, contained full row email, or email-looking names with an id-derived neutral alias ([admin-user-projection.ts:4–10](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-user-projection.ts#L4-L10>)).

Directory list uses exactly that display expression for both output and q, and raw email is only searched under the exact same row contact predicate. WHERE is evaluated as the selection before ORDER/LIMIT ([admin-directory.ts:383–405](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L383-L405>)). Export users search/projection shares the helper, uses the same contact predicate, and is selected before its fixed export limit ([admin-data-snapshot.ts:52–76](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L52-L76>), [admin-data-snapshot.ts:135–155](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L135-L155>)). Preview returns t.row, not an independent raw-name sample ([admin-data-jobs.ts:251–257](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L251-L257>)). Detail feeds the same SQL columns to userDto ([admin-directory.ts:440–455](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L440-L455>)).

Symbolic, not executed: name=mira.quill and email=mira.quill@example.test with contact=false takes the local-part equality branch and yields 用户-<24 hex from id>, not mira.quill; search for the restricted local-part cannot use the raw name/email branches. Searching the public alias is intended. This does not prove exhaustive handling of every possible Unicode or malformed historical email/name.

### H3 — Row contact/deny or no-membership global behavior weakened during extraction

**FALSE POSITIVE as a demonstrated weakening in the reviewed current logic; severity informational; confidence medium-high static.**

- Global deny suppresses has(key), and global(key) also requires a global allow ([admin-read-scope.ts:12–32](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-read-scope.ts#L12-L32>)).
- scope emits positive scope tests and explicit tenant/project deny tests ([admin-read-scope.ts:34–45](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-read-scope.ts#L34-L45>)).
- userField requires noDeniedMembership, and both users.read and the requested field on the membership path. A user with no memberships requires both global field authority and global users.read ([admin-read-scope.ts:53–63](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-read-scope.ts#L53-L63>)).
- Thus global users.read alone does not grant contact; a relevant contact tenant/project deny remains a veto even if another membership is readable. Directory SELECT, q and DTO consume the same row-level result.
- Export additionally requires users.read and export row permission; contact is still separate ([admin-data-snapshot.ts:31–36](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L31-L36>), [admin-data-snapshot.ts:52–75](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L52-L75>)).

This review did not reread admin-access, project/membership DDL, or runtime bindings, and did not compare the moved class byte-for-byte to a pre-change revision. The parent-provided exact-move fact is not independently upgraded into an authenticated diff claim. This is not a fresh general audit of legacy scope semantics.

### H4 — Old export bytes remain downloadable after projection changes

**FALSE POSITIVE for the known projection-changing records; severity informational; confidence high static.**

captureDataExport fingerprints canonical({source_hash,row}), so projected display changes affect the fingerprint even if stored users fields/version do not change ([admin-data-snapshot.ts:138–155](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L138-L155>)). Preview captures this representation; confirmation recaptures the original ids and compares full target facts ([admin-data-jobs.ts:147–154](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L147-L154>), [admin-data-jobs.ts:427–438](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L427-L438>)).

Download first checks fresh access and download authority, then recaptures with downloading=true and the succeeded item ids, and compares id/version/fingerprint. A mismatch throws EXPORT_CHANGED **before** old encrypted row bytes are decoded into CSV ([admin-data-jobs.ts:720–768](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L720-L768>), [admin-data-jobs.ts:807–815](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L807-L815>)). Binding changes are independently rejected by accessHash ([admin-data-jobs.ts:293–300](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L293-L300>)).

No data-model, crypto-helper, database transaction implementation, or actual historical export was run; the conclusion is conditional on the documented canonical/hash and database contracts, not a runtime reenactment.

### H5 — Fix mutates stored name/auth, changes object identity, or introduces a new direct import cycle

**FALSE POSITIVE for the reviewed additions; severity informational; confidence high static for the observed edges.**

- The projection helper only returns SQL; its neutral display depends on a fixed namespace plus u.id, not email/name, permission-set order, or a random per-request seed ([admin-user-projection.ts:4–10](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-user-projection.ts#L4-L10>)). Public DTO id remains row.id ([admin-directory.ts:165–175](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L165-L175>)). A 24-hex suffix is a 96-bit truncated digest: deterministic stability is established, not mathematical collision-free uniqueness.
- publicAccountBefore returns a copied object overriding display_name only; raw preview payload is stored before outward sanitization ([admin-accounts.ts:150–161](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L150-L161>), [admin-accounts.ts:519–552](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L519-L552>)). Raw optimistic comparison remains unchanged at [admin-accounts.ts:473–480](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L473-L480>). Account-review sanitizes outward before at [admin-accounts.ts:792–797](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L792-L797>).
- Account-control uses the same SQL projection rather than row.name for users ([admin-accounts.ts:708–744](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L708-L744>)).
- accounts imports ReadScope and projection leaves directly (lines 26–27), while directory re-exports the original symbols (lines 46–47). The new ReadScope binding import is explicitly type-only, with typeof only in a type alias ([admin-read-scope.ts:1–2](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-read-scope.ts#L1-L2>)). This does not create accounts → directory → accounts through the new helper, and avoids a runtime read of bindings during leaf initialization.
- No new UPDATE is introduced in these projection functions. Existing explicit profile/status commands still mutate name/auth when commanded; this review does not claim those legacy operations were removed.

## Runtime / coverage holds for parent native acceptance

1. **PostgreSQL semantics (UNKNOWN, not a TP):** exact server support and behavior of sha256/convert_to/encode, the POSIX regex bracket/range syntax, backslash ESCAPE behavior, collation/ILIKE, and parameter inference for the repeated expressions were not executed. In particular, SQL-string mocks would not establish these facts. Parent should prepare/execute the real read-only queries under its native test authorization for no-contact, authorized-contact, global deny, overlapping tenant/project deny, and no-membership users.
2. **Acceptance breadth (UNKNOWN, not a TP):** native verification should compare list/detail/account-control/export preview/download for local-part, ASCII case variants, full email inside display, empty/ASCII whitespace and ordinary public names; check query selection before limits and confirm pre-fix affected exports fail EXPORT_CHANGED. Stable object ids/auth/name and alias after a display/email edit should be checked without assuming the alias is an authentication identity. Parent should finish outward history sanitization outside these six files; no broad admin sweep was attempted.

No runtime exploit, real deployment role assignment, production affected-record count, global response-hook property, or all-repository cycle absence is asserted.

## Bounded variant methodology

| Stage | Pattern / question | Tool | Outcome |
|---|---|---|---|
| Control | Original email-local-part + domain reconstruction | Read prior control JSON | Historical static TP retained as control only |
| Exact | Directory display_name raw/fallback assignment | Read current DTO | No longer outward; SQL-authorized projection required |
| Expansion 1 | Same display/contact expression in list/detail/export/account-control | Read six named source files | Shared helper confirmed; no extra admin files read |
| Expansion 2 | q before limit, placeholder reuse, export fingerprint/download | Read + exact-file grep | Named bypass hypotheses refuted; runtime holds explicit |
| Stop | All admin names/history/import transitive sweep | Not performed | Six actual-source cap reached; no scope expansion |

One initial grep regex ending in hash( was rejected as malformed before content search; corrected once to a literal alternation. No conclusion was drawn from that failed search.

## Regression guidance (not implemented)

Use a native PostgreSQL-backed gate, not SQL-string snapshots: for a fixture whose old default display reconstructs the full email, compare public directory/export/account-control rows with and without contact permission; assert q cannot select on a restricted raw name/email; assert changing projection alone invalidates an old export before old bytes are served. A static guard may require every users display/search surface to call directoryUserDisplaySql, but it cannot prove row-scope correctness or SQL validity.

JSON counterpart: [privacy-fix-review.json](<D:/dev/copypaste/企业agent/analysis/development-220/privacy-fix-review.json>).
