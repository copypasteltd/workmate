# REQ-027 补充静态核查 — FINAL

- 轮次：development-212；独立单 REQ 只读上下文。
- 结论：**partial / 0 candidate**。本次有界静态链路未形成可提交独立反证的合法可达差异候选；不等于完整实现或正式验收通过。
- 权威：[SRS:149](<../../workmate/main/docs/requirements/01-srs.md#L149>)：GA4 查询网站流量、落地页、事件等已开放指标，保存 reporting identity、属性时区及数据限制。
- 范围：[current-scope](<../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) 仅提取 `requirements.find(r => r.id === "REQ-027")`；其他 requirements 未用于本报告。
- 源码冻结：用户给定 ea2c188…；本子上下文未重新验证 commit，也未修改源码。主线唯一完整回归由 lead 管理；本子上下文未启动、未干扰、未冒认其结果。

## 静态 sequence

1. discoverConnectorPage 的 GA4 分支从属性发现结果读取 timeZone/currency；身份查询只接受 BLENDED / OBSERVED / DEVICE_BASED。权限拒绝时保留 identity unavailable 限制，不伪造身份（E1）。
2. discovery 调用者保存 account JSON；createSync 读取当前授权版本的已选 account，把整个 account 冻结到每个 profile 的 query（E3）。
3. readConnectorPage 发起 traffic（含落地页）或 events 的固定维度/指标请求，使用 offset/limit 和维度排序；跨页 rowCount 改变拒绝；返回时区/币种与冻结 account 不一致拒绝。thresholding、other-row loss、sampling、metric restrictions 和缺失 identity 转为限制代码（E2）。
4. 同步 worker 消费 page，合并限制到 job；publishSnapshot 校验留存页面摘要，把 frozen specification、facts、limitations 写入快照资产。identity/属性时区因此保留在 specification.queries[].account，限制代码保留在 limitations（E4）。
5. calculateWebAnalytics 从冻结 query 取 identity/source/timezone，校验事实时区并传递 snapshot limitations；覆盖范围明确为 observed_source_rows，不把无行日期补零（E5）。Web 分析 UI 展示 source timezone、reporting identity、限制与摘要；按 next_offset 翻页（E6）。
6. Desktop 同名分析 UI 的定向搜索命中相同字段/位置；本次未追加独立 Desktop 渲染或完整调用链验证，保留该层未知，不据此宣称三端运行通过。

## 最多 8 个源码/已有断言证据单元

| ID | 已读位置 | 实际支持的主张 |
|---|---|---|
| E1 | [connector-provider:509–602](<../../workmate/backend/src/connector-provider.ts#L509-L602>) | GA4 accountSummaries 分页，属性时区/币种，identity/provider 来源及 permission-denied 降级。 |
| E2 | [connector-provider:757–853](<../../workmate/backend/src/connector-provider.ts#L757-L853>) | 流量/落地页和事件 profile、offset 分页、rowCount 与属性一致性、限制代码。 |
| E3 | [connectors:305–348](<../../workmate/backend/src/connectors.ts#L305-L348>) | sync caller 读取已发现 account body，把 account 冻结为 query。 |
| E4 | [connectors:1818–1901](<../../workmate/backend/src/connectors.ts#L1818-L1901>) | publishSnapshot 读取 job 限制，校验留存页摘要，持久化 frozen specification/facts/limitations。 |
| E5 | [web-analytics:164–208](<../../workmate/backend/src/web-analytics.ts#L164-L208>) | query → 报告来源 identity/timezone；事实校验、observed-only 与 limitations。 |
| E6 | [Web web-analytics:61–79](<../../workmate/web/src/web-analytics.tsx#L61-L79>) | UI 时区、identity、限制、partial 提示及 next_offset。 |
| E7 | [connectors.test:212–298](<../../workmate/backend/tests/connectors.test.ts#L212-L298>) | 既有 simulated 断言：GA4 总 6 行、事件 3 行、去重、thresholding、不可加和、冻结 BLENDED。只读未执行。 |
| E8 | [connectors.test:665–680](<../../workmate/backend/tests/connectors.test.ts#L665-L680>) | 既有 GA4 跨页 row_count_changed 断言要求 partial 与 CONNECTOR_ROW_COUNT_CHANGED。只读未执行。 |

正式证据清单收敛为以上 8 个连续片段，不再扩读。为串接 caller/callee 曾另查 discovery/worker 邻接行，但不把它们包装成新增 proof 或运行验证。命中搜索不作为独立运行证明。E7 的测试名称虽含 actual HTTP consent，断言明确 source_mode=simulated，不能解释为真实 Google 正式授权验收。

## 未闭合与不变边界

- owner 原文：Google应用管理员＋站点客户。
- remaining 原文：实际Google应用授权、property/site绑定及真实范围/撤权。GA4 reporting identity、时区、指标非加和与历史数据完整对照；GSC coverage、授权失效及报告一致性。
- close_criteria 原文：①正式范围授权与撤权有效，分页/历史读取与UI对账可追溯。②GA4 identity/时区/采样等限制准确；GSC真实coverage/匿名遗漏/完整报告口径获签收。
- 原 original_bounded=open、full_scope=open、B03 与正式真实 GA4 验收继续 **open**。无 OAuth/provider/API/DB 调用，无法证明真实属性设置、历史覆盖、撤权有效性或专业签收；这些是外部授权/专业验收未知，不是代码 absent。
- 只证实限制的规范化代码传播；sampling 具体数值、metric restriction 明细、真实 provider 完整响应与 UI 实际呈现仍未知，不扩大成本轮发现。
- 保留原 102/32/89、owner/remaining/close_criteria 和 REQ-095 bounded acceptance，不重新分类、不改 catalog、不关闭任何外部项。

## 执行与搜索收据

仅加载三项指定 skill、确认 cwd、读取权威和定向源码/既有断言、定向 grep/glob、写本报告对。搜索限定 backend/src、web/src、desktop/renderer/src 的 GA4/identity/threshold 字段及已定位 connectors 文件；已有测试仅定位 backend/tests 的 connector 文件。一次 backend 内递归 test 文件名 glob 超时，随后改为精确 tests 目录，不声称超时搜索完整；一次正则格式错误已缩窄修正。未全根 glob，未运行 git/tests/DB/API/provider/OAuth/vault/网络/browser/服务/渲染/虚拟化/push。

FINAL：partial / candidate_count=0 / findings=[] / 正式真实 GA4 验收 open；没有需要发给 lead 独立反证的差异候选。
