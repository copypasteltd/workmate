# REQ-025 supplemental static review — development 212

## Result

**partial / 0 finding / 0 candidate / unknown external acceptance.** No whole-REQ acceptance. This is a bounded single-chain static review; it does not certify official Google accounts or close external/professional/production acceptance.

## Exact identity

- Specification: [01-srs.md:147](<../../workmate/main/docs/requirements/01-srs.md#L147>)
- Exact row: | REQ-025 | P0 | Google Ads：完成至少一类获准账户的正式授权、同步、分页、限流、失效和数据新鲜度展示。 |
- Identity: [current-scope.json:8390](<../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L8390>) selected only with `requirements.find(r => r.id === "REQ-025")`; confirmed mandatory P0, not optional.

## Inspected caller → callee / SQL

- requireUser route -> tenant-scoped connection SQL -> projectAccess/manage -> discovered selected accounts -> frozen enqueue: [connectors.ts:82–98](<../../workmate/backend/src/connectors.ts#L82-L98>), [connectors.ts:1291–1316](<../../workmate/backend/src/connectors.ts#L1291-L1316>), [connectors.ts:273–355](<../../workmate/backend/src/connectors.ts#L273-L355>).
- tenant/user active status and authVersion; project tenant+ID binding and manage authorization: [access.ts:7–42](<../../workmate/backend/src/access.ts#L7-L42>), [access.ts:44–78](<../../workmate/backend/src/access.ts#L44-L78>).
- leased worker -> current actor/connection/binding/config/spec guards before fetch and commit -> frozen Google page -> bounded cursor/retry state: [connectors.ts:1736–1816](<../../workmate/backend/src/connectors.ts#L1736-L1816>), [connectors.ts:2057–2135](<../../workmate/backend/src/connectors.ts#L2057-L2135>), [connectors.ts:2213–2335](<../../workmate/backend/src/connectors.ts#L2213-L2335>), [connectors.ts:2344–2372](<../../workmate/backend/src/connectors.ts#L2344-L2372>).
- Google frozen account endpoint, opaque token paging and returned customer/currency/timezone checks: [connector-provider.ts:620–689](<../../workmate/backend/src/connector-provider.ts#L620-L689>).
- HTTP401/invalid_grant -> reauth;429/5xx -> retry; bounded Retry-After parsing: [connector-http.ts:27–30](<../../workmate/backend/src/connector-http.ts#L27-L30>), [connector-http.ts:127–151](<../../workmate/backend/src/connector-http.ts#L127-L151>).
- snapshot finish SQL records last_sync_at -> authorized connection detail returns it: [connectors.ts:2025–2036](<../../workmate/backend/src/connectors.ts#L2025-L2036>), [connectors.ts:1023–1049](<../../workmate/backend/src/connectors.ts#L1023-L1049>).
- Last sync displayed separately from unknown provider cutoff: [connections.tsx:744–757](<../../workmate/web/src/connections.tsx#L744-L757>).
- Same freshness presentation verified in actual desktop renderer source: [connections.tsx:744–757](<../../workmate/desktop/renderer/src/connections.tsx#L744-L757>).

## Bounded proofs (8; actual snippets / existing assertions only)

### P1 — Selected discovered accounts and projects before sync

[connectors.ts:297–319](<../../workmate/backend/src/connectors.ts#L297-L319>). createSync checks nonempty binding, manage access for each bound project and current auth-version account catalog; rejects unreadable/manager accounts.

```typescript
  if (!c.account_ids.length || !c.project_ids.length)
    throw new Problem(
      409,
      "CONNECTOR_SCOPE_REQUIRED",
      "Confirm the accounts and projects first",
    );
  for (const project of c.project_ids)
    await projectAccess(tx, actor, c.tenant_id, project, "manage");
  const accounts = (
    await tx.query(
      "SELECT body FROM connector_accounts WHERE connection_id=$1 AND auth_version=$2 AND account_id=ANY($3) ORDER BY account_id",
      [c.id, c.auth_version, c.account_ids],
    )
  ).rows.map((v) => connectorAccount.parse(v.body));
  if (
    accounts.length !== c.account_ids.length ||
    accounts.some((a) => !a.readable || a.kind === "manager")
  )
    throw new Problem(
      409,
      "CONNECTOR_ACCOUNT_UNAVAILABLE",
      "Select currently authorized reporting accounts",
    );
```

### P2 — Google request and returned-account scoping

[connector-provider.ts:639–665](<../../workmate/backend/src/connector-provider.ts#L639-L665>). Google read uses frozen account ID and optional pageToken; validates returned customer ID, currency and timezone.

```typescript
  if (q.provider === "google_ads") {
    const page = tokenCursor(cursor);
    response = await connectorJSON(
      c,
      `https://googleads.googleapis.com/${q.api_version}/customers/${q.account.account_id}/googleAds:search`,
      {
        method: "POST",
        headers: adsHeaders(c, credential, q.account.login_customer_id),
        body: JSON.stringify({
          query: `SELECT segments.date,campaign.id,campaign.name,metrics.impressions,metrics.clicks,metrics.cost_micros,metrics.conversions,metrics.conversions_value,customer.id,customer.currency_code,customer.time_zone FROM campaign WHERE segments.date BETWEEN '${q.date_from}' AND '${q.date_to}' ORDER BY segments.date,campaign.id`,
          ...(page ? { pageToken: page } : {}),
        }),
      },
      signal,
    );
    if (
      response.body.results === undefined &&
      typeof response.body.fieldMask !== "string"
    )
      invalid();
    facts = rows(response.body.results).map((r) => {
      if (
        numericID(r.customer?.id) !== q.account.account_id ||
        r.customer.currencyCode !== q.account.currency ||
        r.customer.timeZone !== q.account.timezone
      )
        invalid();
```

### P3 — Cursor continuation and bounded loop termination

[connectors.ts:2290–2321](<../../workmate/backend/src/connectors.ts#L2290-L2321>). Next cursor hash is checked against frozen job history; cursor is sealed and persisted; loop/resource limits terminate as partial.

```typescript
        const loop = !!nextHash && job.cursor_hashes.includes(nextHash);
        const segment = page.next ? job.segment : job.segment + 1;
        const finish =
          segment >= queries.length ||
          loop ||
          (job.page_count + 1 >= connectorLimits.pages &&
            (page.next || segment < queries.length));
        const limits = [...new Set([...job.limitations, ...page.limitations])];
        await tx.query(
          "UPDATE connector_jobs SET segment=$2,ordinal=ordinal+1,page_count=page_count+1,row_count=row_count+$3,raw_bytes=raw_bytes+$4,attempts=0,encrypted_cursor=$5,cursor_hashes=$6,limitations=$7,revision=revision+1,state=$8,lease_token=CASE WHEN $9 THEN lease_token END,lease_until=CASE WHEN $9 THEN lease_until END WHERE id=$1",
          [
            job.id,
            segment,
            page.facts.length,
            page.raw_bytes,
            page.next
              ? seal(db.config.MASTER_KEY!, JSON.stringify(page.next))
              : null,
            nextHash ? [...job.cursor_hashes, nextHash] : job.cursor_hashes,
            limits,
            finish ? "running" : "queued",
            finish,
          ],
        );
        return {
          finish,
          partial: loop || segment < queries.length,
          reason: loop
            ? "CONNECTOR_CURSOR_LOOP"
            : segment < queries.length && finish
              ? "CONNECTOR_RESOURCE_LIMIT"
              : undefined,
```

### P4 — Bounded persistent rate/transient retry

[connectors.ts:2353–2366](<../../workmate/backend/src/connectors.ts#L2353-L2366>). Shared connector retry honors retryAfterMs with exponential delay, attempts and lifetime bounds, without advancing the frozen page.

```typescript
    if (
      transient &&
      current.attempts + 1 < connectorLimits.attemptsPerPage &&
      current.expires_at.valueOf() > Date.now()
    ) {
      const delay = Math.max(
        (e as ConnectorFailure).retryAfterMs,
        Math.min(300000, 1000 * 2 ** current.attempts),
      );
      await db.control.query(
        "UPDATE connector_jobs SET state='queued',attempts=attempts+1,next_attempt_at=clock_timestamp()+make_interval(secs=>$3),lease_token=NULL,lease_until=NULL,revision=revision+1,error_code=$4 WHERE id=$1 AND lease_token=$2",
        [claimed.id, lease, delay / 1000, code],
      );
      return;
```

### P5 — Existing shared 429 assertions; Meta fixture only

[connectors.test.ts:500–522](<../../workmate/backend/tests/connectors.test.ts#L500-L522>). Existing assertions expect queued state, attempts=1, future next_attempt_at, page_count=0, then complete with three rows. Provider is Meta, not Google; read only, not rerun.

```typescript
test("429 persists Retry-After and continues the frozen page without duplicate facts", async () => {
  const f = await fixture(),
    c = await connected(f, "meta_ads"),
    job = await sync(f, c);
  s.connectorFixture!.setFaults("meta_ads", ["rate_limit"]);
  await advanceConnectors(s.db, s.storage);
  let row = (
    await s.db.control.query("SELECT * FROM connector_jobs WHERE id=$1", [
      job.id,
    ])
  ).rows[0];
  assert.equal(row.state, "queued");
  assert.equal(row.attempts, 1);
  assert.ok(row.next_attempt_at.valueOf() > Date.now());
  assert.equal(row.page_count, 0);
  await s.db.control.query(
    "UPDATE connector_jobs SET next_attempt_at=clock_timestamp(),revision=revision+1 WHERE id=$1",
    [job.id],
  );
  const end = await drain(f, c.id);
  assert.equal(end.jobs[0].status, "complete");
  assert.equal(end.jobs[0].row_count, 3);
});
```

### P6 — Existing Google expired-credential assertions

[connectors.test.ts:548–558](<../../workmate/backend/tests/connectors.test.ts#L548-L558>). Existing Google fixture assertion expects reauth_required, failed job and exactly one provider request; read only, not rerun.

```typescript
test("expired credentials require reauthorization and no later page is requested", async () => {
  const f = await fixture(),
    c = await connected(f, "google_ads");
  await sync(f, c);
  s.connectorFixture!.setFaults("google_ads", ["expired"]);
  const start = s.connectorFixture!.calls.length;
  const end = await drain(f, c.id);
  assert.equal(end.connection.state, "reauth_required");
  assert.equal(end.jobs[0].status, "failed");
  assert.equal(s.connectorFixture!.calls.length - start, 1);
});
```

### P7 — Existing pagination uniqueness and unknown data cutoff assertions

[connectors.test.ts:238–244](<../../workmate/backend/tests/connectors.test.ts#L238-L244>). Provider loop includes Google at lines212-217; existing simulated snapshot assertion expects null data_as_of, expected row count and unique fact keys; read only, not rerun.

```typescript
    assert.equal(snapshot.source_mode, "simulated");
    assert.equal(snapshot.data_as_of, null);
    assert.equal(snapshot.row_count, provider === "ga4" ? 6 : 3 * c.ids.length);
    assert.equal(
      new Set(snapshot.facts.map((v: any) => v.key)).size,
      snapshot.row_count,
    );
```

### P8 — Freshness display does not invent provider cutoff

[connections.tsx:744–757](<../../workmate/web/src/connections.tsx#L744-L757>) ; identical range independently read in [connections.tsx:744–757](<../../workmate/desktop/renderer/src/connections.tsx#L744-L757>). Both actual UI source files show last_sync_at separately from provider cutoff labeled Not supplied. Static JSX only; not rendered.

```tsx
                  <div className="connector-freshness">
                    <div>
                      <span>{t("最近同步", "Last sync")}</span>
                      <strong>
                        {d.last_sync_at
                          ? new Date(d.last_sync_at).toLocaleString()
                          : "—"}
                      </strong>
                    </div>
                    <div>
                      <span>
                        {t("供應商數據截止時間", "Provider data cutoff")}
                      </span>
                      <strong>{t("供應商未提供", "Not supplied")}</strong>
```

## Existing assertion limits

[connectors.test.ts:28–46](<../../workmate/backend/tests/connectors.test.ts#L28-L46>) configures DEMO_MODE; [connectors.test.ts:212–244](<../../workmate/backend/tests/connectors.test.ts#L212-L244>) includes Google in the provider loop. [connectors.test.ts:387–452](<../../workmate/backend/tests/connectors.test.ts#L387-L452>) asserts foreign scope rejection, arbitrary undiscovered account rejection and no supplier requests. **All assertions were read only, not executed.** The 429 case is explicitly Meta and cannot be promoted to Google runtime proof.

## Unknown / not checked

- No approved real Google Ads account, official OAuth application/developer token or real credentials supplied; no OAuth/vault/network requests attempted.
- Formal Google pagination completeness, rate quota semantics, revocation/recovery behavior, metric/currency/timezone/attribution/cost reconciliation require authorized external acceptance; not established by this review.
- Existing tests were read, not run; no new assertion that the suite currently passes.
- Google-specific 429 runtime behavior not directly asserted by inspected rate test (Meta fixture); shared static transport/scheduler code was traced.
- last_sync_at is a local snapshot completion timestamp, not supplier data-as-of; UI explicitly says provider cutoff is not supplied. End-to-end rendered freshness acceptance not assessed.
- No whole-REQ, exhaustive route/SQL/RLS/migration coverage, production or professional acceptance conclusion.

## Retained owner / acceptance / close criteria

- Owner unchanged: **Google应用管理员＋客户＋连接器QA**; external item **B03** remains open.
- Original bounded acceptance remains open, not revoked or reexecuted; original full acceptance remains open, not closed this round.
- 正式授权账户可发现且仅选定项目可读，分页无重复/缺页且明确局限。
- 指标/币种/时区/归因及成本对照签收；撤权/限流/恢复无越权、无重复外部写入。
- REQ-102/REQ-032/REQ-089 owner/close criteria and REQ-095 original bounded acceptance are untouched. No unrelated identity record was extracted for this review.

## Safety / coverage

Only these supplemental Markdown/JSON reports were written. Product, tests, scripts, catalog, frozen212 source1100hash and nativeAPI setup were not modified. No DB, tests, FFmpeg, fonts, render, API, services, browser/network, OAuth, vault/credentials, virtualization or push was run. No independent refutation is claimed: there is no legal divergence candidate; lead was notified of 0 candidate and evidence limitations.

Tool failures: initial broad source grep timed out, initial oversized identity delivery truncated, initial test-directory guess absent; exact paths and bounded reads replaced them. These failures are not evidence of implementation absence.
