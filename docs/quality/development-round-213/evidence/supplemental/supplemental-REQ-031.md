# REQ-031 补充静态审查（213）

结论：**partial，0 finding；未验证范围为 unknown**。本次仅追创意映射 UI → 后端确认／撤销 → snapshot 反馈链。没有形成可提交独立反证的强候选，也没有把正式／专业／外部开放项改判 absent。现有断言只读，运行 pass 数为 0。

## 需求及边界

[01-srs.md:153](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L153>) 原文：创意反馈：品牌素材、活动、平台 creative ID 和分析结论可关联；不确定匹配交由用户确认。

[current-scope.json:1](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L1>) 仅使用 requirements.find 自己 ID。owner 保留为「连接器/数据负责人＋客户财务/营销」。212 源码 ea2c188 为委派冻结基线，本次未独立核验 Git revision，也未写源码、tests、scripts、catalog 或 212 资料；未触碰 r212-qa-host 的唯一 API job。

## 实际合法调用链

1. 用户在 CreativeFeedback 建立候选，选择广告级数据、具体广告和共享素材固定版本，输入平台 creative ID、来源与备注。UI 明示 creative ID 是用户声明，候选不会自动确认；确认表单要求勾选整段日期只有一个 creative 的声明（E2、E8）。
2. POST mappings → authorizeWrite → creativeSources → freezeCreativeMapping → 参数化 INSERT，数据库初始状态 candidate。冻结平台／账户／归因定义、素材版本摘要与精确 channel／campaign／ad／日期事实（E3、E4、E6）。
3. 用户另行确认，提交 expected_version、expected_sha256 和显式分配确认；后端校验来源、状态及重叠广告分配冲突，成功才变 confirmed。撤销保留历史（E2、E3、E6）。
4. 用户选择已确认映射创建报告。后端重新取来源并调用 calculateCreativeFeedback；未确认、来源正文改变或同广告日冲突均拒绝，相同事实去重；报告保留资产版本、creative ID、账户等口径、确认版本及来源引用（E3—E5）。
5. 现存测试断言覆盖候选生成报告被拒、确认后绑定版本／creative／资产／account／ad、精确指标及 JSON 字节摘要和 manifest。本次未执行（E7）。

## 证据（8 个连续片段）

- **E1** [01-srs.md:153](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L153>)，153–153：创意反馈：品牌素材、活动、平台 creative ID 和分析结论可关联；不确定匹配交由用户确认。
- **E2** [creative-feedback.tsx:116](<D:/dev/copypaste/企业agent/workmate/web/src/creative-feedback.tsx#L116>)，116–159：选择广告级数据、具体广告、共享素材和固定版本；creative ID 明示用户声明；候选单独保存；确认有必选声明；创建报告发送所选 mapping_ids。
- **E3** [creative-feedback.ts:137](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-feedback.ts#L137>)，137–209：写入前 authorizeWrite/creativeSources；freezeCreativeMapping 后参数化 INSERT；confirm/withdraw 检查版本摘要、当前状态、重叠广告分配；报告重新取来源并计算、保存 JSON 资产及 mapping_version 绑定。
- **E4** [creative-feedback-model.ts:47](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-feedback-model.ts#L47>)，47–94：要求 Google/Meta ad-level、account、归因/转化定义及摘要；精确 channel/campaign/ad/date 取事实；固定资产/数据摘要；报告拒绝未确认或缺少确认人的映射。
- **E5** [creative-feedback-model.ts:101](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-feedback-model.ts#L101>)，101–147：重新冻结并比较正文，变化拒绝；按广告/日期取事实，冲突拒绝、相同事实去重；分组输出来源、资产版本和 creative ID，保存确认版本且限制因果解读。
- **E6** [099-confirmed-creative-feedback.sql:3](<D:/dev/copypaste/企业agent/workmate/backend/migrations/099-confirmed-creative-feedback.sql#L3>)，3–106：映射默认 candidate；关系绑定租户/项目；来源可用性核验共享资产、保留状态及数据摘要；冻结正文不可重写，变更状态保留历史。未执行迁移或 SQL。
- **E7** [creative-feedback.test.ts:90](<D:/dev/copypaste/企业agent/workmate/backend/tests/creative-feedback.test.ts#L90>)，90–113：现存断言要求 candidate 报告 409/CREATIVE_CONFIRMATION_REQUIRED；确认后报告绑定 mapping_version、asset_version_id、creative_id、account、ad_ids、精确指标、JSON 字节摘要与来源 manifest。未运行，不计 pass。
- **E8** [creative-feedback.tsx:47](<D:/dev/copypaste/企业agent/workmate/web/src/creative-feedback.tsx#L47>)，47–84：组件从工作区 base 调用 options/mappings/reports；明确同名仅候选，只有 confirmed 映射可勾选进入报告；显示来源摘要。

## Unknown 和结论限度

- **U1 来源读取辅助与底层指标**：creativeSources/availableMapping 的调用和本文件相关实现已读，但未穷尽 content_source_manifest、task_asset_version_sources_available、saveAsset、metrics 的所有实现与后续 SQL 覆盖；不据函数名称证明全路径行为。
- **U2 品牌活动与实际平台身份**：已读链路关联共享素材版本，并使用 campaign/channel/ad/date 匹配快照；未穷尽独立品牌实体/品牌库绑定、正式平台 creative 身份核实及真实客户改进结果，不作 absent 判定。
- **U3 Desktop 与运行**：Desktop 同名文件和入口仅搜索定位，未完整逐段审查，也未运行 UI/DB/API/tests；不能宣称双端运行闭合或测试通过。

未发现具有完整合法 sequence 的强候选，因此无独立反证请求、无确认缺陷。此结论不代表所有路径已实现或专业／生产验收闭合。

## 保留原开放责任与关闭条件

原 remaining 原文保持：

正式Google/Meta授权/生产账户字段对照，与相关接入组协作，不在本组重复列缺API。
全官方导出语言/数字格式、币种/时区/归因/缺失值和重复修订组合的客户原报表核对。
正式平台creative身份核实、专业归因判断及创意修改后的真实客户结果；单个受控CSV或技术succeeded不算闭合。

原 close_criteria 原文保持：

- 真实来源身份与字段可追溯；重复修订不重复计数；币种/时区/归因/缺失值与原报表同口径一致；创意映射经核实，客户接受分析及改进结果，费用与文件绑定。

原 original_bounded / full_scope 均保持 open；B03/B04/B05 保持开放。原 102／32／89 owner、remaining、closecriteria 与 REQ095 bounded accepted 均不改变。仅交付此 Markdown 与配套 JSON；未运行 tests、DB、API、provider、网络、OAuth、vault、browser、services、渲染、虚拟化或 push。
