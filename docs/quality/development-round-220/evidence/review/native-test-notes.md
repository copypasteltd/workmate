# Native contact projection tests — FINAL (authored, not executed)

The scoped implementation is [admin-contact-projection-220.test.ts](../../tests/admin-contact-projection-220.test.ts). Only that new test file and this note were written by privacy-native-tests. No production source or existing test was modified. security-review and property-based-testing were loaded; their principles are used for independent alias expectations, explicit boundary classes, storage invariants and current-authority checks. No new dependency was added.

Execution status: NOT RUN. This delegation performed file reads/writes only: no tests, type check, build, application startup, PostgreSQL connection/query, HTTP request, process, network, browser or virtualization was executed. The root agent owns the single unified validation run after all changes freeze. Authored assertions are not passing runtime evidence.

The suite creates its own native database with isolatedTestEnvironment before buildApp, configures DEMO_MODE=true / DEV_MAILBOX=true / WORKER_ENABLED=false and passes worker:false. It reuses real OTP historyLogin without a name for the default-local-part user, overviewAdmin/overviewBind for narrow permissions, and real registered handlers through Fastify inject. There are no substituted API handlers, fake database results, JavaScript copies of the SQL classifier, Docker or WSL. The helper remains imported through the directory re-export so the root leaf extraction stays compatible.

Ten meaningful cases are authored:

1. Actual OTP default-name persistence, alias parity for directory/detail/account-control, authorized contact detail, unchanged stored name/version/auth_version.
2. Directory q cannot match hidden local part, case variant or complete email; public alias does match; percent/underscore are literal filters.
3. Safe Unicode names and punctuation/backslash names survive and remain searchable without contact permission.
4. Actual PostgreSQL SELECT using the production helper over ordered parameterized VALUES: null, empty, all ASCII trim controls, case-folded own local part, own full email embedded in surrounding text, other ordinary email token with ASCII punctuation, safe Unicode and preserved surrounding spaces. Contact=true preserves the established raw-name/null-or-empty fallback behavior. Expected stable aliases use independent Node createHash SHA-256. Same id across risky rename/email changes retains its alias; a different id gets its own alias.
5. Tenant read/contact grants, unrelated-user exclusion, project contact deny and tenant read deny.
6. Complete HTTP preview→confirm→advance→job detail→CSV/manifest download. Decrypts persisted preview and item payloads to verify redaction precedes snapshot encryption, checks digest consistency, actual CSV body/headers and unchanged stored name/version/auth_version.
7. Export preview q follows the same hidden-value exclusion, alias matching and safe-nickname matching as directory SQL.
8. Inserts an independent structurally valid historical raw-name preview with its proper ciphertext, payload hash, source-plus-row fingerprint, manifest and definition hash. Confirmation must reject PREVIEW_STALE and create no job. Existing immutable preview records/guards are untouched.
9. Changes a risky stored name only in the isolated fixture without incrementing version. Public alias remains identical, but raw-source hashing must reject the earlier preview.
10. Authorized contact CSV baseline, then contact binding removal: old preview confirmation rejects PREVIEW_STALE, old download rejects ACCESS_CHANGED, newly prepared preview and current detail are redacted.

Semantic boundary: no-contact risky means ASCII-trimmed empty, ASCII-casefold equality with the account’s own email local part, containment of its complete email, or an ordinary email token. A user-selected name accidentally equal to the local part is conservatively hidden. Existing data cannot prove whether such a name was user-selected or defaulted; this suite makes no origin-detection claim. Contact=true retains the existing original-name behavior and null/empty fallback.

The boundaries are a capped, explicit equivalence-class matrix plus identity/storage invariants; this is not an exhaustive fuzz run and no arbitrary 100-case target is claimed. Additional account action previews/approval review payloads, historical job download with pre-upgrade projection, full scoped export permission cross-product, pagination and other export sources are uncovered by this new suite; the root owns related source review and existing suite regression coverage.
