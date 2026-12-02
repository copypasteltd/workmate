# REQ-017 — development-212 supplemental read-only review

## Result

**partial / 0 finding / 0 candidate; professional matrix remains open.** This is a bounded source-and-existing-test-assertion audit, not a whole-REQ acceptance. No test, DB, API, font, rendering, FFmpeg, service, browser/network, virtualization or push was run. Only the two assigned supplemental reports are written. Product/test/script/catalog and the caller-reported source1100hash freeze remain untouched; that freeze was not independently rehashed.

- Window: 2026-12-02 06:11:08 +08:00 to 2026-12-01T22:18:54.867Z; closed on lead's stop instruction.
- Authoritative SRS: [01-srs.md:139](<../../workmate/main/docs/requirements/01-srs.md#L139>) — **批量适配：按创意、语言和尺寸生成矩阵，重新布局并保留局部完成状态；修改单元格不强制重做整批。**
- Identity: [current-scope.json:5842–5887](<../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L5842-L5887>), selected only own object with `requirements.find(r => r.id === "REQ-017")`: P0, confirmed_mandatory, owner **设计/媒体负责人＋客户**. Original bounded and full scope both **open**.
- Retained exact close criteria: **约定中英字体与版面无溢出，矩阵局部失败/修改保留兄弟完成项；工程在承诺环境恢复并实际重渲染；成片全帧解码、字幕/音轨与品牌合格，全目录效果有样例及专业签收。**

## Bounded actual caller → callee / SQL context

1. Web [creative-matrices.tsx:615–623](<../../workmate/web/src/creative-matrices.tsx#L615-L623>) → [api.ts:259–264](<../../workmate/web/src/api.ts#L259-L264>) forwards the exact edit body and caller's idempotency key.
2. Desktop [creative-matrices.tsx:614–622](<../../workmate/desktop/renderer/src/creative-matrices.tsx#L614-L622>) → [api.ts:187–192](<../../workmate/desktop/renderer/src/api.ts#L187-L192>) is the second actual caller, independently read rather than inferred from Web parity.
3. [server.ts:558](<../../workmate/backend/src/server.ts#L558>) registers the shared route. [creative-matrices.ts:370–483](<../../workmate/backend/src/creative-matrices.ts#L370-L483>) rechecks project write authority before replay, locks the parent and selected unit, compares expected revision, rejects rendering-state edits, appends a new input revision, and queues **WHERE id=$1** only. Retry uses the original revision and only stopped failed/cancelled units.
4. [access.ts:7–138](<../../workmate/backend/src/access.ts#L7-L138>) checks tenant/user/auth-version and project editor authority; replay is actor/action/key scoped, advisory-locked and canonical-content bound. [db.ts:24–63](<../../workmate/backend/src/db.ts#L24-L63>) provides commit/rollback.
5. [worker.ts:279–293](<../../workmate/backend/src/worker.ts#L279-L293>) invokes the real worker. [creative-matrices.ts:578–938](<../../workmate/backend/src/creative-matrices.ts#L578-L938>) selects queued cells, fences expired/late work, rechecks currentActor at claim/pre-render/publication, and only writes the current unit/attempt on success/failure. [user-authority.ts:5–12](<../../workmate/backend/src/user-authority.ts#L5-L12>) is the actual authority lock helper.
6. Source [creative-matrices.ts:56–118](<../../workmate/backend/src/creative-matrices.ts#L56-L118>) pins asset version+hash, shared project active status, recursive availability, PNG size/dimensions/CRC, and byte SHA/length; publication rechecks source. The renderer [creative-matrix-layout.ts:93–234](<../../workmate/backend/src/creative-matrix-layout.ts#L93-L234>) reflows measured text/image boxes for square/portrait/landscape and rejects overflow rather than silently truncating. Output-builder remainder was not fully covered. No actual rendering or font call was made.
7. Budget/resource path is bounded **local composition**, not an undisclosed paid-AI path: create admission <=240 pending project cells and model <=60 cells/batch; revisions <=50 and attempts <=100. [storage.ts:310–452](<../../workmate/backend/src/storage.ts#L310-L452>) → [resource-quotas.ts:10–23](<../../workmate/backend/src/resource-quotas.ts#L10-L23>) → [058-enterprise-seat-and-storage-quotas.sql:100–147](<../../workmate/backend/migrations/058-enterprise-seat-and-storage-quotas.sql#L100-L147>) reserves tenant storage before immutable object I/O and repeats the capacity check on asset-version insertion. [069-creative-production-matrices.sql:5–70](<../../workmate/backend/migrations/069-creative-production-matrices.sql#L5-L70>) supplies cell/revision uniqueness, history immutability and one-active-attempt/RLS constraints. No absent-budget finding is justified on this zero-AI local path.

## Proof (8 total; actual snippets / existing test assertions only)

### P1 — actualsnippet

[creative-matrices.tsx:615–623](<../../workmate/web/src/creative-matrices.tsx#L615-L623>) — Web actual cell edit binds batch/unit, expected revision and a retained request key.

```typescript
              const body = { expected_revision: unit.revision, copy, image },
                signature = JSON.stringify(body);
              if (saved.current?.signature !== signature)
                saved.current = { signature, key: crypto.randomUUID() };
              await post(
                `${base}/creative-batches/${batch.id}/units/${unit.id}/edit`,
                body,
                saved.current.key,
              );
```

### P2 — actualsnippet

[creative-matrices.tsx:614–622](<../../workmate/desktop/renderer/src/creative-matrices.tsx#L614-L622>) — Desktop actual cell edit uses the same independently read per-unit revision and request-key binding.

```typescript
              const body = { expected_revision: unit.revision, copy, image },
                signature = JSON.stringify(body);
              if (saved.current?.signature !== signature)
                saved.current = { signature, key: crypto.randomUUID() };
              await post(
                `${base}/creative-batches/${batch.id}/units/${unit.id}/edit`,
                body,
                saved.current.key,
              );
```

### P3 — actualsnippet

[creative-matrices.ts:470–473](<../../workmate/backend/src/creative-matrices.ts#L470-L473>) — Editing queues exactly the selected unit rather than all siblings.

```typescript
              await tx.query(
                "UPDATE creative_matrix_units SET revision=$2,state='queued',current_attempt=NULL,error_code=NULL,actor_id=$3,actor_auth_version=$4,updated_at=clock_timestamp() WHERE id=$1",
                [unit, revision, req.principal.id, req.principal.authVersion],
              );
```

### P4 — actualsnippet

[access.ts:124–130](<../../workmate/backend/src/access.ts#L124-L130>) — Replay returns an exact-content prior response and rejects changed content under the same key.

```typescript
    if (previous.input_hash !== digest)
      throw new Problem(
        409,
        "IDEMPOTENCY_CONFLICT",
        "This request key was used with different content",
      );
    return previous.response as T;
```

### P5 — actualsnippet

[creative-matrices.ts:119–147](<../../workmate/backend/src/creative-matrices.ts#L119-L147>) — Worker currentActor locks authority and rechecks active user, auth version and project write access.

```typescript
async function currentActor(tx: Tx, row: any): Promise<Principal> {
  await lockUserAuthorities(tx, [row.actor_id]);
  const user = (
    await tx.query(
      "SELECT id,email,name,auth_version,status FROM users WHERE id=$1",
      [row.actor_id],
    )
  ).rows[0];
  if (
    !user ||
    user.status !== "active" ||
    user.auth_version !== row.actor_auth_version
  )
    throw new Problem(
      403,
      "AUTHORIZATION_CHANGED",
      "The execution owner's authorization changed",
    );
  const principal: Principal = {
    id: user.id,
    name: user.name,
    email: user.email,
    authVersion: user.auth_version,
    audience: "user",
    sessionId: "",
    sessionHash: "",
  };
  await projectAccess(tx, principal, row.tenant_id, row.project_id, "write");
  return principal;
```

### P6 — actualsnippet

[creative-matrices.ts:817–825](<../../workmate/backend/src/creative-matrices.ts#L817-L825>) — Publication fences stale revision/current attempt/state and revalidates the fixed source.

```typescript
        if (
          !a ||
          u.revision !== claim.revision ||
          u.current_attempt !== a.id ||
          u.state !== "rendering"
        )
          return { stale: true, unit_id: claim.id };
        if (claim.input.image)
          await source(tx, claim.project_id, claim.input.image, true);
```

### P7 — actualsnippet

[069-creative-production-matrices.sql:26](<../../workmate/backend/migrations/069-creative-production-matrices.sql#L26>) — This matrix path is explicitly local composition with enforced zero AI charge; this is not a claim about paid AI services.

```sql
 ai_cost_micros bigint NOT NULL DEFAULT 0 CHECK(ai_cost_micros=0), cost_source text NOT NULL DEFAULT 'local_composition_no_ai' CHECK(cost_source='local_composition_no_ai'),
```

### P8 — testassert

[creative-matrices.test.ts:370–387](<../../workmate/backend/tests/creative-matrices.test.ts#L370-L387>) — Existing TC-017 asserts unchanged sibling objects, only selected-cell extra attempts and zero local AI cost; source read only, not run.

```typescript
  assert.equal(final.state, "succeeded");
  for (const sibling of siblings)
    assert.deepEqual(
      final.units.find((u: any) => u.id === sibling.id),
      sibling,
    );
  assert.equal(
    final.units.find((u: any) => u.id === changed.id).attempts.length,
    2,
  );
  assert.equal(
    final.units.find((u: any) => u.id === bad.id).attempts.length,
    2,
  );
  for (const unit of final.units) {
    const attempt = unit.attempts.at(-1);
    assert.equal(attempt.ai_cost_micros, "0");
    assert.equal(attempt.cost_source, "local_composition_no_ai");
```

## Existing assertions read, never executed

[creative-matrices.test.ts:317–388](<../../workmate/backend/tests/creative-matrices.test.ts#L317-L388>) constructs 18 cells, simulates one source read failure, edits another success and retries only the failed cell; P8 is the actual sibling deep-equality and attempt/cost assertion, not a test-name-only claim. Other read ranges: [creative-matrices.test.ts:467–561](<../../workmate/backend/tests/creative-matrices.test.ts#L467-L561>) (same-key content conflict, concurrent revision [200,409], three arrangements and overflow); [creative-matrices.test.ts:610–691](<../../workmate/backend/tests/creative-matrices.test.ts#L610-L691>) (fixed source/quarantine and cancel preserve completed sibling); [creative-matrices.test.ts:723–814](<../../workmate/backend/tests/creative-matrices.test.ts#L723-L814>) (authority loss leaves zero assets, storage partial failure leaves zero references then retains failed/succeeded receipts). These are static assertions, not present-round passes.

## Unknowns / retained acceptance

- No legal new divergence survived the read chain, so **0 candidate**; independent refutation is not applicable to zero candidates. Lead received an interim 0-candidate/context message. This is not an absence assertion.
- Professional complete-input matrix, font rights/missing glyphs, cross-machine reproducibility and full marketing/production delivery remain **open** under the original owner and criteria. External/formal-account/professional/production-open is **not** code absent.
- The cumulative source slice is not whole-REQ accepted. Runtime concurrency, real outputs, delivery quality and all uninspected alternate entry paths remain unverified here.
- REQ102/32/89 owner/close criteria and REQ095 bounded acceptance are **unchanged**, not reclassified or rewritten. Identity/catalog files were not modified.
- Lead's independently reported 212 build/render runs are not this reviewer's runs and are not promoted into these proofs.
- Only bounded source discovery was used; root is not treated as Git. A timed-out scoped backend filename glob and a corrected guessed test-directory path do not establish absence.

Machine-readable companion: [supplemental-REQ-017.json](<../../analysis/development-212/supplemental-REQ-017.json>).
