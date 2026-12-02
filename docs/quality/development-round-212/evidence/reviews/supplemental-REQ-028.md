# REQ-028 补充静态审查 — FINAL

**结论：partial · 0 candidate · 0 confirmed finding。** 无合法可达新增矛盾候选；不等于全量合规或无缺陷。

## 权威与保留边界

- [SRS:150](<../../workmate/main/docs/requirements/01-srs.md#L150>)：Search Console：查询获准站点的搜索表现，保存查询范围、维度和返回限制，不假定覆盖全部搜索明细。
- [current-scope.json](<../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>)仅提取 requirements.find(r => r.id === "REQ-028")。
- Owner：Google应用管理员＋站点客户；original_bounded/full_scope均保持open；B03保持open。原102/32/89与REQ095 bounded acceptance不变。

原remaining逐字保留：

> 实际Google应用授权、property/site绑定及真实范围/撤权。
> GA4 reporting identity、时区、指标非加和与历史数据完整对照；GSC coverage、授权失效及报告一致性。

原close_criteria逐字保留：

- 正式范围授权与撤权有效，分页/历史读取与UI对账可追溯。
- GA4 identity/时区/采样等限制准确；GSC真实coverage/匿名遗漏/完整报告口径获签收。

## 调用与数据序列

1. createSync按当前授权版本读取选中可读站点账号，冻结日期/queries/accounts/授权与绑定版本；真实GSC page_size=25000，simulated=2。
2. provider以site及固定date/query/page/country/device、web/final/byPage、startRow/rowLimit查询，校验行数/维度数并给出非全量与匿名遗漏限制。
3. publishSnapshot保存job specification、facts、source_mode及limitations；API返回规范/限制与有界事实，完整JSON可返回冻结规范。
4. Web/Desktop静态视图展示来源、限制、站点账号、日期/时区及维度；派生报告仅统计observed_source_rows。

## 实际源码证据（最多8片段；未读测试或运行）

### P1 · [connector-model.ts:98–169](<../../workmate/backend/src/connector-model.ts#L98-L169>)

- 查询保留账号、日期、profile、page_size；站点格式/readable校验不等于真实授权验收。
- 实际片段（节录）：page_size: z.number().int().min(1).max(25000); account.readable; Select a verified URL-prefix or domain property

### P2 · [connector-provider.ts:854–923](<../../workmate/backend/src/connector-provider.ts#L854-L923>)

- 站点编码进入searchAnalytics/query，固定web/final/byPage与维度、rowLimit；满页继续，不声称全量。
- 实际片段（节录）：dimensions: ["date", "query", "page", "country", "device"]; startRow: current.offset; rowLimit: q.page_size; GSC_TOP_ROWS_ONLY_NOT_FULL_COVERAGE; GSC_ANONYMIZED_QUERIES_OMITTED

### P3 · [connectors.ts:273–354](<../../workmate/backend/src/connectors.ts#L273-L354>)

- 当前授权版本的选中可读站点账号、日期和查询被冻结；simulated不是真实coverage证据。
- 实际片段（节录）：connector_accounts WHERE connection_id=$1 AND auth_version=$2 AND account_id=ANY($3); page_size: simulated ? 2 : search_console ? 25000; enqueue dates/queries/accounts/auth_version/binding_version

### P4 · [connectors.ts:1818–1902](<../../workmate/backend/src/connectors.ts#L1818-L1902>)

- 校验页hash，快照保存冻结规范、维度事实、来源模式和job限制；页限制至job中间链未全部展开。
- 实际片段（节录）：source_mode: frozen.job.data_mode; spec_hash; specification: frozen.job.specification; facts; limitations: [...limits]; data_as_of: null

### P5 · [connectors.ts:1537–1602](<../../workmate/backend/src/connectors.ts#L1537-L1602>)

- API返回规范/限制/来源及有界事实；JSON路径返回完整快照。UI分页不是供应商rowLimit。
- 实际片段（节录）：if (q.format === "json") ... send(bytes); source_mode; limitations: body.limitations; specification: body.specification; facts.slice(q.offset, q.offset + q.limit); next_offset

### P6 · [connections.tsx:975–1068](<../../workmate/web/src/connections.tsx#L975-L1068>)

- Web静态展示来源、限制列表、账号/日期/时区与维度；未运行或审查全部译文。
- 实际片段（节录）：source_mode === "simulated" ? "Synthetic data" : "Provider data"; d.limitations.map(...connectorLimit(v,t)); Object.entries(f.dimensions)

### P7 · [connections.tsx:975–1068](<../../workmate/desktop/renderer/src/connections.tsx#L975-L1068>)

- Desktop同样静态接线到来源、限制与维度；不代表运行验收。
- 实际片段（节录）：source_mode === "simulated" ? "Synthetic data" : "Provider data"; d.limitations.map(...connectorLimit(v,t)); Object.entries(f.dimensions)

### P8 · [web-analytics.ts:178–208](<../../workmate/backend/src/web-analytics.ts#L178-L208>)

- 派生报告保留站点、日期、来源hash，按已捕获行计算，匿名遗漏/非全量限制继续保留。
- 实际片段（节录）：scope: "observed_source_rows"; missing_dates_are_zero: false; GSC_TOP_ROWS_ONLY_NOT_FULL_COVERAGE; GSC_ANONYMIZED_QUERIES_OMITTED

## 未知与未关闭事项

- 正式Google授权、真实站点绑定、授权失效与撤权未执行；B03和原账户外部验收保持open。
- 真实coverage、匿名遗漏与完整报告口径未签收；不能从sample/simulated推全量覆盖。
- 8片段上限内未展开provider页limitations到job的全部合并链；快照/API/UI接线不是逐页端到端证明。
- page_size保存于冻结specification且API返回，未证明专用UI逐字显示数值rowLimit；不据此判代码absent。
- 未运行tests/DB/API/provider/OAuth/vault/网络/browser/服务/渲染/虚拟化/push；不重复或引用lead唯一回归未交付结果。

## 执行限制与终态

已加载三个指定skill。冻结ea2c188...为委派方给定标签，未另跑git。仅静态只读，唯一写入本报告与[配套JSON](<supplemental-REQ-028.json>)；不改产品/tests/catalog，不执行禁止的运行或网络行为。

**FINAL：partial，0 candidate。** 正式授权与专业验收保持open，不当代码absent；未提交或升级安全漏洞。
