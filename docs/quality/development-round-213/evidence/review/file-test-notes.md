# File-reader tests — development 213

## FINAL (authored, not executed)

Scope: only `workmate/backend/tests/creative-package-file-213.test.ts` and this note. Loaded `security-review`; inspected actual `PackageFileReader(FileHandle)`, `withPackageFile(archive, signal, visit)`, the owned ZIP interface, `Problem`, and the existing focused ZIP-unit convention. No product, other test or QA changes. No test, typecheck, DB, runtime, network, Docker or WSL execution. Lead owns integrated review/execution.

## Ten bounded obligations

1. `read` fills a seven-byte range from deferred 3/2/2-byte physical short reads; asserts byte offsets, absolute positions, remaining lengths and untouched sentinels.
2. A short read followed by zero-byte EOF returns the exact range error once, without further reads.
3. First callback synchronously chains a second physical read. Disposal waits for that pending read, its second callback, and a deliberately deferred first-callback thenable; no new physical reads after stop; the same cached disposal promise closes once.
4. A frozen physical-read failure reaches the callback by exact identity; a frozen synthetic native-close error is returned by identity through disposal and `close(callback)`; repeat disposal does not call native close again.
5. Actual `Readable` from `_readStreamForRange` has 65536/65536/61-byte chunks, correct nonzero-start positions and exactly matching concatenated bytes.
6. Destroying that actual `Readable` while a fake physical read is pending cannot close the handle before read completion; no second chunk after cancellation.
7. Real FS + tiny `fflate.zipSync({level:0})` archive: four `withPackageFile` rounds read entry metadata and full streams; source SHA-256 unchanged; rename round trips after each round.
8. Malformed ZIP fails with exact status/code/open-stage and never visits; source unchanged and final rename/unlink succeed.
9. An already-aborted signal on a UUID nonexistent path returns the exact frozen reason rather than ENOENT and never visits.
10. A real tiny ZIP visit throwing a frozen primary returns the same object; cleanup wrapper construction retains that primary by identity; source unchanged and rename/unlink succeed.

Every unit uses `node:test` timeout 2000 ms; every real-FS case uses 10000 ms. Deferred request/completion events and `setImmediate` checkpoints only: no sleeps. Inputs are tiny text/JSON only, not fonts.

## Fixture authority and limitations

- Sole fake interface cast is at `fakeHandle`: it supplies only positional `read(Buffer, byteOffset, byteLength, absoluteBytePosition)` and `close()`. All range quantities are **bytes**. These units are not native-handle release or authorization proof.
- Real-FS fixtures are created only when the lead runs tests, under workspace-root `.data/package-file-tests/<UUID>/`. Each fixture finally hashes the source, renames, hashes the renamed bytes, unlinks, and removes only its UUID directory. Rename/unlink is an OS-specific release witness, not proof of globally zero descriptors (POSIX permits open-file rename/unlink).
- Pre-abort case cannot directly count opens without modifying the imported `open` binding: nonexistent-path reason precedence is the observable claim, not a syscall-count claim. Source inspection shows the guard precedes open.
- Native-close failure is injected only at the reader boundary; the frozen-primary wrapper check is constructor-level. Combined `withPackageFile` close-failure/double-wrapper behavior is not claimed to be dynamically exercised, and integration must confirm the latest product revision.
- No route/auth/DB/import-policy/network/full-parser/fuzzing or whole-runtime security claims.

## Handoff evidence

The two authorized files were written and statically reviewed against actual source interfaces. Tests and typechecking were intentionally **not run**. Lead must review final diff and run the focused suite centrally; no pass/fail result is asserted here.
