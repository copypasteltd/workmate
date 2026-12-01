# REQ-023 补充只读审查（211）

**结论：0 confirmed / 0 candidate；partial / runtime unknown。不是全审，也不是完整 REQ-023 验收。**

## 权威规格与身份保留

[01-srs.md:145](<workmate/main/docs/requirements/01-srs.md#L145>)：广告导入：识别 Google/Meta 导出样本，映射字段、币种、时区与口径；重复导入不重复计数，错误行可定位。

当前身份仅解析 [current-scope.json](<workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) 的 requirements.find(r => r.id === 'REQ-023')；未据其他REQ报告推论。原102需求 / 32组 / 89 mandatory不变，REQ095原十二条件bounded accepted保持。

- owner：连接器/数据负责人＋客户财务/营销
- original_bounded / full_scope：原open保留，不重分类、不撤销、不签收。
- remaining（原文）：
  - 正式Google/Meta授权/生产账户字段对照，与相关接入组协作，不在本组重复列缺API。
  - 全官方导出语言/数字格式、币种/时区/归因/缺失值和重复修订组合的客户原报表核对。
  - 正式平台creative身份核实、专业归因判断及创意修改后的真实客户结果；单个受控CSV或技术succeeded不算闭合。
- close_criteria（原文）：真实来源身份与字段可追溯；重复修订不重复计数；币种/时区/归因/缺失值与原报表同口径一致；创意映射经核实，客户接受分析及改进结果，费用与文件绑定。

## 有约束可达路径（本轮仅源读，不执行）

- Authorized user selects CSV up to 5MB; uploadCampaignFile hashes original bytes, allocates upload, posts parts, completes and returns asset_version_id。[marketing-import.tsx:108–147](<workmate/web/src/marketing-import.tsx#L108-L147>)、[campaign-upload.ts:14–105](<workmate/web/src/campaign-upload.ts#L14-L105>)。
- File inspect and confirmed preview/import reach file-import or canonical dataset-imports; no endpoint invoked during this review。[marketing-import.tsx:181–254](<workmate/web/src/marketing-import.tsx#L181-L254>)、[analytics-file-routes.ts:68–172](<workmate/backend/src/analytics-file-routes.ts#L68-L172>)、[analytics-file-routes.ts:174–287](<workmate/backend/src/analytics-file-routes.ts#L174-L287>)。
- projectAccess(write) and campaignSource authorize active shared project version, verify size/hash and original filename; then normalizeCampaignFile decodes CSV with explicit encoding/delimiter/header row。[analytics-file-routes.ts:185–223](<workmate/backend/src/analytics-file-routes.ts#L185-L223>)、[analytics-sources.ts:11–53](<workmate/backend/src/analytics-sources.ts#L11-L53>)、[analytics-file.ts:54–106](<workmate/backend/src/analytics-file.ts#L54-L106>)。
- normalizeMetricsCSV validates timezone/definitions, resolves explicit or unambiguous aliases, enforces daily/account/currency scope, parses declared numbers/dates, removes identical grain facts and rejects conflicts。[analytics-import.ts:234–470](<workmate/backend/src/analytics-import.ts#L234-L470>)、[analytics-conventions.ts:26–109](<workmate/backend/src/analytics-conventions.ts#L26-L109>)。
- persistCampaignSnapshot retains rows, definitions and original identity; duplicate keys use ON CONFLICT; corrections require same scope, advisory lock and one child, with SQL ancestor lineage。[analytics-file.ts:195–247](<workmate/backend/src/analytics-file.ts#L195-L247>)、[analytics.ts:168–284](<workmate/backend/src/analytics.ts#L168-L284>)、[032-marketing-import-provenance.sql:3–12](<workmate/backend/migrations/032-marketing-import-provenance.sql#L3-L12>)、[035-file-backed-campaign-imports.sql:3–43](<workmate/backend/migrations/035-file-backed-campaign-imports.sql#L3-L43>)。
- Report creation calls calculateAnalysis before context/task creation; selected original+direct/transitive correction yields ANALYSIS_CORRECTION_OVERLAP。[analysis-reports.ts:475–485](<workmate/backend/src/analysis-reports.ts#L475-L485>)、[analysis-calculation.ts:149–167](<workmate/backend/src/analysis-calculation.ts#L149-L167>)。
- CSV failures carry physical final record line + column; server preserves Problem.details; API preserves details; actual ErrorNotice prints d.path/d.message in both clients。[analytics-import.ts:134–142](<workmate/backend/src/analytics-import.ts#L134-L142>)、[analytics-import.ts:196–208](<workmate/backend/src/analytics-import.ts#L196-L208>)、[analytics-import.ts:325–335](<workmate/backend/src/analytics-import.ts#L325-L335>)、[server.ts:294–318](<workmate/backend/src/server.ts#L294-L318>)、[server.ts:422–425](<workmate/backend/src/server.ts#L422-L425>)、[api.ts:235–243](<workmate/web/src/api.ts#L235-L243>)、[ui.tsx:150–176](<workmate/web/src/ui.tsx#L150-L176>)、[api.ts:171](<workmate/desktop/renderer/src/api.ts#L171>)、[marketing-import.tsx:210–253](<workmate/desktop/renderer/src/marketing-import.tsx#L210-L253>)、[ui.tsx:150–176](<workmate/desktop/renderer/src/ui.tsx#L150-L176>)。

## 八个实际证据片段（含已有测试断言，均未执行）

### P1 实际UI预览→导入路由及错误接收

[marketing-import.tsx:211–254](<workmate/web/src/marketing-import.tsx#L211-L254>)；current_source_static_read_only。

```text
211:     try {
212:       if (!preview) {
213:         const p = await post(base + "/analytics/file-preview", body);
214:         if (live.current) {
215:           setPreview(p);
216:           setConfirmed(false);
217:         }
218:       } else if (confirmed) {
219:         const result = await api(
220:           form.source === "csv_upload"
221:             ? base + "/analytics/file-import"
222:             : "/v1/dataset-imports",
223:           {
224:             method: "POST",
225:             headers: {
226:               "Idempotency-Key": importKey.current,
227:               "X-Tenant-ID": w.tenant,
228:             },
229:             body: JSON.stringify({
230:               ...body,
231:               ...(form.source === "csv_upload"
232:                 ? {}
233:                 : { project_id: w.project }),
234:             }),
235:           },
236:         );
237:         if (live.current)
238:           onImported({ ...result, duplicate: !!preview.existing_dataset_id });
239:       }
240:     } catch (e) {
241:       if (live.current) setError(e);
242:     } finally {
243:       locked.current = false;
244:       if (live.current) setBusy(false);
245:     }
246:   }
247:   const definitions = form.source !== "csv_upload";
248:   return (
249:     <form
250:       className="form-stack marketing-import"
251:       onSubmit={(e) => void submit(e)}
252:       aria-busy={busy}
253:     >
254:       <ErrorNotice error={error} />
```

### P2 Google/Meta口径前置定义约束

[analytics-import.ts:245–257](<workmate/backend/src/analytics-import.ts#L245-L257>)；current_source_static_read_only。

```text
245:   if (
246:     options.source !== "csv_upload" &&
247:     (!options.account_id ||
248:       options.entity_level === "dataset" ||
249:       !options.attribution_definition ||
250:       !options.conversion_definition ||
251:       !options.currency)
252:   )
253:     throw new Problem(
254:       400,
255:       "IMPORT_DEFINITION_REQUIRED",
256:       "Platform exports require account, entity level, currency, attribution and conversion definitions",
257:     );
```

### P3 同grain重复行跳过及冲突行定位

[analytics-import.ts:450–470](<workmate/backend/src/analytics-import.ts#L450-L470>)；current_source_static_read_only。

```text
450:     const row = checked.data;
451:     const identity = canonical([
452:       row.date,
453:       row.channel,
454:       row.entity_id || row.campaign,
455:     ]);
456:     const body = canonical(row),
457:       prior = identities.get(identity);
458:     if (prior) {
459:       if (prior.body !== body)
460:         fail(
461:           line,
462:           "entity_id",
463:           `Conflicting rows at the same grain (previous record ends at line ${prior.line}); export one entity level or map entity_id`,
464:           "CSV_GRAIN_CONFLICT",
465:         );
466:       duplicateRows++;
467:       continue;
468:     }
469:     identities.set(identity, { body, line });
470:     rows.push(row);
```

### P4 原始字节与规格哈希组成文件身份

[analytics-file.ts:231–244](<workmate/backend/src/analytics-file.ts#L231-L244>)；current_source_static_read_only。

```text
231:     const spec_hash = hash(canonical(spec)),
232:       source_sha256 = hash(bytes);
233:     if (file.hidden_rows) {
234:       normalized.warnings.push(
235:         "Hidden worksheet rows are included in the imported facts.",
236:       );
237:       normalized.warning_codes.push("hidden_rows_included");
238:     }
239:     return {
240:       ...normalized,
241:       spec,
242:       spec_hash,
243:       source_sha256,
244:       import_key: hash(canonical({ source_sha256, spec_hash })),
```

### P5 数据库重复身份插入冲突不新增

[analytics.ts:226–230](<workmate/backend/src/analytics.ts#L226-L230>)；current_source_static_read_only。

```text
226:   const created = (
227:     await tx.query(
228:       `INSERT INTO analytics_datasets(tenant_id,project_id,name,currency,timezone,rows,source,created_by,raw_csv,source_filename,source_sha256,import_key,spec_hash,import_spec,import_metadata,metric_snapshot,source_asset_version_id,supersedes_id)
229:     VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18)
230:     ON CONFLICT(tenant_id,project_id,import_key) WHERE import_key IS NOT NULL AND content_state<>'deleted' DO NOTHING RETURNING *`,
```

### P6 真实UI逐条投影错误行/字段

[ui.tsx:159–165](<workmate/web/src/ui.tsx#L159-L165>)；current_source_static_read_only。

```text
159:         {(error as any)?.details?.length > 0 && (
160:           <ul>
161:             {(error as any).details.map((d: any, i: number) => (
162:               <li key={i}>
163:                 {d.path}: {d.message}
164:               </li>
165:             ))}
```

### P7 已有测试断言：重复行不计数/映射身份/冲突行3

[analytics-metrics.test.ts:103–121](<workmate/backend/tests/analytics-metrics.test.ts#L103-L121>)；existing_test_assertion_read_only_not_executed。

```text
103: test("CSV fact identity skips identical rows, rejects conflicts and retains source and mappings", () => {
104:   const row = "2026-10-01,Google,A,100,10,20,2,40,HKD";
105:   const csv = "\ufeff" + head + "\r\n" + row + "\r\n" + row;
106:   const a = parseMetricsCSV(csv),
107:     b = normalizeMetricsCSV(csv, { source_filename: "another-name.csv" });
108:   assert.equal(a.row_count, 1);
109:   assert.equal(a.duplicate_row_count, 1);
110:   assert.equal(a.summary.spend_micros, 20000000);
111:   assert.equal(a.import_key, b.import_key);
112:   assert.equal(a.mapping.spend, "spend");
113:   assert.notEqual(
114:     a.import_key,
115:     normalizeMetricsCSV(csv, { attribution_definition: "7d click" }).import_key,
116:   );
117:   assert.throws(
118:     () =>
119:       parseMetricsCSV(head + "\n" + row + "\n" + row.replace(",100,", ",101,")),
120:     (e: any) =>
121:       e.code === "CSV_GRAIN_CONFLICT" && e.details[0].path.startsWith("row 3."),
```

### P8 已有测试断言：修订链/范围与重叠阻断

[analytics-file-import.test.ts:302–364](<workmate/backend/tests/analytics-file-import.test.ts#L302-L364>)；existing_test_assertion_read_only_not_executed。

```text
302: test("corrections retain immutable history and prohibit direct or transitive double counting before task creation", async () => {
303:   const f = await fixture(),
304:     a = await asset(f),
305:     old = await imported(f, a),
306:     b = await asset(f, csv("200")),
307:     next = await imported(f, b, { supersedes_id: old.id }),
308:     c = await asset(f, csv("300")),
309:     latest = await imported(f, c, { supersedes_id: next.id });
310:   const frozen = await ok(f.owner, "GET", f.base + `/analytics/${old.id}`);
311:   assert.equal(frozen.summary.exact.spend, "100.12500000");
312:   const record = await ok(f.owner, "GET", f.base + `/analytics/${latest.id}`);
313:   assert.deepEqual(record.correction_ancestors, [old.id, next.id]);
314:   const fork = await call(
315:     f.owner,
316:     "POST",
317:     "/v1/dataset-imports",
318:     body(f, c, { supersedes_id: old.id }),
319:     f.tenant,
320:   );
321:   assert.equal(fork.status, 409);
322:   assert.equal(fork.data.error.code, "IMPORT_CORRECTION_EXISTS");
323:   const badScope = await call(
324:     f.owner,
325:     "POST",
326:     "/v1/dataset-imports",
327:     body(f, a, { supersedes_id: latest.id, timezone: "UTC" }),
328:     f.tenant,
329:   );
330:   assert.equal(badScope.status, 409);
331:   assert.equal(badScope.data.error.code, "IMPORT_CORRECTION_SCOPE");
332:   await ok(f.owner, "POST", `/v1/tenants/${f.tenant}/demo-credit`, {});
333:   const agent = await ok(f.owner, "POST", f.base + "/analysis/assistant", {});
334:   const r = await call(
335:     f.owner,
336:     "POST",
337:     "/v1/reports",
338:     {
339:       project_id: f.project,
340:       agent_id: agent.id,
341:       analysis: {
342:         prompt: "Do not combine corrected history",
343:         snapshot_ids: [old.id, latest.id],
344:         date_from: "2026-10-01",
345:         date_to: "2026-10-02",
346:         timezone: "Asia/Hong_Kong",
347:         currency_policy: "group_by_currency",
348:         metrics: ["spend"],
349:         dimensions: [],
350:       },
351:       budget: { currency: "HKD", amount_micros: "1000000" },
352:     },
353:     f.tenant,
354:   );
355:   assert.equal(r.status, 409, JSON.stringify(r.data));
356:   assert.equal(r.data.error.code, "ANALYSIS_CORRECTION_OVERLAP");
357:   assert.equal(
358:     (
359:       await s.db.control.query(
360:         "SELECT count(*)::int AS n FROM tasks WHERE project_id=$1",
361:         [f.project],
362:       )
363:     ).rows[0].n,
364:     0,
```

## 其他已读测试断言（不是本轮结果）

- [analytics-metrics.test.ts:103–190](<workmate/backend/tests/analytics-metrics.test.ts#L103-L190>)：row_count=1, duplicate_row_count=1, spend=20000000；different filename preserves import_key; attribution definition changes key；conflicting same-grain record returns CSV_GRAIN_CONFLICT at row 3；Google/Meta official-style headers/entity ID; invalid account/currency/day range reject；row 2.channel detail path。**未运行**。
- [analytics-file-import.test.ts:172–239](<workmate/backend/tests/analytics-file-import.test.ts#L172-L239>)：six concurrent identical requests return one dataset ID；legacy text import and repeated pinned version return same ID；original source bytes remain exact。**未运行**。
- [analytics-file-import.test.ts:302–364](<workmate/backend/tests/analytics-file-import.test.ts#L302-L364>)：old metric snapshot unchanged; correction_ancestors retained；fork correction returns 409 IMPORT_CORRECTION_EXISTS；changed correction timezone returns 409 IMPORT_CORRECTION_SCOPE；original+transitive correction report returns 409 ANALYSIS_CORRECTION_OVERLAP with 0 tasks。**未运行**。
- [analytics-preamble-148-v1.test.ts:5–26](<workmate/backend/tests/analytics-preamble-148-v1.test.ts#L5-L26>)：intro physical header row plus quoted CRLF bad value maps to row 4.clicks；valid replacement normalizes date and exact spend。**未运行**。
- [analytics-conventions-148-v1.test.ts:178–224](<workmate/backend/tests/analytics-conventions-148-v1.test.ts#L178-L224>)：UTF16LE raw bytes source hash retained；semicolon/day-first/comma-decimal yields 1234.56000000；malformed group separators point to row 4.spend；selected encoding conflicting BOM rejected。**未运行**。

## 最强候选与反驳交接

没有建立同时满足规格矛盾、真实caller/callee及有约束可达序列的候选，因此没有伪造候选交给独立反驳。已立即向lead通报0confirmed/0candidate及当前防护链；无finding不等于通过整个需求。

## 未知与排除

- No CSV imported or parser/test code executed; all described reachable paths are static reasoning, not observed runtime results.
- No DB process, service, API, browser, virtualization or second nativePG started; other agent owns original21 full native verification.
- No actual UI screenshot/interaction, built artifact parity, browser ErrorNotice rendering or native bridge roundtrip reverified.
- Formal Google/Meta OAuth/production account source authenticity and field comparison remain external scope B03/B04/B05.
- All official export languages/number formats/currency/timezone/attribution/missing-value/duplicate-revision combinations and professional reconciliation against customer original statements remain open.
- No claim of semantic dedup across byte-different re-exports or unlinked overlapping imports; only exact file+spec identity, within-file grain dedup and explicitly linked revision overlap guards were assessed.
- No full REQ-023 acceptance, entire requirement audit, global audit, or change to source freeze/batch decision.

## 操作边界

仅写本REQ两份补充报告。不改产品/测试/scripts/catalog/其他报告，不运行tests/CSV/DB/API/services/browser/虚拟化/push；没有启动第二nativePG。报告读取测试源码仅指断言文本，不是执行证据。
