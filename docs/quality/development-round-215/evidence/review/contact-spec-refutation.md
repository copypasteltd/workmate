# REQ084-C1 联系字段独立反证 — FINAL

**结论：未能反证，保留有条件静态发现；端到端可达性 UNKNOWN。** 核心问题是系统默认邮箱派生姓名与脱敏邮箱组合恢复完整联系资料，不是一般姓名可见本身。已达到 7 个实际规范/源码文件上限，停止继续读取；本报告没有产品、测试或 QA 变更。

## 权威与最有力反证

主权威 [SRS:206](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L206>) 要求“联系资料按字段授权展示”。[Admin 规范:91](<D:/dev/copypaste/企业agent/workmate/main/docs/product/08-admin-dashboard.md#L91>) 明确允许列表包括“显示名、脱敏邮箱/电话”，这是支持合法一般显示名共存的直接依据；同句又规定“完整联系方式另有 reveal 权限并记录访问”。[Admin 规范:165](<D:/dev/copypaste/企业agent/workmate/main/docs/product/08-admin-dashboard.md#L165>) 区分联系方式等字段，并说明 global 是范围；[Admin 规范:183](<D:/dev/copypaste/企业agent/workmate/main/docs/product/08-admin-dashboard.md#L183>) 将 users.read 与 contact.read 分开。[安全规范:59](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/07-security-and-permissions.md#L59>) 同样规定联系字段独立控制；[Admin 技术规范:82](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/11-admin-control-plane.md#L82>) 还禁止通过搜索索引绕过独立权限。

已读定向规范**没有逐字把 email-derived display_name 分类为 PII，也没有明示允许系统默认邮箱派生名与掩码可逆组合**。不能据此宣称全仓没有相关规定；但完整邮箱是否需要 reveal 已有明确权威，不需要再找一句“禁止拼接”才判断脱敏是否有效。

## 静态路径

| 环节 | 实读证据 | 判断 |
| --- | --- | --- |
| 合法输入 | [auth:310](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L310>) 起的 schema 将 name 设为 optional；327–328 的 canonical schema 只接收 challenge_id/code | 正常会话提交无需 name。[auth:455](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L455>) 注册 canonical /v1/auth/sessions。 |
| 系统生成 | [auth:385](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L385>) 的 INSERT 及 386 参数为 body.name ?? c.email.split("@")[0]，registration_source=email_otp | 新账号未提供 name 时，系统保存整个邮箱 local-part；不是客户主动公开用户名。已有账号 ON CONFLICT 不改名，故不主张覆盖全部账号。 |
| 掩码 | [admin-directory:42](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L42>)：email.replace(/^(.).*(@.*)$/, "$1***$2") | 普通单 @ 邮箱保留整个 @domain。 |
| 字段权限 | [admin-directory:238](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L238>) 查询 contact.read；242–246 构造 DTO | display_name=row.name||email.localPart、masked_contact 无条件构造；仅 contact:row.email 受检查控制。 |
| 读取门槛 | [admin-directory:443](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L443>) 列表在 448 调 readScope(...users.read)，485–486 取 userDto().dto；[admin-directory:508](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L508>) 详情在 516 做同一 read 检查并于 524 调 userDto | 两入口的可见调用现场没有要求 contact.read 才进入整个目录；[admin-directory:94](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L94>) 的用户范围与字段范围独立。 |
| UI | [Admin UI:797](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L797>) 同时列出 display_name、masked_contact；[Admin UI:1452](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1452>) 至1466 同时显示姓名与 contact??masked_contact；[Admin UI:2350](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L2350>) 详情标题/说明同样组合 | 如果最终 DTO 保留构造值，API本身已提供重建材料，UI也直接呈现，不需要额外侧信道。 |

## 纸面反例（未执行）

新邮箱 `alex.chan+ops@sample.example` 正常 OTP 完成且未提交 name，系统默认姓名为 `alex.chan+ops`。无 contact.read 时构造的字段为：

`display_name = "alex.chan+ops"`，`masked_contact = "a***@sample.example"`，`contact` 属性省略。

取 `display_name + masked_contact从首个@开始的后缀`，得到完整 `alex.chan+ops@sample.example`。这是对源码表达式的符号推导，没有发送注册或目录请求，也没有执行测试。

威胁模型限定为：已有有效 AdminSession、满足 MFA/状态等前置、获目标范围 users.read 而无 contact.read 的管理员；目标为未改掉默认姓名的邮箱 OTP 账号。此处不主张匿名读取、跨 scope 绕过、所有邮箱格式或所有姓名都可恢复。

## 反证裁决

- **“规范允许显示名＋masked email”**：对普通显示名成立；不能自动授权系统把受限邮箱 local-part 完整复制到同响应可见字段，因为同句完整联系方式仍需 reveal。
- **“用户主动公开用户名恰好等于 local-part”**：这是合法且应区分的情况。单凭相等不能认定泄露；本候选有明确系统默认派生来源，不依赖用户提交/公开 name。
- **“contact 已做权限检查，属性已省略”**：检查确实存在，但不能阻止同记录两字段保留完整邮箱组成部分；仅检查属性名没有守住信息边界。
- **“没有禁止拼接的原话／PII分类原话”**：不是 FP 理由。已读规范明确保护完整联系方式；重新标成显示名不构成公开授权。PII逐字分类本身仍 UNKNOWN。
- **“global 能看所有姓名”**：global 是数据范围，不能代替 contact.read。
- **“多数用户已改名或自选名”**：限制受影响集合，不能消灭合法默认注册路径。
- **“前置或返回尾段可能补偿”**：保留 UNKNOWN，不能依据函数命名断言已排除。

## 覆盖限制与最终状态

本轮实际规范/源码正好7个：[SRS](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L206>)、[Admin 产品规范](<D:/dev/copypaste/企业agent/workmate/main/docs/product/08-admin-dashboard.md#L91>)、[安全规范](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/07-security-and-permissions.md#L59>)、[Admin 技术规范](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/11-admin-control-plane.md#L82>)、[认证实现](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L385>)、[目录实现](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L238>)、[Admin UI](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1452>)。docs 仅对这些指定文档定向 grep，辅以 product/*.md、technical/*security*.md 的局部路径发现，无 rootglob、无全 tree 内容搜索。初次在 main 子目录错误探测3个源码路径均未找到，没有读取到内容；随后使用实际独立源码仓库。

必须保留的未知：

1. readScope 调用的 requireSensitiveAdmin、bindings 实现未读。不能仅凭名字认定前置只检查 MFA；“仅 users.read 身份能通过全部部署前置”尚未完整证明。
2. userDto 构造之后至 return 的所有尾段未在模型可见片段完整核验，不能排除后续清洗或全局序列化补偿。应用挂载、全局 hook/响应 schema、数据库触发器也未核验。
3. 无运行时、DB、API、进程、网络、浏览器或虚拟化操作；生产部署、真实角色配置及受影响人数 UNKNOWN。

因此 C1 的**组合重建机制静态成立，规范反证失败**；安全裁决为 `CONDITIONAL_TRUE_POSITIVE_STATIC`，完整端到端裁决为 `UNKNOWN`，REQ084 在所述路径为有条件 `partial`。不作为已运行复现，也不关闭为 FP。候选类型是脱敏边界失效（CWE-200/201），影响暂定 Medium、须满足上述管理员与账号条件。

建议保留一般公开显示名；对系统派生/缺失名 fallback 使用与邮箱不可逆关联的中性名称，或按来源与 contact.read 在服务端统一重新投影，确保组合字段不能恢复完整邮箱。不能一律封禁用户自选名与 local-part 偶然相等的情况。父代理可结合自身已读前置/DTO尾段证据完成可达性裁决。
