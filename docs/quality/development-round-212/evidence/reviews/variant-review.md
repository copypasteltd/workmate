# Development 212 — bounded variant review

## Result

**0 confirmed new non-editable instances; overall status: PARTIAL, not “all safe”.** Source-only review of four actual source files (cap: six). No new candidate with a valid unchecked-overwide-line sequence survived local callee/caller analysis. Runtime/font validation was expressly not performed.

Loaded variant-analysis, audit-context-building and security-review. Further subdelegation was unavailable at the delegation-depth cap; compact function/caller records are retained below instead.

## Known root and current observation

Parent supplied the prior runtime-confirmed issue and 211 publication context (backend 80c46b7, main/docs e419d22, desktop 3580944); those commit identities were **not independently queried**. The violated invariant is: after flushing a narrow nonempty prefix, the next grapheme must not become a new line if it alone exceeds the box width.

In [editable-design-render.ts:155–190](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-render.ts#L155-L190>), the working tree already contains the lead-owned 212 condition:

```ts
if (context.measureText(current + part.segment).width > layer.w) {
  if (!current || context.measureText(part.segment).width > layer.w)
    throw unavailable(
      `Text ${layer.id} contains a glyph wider than its box`,
    );
  lines.push(current);
  current = part.segment;
} else current += part.segment;
```

The reviewer made no product or test edits. This is an observation of the mutable working tree, not an independent runtime certification.

## Actual caller/callee triage

| Implementation | Observed local chain | Exact-root verdict |
|---|---|---|
| [creative-matrix-layout.ts:51–147](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-matrix-layout.ts#L51-L147>) | renderMatrixUnit → block → wrap → validated TextNode[] | Ruled out; informational; high static confidence |
| [video-render.ts:129–177](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L129-L177>) | drawStill → drawText → textLines → fillText | Ruled out; informational; high static confidence |
| [media-effects-render.ts:225–269](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-render.ts#L225-L269>) | preflightMediaEffect → caption → all-lines validation → fillText | Ruled out; informational; high static confidence |

### Creative matrix, including SVG

[wrap:53–85](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-matrix-layout.ts#L53-L85>) defines fits using max(advance width, actual bounding width) ≤ width−2. After a word overflow flush, the word is checked by itself; its grapheme fallback always executes `if (!fits(segment)) return null` before append. Thus narrow-prefix + overwide-grapheme does not produce an accepted unchecked line. [block:106–140](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-matrix-layout.ts#L106-L140>) rejects null, retries font sizes and checks final node bounding boxes.

[renderMatrixUnit:221–262](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-matrix-layout.ts#L221-L262>) calls block for all four copy fields. [Canvas/SVG output:288–297](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-matrix-layout.ts#L288-L297>) uses those same checked nodes; SVG serialization here is **not a separate unchecked wrapper**. No independent statement is made about every SVG implementation.

### Video

[textLines:135–144](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L135-L144>) does initially assign the overflowing grapheme to line after a flush, but immediately and unconditionally measures the resulting line and throws VIDEO_TEXT_OVERFLOW. The empty-current path also reaches that check. [drawText:163–177](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L163-L177>) calls this callee before drawing; [drawStill:222–298](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L222-L298>) supplies brand, headline, body, CTA and caption fields. Early rejection instead of smaller-font retry is not the root under review.

### Media effects caption

[caption:238–255](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-render.ts#L238-L255>) iterates code points, not graphemes. Its intermediate assignment resembles the old bug, but final `lines.some(s => !s || ctx.measureText(s).width > width * 0.86)` rejects every oversized line before drawing. An oversized character after a narrow prefix is eventually flushed or appended at loop end, then caught by this aggregate validator. [preflight:301–305](<D:/dev/copypaste/企业agent/workmate/backend/src/media-effects-render.ts#L301-L305>) calls caption with parsed input and actual output dimensions. A second call at line 433 was found by grep; its complete enclosing chain was not read. Combining/ZWJ preservation is a separate unassessed property, not a confirmed variant.

## Search and coverage ledger

1. Working directory was verified by working_directory and native pwd. The initial backend/src guess failed; one immediate directory listing and the parent’s explicit correction resolved workmate/backend/src. Root instructions were absent as expected; applicable guidance was read from [project instructions](<D:/dev/copypaste/企业agent/workmate/main/AGENTS.md>). No recursive root glob occurred.
2. Narrow source grep `measureText|Segmenter|wrapText`, include `*.ts`, returned **14 matching lines across the four source files above**. All four were read. wrapText itself produced no line in that inventory.
3. Scoped caller/SVG grep with include `{media-*,creative-matrix-*,video-*,editable-design-render}.ts` returned the local calls used above. A regex-escaping attempt was rejected; character-class parentheses corrected it.
4. Requested media-text-layout.ts: direct read at the supplied source location returned not found; src-scoped `**/*text*layout*` glob returned no paths. This is an **unresolved location**, not proof the module is absent across the project.
5. Src-scoped SVG-name glob timed out after 30 seconds. A separate external-caller grep also timed out after 30 seconds. Neither was repeated. Those results prove neither completion nor absence; external entrypoint and independent SVG coverage remain **partial/unknown**.

## Findings and remaining uncertainty

Confirmed-new finding list is empty. Three local implementations are ruled out **only for unchecked oversized-line emission from this root cause**. Full backend safety, all entrypoint reachability, all font behavior, and all SVG paths are not certified. No security exploit/severity escalation is inferred from a layout correctness defect.

Follow-up, if separately authorized: obtain the precise media-text-layout location and finish bounded external caller/SVG inspection. Preserve the current single-condition editable fix under lead ownership; this review identifies no additional product change.

Preventive rule specification only: a wrap overflow that assigns the next segment to a new line must have a standalone segment-fit guard, an unconditional resulting-line check, or aggregate all-lines validation before render/export. No rule, test, or configuration was installed.

## Execution constraints

Only this report and its [JSON evidence ledger](<D:/dev/copypaste/企业agent/analysis/development-212/variant-review.json>) were written. No tests, DB, API, provider, service, browser, virtualization, font loading/measurement/rendering, push, product changes, or test changes were performed.
