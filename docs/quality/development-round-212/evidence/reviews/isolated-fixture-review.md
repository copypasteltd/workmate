# Isolated fixture review — development-212

结论：**LIMITED_NO_OPEN_SECURITY_FINDING**。在已检查源码及 lead 明确回传的生成链证据中，未确认新的字段不匹配或鉴权绕过。仅有一项低优先级标题文案问题。本结论是静态 review，**没有执行测试、DB、API、native、model、网络或 browser**；不代表任一 suite 本轮已通过。

## Claims / contract 分层

| 层 | 本次可支持的表述 | 边界 |
|---|---|---|
| Synthetic model | [新工具测试](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools-isolated-212.test.ts#L180>) 的 FixtureRuntime 用固定 perform 回调、usage 与 thread 替代模型执行；13 个展开 case 均带 isolated synthetic model / real business tools 前缀 | 不构成真实模型/native Codex 证明 |
| Actual business | [工具 fixture](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools-isolated-212.test.ts#L98>) 走公共认证/agents/conversations/messages，再经 Worker 访问真实 company tools；下载、字节、hash、隔离、撤回、重放是实际业务断言 | 本轮未运行，断言存在不等于执行通过 |
| Selected catalog bindings | [L112–148 绑定断言](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools-isolated-212.test.ts#L112>) 选精确 template id/version，验证 role/tool full set/skills/runtime/capability IDs | 未走 template preflight，未声明 template-ready；这是独立契约，不作为缺陷 |
| HTTP regression | [新 HTTP 文件](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-project-http-212.test.ts#L84>) 107 行、vector/presentation 两个展开 case，包含固定 source、edit、preview、render、download、idempotent replay、旧版本保留 | 不替代原 portable-package/ZIP 全套契约 |
| 原 native / ZIP | 原最后两项 native 仍 **NOT PASSED**；原 ZIP timeout 仍 **OPEN** | 新 scope 不关闭原失败，也不替换原 native contract |

## 字段核对

1. **Skills schema 静态一致。** [template seed](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L94>) 从 boundSkills 建立 skill_key、version、content_hash=skill.sha256、skillVersionId(key,version,sha256)，required 来自 role。 [新断言 L138–146](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools-isolated-212.test.ts#L138>) 将 content_hash 对映到 agent.body.skills.sha256，逐项比 key/version/hash/id/required，并比较项目 scoped installation_id。没有把 content_hash 错当 agent 的字段名。普通 agentDefinition 的生成由 lead 独立核对 [persistent-work](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L93>)：role_hash L151、capability IDs L146–148、skills L156–164，公共 route L850–871；[Skills provisioning](<D:/dev/copypaste/企业agent/workmate/backend/src/skill-lifecycle.ts#L80>) L80–139。本 reviewer 未另读这些实现，不把它们描述成本人的独立验证。
2. **role_hash 静态一致。** [seed L157](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L157>) 使用 catalog.digest(role)；[fixture L119、133](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools-isolated-212.test.ts#L119>) 分别验证 selected row 与 current role digest、普通 POST agents 返回 body 与 selected row。普通生成链由 lead 核过，未报告 mismatch。
3. **capability ID 可来自同一生成源。** [currentCapabilities](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L26>) 按 app.data_mode 合并 bootstrap 与 published heads，并拒绝 runtime profile 改变；[fixture L122–137](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools-isolated-212.test.ts#L122>) 按 role.model_bindings.profile_key 取实际 ID，验证 agent capability_version_ids、runtime profile 与配置版本。lead 已核普通 agentDefinition 生成。没有发现手写虚构 capability UUID；未动态证明当前数据库状态。
4. **未看到 mock version/auth 或改 pin。** [认证 helper](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools-isolated-212.test.ts#L73>) 从 challenge/verify 获取 session cookie、CSRF；fixture 比较 CODEX_VERSION 而非覆盖它。FixtureRuntime 的替身边界仅能支持 synthetic model 层。

## SQL / tenant / actor / auth 边界

[新 template/binding 检查](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools-isolated-212.test.ts#L116>) 使用参数化查询，传入 tenant transaction；template 精确 id/version，binding 精确 agent_id/version。 [db 的 actor 默认](<D:/dev/copypaste/企业agent/workmate/backend/src/db.ts#L40>) 是空串，新 fixture 的这两处只读检查未显式传 owner actor。因此这些内部读检不能被宣传为 actor/RLS 的独立验证，但它们不修改权限，不是公共鉴权绕过证据。

[HTTP fixture saveAsset](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-project-http-212.test.ts#L43>) 明确传 tenant,false,user.id；公共调用构造 cookie/CSRF/tenant。工具 case 内继承的 control-pool UPDATE/INSERT 是特权 fixture 设置/撤回，不应误当 public authorization 测试。下载对同项目 outsider 返回 404、跨 conversation source 拒绝等是原业务边界断言；本轮没有执行它们，也没有审完 production auth/RLS。

## 唯一文案项（非安全 bug）

**DOC-212-01 / Low：** [case 标题 L410](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools-isolated-212.test.ts#L410>) 尚含 “ready template”，展开到两个 role。虽然文件头与前缀已写 synthetic/not template-ready，标题单独出现在 runner 输出时仍容易被误读。建议只将该短语改为 “selected catalog bindings” 或 “isolated agent bindings”，保留原 assertion body。不把未走 template-ready 流程本身列为 bypass。

## 保留与验证来源

[原工具文件](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools.test.ts>) 926 行、[原 project-v6](<D:/dev/copypaste/企业agent/workmate/backend/tests/editable-projects-143-v6.test.ts>) 275 行以及原 13 body 165–881 / FixtureRuntime literal 的保持，**由 lead 回传已核验**；本 reviewer 未独立重新做 byte 比对。原两项 native 保留 NOT PASSED，原 ZIP timeout 不关闭。

本轮完整读取两个新测试，局部读取 catalog 与 template seed，另作 server/business/project-configuration/workspaces/db 定向定位；没有无限根 glob。只写本 Markdown 与相邻 JSON，不修改 workmate，不运行任何 runtime 验证。普通 agentDefinition 和原文件保留结论按上述 lead 证据归属记录，避免将协作证据冒充独立执行结果。
