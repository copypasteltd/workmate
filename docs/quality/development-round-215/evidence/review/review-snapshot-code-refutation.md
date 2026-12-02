# REQ-056 交付审阅 snapshot 独立静态反证

结论：**INCONCLUSIVE；0 TRUE POSITIVE / 0 FALSE POSITIVE / 1 INCONCLUSIVE，未确认漏洞。** 已读源码证明旧入口可省略新鲜度条件，但完整合法发布链、实际旧入口 caller 和兼容契约不在独立读取的闭环中。父 agent 随后提供明确的兼容契约反证：省略 headers 就是审阅提交时 current。若其直接读者确认该契约，此候选应按 **FALSE POSITIVE（预期兼容行为）** 归档；本报告把该消息保留为二手证据，不冒充独立读取。

只做静态读取；实际源码/规格文件 **7/7**。未运行应用、测试、DB、API、进程、网络、浏览器或虚拟化，未改 prod/tests。唯一写入本报告与同名 JSON。技能深度核查中的执行/测试和再委派要求服从本次明确限制；证据缺口按用户要求保留 inconclusive。

## 精确待证命题

候选称：客户读 quality 得到 A，另一个合法动作把同一任务仍可审阅的 current 交付改成 B，客户带旧 artifact ID 在旧 API 上 accepted，但不带 If-Match 与 x-delivery-sha256，服务端就把 B 的接受记到该客户名下。待证的是“reviewer 看到的版本必须与写入一致”是否适用于旧兼容入口，以及一个真实合法 caller/callee 是否能形成上述 A→B；不能仅凭 optional 字段确认为漏洞。

## 直接证据与反证

- [business-quality.ts:12](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L12>)：scoped schema 要求 expected_version 与 expected_delivery_hash；[business-quality.ts:163](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L163>) 将其传给 review writer。[business-quality.ts:171](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L171>) 的旧入口确实允许两 header 不存在，body 只接受 artifact_ids、decision、可选 comment。
- [business-quality.ts:45](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L45>)：只有 expected_version 非 undefined 才检查任务版本，hash 为 truthy 才比较 digest；writer 从当前 snapshot 取 artifacts、校验 selected ID，再插入当前 delivery 与任务版本。[business-quality.ts:28](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts#L28>) 有任务行锁、tenant/project/source 调用；这些 helper 实现未读，不能声称 auth 绕过，也不把其名字当成全路径证明。
- [095-business-delivery-quality.sql:38](<D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql#L38>)：snapshot 由当前版本的 task_id metadata 关联任务，包含版本 ID、version、sha256。[095-business-delivery-quality.sql:83](<D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql#L83>) 的 guard 比较插入时 current task/version/customer/snapshot；[095-business-delivery-quality.sql:88](<D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql#L88>) 校验选中 artifact。guard 确保 **B=current**，不能从缺省输入推导客户此前看过 A。[095-business-delivery-quality.sql:46](<D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql#L46>) 不允许旧 snapshot 的历史接受继承到新 snapshot。
- [delivery-quality.tsx:54](<D:/dev/copypaste/企业agent/workmate/web/src/delivery-quality.tsx#L54>)：实际 Web review 组件发送 expected_version 与 expected_delivery_hash JSON 字段，[delivery-quality.tsx:29](<D:/dev/copypaste/企业agent/workmate/web/src/delivery-quality.tsx#L29>) 统一发送 POST。不是“没有 headers 所以页面不保护”：此组件用 body 条件；旧入口 strict schema 反而不接受这两个 body 字段。组件上游 base 的赋值未读；不能扩大成“所有客户端安全”或“没有旧 caller”。
- [assets.ts:113](<D:/dev/copypaste/企业agent/workmate/backend/src/assets.ts#L113>)：已读 publish-to-project 调用不传 asset，且普通 publication metadata 不带 task_id；[storage.ts:431](<D:/dev/copypaste/企业agent/workmate/backend/src/storage.ts#L431>) 因此新建资产，不是把原 task artifact 的 current_version 改成 B。该发布动作不能充当候选中被假定的同 ID A→B。
- [assets.ts:197](<D:/dev/copypaste/企业agent/workmate/backend/src/assets.ts#L197>)：普通 asset versions 上传确实传 asset 与 expectedVersion。[storage.ts:344](<D:/dev/copypaste/企业agent/workmate/backend/src/storage.ts#L344>) 为本次版本创建新 metadata，sourceTask 来自 app.task_id 或本次 metadata.task_id；[storage.ts:393](<D:/dev/copypaste/企业agent/workmate/backend/src/storage.ts#L393>) 仅继承 conversation_id，未继承旧 task_id。[storage.ts:419](<D:/dev/copypaste/企业agent/workmate/backend/src/storage.ts#L419>) 检查并递增 current_version。若普通会话没有额外注入 app.task_id，新版本不再满足 SQL095 的 task_id 过滤，旧 selected ID 被排除并拒绝；因此“任何合法 upload versions 就能把同任务 A 改成 B 并仍接受旧 selected ID”没有由本次已读链证明。db task context/其他真实发布 writer 未读，不能据此声称不存在可行 writer。
- [2026-10-23-business-delivery-quality.md:19](<D:/dev/copypaste/企业agent/workmate/docs/docs/changes/2026-10-23-business-delivery-quality.md#L19>) 明确 product forms 检查双条件；[2026-10-23-business-delivery-quality.md:7](<D:/dev/copypaste/企业agent/workmate/docs/docs/changes/2026-10-23-business-delivery-quality.md#L7>) 又明确原任务 contract 不变。这为“新产品入口更强，旧入口保兼容”提供直接旁证，但没有直接给出旧接口的 current-at-submit 定义。

## 父 agent 转述的独立合同证据

以下两项 **未由本代理读取**，在 7 文件预算已满后由 lead 转述独立 spec-refuter 的结果：

1. [78-business-delivery-quality.md:13](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/78-business-delivery-quality.md#L13>) 明确 legacy 的 If-Match / X-Delivery-SHA256 可选，省略即审阅提交时的 current 交付。
2. 父 agent 指向 contracts/business-quality-openapi.json:89，称同样规定 optional 语义；其完整根路径未独立核实，因此不补造可点击绝对路径。

这不是弱化旧契约：如果该读证准确，候选所描述的“省略条件而接受 B”正是兼容 API 的约定，完整 A→B 序列也不会自行证明漏洞。汇总应引用直接读合同的 reviewer 裁定 contract FP；不能把本代理的未读范围写成“合同没有规定”。

## 只作推理的条件序列与负例

~~~text
GET scoped quality(T) -> A, taskVersionA, digestA
[尚未直接证实] 合法 task-bound writer 为同一存续 artifact ID a 发布 B 并提交
POST /v1/tasks/T/reviews
  有效用户/tenant/approve/source + fresh Idempotency-Key
  body = {artifact_ids:[a], decision:"accepted"}
  无 If-Match / x-delivery-sha256
若 a 仍属于 B：writer 选 B，SQL095 检查 B=current，可插入 B
~~~

这是伪代码与条件证明，**不是已完成的合法复现**，未执行任何请求。数据流为“此前 GET 的 A → 客户意图（未随旧请求传入）”；写入流为“旧 body 的 IDs/decision → 当前 B → current guard → review row”。还缺完整合法 B 生产者与适用契约；且父 agent 已报告规范允许 current-at-submit。

负例：scoped 缺任一条件会 schema 失败；提供 stale digest 时 B 会触发 DELIVERY_VERSION_CONFLICT；仅任务版本不能保证捕获独立资产更新，digest 才绑定 snapshot；选中的 ID 从当前交付消失时应用与 DB guard 均拒绝。任务 FOR UPDATE 与 asset FOR SHARE 序列化本次事务内变更，不能证明跨两个请求的看过 A；候选无需伪造事务内并发，B 先提交即可，但合法 B 链仍待证。

## 六门核查与限制

| 门 | 结果 | 证据边界 |
|---|---|---|
| Process | limited | 完成有界静态路径与反证；执行被禁止，未读依赖保留 |
| Reachability | inconclusive | handler 已声明，完整挂载/auth/context 与合法同任务 B writer 未读 |
| Real impact | inconclusive / contract counterevidence | 没有权限或泄露证明；旧契约若如转述则行为符合预期 |
| PoC | not passed | 只有条件伪代码，合法 B 出处未闭环 |
| State/bounds | conditional | undefined 跳过检查属实，但 current selected ID 条件不能省略 |
| Environment | partial | SQL095/锁已读；部署有效版本、后续迁移、全局 middleware 未读 |

不使用“某门未证实”强行判 FALSE POSITIVE；用户要求优先于技能二元裁定。反之也不把“guard 不能绑定过去 GET”提升成 confirmed。已系统检查校验链、条件、真实数据来源、内部 metadata 信任边界、锁、兼容语义与实际影响；memory math/injection 不是本候选类型。

未读均保持未知：所有其他 Web/Desktop/Extension caller、global registration、auth/access/replay/db 上下文、其他 task-bound publisher、原始 legacy OpenAPI 直接文本、SQL095 之后的重定义和实际发布版本。两次根目录 path-only glob 超时没有得出任何缺失结论，未读取其运行数据内容。

## 7 个实际源码/规格文件账本

| # | 文件 | 本次覆盖 |
|---|---|---|
| 1 | [business-quality.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/business-quality.ts>) | direct read; lines 1-220 delivered, focused rereads |
| 2 | [095-business-delivery-quality.sql](<D:/dev/copypaste/企业agent/workmate/backend/migrations/095-business-delivery-quality.sql>) | direct read; lines 1-127 |
| 3 | [assets.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/assets.ts>) | direct read lines 1-244; grep of publication/current_version markers |
| 4 | [delivery-quality.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/delivery-quality.tsx>) | direct read lines 1-74 |
| 5 | [storage.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/storage.ts>) | grep plus direct read lines 293-467 |
| 6 | [editable-project-source.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-project-source.ts>) | narrow grep only; not full source read |
| 7 | [2026-10-23-business-delivery-quality.md](<D:/dev/copypaste/企业agent/workmate/docs/docs/changes/2026-10-23-business-delivery-quality.md>) | direct read lines 1-25 |

技能说明与项目 AGENTS 只作操作约束，不计 actual source/spec；未读任何其他 reviewer 的既有报告。

## 保持开放的原始验收

[2026-10-23-business-delivery-quality.md:15](<D:/dev/copypaste/企业agent/workmate/docs/docs/changes/2026-10-23-business-delivery-quality.md#L15>) 仍明确 REQ-056 三类各十个真实代表任务、人工基线、盲审与续用证据未执行。所有原客户 professional、18 角色/29 Skill 完整专业交付、正式模型、OS parity 与生产验收继续 **OPEN / UNPROVEN**。本次候选分流不改变这些状态。
