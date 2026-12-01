# 206 开发缺口收敛 / Development gap closure

## 当前结论与不变范围

206是追加实现轮次，不改写205和更早current/status、失败、验收或源码证据。当前派工入口为[当前范围视图](<../quality/development-round-206/current-scope.md>)及[机器视图](<../quality/development-round-206/current-scope.json>)。DEV-01/DEV-02等待lead整批统一验证；DOC-01/DOC-02已实现、等待相同统一验证。没有任何本轮产品测试通过或完整验收关闭声明。

- 完整102条：89项确认必需（88条历史open，REQ-095原十二条件accepted），12条REQ-061–072未确认扩展建议，1条REQ-059 P2 optional。优先级不替代来源身份；optional:false也不能把设计建议变成确认必需。[来源身份](<01-srs.md#L105-L119>)。
- REQ-095原TC-095十二条件有界accepted维持；本轮没有复跑或撤销。独立运营SLA、全平台权限/无障碍等仍各归原需求，不用组级full_acceptance_closed:false倒退原接受。[原需求记录](<../quality/integrated-round-205/requirements-overlay.json#L9139-L9219>)。
- 32组完整验收仍开放；工程开发verified/closed、代码存在、配置ready、受控样例、专业签收、生产资格是不同维度，不相互冒充。本视图不输出总完成率。
- 签名已按用户决定排除；SMTP不能覆盖“保留测试邮箱”的指令；macOS、商店和开放生态保留比较/选配/决策身份；CMS实际写回须独立确认授权，不从安全draft推导必修。[测试邮箱指令](<185-test-mailbox.md#L3-L5>)、[SEO规格](<01-srs.md#L151>)。
- 基础静态审阅日为2026-12-01；部署仅引用2026-11-06仓库回执，不称实时现网。195–205已有增量需与旧194字段分开，不把旧Linux Office限制、拖入/贴图/@缺失及旧下载失败沿用为当前绝对结论。

## 本轮开发/文档事项

| ID | 范围 | 新视图状态 | 责任与收口 |
| --- | --- | --- | --- |
| DEV-01 | 本机逐调用持久outcome、精确repair/原记录对账；复用既有局部恢复 | pending_unified_verification | Desktop/Runtime；新turn、等待、重启/日志清理不丢义务，独立成功不清别项，unknown不重做，保留费用/部分文件。 |
| DEV-02 | 转写timestamps:false与整audio_produce三件套合同协调 | pending_unified_verification | Backend音频/Runtime；付费准入、客户确认、冻结输出合同一致，不伪造字幕，不丢原费用/部分产物。 |
| DOC-01 | 单一102/32当前视图、14条原空映射的新建议归组 | implemented_pending_unified_verification | 交付/台账+QA；所有条目有身份、责任、remaining、关闭标准、证据和最新updates，历史原文保留。 |
| DOC-02 | REQ-070历史remaining错贴REQ-068画布/Office段 | implemented_pending_unified_verification | 方案/台账+QA；在新current纠正为方案生命周期，原文保存在historical，仍未确认建议。 |

206候选实现版本由lead协调：Backend 0.5.13、Desktop 0.7.19、Delivery 0.5.13。这里不是已构建/已推送/已部署或已通过回执；Web/Admin/Extension运行源码未为凑引用而改变。最终绑定由lead固定回执另行给出。

## DOC-01：单一当前视图及14条建议映射

[生成器](<../tools/current_scope_206.py>)只读取仓库内[精简206输入](<../quality/development-round-206/inputs/scope-input.json>)、[来源哈希清单](<../quality/development-round-206/inputs/source-manifest.json>)、原[205 overlay](<../quality/integrated-round-205/requirements-overlay.json>)、原[205 inventory](<../quality/integrated-round-205/requirements-inventory.json>)及[SRS](<01-srs.md>)。运行不要求本机analysis目录、原工作区绝对路径、其他组件checkout、production env或服务。

精简输入来自consolidated-gaps、requirements-compact、traceability与独立refutation的2026-12-01审阅；这只是输入来源元数据，不是运行路径。原205文件按原始字节SHA-256和长度绑定，SRS行号/规格和编号集合也校验。跨组件证据带真实branch及该次审阅commit，GitHub链接固定到该commit的真实相对源码路径和行号；主仓库文档用相对链接。原旧链接中把组范围错当REQ范围的部分在新输入中按实际205记录重新定位。

| 原空映射ID | 新视图建议组 | 范围身份 |
| --- | --- | --- |
| REQ-059 | 14,19,24,29 | P2 optional，先确认启用范围与成本 |
| REQ-061 | 18,22,27,30 | 未确认设计建议 |
| REQ-062 | 08,20,30 | 未确认设计建议 |
| REQ-063 | 07,22,23,30 | 未确认设计建议；不依赖专属云电脑 |
| REQ-064 | 08,20,29 | 未确认设计建议 |
| REQ-065 | 20,22,30 | 未确认设计建议 |
| REQ-066 | 08,18,19,20,27 | 未确认设计建议 |
| REQ-067 | 18,19,30 | 未确认设计建议 |
| REQ-068 | 09,10,30 | 未确认设计建议 |
| REQ-069 | 17,18,24,30 | 未确认设计建议 |
| REQ-070 | 08,13,20,29 | 未确认设计建议 |
| REQ-071 | 13,18,19,20 | 未确认设计建议 |
| REQ-072 | 17,18,28,30 | 未确认设计建议 |
| REQ-079 | 08,20,29 | 确认必需，但映射仍只是新视图建议 |

mapping.original_group_ids保留原205空列表，suggested_group_ids单列建议，view_group_ids用于当前索引；不写回205，不自动确认产品范围。origin、optional、mandatory、confirmed_scope各自独立；confirmed_scope在本视图专指89项当前确认必需，非“102项均已批准”。

original_bounded保留原验收；full_scope独立保持open。historical逐字段复制原205文本及旧叠加，updates保留195–205，latest_updates增加206；current为按审阅归一的状态、已有实现、remaining、责任/关闭标准和证据范围。当前完整验收不能由检查TODO数、目录数量或样例数自动得出。

## DOC-02：REQ-070纠正边界

[原方案规格](<01-srs.md#L192>)要求方法、Agent模板、Skill版本、资料与连接需求组成可预览、试运行、发布和复制的方案包；复制不得带走密钥或绕过目标项目权限。旧[REQ-070记录](<../quality/integrated-round-205/requirements-overlay.json#L7199-L7224>)的historical_remaining_scope与[REQ-068](<../quality/integrated-round-205/requirements-overlay.json#L7147-L7172>)完全相同，描述的是画布/Office，不是方案生命周期。

新current.remaining逐项限定方案版本、预览、试运行、逐交付接受、发布、复制及权限验证：

1. 固定方法/Agent/Skill/模型与资源版本，预览摘要、配置变化和依赖撤销需重新核对。
2. 云端/本机试运行的批准预算、真实费用、真实产物、部分失败和恢复按原合同完成验收。
3. 发布只能引用同版本、同产物摘要、已逐项人工接受的试运行；变化后拒绝旧签收。
4. 复制排除密钥、账户、源文件、私有记忆、会话、试运行正文和结果；目标项目需重新授权。
5. 尚属REQ-061–072未确认扩展建议，产品仍须确认纳入阶段；不将Office错配段作为方案缺代码证据。

现有源码事实（不是本轮运行通过）：[冻结版本和Skill约束](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L31-L78>)、[租户/项目权限](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L86-L110>)、[预览与复制排除项](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L424-L443>)、[试运行前合同复查](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L489-L522>)、[发布同版本/同产物接受门](<https://github.com/copypasteltd/workmate/blob/c607a71a0dce904c231948b9e72b4eb302ff0492/src/solution-service.ts#L811-L887>)、[实际Web逐交付接受与发布入口](<https://github.com/copypasteltd/workmate/blob/3832132b26af39e81651a86022230b5369bd5456/src/solutions.tsx#L1380-L1448>)。Backend/Web为各自分支根路径，非main仓库src。

## 重建、安全写入与独立测试

需要Python 3.9+，只用标准库。默认无参数等同--check，只校验生成字节/哈希/ID/映射/范围约束，缺失或漂移返回非零，绝不补写或修复已发布结果。--write仅在206专用目录内以xb独占预留两个不存在的输出；已存在任一文件/目录/符号链接即拒绝，不能覆盖pending、旧205或其他仓库。

交lead在整批完成后执行（实施者不运行这些验证）：

~~~sh
python docs/tools/current_scope_206.py --check
python -m unittest discover -s docs/tools/tests -p test_current_scope_206.py
# 可选只生成到新的专用目录；生成不是产品验收。
python docs/tools/current_scope_206.py --write --output-dir docs/quality/development-round-206/rebuild-review
~~~

[独立unittest源码](<../tools/tests/test_current_scope_206.py>)使用提交数据及TemporaryDirectory，不导入产品包，不启动服务/业务模型，不读production env，不访问其他组件。覆盖102/32集合、三种范围身份、REQ-095不降级、14建议映射、REQ-070历史与纠正、源/input哈希、确定性/可迁移重建、重复键/非法路径、只读check、整批独占write、真实分支链接及固定回执边界。测试存在不表示已执行或已通过。

## 可选固定验证回执：只推进工程，不推进完整验收

默认不自动读取final-verification；lead可另写新固定回执，并显式提供--verification-evidence。回执只允许DEV-01/02、DOC-01/02从pending变为verified；不能关闭DEC、B外部条件、原full_scope，也不能撤销REQ-095原accepted。每项检查必须passed，证据文件须在206目录、存在且SHA-256吻合；不接受回执自引用为检查证据。

~~~json
{
  "schema_version": 1,
  "round": 206,
  "verification_scope": "engineering_and_documentation_only",
  "full_acceptance_closed": false,
  "items": [
    {
      "id": "DEV-01",
      "status": "verified",
      "source_bindings": [
        {"branch": "desktop", "revision": "<exact-40-hex-commit>", "version": "0.7.19"}
      ],
      "checks": [
        {"name": "<actual-check>", "status": "passed", "evidence_path": "docs/quality/development-round-206/<fixed-receipt.json>", "sha256": "<exact-64-hex>"}
      ]
    }
  ]
}
~~~

DEV-01至少绑定desktop；DEV-02至少绑定backend；DOC至少绑定main。Delivery不强加给DEV。文档提交自引用可用mode=generated_prepublication、baseline_revision=205 main SHA、files=[{path,bytes,sha256}]，不伪造提交身份；必须包含生成器与测试源码的确切文件哈希（可再加需求说明、输入与pending视图），所有被列文件都校验。普通组件则用真实revision/version。

~~~sh
python docs/tools/current_scope_206.py --write --verification-evidence docs/quality/development-round-206/final-verification.json --output-dir docs/quality/development-round-206/verified-review
python docs/tools/current_scope_206.py --check --verification-evidence docs/quality/development-round-206/final-verification.json --output-dir docs/quality/development-round-206/verified-review
~~~

上例路径仅供lead后续创建，实施者没有生成最终验证回执或执行验证。带回执也必须输出到新的专用子目录，不能覆盖原pending视图。输出携带固定回执路径/原始SHA及source/check绑定；仅如实引用检查来源，不将任意JSON自称passed变成产品全量验收。

## 继续开放的external/decision

B01–B12均保持open：真实视频/音频、正式Google/Meta、专业样本/评审、客户端设备、IdP、旧unknown费用对账、完整验证窗口/灾备、默认公网路径、试点/生产资格、台账运营责任。DEC-01–06保持open：专业规格矩阵、Desktop目标应用动作、扩展大文件端入口合同、独立CMS写回、测试邮箱与production profile、建议/选配/比较项身份确认。详见[当前视图台账](<../quality/development-round-206/current-scope.md>)，不因DOC实现或某个工程包验证自动关闭。
