# REQ-030 补充审查（213轮）

结论：**partial，0 finding，0 strong candidate**。这是有界只读静态审查，专业真实 provider 验收继续 **open**。未运行任何 tests、DB、API 或 provider；以下现有断言不计运行 pass。212 源码 ea2c188 按用户声明冻结，未改产品、tests、scripts、catalog 或212文件；未执行 Git 验证或 push。

SRS152 原文：GEO：固定问句集与观测配置，保存模型/产品、地区、语言、时间和检索状态；样本观察不等同全网排名。

## 已追实际链

选择现有的“实验定义 → 消费产品人工样本保存 → 同配置/异配置比较 → UI 限制”分支，没有新建或执行实验。

1. Web ExperimentForm 将固定问句、Agent、地区/语言提交 experiments；版本化时带 previous_id/expected_sha256。后端调用 freezeHarness，保存协议、Agent定义哈希、runtime、model alias、gateway fingerprint、retrieval=disabled、空history/memory/tools；geoDigest(body)与固定问句一并写入 geo_experiments（E3、E4、E6）。
2. ManualForm 将 product、reported_model（允许unknown/null）、region、language、retrieval、observed_at、attested及question_key/原文提交 manual。后端geoManual严格校验，要求question_key属于冻结问句，保存consumer_manual effective_config及config_hash，随后INSERT geo_samples并调用answerFile（E3、E4、E6）。
3. answerFile调用geoAnalysis及saveAsset保存UTF-8原文，将answer_sha256、analysis、observed_at及数据库captured_at写入样本；readRun返回原始配置、时间和来源。API capture相邻路径仅取succeeded任务原文及t.updated_at，本轮没有执行（E3、E4）。
4. 实际比较caller是GET compare：authorizeRead → readRun(left/right) → compareGeo。callee要求surface和config_hash均相同才标repeat_observation；异配置标different_configuration、aggregate=null，缺失/未完成回答的变化为null（E3、E5）。**这属于拒绝将不兼容样本视为同配置或聚合，非HTTP拒绝**；端点仍可返回并列比较，SRS未要求必须4xx，故不是强候选。
5. UI显示请求模型alias/runtime、配置SHA-256、地区语言、处理地区unknown、有效配置、观测时间和原文哈希；异配置明确分开解读，人工/API不合并，字面匹配与样本观察不等推荐、全网排名或因果结论（E6）。

## 最多八项连续证据

| ID | 实际读取位置 | 作用 |
|---|---|---|
| E1 | [01-srs.md:152–152](<../../workmate/main/docs/requirements/01-srs.md#L152-L152>) | REQ-030 原文 |
| E2 | [current-scope.json · REQ-030](<../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) | 仅提取自己的 owner/remaining/close_criteria/open 状态 |
| E3 | [geo-model.ts:1–78](<../../workmate/backend/src/geo-model.ts#L1-L78>) | 固定问题和人工元数据校验、geoPrompt、geoDigest、geoAnalysis、compareGeo 实际函数 |
| E4 | [geo-observations.ts:61–248](<../../workmate/backend/src/geo-observations.ts#L61-L248>) | freezeHarness → 实验/运行/样本参数化SQL → answerFile；capture读取成功任务原文和时间 |
| E5 | [geo-observations.ts:264–278](<../../workmate/backend/src/geo-observations.ts#L264-L278>) | 比较实际caller authorizeRead → readRun(left/right) → compareGeo |
| E6 | [geo-observations.tsx:59–145](<../../workmate/web/src/geo-observations.tsx#L59-L145>) | 新实验/运行/人工保存实际UI调用、哈希/地区语言时间显示、样本及比较限制 |
| E7 | [geo-model.test.ts:1–31](<../../workmate/backend/tests/geo-model.test.ts#L1-L31>) | 同hash重复、不同hash/不同surface隔离、缺失答案unknown、固定问题唯一及无品牌提示断言 |
| E8 | [geo-observations.test.ts:98–200](<../../workmate/backend/tests/geo-observations.test.ts#L98-L200>) | 冻结配置及旧版本不改写、样本原文哈希/时间、人工来源及缺失样本、同hash及异配置比较断言 |

E7现有断言明确：同hashrepeat、不同hashsame_configuration=false、异surfacemixed、缺失答案null。E8现有断言明确：新版本并发201/409、旧版本地区不改写、样本原文字节哈希、人工来源及task_id=null、未知question返回422、同hash比较与异版本/异surface分开。**仅阅读；未执行，不推定通过。**

## 保留的验收和未知

owner：站点客户＋SEO/GEO负责人。original_bounded与full_scope均为open；B03、B05、DEC-04继续开放。原102/32/89 owner/remaining/closecriteria及REQ095 bounded accepted均不变。

remaining原文：

正式站点DNS/TLS、Search Console组合、真实页面原始证据及前后同口径诊断效果签收。
真实提供方/消费者产品、地区/语言样本与专业业务价值验收，不承诺排名提升。
inventory保留获授权CMS写回闭环，而SRS仅规定写回另行授权；需产品确认目标CMS和交付承诺。尚未证明此范围缺口等于现有工具违反规格。

close_criteria原文：

真实站点证据/定位/复查与SC范围可追溯，客户接受诊断；GEO同hash配置比较保留采集时间、surface/地区/语言/检索限制与费用；若承诺CMS写回，需另有精确授权、版本冲突、未知结果对账和回滚验收。

有界未知：saveAsset、任务enqueue/capability/runtime选择、授权helpers及SQL触发器没有继续深追；实际无检索、最终provider模型、处理地区及专业业务价值未验收。Desktop仅定位对应入口和限制文案，未展开本机执行链或渲染。上述不作为absent或新finding，也不关闭原验收。

没有合法强候选，因此没有提交待独立反证的缺陷或复现sequence。只写本报告及配套JSON后收口。
