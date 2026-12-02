# REQ058 配置漂移：独立规范反证

状态：**FINAL / INCONCLUSIVE**。审阅者：r215-readiness-spec-refuter。生成时间：2026-12-02T12:25:55.718Z。

**结论：不能用“Ready 不等于专业质量”直接排除此候选，也不能仅凭两个谓词不同就确认为真实缺陷。** REQ058 确有能力可用性准确标识的要求；实际 Admin 又把本页描述为当前真实服务配置核对。但发布记录能否在修改网关并重启后仍以 ready/unrevoked 返回，以及 Ready 是否被权威契约定义为当前可执行状态，本独立规范分支尚未完全建立。原 professional/production qualification 持续 **OPEN**，本报告不改变它。

## 范围与方法

仅静态阅读 5 个不同的实际规范/源码文件，写入本报告和同目录 JSON。按 fp-check、security-review，并参考 spec-to-code-compliance 的独立反证方法执行；本身就是 lead 已委派的规范反证分支，不再嵌套派单。启动/seed/view/自动撤销的生命周期核实由 lead 的独立 code-refuter 负责。

未运行测试、应用、数据库、API、进程、浏览器、网络或虚拟化；未修改产品、测试及 QA 文件。技能正文及其方法参考文件不计入目标文件 5 个限额。全部结论是源码/文本证据，不声称部署或浏览器已复现。

## 实际证据

| ID | 实际文件与位置 | 观察及边界 |
|---|---|---|
| E1 | [SRS:180](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L180>) | REQ058：“能力可用性：未接入媒体、未授权账户及离线设备准确标识；失败或未开放的能力不生成虚假的完成结果。”第一分句的显示准确性与第二分句的虚假完成分别审查；本候选尚未证明虚假完成。 |
| E2 | [readiness:12](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L12>)、[15](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L15>)、[22](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L22>)、[25](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L25>) | 路由有 requireAdmin 与 admin.catalog.read；逐条 ready 仅取 ready 且非 revoked，分类配置取 matched.some。文案要求“published, verified model capability”。响应 checked_at 使用本次时间。 |
| E3 | [catalog:24](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L24>)、[39](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L39>)、[45](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L45>)、[53](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L53>) | currentCapabilities 合并 fallback 与当前发布 view，当前发布 head 覆盖同 profile，runtime_profile_id 不同则 409，删除 profile 排除。此处本身未重算 gateway fingerprint；但不能据此推断 seed/view 未处理。 |
| E4 | [catalog:769](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L769>)、[787](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L787>)、[839](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L839>)、[840](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L840>) | available/availableFor 的 usable 除 ready/未撤销，还比对 data_mode 及 gateway_fingerprint == sha256(当前 AI_BASE_URL)。不满足会清除相关 VERIFIED，后续可因 AI_SETUP_REQUIRED、MEDIA_CAPABILITY_SETUP_REQUIRED、IMAGE2_SETUP_REQUIRED 失败闭合。本文件未检索到 configurationAvailable 标识；不把用户简称当作另一个已读函数。 |
| E5 | [实际 Admin UI:9](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx#L9>)、[11](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx#L11>)、[12](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx#L12>)、[14](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx#L14>)、[20](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx#L20>) | 绑定同一路由；Ready/已就绪；说明“Review real service configuration”，并将 readiness、专业交付、正式环境资格分开；有 Last checked；摘要“services configured and ready”。逐模型标签是“Verified and published/已验证发布”，可被合理理解为历史验证发布事实。 |
| E6 | [OpenAPI 精确文件](<D:/dev/copypaste/企业agent/workmate/main/docs/contracts/openapi.json>) | 对 /v1/admin/operational-readiness、OperationalReadiness、operational-readiness、acceptance_policy、configurationAvailable 的有界正则搜索无匹配。仅说明这一个文件的此次搜索，不代表项目中不存在补充契约或该路由没有规范。 |

## 精确候选与静态推导

候选是合法运维操作引起的当前配置状态误报，而不是攻击者可控输入或权限绕过：已发布共享网关能力 v 保存 sha256(A)，原 ready=true、revoked=false；运维将 AI_BASE_URL 改为 B 并重启，且 sha256(A) != sha256(B)。必须另证同一旧 head 会继续返回，data_mode 与 runtime_profile_id 未改变、profile 未删除，并且没有其他当前可用匹配能力。

R(v) = Boolean(v.ready) && !v.revoked。

U(v,c) = R(v) && body.data_mode==current_mode && body.gateway_fingerprint==sha256(current_gateway_identity)。

在上述前提下，R(v_A)=true，而 U(v_A,c_B)=false。readiness 可给本次检查时间及分类 Ready；catalog 会令相应 VERIFIED=false 并阻止配置可用。这个条件推导不等于已经证明重启后的真实状态，也不证明有未授权模型调用或虚假成果。

不执行的伪代码路径：

1. 假设旧 published v_A 在重启后仍可经 currentCapabilities 返回（本分支未验证此前提）。
2. 用新配置 c_B 调用 readiness 逻辑，v_A.ready_out=true；若为该组唯一 ready 候选，someReady=true。
3. 用同一 v_A 与 c_B 代入 availableFor/available，指纹不等使 usable=false。
4. 当前配置被 catalog 失败闭合；Admin 服务摘要仍可显示 Ready，模型行仍显示 Verified and published。

阴性条件：未发生指纹变化时此差异消失；已撤销/未 ready/已删除的记录不满足候选；重启自动重验、撤销、移除或 runtime 变化可使候选不可达；存在另一真正可用的 matched 能力时，any-ready 汇总可合法为 Ready。独立连接能力不在上述共享网关示例内，避免混淆每模型连接与全局地址。

## 反证结果

| 子主张 | 结论 | 理由 |
|---|---|---|
| someReady 表示媒体每项均可用 | REFUTED | 存在量词不是全称量词；只需一个匹配能力，并不承诺每项。 |
| Ready 认证专业交付、持续上游可用或灾备 | REFUTED | [后端免责声明:38](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L38>)明确排除；实际页面也把三类资格分开。 |
| 逐模型“已验证发布”在漂移后必然是假话 | INCONCLUSIVE | 它可准确描述过去的验证/发布。源码没有在这一行直接写“当前可执行”。不能把历史证明一概改写成当前执行保证。 |
| 已知身份不符可被专业质量免责声明完全豁免 | REFUTED | 指纹是确定的配置身份，不是质量或瞬时网络波动。当前配置核对、当前检查时间、“已配置就绪”与 REQ058 的准确标识仍支持狭义候选。 |
| 已证实重启后旧 Ready 构成 REQ058 违规 | INCONCLUSIVE | 生命周期前提与明确的漂移显示契约尚未完全建立，不能假定 seed/view 没有保护，也不把 OpenAPI 无匹配当作规范缺失。 |

免责声明中的 continuous availability 确实不要求 readiness 成为持续上游监控；但 catalog 已知的本地身份条件与不可预测的外部故障不同。若 code-refuter 证实当前配置的旧身份发布 head 能保留，狭义显示准确性问题仍值得保留。反之，若重启过程已撤销/重验/移除或明确拒绝，当前触发路径就可能被真实代码反证。

## fp-check 边界与门槛

| 门槛 | 结果 |
|---|---|
| 完整验证链 | PARTIAL：当前规范分支完成；启动/视图/自动重验分支未读。 |
| 可达与输入控制 | UNCONFIRMED：假设合法运维改配置；未证明攻击者输入路径，亦未证明旧 head 重启存留。 |
| 真实安全影响 | NOT ESTABLISHED：仅运维显示准确性候选，没有 RCE、提权或泄漏证据。不能因此把产品要求问题自动归零。 |
| PoC | 仅条件式静态伪代码，未执行测试或运行实例。 |
| 数学边界 | 不适用越界问题；布尔谓词差异只在列出的前提下成立。 |
| 环境保护 | UNCONFIRMED：seed/view/runtime/revalidation 可能消除场景，不能虚构保护或虚构缺失。 |

已应用反误报要点：追查当前已读验证链及控制流；区分持久内部状态与攻击者输入；承认已存在的执行端失败闭合；不引入竞态或内存边界主张；查看实际 UI 与精确范围 API 搜索；对 any-ready、历史发布标签及资格免责声明分别给出反证，不将运维健壮性升级为安全漏洞。

## 尚需整合的证据与处置

lead 需整合独立 code-refuter 对 seed/current view/撤销/重验/runtime identity 的实际阅读结果，以确认重启后状态是否真实可达。同时需确认权威显示定义对已知网关身份不符如何处理；未明确时保留 INCONCLUSIVE。

**本腿最终结论维持 INCONCLUSIVE，不建议据此单独发 TRUE POSITIVE 或 FALSE POSITIVE。** 已排除“每项均可用”“认证专业/生产资格”等过强解释，但未排除狭义的当前配置误报。原 qualification 持续 OPEN。

Lead 后续交接补充（转述，不计作本腿亲读证据）：lead 表示实际 SQL view 158 不按 gateway 过滤，seed 只处理 runtime version fingerprint/新 fallback，不删 published heads，code-refuter 已读 seed。这些事实可由 lead 整合以补足生命周期前提；本腿不扩大 5 文件预算，显示契约未完全明确的部分仍为 INCONCLUSIVE。专业及持续可用免责声明仍不构成已知身份不符的当然豁免。

阅读记录：目标仅上述 5 个文件；首次错误拼接到 workmate/main/backend 的读取失败后按工作区说明纠正，没有把失败当作文件或代码不存在；一次较宽的 Admin 路径 glob 超时后改为 src 的有界定位。未将目录搜索超时、局部无匹配或未读取内容作为 absence 结论。
