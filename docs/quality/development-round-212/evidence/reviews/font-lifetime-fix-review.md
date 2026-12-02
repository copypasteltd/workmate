# 212 font lifetime fix — independent source-only review

## Verdict

**APPROVE scoped fix; no blocking finding in the requested latest ranges.** It addresses the directly reproduced production-caused alias invalidation, without changing wrapping arithmetic or weakening exact-width properties. This is not runtime verification or a claim of foreign registry isolation.

## Reviewed implementation

- [Static faces and lifetime state](<../../workmate/backend/src/editable-design-render.ts#L40-L68>): closed400/700 SHA descriptors; Map keyed by the two weights; stable family includes pinned SHA+weight. Reuse requires both cached key and present alias; missing alias re-registers and replaces that weight's key. No arbitrary font, request-controlled alias, unbounded UUID/digest map, or global registry clear appears here.
- [Registration/use boundary](<../../workmate/backend/src/editable-design-render.ts#L489-L522>): after loading fonts, ensure and native wrap/outline/PNG preparation run without an intervening await. The old per-render finally/removeBatch is gone. Persistent registration therefore survives return/rejection instead of removing a different active consumer's native identity. Public editable-family substitution is preserved.
- [Independent oracle](<../../workmate/backend/tests/editable-design-font-wrap-212.test.ts#L45-L67>): retains independent actual-byte/SHA-checked aliases and real native measurement; every measure asserts alias presence. This is **stronger independence than the earlier proposed same-SVG-family oracle** and resolves the fallback self-validation concern for the demonstrated lifecycle defect. The fixture still cleans only its own keys.
- [New regression](<../../workmate/backend/tests/editable-design-font-wrap-212.test.ts#L190-L207>): records mixed/combining sentinels for both weights before renderer; checks unchanged metrics after bootstrap and three Promise rounds; asserts exactly two fixed production aliases. Comment accurately avoids claiming synchronous native blocks overlap.

## Why this closes the demonstrated root

[Prior actual primitive evidence](<font-measurement-review.json>) showed A/B aliases share typefaceIds; removing B keys invalidates A and changes widths to fallback. Latest product no longer removes B on each render. A survives its independent oracle lifetime; stable B is reused. A fixture's eventual cleanup can remove both shared native identities, but next product call observes !has(B) and reloads its fixed two faces. That is expected recovery, not unbounded retention. No tolerance is needed.

## Necessary retained limits

1. Foreign same-byte native remove/removeBatch/removeAll can still invalidate stable aliases; this fix does not isolate third-party removal and must not claim it does.
2. GlobalFonts.has proves a name exists, not its exact bytes. SHA-derived stable names need a reserved trusted in-process namespace; hostile alias replacement is not demonstrated or claimed prevented.
3. Fixture own-key cleanup is still not native alias isolation. Only measure within its live lifetime; re-ensure handles the product's later call.
4. Map retains at most two active weight keys. Do not generalize to arbitrary-font/unbounded digest cache or restore per-call UUID registrations without a separate ownership design.
5. Promise.all verifies lifetime/boundedness under async calls, not actual simultaneous synchronous drawing. The test says this explicitly.

## Scope

[Machine-readable review](<font-lifetime-fix-review.json>). Follow-up only read requested latest source/test regions; no source/test changes, no renderer/test/probe execution, no DB/API/services/browser/network. Original boundary/nextDown and admitted-positive tests were read during initial diagnosis; this follow-up does not re-run or independently claim them passing. Existing font-loader SHA validation internals are unchanged assumptions, not newly executed evidence. Integrator should attach its separately authorized runtime results.
