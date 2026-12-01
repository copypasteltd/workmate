# REQ-024 — bounded supplemental static slice

**0 confirmed / 0 candidate · partial / unknown.** 本报告不是全审、完整REQ验收或运行时通过。无合法可达反例，不硬造finding；没有送审候选。

## 原始需求与范围

[01-srs.md:146](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L146>)：确定性分析：指标用计算工具处理并引用快照；零分母、多币种、缺失转化、归因重叠正确处理。

权威 [current-scope.json](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) 仅提取 requirements.find(r => r.id === "REQ-024")，未输出其他ID。
- owner：连接器/数据负责人＋客户财务/营销
- 当前状态：已有实现/证据；原完整验收未全部闭合
- remaining（原样保留）：
  - 正式Google/Meta授权/生产账户字段对照，与相关接入组协作，不在本组重复列缺API。
  - 全官方导出语言/数字格式、币种/时区/归因/缺失值和重复修订组合的客户原报表核对。
  - 正式平台creative身份核实、专业归因判断及创意修改后的真实客户结果；单个受控CSV或技术succeeded不算闭合。
- close_criteria（原样保留）：真实来源身份与字段可追溯；重复修订不重复计数；币种/时区/归因/缺失值与原报表同口径一致；创意映射经核实，客户接受分析及改进结果，费用与文件绑定。
- original_bounded/full_scope 都为 open；不改变原102/32/89身份、owner/remaining/close_criteria，也不撤销REQ095 accepted。总身份未在此单REQ上下文独立重审。

## 已读调用与局部结论

实际 sheet_calculate caller 经输入schema调用 calculateTaskAnalysis → taskAnalysis；后者读取授权快照或实际固定文件版本/hash，normalizeCampaignFile → normalizedAnalysis → calculateAnalysis → metrics。导入数值经 campaignNumber，金额经 decimalMicros，schema约束后生成source/spec hash与冻结summary。

读取到的局部防线：未知转化/金额保留null；BigInt累计后相除，八位ROUND_HALF_UP；零分母返回null及原因；currency/source/account/timezone/归因/转化/entity定义参与独立scope；相同事实去重，冲突事实拒绝。证据value从exact值产生并带snapshot_id、formula_version、null_reason。跨平台专业归因仍需客户审阅，不能把独立分组或未验收解释为已实现跨平台去重，更不能解释为absent。

## Proof（8项；实际源片段及测试断言，均只读）

### P1 — [01-srs.md:146](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L146>)

> REQ-024 | P0 | 确定性分析：指标用计算工具处理并引用快照；零分母、多币种、缺失转化、归因重叠正确处理。

Original mandatory requirement; not an acceptance record.

### P2 — [task-business-tools.ts:469–475](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L469-L475>)

> name: "sheet_calculate"; run: readTool((tx, a) => calculateTaskAnalysis(tx, this.storage, t, a), analysisCalculateInput)

Actual tool caller uses constrained calculation input, not model-invented arithmetic.

### P3 — [analytics-conventions.ts:32–59](<D:/dev/copypaste/企业agent/workmate/backend/src/analytics-conventions.ts#L32-L59>)

> const s = value.trim(); if (nullable && ["", "--", "—", "N/A", "null"].includes(s)) return null; ... patterns[format].test(s) ...

Selected number format is validated; recognized nullable markers remain null, not zero.

### P4 — [metric-calculator.ts:49–138](<D:/dev/copypaste/企业agent/workmate/backend/src/metric-calculator.ts#L49-L138>)

> BigInt(a) * SCALE + BigInt(b.padEnd(8, "0")); ratio: fixed((a * SCALE + b / 2n) / b); if (r.conversions === null) unknownConversions++; exact.conversions: unknownConversions ? null : fixed(conversions); if (!input.length || missing || !b) { exact[key] = null; reasons[key] = ... "zero_denominator"; }

Exact eight-decimal ROUND_HALF_UP rational calculation; missing conversion/value and zero denominator retained as null with reasons.

### P5 — [analysis-calculation.ts:221–340](<D:/dev/copypaste/企业agent/workmate/backend/src/analysis-calculation.ts#L221-L340>)

> base = { source: d.source, account_id: account, currency: d.currency, timezone: d.timezone, attribution_definition: ..., conversion_definition: ..., entity_level: ... }; ... identity = canonical({base,date:row.date,channel:row.channel,entity:row.entity_id || row.campaign}); ... prior !== body => ANALYSIS_OVERLAPPING_FACTS; ... value: summary.exact[metric_id], snapshot_id: id, null_reason: summary.null_reasons[metric_id] || null

Currency/account/source/attribution definitions remain independent; identical grain deduplicates, conflicting facts reject; evidence references exact frozen snapshot values.

### P6 — [analysis-role-tools.ts:291–318](<D:/dev/copypaste/企业agent/workmate/backend/src/analysis-role-tools.ts#L291-L318>)

> normalizeCampaignFile(bytes, v.name, file.options, file); ... currency: d.currency, rows: d.rows, import_spec: d.spec, source_sha256: d.source_sha256, metric_snapshot: {summary:d.summary}; ... normalizedAnalysis({...base,snapshot_ids:[...new Set(datasets.map(d=>d.id))]}); calculateAnalysis(id,t.project_id,spec,datasets)

Reachable callee creates source-bound dataset from an actual fixed version/hash, normalizes specification, and invokes the deterministic calculator.

### P7 — [analytics-metrics.test.ts:60–85](<D:/dev/copypaste/企业agent/workmate/backend/tests/analytics-metrics.test.ts#L60-L85>)

> assert.equal(d.summary.exact.conversions,"0.30000001"); assert.equal(d.summary.exact.spend,"0.30000000"); assert.equal(d.summary.exact.roas,"3.00000000"); assert.equal(missing.rows[0].conversions,null); assert.equal(missing.summary.conversions,null); assert.equal(missing.summary.exact.cpa,null); assert.equal(missing.summary.null_reasons.roas,"missing_conversion_value");

Read-only existing assertions explicitly distinguish exact decimals from missing conversions/value. Not executed.

### P8 — [analysis-calculation.test.ts:54–126](<D:/dev/copypaste/企业agent/workmate/backend/tests/analysis-calculation.test.ts#L54-L126>)

> HKD + USD + Meta -> assert.equal(result.groups.length,3); every exact spend === "100.00000000"; ... assert.equal(r.coverage.identical_facts_skipped,1); ... assert.throws(...,/conflicting facts/)

Existing assertions check independent currencies/platforms, same-grain deduplication and conflicting totals. Not executed.


## 未知及边界

- No tests, DB, API, service, browser or customer data execution; no nativePG process started.
- Full official language/number-format x currency/timezone/attribution/missing/revision combinations not exhaustively verified.
- Actual client UI rendering and all analytics consumers not fully traced; do not infer absence from unused symbol spelling or unread paths.
- Professional cross-platform attribution/deduplication and real customer creative/results acceptance not verified; existing declared limits/open items remain open, not absent.
- The per-metric zero-denominator guard was statically read; no new executed assertion is claimed.

已读现有断言不等于执行通过，不叠加到另agent唯一nativePG的原21完整复验。全官方格式/完整组合、正式授权、真实客户核账、专业归因和实际客户结果仍沿用原开放范围。没有运行tests/DB/API/services/browser/虚拟化/push；没有改产品、测试、scripts、catalog或005/007/011/014报告。仅写本REQ的md/json。
