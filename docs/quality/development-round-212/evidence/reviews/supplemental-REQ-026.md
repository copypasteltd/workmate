# REQ-026 补充静态核查 — FINAL

**结论：partial；0 candidate；0 confirmed finding。** 未建立需要独立反证的合法可达新候选；不自行升级安全漏洞，也不把正式授权/专业验收 open 写成代码 absent。

## 权威及保留边界
- [01-srs.md:148](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L148>)：Meta Ads：提供正式广告数据接入及撤销；广告分析与自然内容、发布和私信能力分开管理。
- [current-scope.json](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>)：只提取 requirements.find(r => r.id === "REQ-026")；原102/32/89、owner/remaining/close_criteria、REQ095 bounded acceptance均不变。
- owner：Meta应用管理员＋客户；B04 open；original bounded/full acceptance 仍 open。本轮不关闭完整验收。
- 源码冻结沿用调用方 ea2c188...；未自行验证完整revision、未改源码。
- 三技能已加载；本agent本身为独立单REQ上下文，不再委派。8个源码/已有断言证据单元；不为凑数读整系统。

## 可见调用链
1. 广告：connectorAuthorizationURL → connectorProviders.scope（定点grep：ads_read）→ exchangeConnectorCode → /me/permissions granted+required scope。
2. Binding：PATCH → requireUser → connection(manage,lock) → 当前auth_version发现且readable账户、home项目和各项目manage → 取消旧job → binding version++。
3. 同步：advanceConnectors → guardedJob → readConnectorPage → bound act/account insights → 写页前guardedJob；publishSnapshot写资产前再次guardedJob。返回账户/币种不符拒绝；这里只核实可见静态fence。
4. 撤权：DELETE → connection(manage,lock) → replay → state=revoked、encrypted_secret=NULL → audit；后续guardedJob拒绝非connected/secret缺失。没有宣称远端token已删除或在途请求即时停止。
5. 发布：独立META_PUBLICATION配置、callback、Page/Instagram scopes；exchangePublicationCode校验app、到期和发布scope。不能由此推断所有自然内容/私信入口已审完。

## 八个证据单元（未执行）
- **P1** [connector-provider.ts:162–272](<D:/dev/copypaste/企业agent/workmate/backend/src/connector-provider.ts#L162-L272>) — 广告OAuth使用connectorProviders[provider].scope；Meta token交换后只接纳granted权限并强制所需scope存在。定点grep定位35行为ads_read。
- **P2** [publication-provider.ts:1–178](<D:/dev/copypaste/企业agent/workmate/backend/src/publication-provider.ts#L1-L178>) — Page/Instagram发布使用独立publicationScopes、META_PUBLICATION_APP_ID/SECRET、publication callback，并校验debug_token app/scope；不是ads_read自动提供的发布权限。
- **P3** [connectors.ts:1078–1222](<D:/dev/copypaste/企业agent/workmate/backend/src/connectors.ts#L1078-L1222>) — PATCH需requireUser、connection manage、expected_version、complete catalog；仅当前auth_version发现且readable的账户；项目manage；取消旧job并递增binding。DELETE需同等manage及锁并本地state revoked/清encrypted_secret。
- **P4** [connectors.ts:1736–1833](<D:/dev/copypaste/企业agent/workmate/backend/src/connectors.ts#L1736-L1833>) — guardedJob验证lease、锁connection、connected/secret/auth_version/binding_version/config/spec hash、冻结accounts/projects及各project manage；publishSnapshot开始亦复核。
- **P5** [connectors.ts:1834–2249](<D:/dev/copypaste/企业agent/workmate/backend/src/connectors.ts#L1834-L2249>) — 已读该连续范围：publishSnapshot写资产前1875再guardedJob；worker2100/2129读前及2231读后guardedJob，2222调用readConnectorPage。只说明可见检查点，不声称外部请求可被立即中断。
- **P6** [connector-provider.ts:693–756](<D:/dev/copypaste/企业agent/workmate/backend/src/connector-provider.ts#L693-L756>) — Meta只读act_<bound account>/insights，campaign层；返回account/currency不符拒绝，按cursor分页并记录归因限制。
- **P7** [connectors.ts:80–98](<D:/dev/copypaste/企业agent/workmate/backend/src/connectors.ts#L80-L98>) — connection按id+tenant查询，按需锁c,p并调用projectAccess(home project,action)。projectAccess内部本轮未展开。
- **P8** [connectors.test.ts:600–664](<D:/dev/copypaste/企业agent/workmate/backend/tests/connectors.test.ts#L600-L664>) — 只读已有断言：google_ads共享binding路径取消旧job且显式重试冻结新account；Meta worker旧lease恢复断言page_count=2,row_count=3。不是本轮执行结果，也不是Meta撤权真实验收。

## 未决保留
- **U1 / open** 正式Meta应用/ads_read和真实客户账户未给；正式OAuth、真实字段/归因/币种与官方数据对照、限流/过期/撤权及异常恢复未调用未验收。
- **U2 / unknown** 自然内容读取及私信所有入口/凭证库的独立管理未在8片段预算内穷尽；本轮仅证实广告适配和独立发布配置/权限，不推断全系统隔离或代码absent。
- **U3 / unknown** projectAccess内部、撤权DB级触发/所有legacy/admin入口、远端token撤销及并发在途请求完整语义未穷尽；可见本地撤权与同步提交fence不等于远端权限已撤销。
- **U4 / not_reexecuted** 所有既有断言均只读。主线唯一完整回归仍由lead收集，本agent未启动或干预。

## 原 remaining / close criteria（原样保留）
正式Meta应用与ads_read权限、真实客户广告账户授权。
真实字段/归因/币种与官方数据对照，限流/过期/撤权和异常恢复；自然内容/私信/其他发布不自动纳入本组。

- 正式账户scope准确、分页snapshot完整且来源明确，真实指标口径获签收。
- 过期/撤权/异常恢复不泄露跨范围数据；声明和实际数据局限一致。

## 操作与证据限制
仅读文件、定点grep、目录元数据；唯一写本报告和[JSON报告](<D:/dev/copypaste/企业agent/analysis/development-212/supplemental-REQ-026.json>)。没有tests/DB/API/provider/OAuth/vault/网络/browser/服务/渲染/虚拟化/push；不接触主线正在运行的唯一完整回归。初始超限read被拒、一次scope JSON文本截断及两次窄glob超时均无产品副作用；改为精确路径/本地JSON仅提本REQ。未查看Web/Desktop路径，因本轮候选链集中于backend且受8片段/5分钟边界约束。未穷尽搜索不是不存在证明。
