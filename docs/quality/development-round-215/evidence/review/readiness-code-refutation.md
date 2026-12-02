# REQ-058 readiness code refutation

结论：**PARTIAL / UNKNOWN，静态 candidate，非 confirmed，也未确认 FALSE POSITIVE。** 已达到 6 个 actual source/spec 文件上限，停止扩图。未执行产品、测试、DB、API、网络、浏览器、进程、虚拟化、Codex 或 Provider；仅写本报告和配套 JSON。

## 精确 claim

配置管理获准将内部公司网关 AI_BASE_URL 从 A 改 B 并重启，且 sha256(A) != sha256(B)。已有已发布 internal-image2-v1 body.gateway_fingerprint=sha256(A)、ready=true、revoked=false，data_mode 和 runtime_profile_id 不变，profile 未删除。若真实 SQL 当前视图重启后仍返回 published A，则 currentCapabilities 用 A 覆盖新 bootstrap B；readiness image 卡显示 ready，执行资格 usable(image) 为 false。问题是已知网关身份漂移；不是把未通过专业/生产验收当作服务不就绪。

本次独立读取证明该条件下的源码判定分歧；随后父代理提供真实 SQL 当前视图的 actual 行号摘要，见 S1，明确标为二手证据。**本子代理未独读视图，不将二手摘要冒充独立闭合**；不声称已产生虚假任务完成或安全利用。

## 实际证据（恰好 6 文件）

- **E1** [operational-readiness.ts:11](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L11>)；已读重点行 11–17、21–26、34–38：真实 readiness 路由调用 catalog.currentCapabilities，ready 仅 !!v.ready&&!v.revoked；image 卡以 profile_key 含 image 的任一 ready 项配置为 ready。acceptance_policy 仅说明专业质量、连续可用和恢复不获认证。
- **E2** [catalog.ts:24](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L24>)；已读重点行 24–69、769–794、840–860：先载入 bootstrap，再由同 data_mode current_internal_capabilities 覆盖；published 行仅在 runtime id 不同时报错，本函数不比较 gateway。执行 usable 要求 body.gateway_fingerprint === sha256(c.AI_BASE_URL)（非 demo）；旧 A 与 B 指纹不等令 AI_IMAGE_VERIFIED=false。
- **E3** [server.ts:123](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L123>)；已读重点行 123–175、573–575、615–621：最强实际重初始化 caller：直接启动入口 loadConfig()->buildApp(c)，建立 Database(c)、安装 model connection resolver、catalog.load 后调用 seedRuntimeProfile(db,catalog)，再注册 readiness。仅阅读源码，未启动。
- **E4** [01-srs.md:180](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L180>)；已读重点行 180：REQ-058 要求准确标识未接入媒体、未授权账户、离线设备；失败或未开放能力不生成虚假完成。此候选只涉及能力 readiness 标识，不证明虚假任务完成。
- **E5** [capability-releases.ts:279](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts#L279>)；已读重点行 279–327、388–419、1686–1743：发布/回滚检查当前 gateway、runtime 和验证；显式发布才写 capability_heads。公开 capability 接口在读取相同 currentCapabilities 后，对 gatewayFingerprint(db.config) 不匹配单独标 degraded；此处 helper 定义未读。
- **E6** [runtime-profiles.ts:7](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime-profiles.ts#L7>)；已读重点行 7–25、43–54、77–154：seed runtime 定义不包含 AI_BASE_URL；capability body 的 gateway_fingerprint 使用 hash(当前 AI_BASE_URL)，body digest 用于 INSERT ... ON CONFLICT DO NOTHING，再选择该 digest 保存 bootstrap map。整个 seed 函数没有显式 UPDATE/DELETE published head、旧 capability body 或 revoked。未读 DDL/trigger，不能排除数据库侧行为。

## 父代理补充的二手证据

**S1 / SECONDARY_AGENT_EVIDENCE（不计入 6 个独读 source/spec）**：父代理 lead 报告其 actual 阅读了 [158-model-entry-management.sql:60](<D:/dev/copypaste/企业agent/workmate/backend/migrations/158-model-entry-management.sql#L60>) 第 60–67 行：current_internal_capabilities JOIN heads/publications/releases/validation/capability；WHERE 只排除已删除模型，不检查 gateway/data_mode/ready（caller 已 filter mode）。本子代理未打开该文件，仅保存父代理提供的摘要和来源。它反对“真实 view 已预先过滤 gateway”的 FP 解释；独立覆盖仍为 partial。

## 最强 actual 重初始化 caller 与 seed 结论

[server.ts:619](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L619>)：loadConfig() → buildApp(c)。[server.ts:151](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L151>)：建立 Database(c) → installModelConnectionResolver(c,db) → db.config=c → catalog.load() → seedRuntimeProfile(db,catalog)。这是实际入口源码，不是手工 map 构造。配置解析和 resolver 未读，不能声称 A/B 均被正式接受。

[runtime-profiles.ts:7](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime-profiles.ts#L7>) 的整个 seed 函数已读：runtime definition 只有 profile_key/kernel/CODEX_VERSION/transport/gateway_policy/automatic_fallback，未将网关地址纳入 runtime 指纹。gateway 改变会进入新 capability body digest；seed 只 INSERT ... ON CONFLICT DO NOTHING，按 digest 查询并替换内存 bootstrap fallback map。本函数没有显式撤销旧版本、改写旧 body 或发布 head；DB trigger/其他 seed 的效果不在覆盖内。

[catalog.ts:39](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L39>)：从 current_internal_capabilities 读取 published rows，仅 runtime 不同时抛 409，然后 result.set 覆盖 fallback。这里没有 gateway 比较；本子代理未独读 view，父代理 S1 摘要称真实 view 同样不检查 gateway，二者证据来源须区分。[capability-releases.ts:1735](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts#L1735>) 在公开 capability 状态中另行计算 degraded，表明项目已有 gateway mismatch 语义；它仍不能替代 SQL view 证据。

## 条件推演（仅伪代码，未执行）

```text
Given authorized accepted config B and existing published A
Given same mode/runtime, ready=true, revoked=false, not deleted
Restart -> actual buildApp -> seedRuntimeProfile -> bootstrap B
IF real current_internal_capabilities still yields published A:
  currentCapabilities -> result[image] = A
  readiness: !!A.ready && !A.revoked -> true -> image ready
  available: A.body.gateway_fingerprint == sha256(B) -> false
  AI_IMAGE_VERIFIED -> false
  role requiring image -> available false (subject to earlier text gates)
ELSE: this exact candidate is not established; inspect why A is absent
```

不能无条件声称返回 IMAGE2_SETUP_REQUIRED：若 text 也保持 A，前置 text gate 会先返回 AI_SETUP_REQUIRED；若 text 已适配 B，required image 分支才可能返回 IMAGE2_SETUP_REQUIRED。两种情形都不能把 image 指纹失败解释为专业验收状态。

负向条件：若 A=B（或摘要相同）、published 被撤销/删除、runtime 不一致而请求抛错、或真实 view 不再返回旧 A，则本候选的既定推演不能成立。

## 已检验的反驳

- Restart seed revokes/updates published head or overwrites old gateway body：Not present as explicit writes in fully read seedRuntimeProfile; seed is additive with fingerprint lookup. Database triggers and other seed functions remain unverified.
- currentCapabilities itself filters gateway mismatch：Refuted within Catalog.currentCapabilities: only data_mode query, runtime id guard and deletion handling are visible. The view is not independently read here; parent-supplied S1 reports no gateway filter, opposing this FP explanation at secondary-evidence level.
- Publication-time gateway check removes old heads on later gateway change：Publication checks are actual but occur during publish/rollback; the read path shown does not invoke them. Other automatic invalidation unverified.
- acceptance_policy permits known wrong gateway identity：Not supported: policy excludes professional quality, continuous availability and recovery certification, while REQ-058 independently requires accurate availability marking.
- Public capability degraded state prevents admin readiness discrepancy：Separate endpoint explicitly computes degraded; readiness maps raw ready/revoked and never calls that projection in read code. Actual SQL input is parent-corroborated by S1, not independently read here.

## 必须保留的 unknown

- **U1 current_internal_capabilities SQL definition and dependencies（独立覆盖缺口）**：父代理补充 S1 的 exact path/60–67 行 actual 摘要，称 view 不含 gateway 过滤；本子代理未独读。该二手证据反对上游过滤解释，但不能记为本子代理已独立闭合；未再扩图。
- **U2 AI_BASE_URL A-to-B origin/config legality**：config.ts grep was rejected before any source content returned; config validation, accepted origins and model-connection-resolver effects uninspected. The scenario remains a conditional authorized configuration premise.
- **U3 审查范围限制（非额外阻断条件）**：完整 seedRuntimeProfile 已实际读取，无 published head、旧 body 或 revoked 的撤销/改写；父代理 S1 补充真实 view 无 gateway 过滤。未读范围不被假想为能自动修复 display 的机制，不为全量生产状态继续扩图。
- **U4 Published capabilityBody and gatewayFingerprint helper**：Existing body.sha(A) is provided precondition. Helper implementations not read; Catalog.available direct SHA256 comparison is verified.
- **U5 Runtime observation and impact**：Application, tests, DB, APIs, network, browsers, process and virtualization are prohibited. No real deployment state, UI behavior or security exploitation is claimed.

## fp-check gate 与范围

- process：PARTIAL: bounded static phases only
- reachability：UNKNOWN: authorized operator scenario, not attacker path; config/view unclosed
- real_impact：Availability-reporting accuracy candidate only; no RCE/privesc/disclosure shown
- poc：UNEXECUTED conditional pseudocode only
- math：Predicate implication holds if sha(A)!=sha(B) and stale A reaches map
- environment：PARTIAL: SQL view covered only by parent-supplied S1; startup DB triggers/other seed effects not inspected independently

按 fp-check 核对了上游链路、条件逻辑、防御检查、输入信任（可信配置管理，不冒充攻击者可控）、持久状态、非并发 restart 场景、范围/数学关系、API 契约与主防线。无内存/数值越界、TOCTOU 或攻击权限提升证据；不把 readiness 误标自动提升为安全漏洞。skill 的全量代理/PoC/测试要求受本次明确只读、文件和时间上限约束，未完成部分保留 unknown，不强套二元 TP/FP。

专业/生产验收政策只限制 ready 所能认证的范围；不能因此豁免 REQ-058 对已知 gateway 身份的准确标识。依据 [01-srs.md:180](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L180>)，此处最多是服务可用性标识候选；尚无虚假完成的证据。

## 覆盖与停止

actual source/spec=6/6；root glob=0；glob=0；成功 exact-file content search=3，regex rejection=2（server 重试已修正；config 返回零内容未计入 actual）。skill 参考和本次输出目标读取不计 source/spec。达到 source cap 后未再读源码、未猜测迁移路径、未扩图。父代理已另供 S1 覆盖 U1 的 view 定义摘要（仅二手）；第 6 文件已核对 seed 只创建/复用 bootstrap B，未撤销/更新 published A。由此在所给已发布状态及配置被接受前提下，published A 覆盖 bootstrap B、readiness ready 与 actual availability false 的静态分歧获得支持。U2 配置变更合法性/resolver 未读仍明确保留；不以未读范围假想自动修复，不为全量生产状态扩图。本独立 pass 到此停止。
