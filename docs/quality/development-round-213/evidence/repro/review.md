# 213 font lifetime: bounded production helper diagnostic

**NOT_REPRODUCED for the authorized exact sequence; partial_runtime_helper.** One actual production-helper child ran once, exit 0, empty stderr, 16,708 ms including TS loader startup (helper 14,825.802 ms). Informational; no confirmed security impact.

| Stage | video GlobalFonts.has | 40px 中 width | i中W文 | AAAA |
|---|---:|---:|---:|---:|
| First loadVideoFont(['中']) | true | 39.999969482421875 | 126.11988830566406 | 96.14712524414062 |
| After production outline cleanup | true | 39.999969482421875 | 126.11988830566406 | 96.14712524414062 |
| Same-input loadVideoFont again | true | 39.999969482421875 | 126.11988830566406 | 96.14712524414062 |

Both calls return family CopyPasteVideo_864727d210d54f25 and SHA 864727d210d54f2537bbe23b3a839436c3992af72de9322af5270897246bd44f. Original fixed font is 11,941,968 bytes, SFNT header 00010000, below both 20,000,000 brand limit and 25 MiB upload limit. Exact SHA assertion passed; inspectBrandFont and assertBrandGlyphs accepted the original bytes and escaped text. Real outlineBrandSVG used alias CPBrand_864727d210d54f2537bbe23b and produced 3,950 bytes of SVG containing path and no text; temporary alias is absent after its finally. No direct registry mutation is present in the diagnostic. Fixed font bytes remained unchanged.

The observed VF path/Buffer production sequence preserves the video alias and metrics. This does not contradict the separate 212 static-font alias observation; this run does not measure native typefaceId identity. Do not promote candidate 213-FL-01 based on the old native result.

Caller evidence is limited to six source files, whose exact SHA-256 values are in [result.json](./result.json) and [review.json](./review.json):

- [assets.ts:159](../../../workmate/backend/src/assets.ts#L159) guards upload with authentication and project write access, bounds multipart to 25 MiB, forwards the actual Buffer to saveAsset, and normalizes font MIME to application/octet-stream (159–206).
- [brand-production.ts:27](../../../workmate/backend/src/brand-production.ts#L27) accepts builtin font or versioned project asset plus declared rights. Its [asset gate:158](../../../workmate/backend/src/brand-production.ts#L158) checks active shared asset, 20 MB and MIME; [fontBytes:249](../../../workmate/backend/src/brand-production.ts#L249) checks byte length/SHA and calls inspectBrandFont. Builtin reads the exact fixed font after loadVideoFont. [prepare:386](../../../workmate/backend/src/brand-production.ts#L386) creates the same CPBrand SHA alias and checks text glyphs; [definition route:404](../../../workmate/backend/src/brand-production.ts#L404) requires authenticated project write and checkBrandDefinition.
- [business.ts:149](../../../workmate/backend/src/business.ts#L149) prepares brand fonts and passes generated SVG plus fonts into outlineBrandSVG (149–196).
- [brand-font.ts:195](../../../workmate/backend/src/brand-font.ts#L195) is the executed registration/conversion/finally helper; [video-font.ts:79](../../../workmate/backend/src/video-font.ts#L79) is the executed loader. [lib.ts:11](../../../workmate/backend/src/lib.ts#L11) supplies Problem and SHA; no service/database is imported by the executed helper dependency chain.

Full upload/storage persistence, actual authorization or database calls, and later business victim render were not exercised. The storage/saveAsset implementation and full application entry chain were not read within the six-file cap. This proves compatible static upload/config checks and a real helper observation, not a complete end-to-end flow or absence of all lifetime bugs. Parent-supplied freeze ea2c188... was not independently resolved: git rev-parse failed at non-repository root because shell workdir did not switch; it was not replayed. Per-file hashes anchor this diagnostic.

Artifacts: [child script](./font-lifetime-child.mjs), [runner](./run-probe.cjs), [raw stdout](./stdout.txt), [raw stderr](./stderr.txt), [execution](./execution.json), [actual result](./result.json), [machine review](./review.json), [escaped input](./input.svg), [actual outlined SVG](./outlined.svg). Input/output SVG are native conversion artifacts, not screenshots. The child has a hard 60,000 ms subprocess timeout; TS cache writes are disabled. Syntax was checked before the one helper execution.

Only this repro directory was written. No product/tests/catalog/old evidence edits, tests, DB, service, provider, browser/network, virtualization, font installation or push. Existing 212 and 213 static evidence remains untouched. Lead should carry this bounded negative result and metrics into next-batch triage, keeping 212 native evidence separate.
