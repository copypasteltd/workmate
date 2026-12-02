# 212 font measurement review

## Verdict

**Confirmed root: shared native font identity + non-alias-scoped removal invalidates the independent fixture alias.** Not registration-time wrongface, not floating epsilon, not a demonstrated wrap off-by-one. This is both the immediate oracle-lifetime failure and a real production GlobalFonts ownership side effect; do not close it as “tests wrong.” No security exploit claimed.

## Actual primitive evidence

[Complete machine-readable evidence](<font-measurement-review.json>) and [isolated probe](<font-measurement-review-probe.cjs>). Node v24.21.0, win32/x64, @napi-rs/canvas 1.0.13, exit 0, empty stderr. Both font SHA256 values asserted before registering. Probe only uses real canvas primitives; it never imports renderer/tests. It uses UUID aliases and finally removes only its own keys.

|40px sample|Pinned active 400|After removal of B, A400|Pinned active700|After removal of B, A700|
|---|---:|---:|---:|---:|
|中|39.999969482421875|31.11328125|39.999969482421875|31.11328125|
|i中W文|126.11988830566406|111.09375|128.7598876953125|113.33984375|
|e + combining acute|22.15997314453125|17.75390625|23.239974975585938|17.75390625|

A/B register the identical SHA-pinned bytes under distinct aliases: **all six measured strings match exactly while both are registered**. Calling removeBatch with **only B keys** changes A has=true to false and yields fallback metrics in reused and fresh contexts. Re-registering C restores pinned C metrics but does not restore A. Exact keys/typefaceIds, accepted font strings, and all before/after stages are preserved in JSON. Scalar cmap/hmtx independently gives CJK glyph2792, UPM1000, advance1000 (nominal40px); tiny native scale difference is unrelated to the large fallback shift.

## Source and raw trace

- [Fixture](<../../workmate/backend/tests/editable-design-font-wrap-212.test.ts#L44-L65>): registers independent Prepared212 aliases once and reuses context across many render calls.
- [Production registration](<../../workmate/backend/src/editable-design-render.ts#L477-L502>): same pinned faces registered as new CPEditable aliases, measures via those families.
- [Production cleanup](<../../workmate/backend/src/editable-design-render.ts#L520-L522>): finally removeBatch(registered) removes shared identities, not just that registration's aliases.
- [Wrap](<../../workmate/backend/src/editable-design-render.ts#L155-L190>): exact > width, including incoming grapheme check. Do not weaken.
- [Original raw failures](<checks/render-regression-v1/stdout.log#L51-L104>): 3/6 glyph wider than box; 4 actual i中W,文 vs expected i中W文.

### Why specifically 3/4/6 fail

- **3:** 400 w is pinned when first computed. Rendering later removes both faces; 700 w becomes fallback31.11328125, whereas next render measures pinned39.999969482421875 and rejects. No proof first400 boundary fails.
- **4:** first400/left w is pinned126.11988830566406; later center/right iteration uses fallback111.09375 and next renderer wraps pinned126.11988830566406 into i中W/文.
- **6:** first400 é cluster is pinned22.15997314453125; after cleanup, later700 width is fallback17.75390625 but next render sees pinned23.239974975585938 and rejects.
- **1/2/8 pass:** threshold20 distinguishes i (~11) versus 中 (31 fallback or40 pinned) in either state; widths1/20/80 avoid the exact threshold shift. A passing coarse invariant does not validate face identity.
- **5/7 pass:** width180 / newline normalization / glyph-domain rejection / vertical-height formulas are insensitive to this exact-font width drift.

## Minimal proposal (not implemented)

**Product source proposal:** SHA-keyed once-only process-lifetime registration for the two immutable static faces, stable separate400/700 aliases; no per-call native removal, cleanup only when all consumers have stopped at shutdown. This bounds registrations to two rather than leaking per-UUID aliases. If ownership cannot cover other native users, isolate canvas in its own process. Current per-render register-to-finally block is synchronous: no unsupported concurrency/race claim; deletion of another live alias is already directly reproduced.

**Oracle preservation:** Keep exact equality, nextDown, positive combining coverage, and all native PNG/editable output checks. Independent oracle should live in a child process, or be a complete immutable real-native measurement snapshot built before any render (both weights and emitted-line candidates); never measure through an alias removed by production. Assert presence/face sentinel at actual measurement boundary. Do not “fix” by epsilon, looser width, skipping weights or candidates, mocks, or copied wrap. Test-only oracle isolation is not a fix for the product's shared-alias deletion side effect.

## Scope and falsification

No product/tests changed, no all-renderer or test run, DB/API/services/browser/network/virtualization. Only this primitive probe and the two requested reports written. Probe executed twice, second run records typeface metadata; no effectful operation blindly replayed. Both aliases agree before remove, so registration-time style selection hypothesis is contradicted for measured400/700. Reports do not claim proof of all glyphs or platforms.

## Review of lead's proposed scoped implementation

Accepted in principle: process-lifetime cache of exactly the two SHA-pinned static faces, stable reserved weight-specific aliases, no per-render unregister, no clear-all, and ensure/reload only when an alias is missing. The source set is closed: no arbitrary fonts, attacker-selected alias, unbounded digest map, or per-request UUID registration. Recompute/verify bytes SHA before native registration; retain 400/700 separation and fail closed if register/alias presence fails. Because the measured section is synchronous, avoid adding an await between ensure and native use or claiming a mutex is needed without evidence. GlobalFonts.has alone establishes name presence, not byte identity: stable names must be reserved from other internal registrations.

The lead's test plan—bootstrap with a generous real production render, extract its actual SVG family, then independently measure native widths through that live family without any fixture register/remove—is compatible with the measured layout contract and avoids deleting another owner. Preserve all eight tests, exact/nextDown boundaries, non-vacuous combining input, both weights, emitted-line widths, and native output checks. **Face identity must remain an independent assertion:** a shared wrong/fallback family could otherwise make both layout and same-family oracle agree. Assert family presence at every measurement, SHA-pinned output metadata, distinct live weight families and a pinned-face sentinel (or an independent isolated native oracle) so a fallback cannot silently validate itself. Assert the families remain live after sequential/multiple/concurrent calls; validate registry growth is bounded relative to baseline, never clear global fonts. Parallel Promise calls alone do not prove simultaneous native sections, but still verify no lifetime invalidation.

Known residual limit: a foreign native consumer removing the same typeface can still invalidate a process-lifetime alias. With only trusted closed-source font owners, document ownership and ensure before use; if independent arbitrary owners must coexist, use process isolation. This review has not run the proposed source/tests or declared them passing.
