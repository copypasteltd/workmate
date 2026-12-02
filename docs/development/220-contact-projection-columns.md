# 220 · Contact-safe display and user-list visible columns

Backend0.5.23 / Admin0.5.5 / schema169。联系字段权限保护组合后的资料，不仅contact属性：默认email-local姓名不再与masked domain组合恢复邮箱。统一SQL安全投影用于list/detail/search/export和outward account controls/preview；ReadScope精确搬移到type-only依赖leaf并保留旧re-export，权限表达式不变。storedname/internal before/financial facts保持原样。

The row-authorized SQL display projection replaces empty/email-derived/email-bearing names with a stable user-ID alias only without contact authority. Independently public nicknames and authorized originals remain. Historical same-value voluntary/default names cannot be distinguished; both are conservatively projected. Preview and download recapture current projection fingerprints before releasing old encrypted bytes.

用户主表新增native可见列选择；名称必选、八字段allowlist、头/体同源。仅pageview，不改变行选择、网络请求、权限或导出；reset恢复默认。Native checkbox/label/fieldset保留键盘语义。

Complete batch:40Admin＋52native=92distinct titles;20source-build steps. First type error and48/4native failures are retained; only legacy fixture path/ordinary approval actors and raw-source-only premise corrected. No production policy, guard or original assert weakened.

[完整原证据、实图与限制 / Evidence, actual screenshots and boundaries](<../quality/development-round-220/README.md>) · [原未闭合 / Remaining](<../quality/development-round-220/remaining-work.json>)。
