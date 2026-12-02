# Development 212 — final focused fix review

## Verdict

**LIMITED — NO OPEN BLOCKER in the reviewed fix.** Independent source-only review; not a global safety statement, whole-requirement reapproval, or runtime/test pass. Loaded security-review and property-based-testing. Only the two final review artifacts were written.

## 1. Font lifetime correction

- [Closed face domain and registration](<../../workmate/backend/src/editable-design-render.ts#L40-L68>): exactly pinned regular/bold faces (400/700); full-SHA/weight-derived reserved stable families; weight-keyed map bounded to two. Neither alias nor cache key accepts request text or arbitrary font input. This is not an unbounded digest/UUID cache.
- [Per-call validation](<../../workmate/backend/src/editable-design-render.ts#L261-L286>) still reads/checks VF and static face SHA values on every render before [ensure/use](<../../workmate/backend/src/editable-design-render.ts#L489-L522>). A cached map entry does not skip validation. Both cached key and GlobalFonts.has are consulted; missing families are re-registered.
- Registration and synchronous wrapping/outlining/PNG preparation have no intervening await. No per-render unregister/remove/removeBatch remains in this production path. The fixed registrations survive success or later render rejection.
- [Existing independent native evidence](<font-measurement-review.json#L1-L19>) confirms same-byte aliases share native typeface identity; removing one consumer's keys invalidated another live consumer. That was an actual cleanup side effect, not proof of incorrect active-alias measurements or a reason to weaken exact floating-point assertions. The current fix removes the demonstrated production-caused invalidation.

**Necessary boundary:** external same-byte remove/removeBatch/removeAll can still invalidate shared native state. This scope cannot safely defend against arbitrary foreign registry removal and does not claim complete isolation. GlobalFonts.has proves alias presence, not bytes; the reserved namespace is a trusted in-process assumption. A later ensure recovers missing aliases, not hostile replacement under the same name.

## 2. Nine font regressions — assertion review, not execution

Read all [nine current cases](<../../workmate/backend/tests/editable-design-font-wrap-212.test.ts#L98-L207>) and their [independent native oracle](<../../workmate/backend/tests/editable-design-font-wrap-212.test.ts#L44-L95>).

- Exact measured boundary and one representable double below remain distinct; no tolerance added.
- Produced tspans are independently measured, not validated by a copied wrapping algorithm; joined copy, explicit paragraph breaks, alignments, weight and output shape remain constrained.
- Supported e + combining acute is positively admitted; admitted > 0 prevents the complex-grapheme check passing with every candidate rejected. Unsupported glyphs are not forcibly admitted.
- Finite min-width/weight/text enumeration asserts bounded per-line invariants and is labeled finite, not whole-Unicode fuzzing.
- Another live pinned-font consumer's mixed/combining sentinel widths are checked after production calls; stable production aliases are exactly two across repeated async rounds.
- Fixture measurement explicitly checks alias presence before measuring. Its final own-key removal is still shared-native-state cleanup, not independent native ownership; no post-cleanup oracle measurement is represented as valid.

No tautological/vacuous blocker found in this bounded property domain. Async Promise.all does not prove overlapping synchronous native draw execution; the test comment says so. None of these cases were run by this reviewer.

## 3. Fixed capability predicate and call ordering

The [14-line predicate](<../../workmate/backend/src/media-effects-capabilities.ts#L1-L14>) checks a closed filter list, exact libx264 token, two scale options, three xfade transition rows and image2 loop. Regex construction uses fixed names, not user-controlled input. Filter flags accept dots/uppercase T/S/C-style markers; six encoder flag columns and CRLF are compatible with the intended listing grammar. No concrete actual-FFmpeg flag false-negative was established.

[Archived old scale help](<encoder-probe-a6e71a94-4937-444f-96cb-b4a1718ce0b4/scale-help.stdout.log#L7-L47>) lacks force_divisible_by; [old diagnosis](<encoder-failure-review.json#L8-L31>) records its native option error plus Unknown filter xfade with exit0. The new checks reject those conditions instead of treating a successful help exit as evidence. [Archived image2 help](<encoder-probe-a6e71a94-4937-444f-96cb-b4a1718ce0b4/image2-help.stdout.log#L1-L9>) shows the expected dashed loop row.

[Profile checks](<../../workmate/backend/src/media-effects-render.ts#L70-L94>) collect only version/list/help output and assert capabilities before returning the existing profile. [Preflight](<../../workmate/backend/src/media-effects-render.ts#L290-L334>) and [actual rendering](<../../workmate/backend/src/media-effects-render.ts#L336-L372>) both call this profile function. The [specialized reviewed request](<../../workmate/backend/src/media-effects.ts#L114-L143>) awaits preflight before enqueueTask. The [four new pure cases](<../../workmate/backend/tests/media-effects-capabilities-212.test.ts#L1-L11>) cover complete/CRLF help, prose/exit0 unknown filters, each required filter/transition removal, scale/libx264/image2 missing entries. They are synthetic predicates, not an end-to-end process/admission test.

**Evidence limit:** [6.1.1 setup readback](<native-media-6.1.1-readback.json>) was read, but lead confirms no raw 6.1.1 help text was retained. Therefore this review does not claim an independent raw-help comparison, complete encoder support, or actual graph execution. Help/list declarations do not prove all decoding/muxing/options work. Actual effectgraph use sites were read; no profile or graph edits were made by reviewer, and no authenticated baseline diff was available.

## 4. Strongest candidate triage — not a scoped bypass

The generic [task create path](<../../workmate/backend/src/tasks.ts#L91-L150>) can [reserve task budget](<../../workmate/backend/src/task-service.ts#L328-L349>) before a model later selects effect_render. Tool exposure depends on video-motion@1.5.0 and tool permissions, not a mandatory media_effect binding; [renderTaskEffect](<../../workmate/backend/src/media-effects-tools.ts#L178-L196>) accepts a missing reviewed binding and still calls renderMediaEffect.

This candidate was sent to lead and closed against the agreed purpose contract: **no unsupported encoder admission applies to specialized exact reviewed-effect requests, not every generic task's future possible tools or existing LLM fees.** All actual effect execution still reaches the second capability guard. No native effect-execution bypass was found. Wording must not claim all generic tasks avoid fees; lead confirmed it will clarify that boundary without broadening policy or gating all roles.

## 5. Cancellation and errors

[Existing run wrapper](<../../workmate/backend/src/media-effects-render.ts#L24-L67>) passes AbortSignal, bounds each help command to 10 seconds/2MB, waits for its owned child close before error translation and gives cancellation precedence. Parallel Promise.all rejection does not itself cancel/join sibling help commands; they retain their individual bounds. No preflight/render temporary directory is created during this capability batch, so no new owned-directory cleanup race was demonstrated here. No blocking new cancellation/error-handling defect confirmed by this source-only pass.

## Limits and handoff

- No tests/typecheck/build, native font/FFmpeg execution, rendering, DB/API/network/browser or virtualization. No product/test changes; original regression set was not re-run or claimed passing.
- Read existing independent failure evidence; did not reproduce it or independently authenticate binary provenance.
- Git diff/rev-parse did not work because selected root/workmate are not Git worktrees; no before/after byte-equivalence claim. No whole-root glob or full-system/requirement review.
- Final unified runtime verification remains the integrator's separately authorized step. This review supplies **no open scoped blocker**, not unconditional safety or delivery acceptance.

[Machine-readable review](<final-fix-review.json>).
