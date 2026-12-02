# REQ-056 legacy 审阅快照候选：独立规格反证

结论：**FALSE POSITIVE（针对所述契约缺陷候选）**。没有证据确认漏洞；该判断不表示全部调用链或线上系统已经证明安全。所读明确规格允许旧接口省略并发 header 时评价提交时的当前交付，正好覆盖候选的 A→B→无 header 提交行为。不存在可据此给出的 TRUE POSITIVE contract。

- 任务起点：2026-12-02 20:01:22 +08:00；本次仅静态读取，未启动或检查应用、测试、DB、API、进程、网络、浏览器或虚拟化。
- 独立使用 fp-check/security-review；受本次权限与层级限制独立完成，没有追加委派。技能的运行验证建议服从本次静态限制。
- 按最保守计数，读取 **7 个实际源码／规格／元数据文件**；只写本文和配套 JSON。没有改 prod 或 tests。未利用其他 reviewer/代码作者的结论或测试通过数字作为证据。

## 1. 候选与判断边界

候选声称：客户先 GET 质量视图 A，随后当前资产版本／摘要合法变为 B；客户使用旧 POST /v1/tasks/{task_id}/reviews 发送 artifact_ids 与 accepted，省略 If-Match、X-Delivery-SHA256，服务端可以快照 B 并追加接受记录，而数据库 current-snapshot guard 不绑定用户之前看到的 A。

这里要分别判断两个命题：**代码能否省略预期快照条件**，与 **产品是否规定旧接口必须接受用户实际观察到的精确快照**。前者在局部源码成立；后者被明确兼容契约反证。合法 B 的真实发布路径、未读 helper、活跃路由与部署版本没有被证明；不得把这些未知项当作不存在或无防护。

## 2. 七文件证据清单

| 文件 | 读取范围与用途 |
| --- | --- |
| [01-srs.md](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L178) | 定向读相关需求与业务规则；REQ-056 原文、REQ-010/012/022、技术成功与用户接受分离。 |
| [authority-bindings.json](D:/dev/copypaste/企业agent/analysis/development-215/authority-bindings.json#L1015) | 定向检查 REQ-056 1015 起的权威映射、开放边界；保守计入预算。首轮大段输出被截断，未把未展示余部视为已审读。 |
| [78-business-delivery-quality.md](D:/dev/copypaste/企业agent/workmate/main/docs/technical/78-business-delivery-quality.md#L13) | 全文 88 行；明确旧接口与产品表单的不同并发语义。 |
| [business-quality-openapi.json](D:/dev/copypaste/企业agent/workmate/main/docs/contracts/business-quality-openapi.json#L89) | 全文 1105 行；旧接口描述、可选 header、两个 ReviewCreate schema。 |
| [business-quality.ts](D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L45) | 全文 220 行，经分段补齐；局部 route→access→snapshot→insert→state 链。 |
| [delivery-quality.tsx](D:/dev/copypaste/企业agent/workmate/web/src/delivery-quality.tsx#L54) | 全文 74 行；真实 Web 审阅表单组件及提交数据。 |
| [095-business-delivery-quality.sql](D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql#L38) | 全文 127 行；快照、当前评价状态、追加／插入 guard 定义。仅为源码，不是当前 DB 状态。 |

其他 glob 仅列路径，没有打开或内容搜索额外产品文件。技能正文／参考指引及本次输出不计产品源码／规格预算。

## 3. 权威规范是否要求 observed exact snapshot

[原 SRS REQ-056](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L178)：“以客户接受的交付物、人工时间、返工、成本与复用率评估；区分技术成功和业务接受。”它要求客户事实与技术状态分离，未写每一条兼容接口必须携带用户 observed exact version/hash。[业务规则](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L228) 同样把技术执行成功后的用户接受／要求修改与历史运行分开。

[REQ-010](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L132) 的版本化授权针对外部发布、预算变更及敏感覆盖，不能没有适用性证据就扩写成所有评价操作的隐含强制 observed-snapshot 协议。[REQ-012](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L134) 与 [REQ-022](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L144) 要求产物版本一致与审阅／导出，也没有取消下述兼容语义。

最直接的规范是 [技术规格第 13 行](D:/dev/copypaste/企业agent/workmate/main/docs/technical/78-business-delivery-quality.md#L13)：

> 产品表单必须同时提交 expected_version 和 GET 返回的 expected_delivery_hash。……原规范接口保持原请求结构，可选使用 If-Match 与 X-Delivery-SHA256；省略时审阅提交时的当前交付。……当前客户端使用带强制前提条件的项目接口。

这段是具体行为约定，不是“代码已通过验证”的作者结论。[增量 OpenAPI 的旧接口描述](D:/dev/copypaste/企业agent/workmate/main/docs/contracts/business-quality-openapi.json#L89) 进一步明确：

> Without optional concurrency headers, reviews the current selected artifact versions at commit. Product forms use mandatory expected_version and expected_delivery_hash on the project route.

[旧接口 header 声明](D:/dev/copypaste/企业agent/workmate/main/docs/contracts/business-quality-openapi.json#L41) 未设 required:true；[旧 ReviewCreate](D:/dev/copypaste/企业agent/workmate/main/docs/contracts/business-quality-openapi.json#L468) 只要求 artifact_ids、decision；[ProjectReviewCreate](D:/dev/copypaste/企业agent/workmate/main/docs/contracts/business-quality-openapi.json#L534) 强制 expected_version、expected_delivery_hash、decision。这构成明确的双语义契约，不能将“固定记录提交时版本”替换成“所有旧请求都必须证明先前观察版本”。原始 canonical OpenAPI、其修订历史和更高优先级撤销条款未读，不声称已穷尽全部权威文件；在这七文件范围内，所读 SRS 与具体兼容约定无明确冲突。

[authority 映射](D:/dev/copypaste/企业agent/analysis/development-215/authority-bindings.json#L1024) 保留 REQ-056 原文；[current.remaining](D:/dev/copypaste/企业agent/analysis/development-215/authority-bindings.json#L1057) 继续要求真实客户与专业签收，不能把缺失这些验收当新代码 bug。这是范围元数据，非安全证明。

## 4. 真实 caller／callee 静态追踪

1. **Web caller 组件。** [DeliveryQuality](D:/dev/copypaste/企业agent/workmate/web/src/delivery-quality.tsx#L21) 构造 path 为 base + /tasks/taskId，并读取 /quality。[表单 onSubmit](D:/dev/copypaste/企业agent/workmate/web/src/delivery-quality.tsx#L54) 把 data.task_version 与 data.delivery_hash 同时写入 expected_version、expected_delivery_hash；[send](D:/dev/copypaste/企业agent/workmate/web/src/delivery-quality.tsx#L29) 发送 JSON 并提供幂等键。它并非所述无快照条件的表单。base 的上游提供者、挂载点、api/useData/operationKey helper 未读，因此不证明所有端、所有挂载或 wrapper 均如此。
2. **严格项目 route。** [schema](D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L12) 强制正整数版本与 64 位十六进制摘要；[项目 POST](D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L163) 解析该 schema，再 taskAccess(approve=true)→replay→recordDeliveryReview。缺两字段不能通过此 schema。
3. **legacy route。** [旧 POST](D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L171) 调 requireUser，解析 tenant、task 和 body，175/176 行仅在 header 存在时解析，179/180 行传入可选预期条件。不存在由旧 body 偷渡 expected 字段的推论：body 是 strict schema。
4. **局部访问与来源 gates。** [taskAccess](D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L28) 先调用 tenantAccess，按 tenant/task 锁任务，检查 project，调用 projectAccess 的 approve/read 权限和两个来源检查。这里只确认这些调用存在；其完整 callee 未读，不称已经证明全部鉴权安全，也不称鉴权不存在。
5. **snapshot→insert。** [recordDeliveryReview](D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L45) 拒绝非 succeeded、plan、已提供的过期任务版本；[snapshot](D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L37) 对当前资产头取 share lock 后读 SQL 快照；51 行仅核对已提供的摘要；55 行校验选择目标仍属当前集合且无重复，57 行拒绝无交付。59 行把当前快照、当前任务版本、客户 identity 和 decision 追加入库，62 行更新兼容 acceptance 缓存并递增任务 version。replay、DB 事务实现及 hash/canonical 完整实现未读；本分析假设新幂等键而非冒称已证明所有重放行为。
6. **SQL callee 定义。** [快照函数](D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql#L38) 纳入当前资产 version_id/version/sha256 与文本摘要；[插入 guard](D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql#L83) 限制当前 completed task version、actor 和相同当前 snapshot；88 行继续校验目标。它验证数据库当前状态，**不证明人看过 B**。[business_review_state](D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql#L50) 只将 r.delivery_snapshot 等于当前 snapshot 的评价计入当前接受，因此已存 A 评价不能单独证明变为 B 后已接受。检查的是 SQL095 定义，不是已部署函数；后续覆盖迁移未读。

[GET 返回](D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L155) 提供 task_version、delivery_hash；[汇总](D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L109) 分别计算 technical_successes 和 accepted。未发现本候选把“仅技术成功”直接赋值为客户接受的局部路径。

## 5. 条件化伪代码与负例（未执行）

~~~text
前提：合法可 approve 客户；任务 succeeded 且非 plan；新幂等键；
      所有来源与目标检查通过；假设资产合法换版路径已使当前快照变为 B。
GET quality -> A, task version vA
合法更新完成 -> B（本次没有读取真实发布 setter，不能宣称已证实）
legacy POST ReviewCreate{artifact_ids:[同一当前资产ID], decision:accepted}
  omit If-Match and X-Delivery-SHA256
  -> 在这些条件下源码会为 B 形成新的评价；这是明确允许的 current-at-submit 语义。

负例1：项目 POST {expected_version:vA, expected_delivery_hash:hash(A), ...}
  -> 若 task version 不同，则 VERSION_CONFLICT 409；
     若 task version 相同但 hash(B) != hash(A)，则 DELIVERY_VERSION_CONFLICT 409。
负例2：legacy 同时提供 If-Match:vA 和 X-Delivery-SHA256:hash(A)
  -> 进入相同可选条件检查；stale version/hash 同样拒绝。
负例3：只存在旧 review(snapshot=A)，当前 delivery=B
  -> SQL095 的相等条件不匹配，旧记录不能单独让 B 被认定 accepted。
~~~

这不是执行 PoC 或已确认 race。A 读取、合法 B 提交、再审阅是顺序 stale-view 场景，不需要用“异步”字样代替合法更新与权限证明。若旧选择 ID 不再属于 B、任务状态变化、来源失效或其他 gates 失败，候选并不保证成功。仅 If-Match 在任务版本未变时不足以校验资产摘要，也不能据此把“可选两个条件”改写成强制两个条件。

## 6. 对抗式反证与原业务边界

**支持候选的最强解释：** 一个自定义旧客户端可能曾给人展示 A，却省略两个 header；人主观想接受 A，服务端以 B 保存。数据库 current-B guard 确实不能证明用户看过 B。此风险直觉保留，不能虚构数据库自动绑定观察快照来否认。

**拒绝该契约漏洞结论的理由：** 规范明确为旧请求约定当前提交语义，主产品表单另有强制双前提条件。接口调用者省略条件表示采用兼容语义；没有读到优先级更高且明确禁止该语义的规范。本次不是用“代码作者说安全”作结论，而是把规则原文、请求 schema、实际组件 body 和 SQL 取值逐一对照。即使假设合法 B 能发生，这个反例也只显示文档允许的结果。

[技术规格](D:/dev/copypaste/企业agent/workmate/main/docs/technical/78-business-delivery-quality.md#L3) 禁止模型虚构客户接受、人工投入或收益；[验收边界](D:/dev/copypaste/企业agent/workmate/main/docs/technical/78-business-delivery-quality.md#L72) 明确真实三类各十个任务、人工基线及盲审不由夹具替代。[本机任务讨论](D:/dev/copypaste/企业agent/workmate/main/docs/technical/78-business-delivery-quality.md#L11) 仅说明 Desktop 可评价未上传的文本、不扫描／上传本机文件，不能将客户自报 accepted 升级为客观业务成功、专业资格或完整生产验收。CLIENT01 原生／云端执行位置不是本次改变评价事实含义的依据；其专门修订原文未读，保持 unknown。

需要重开此候选的具体证据：更高优先级且明确适用于 legacy 的 observed-exact-snapshot 强制要求；或真实产品路径在承诺观察版本评价时丢弃双条件；或完整合法发布／callee 链证明另一个超出 current-at-submit 约定的安全属性被破坏。仅缺一份未读文件不等于不存在，亦不能自动把本次 FP 改成所有其他候选 FP。

## 7. fp-check gate 与未闭合证据

| Gate | 本次判定 |
| --- | --- |
| Process | 有界独立静态反证已完成；完整运行验证与未读 helper 审核没有完成，按任务限制明确保留。 |
| Reachability | 定义与局部源码流可见；真实挂载、合法 B 发布与全部 helper 的外部可达性未证明。 |
| Real impact | 所述 observed-exact legacy 契约违反被明确语义反证；没有另外证明越权或业务事实篡改。 |
| PoC | 仅条件化伪代码与负例；它展示文档允许行为，未证明漏洞影响。 |
| Math/bounds | 非数值／内存边界问题；状态条件已列出，未用清洁边界检查替代逻辑验证。 |
| Environment | 不做运行检查；未知，不当作无防护或有防护的证明。 |

对 fp-check 13 项排误逐项处理：验证链按可见部分追到 SQL，未读 callee 明列；区分可选／强制条件与防御性 guards；不假定网络或攻击者控制 current_version；只建立条件化路径；无数学溢出结论；不虚构 TOCTOU／并发 setter；按明确 API 契约判断；不把内部存储当攻击输入；不凭 optional 模式判漏洞；不把所有风险当实际安全影响；区分当前状态 guard 与用户观察绑定；保留全部证据边界。

未证明项目：真实合法 B publisher、全量身份／权限／来源与幂等 callee、Web base 提供者／mount／wrapper、所有其他客户端、后续 SQL 覆盖、线上版本、原 canonical OpenAPI 的历史与优先级、CLIENT01 专门修订及完整客户／专业／生产验收。**本次唯一闭合的是该候选的 observed-exact legacy 契约推论；REQ-056 原完整验收保持开放。**
