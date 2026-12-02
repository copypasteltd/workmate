# 联系派生显示名最小下一批设计（FINAL）

本轮是 publish freeze 下的静态设计，只写本目录两份文档。结论：下一代码批次最少只需改 [admin-directory.ts](../../workmate/backend/src/admin-directory.ts) 与 [admin-data-snapshot.ts](../../workmate/backend/src/admin-data-snapshot.ts)。以同一个 SQL 投影策略同时控制列表、详情、搜索和用户导出；不修改 stored name、OTP/auth 历史或权限系统，不需要 migration。本轮没有执行测试、应用、数据库、API、进程、网络、浏览器或虚拟化操作。

## 已知证据与实际调用链

已读取两份独立输入 [code refutation](../development-218/contact-code-refutation.json) 与 [spec refutation](../development-218/contact-spec-refutation.json)。规范引文继承自这两份报告，本轮没有重新读取规范，也不升级其部署未知结论。

- [auth.ts:385](../../workmate/backend/src/auth.ts#L385)：新用户 OTP INSERT 用 body.name ?? email local-part；冲突分支没有覆盖旧 name。
- [admin-directory.ts:235](../../workmate/backend/src/admin-directory.ts#L235)：userDto 计算逐用户 contact 权限，但 display_name 第 244 行及保留域名的 mask 第 245 行独立返回，第 246 行只 gate contact 属性。
- 基础链：[列表入口](../../workmate/backend/src/admin-directory.ts#L443) → readScope → [SQL name/email 搜索](../../workmate/backend/src/admin-directory.ts#L466) → [userDto](../../workmate/backend/src/admin-directory.ts#L486)；[详情入口](../../workmate/backend/src/admin-directory.ts#L508) → 同一 readScope → [userDto](../../workmate/backend/src/admin-directory.ts#L524)。
- V1（medium，高静态置信）：列表 raw u.name ILIKE 不受 contact gate，只有 email 分支受 gate。只换 DTO 仍能用隐藏默认名或完整邮箱 name 的命中、分页结果探测联系人数据；参数化/转义只能防注入，不能解决此信息流。
- V2（medium，高静态置信）：[导出入口](../../workmate/backend/src/admin-data-jobs.ts#L346) → preview → [capture](../../workmate/backend/src/admin-data-jobs.ts#L108) → [captureDataExport(users)](../../workmate/backend/src/admin-data-snapshot.ts#L52)。[snapshot:69](../../workmate/backend/src/admin-data-snapshot.ts#L69) 复制 raw-name 搜索，第 70–75 行复制默认名/域名 mask/contact gate。创建在 [432](../../workmate/backend/src/admin-data-jobs.ts#L432) 重采样；下载在 [747](../../workmate/backend/src/admin-data-jobs.ts#L747) 重采样并比较指纹。因此必须把共享投影放在 snapshot 的源选择处，不能等 CSV 序列化时再改。

定向搜索仅落在这几个实际文件。最先在 jobs 文件定向搜 name/mask 类模式没有命中，读取 import 后才转向明确引用的 snapshot；没有全仓库 grep。指定 backend/src 子树的 user-resources 文件名模式未返回候选，不能据此宣称所有路径不存在或安全。raw profile/calculated-name 未分析，不机械套修。

## 不能识别 origin，必须明确收紧范围

目前 name、email、registration_source 不能区分“系统默认 local-part”与“用户显式自选但恰好等于 local-part”。email_otp 只是注册来源，不是姓名 provenance，不能据它恢复原始意图。无 contact 的视图须对两者一并保守投影；有实际逐行 contact 权限的视图保留原名，存储也保留原名。不能同时承诺这类自选名无 contact 仍原样公开，又承诺阻断默认名的同根泄露。

无 contact 时只将以下有限集合替换为中性别名：null/空/仅 ASCII 空白；trim 后与 local-part 大小写折叠相同；name 包含完整 stored email（大小写不敏感的字面包含）；name 含普通完整 email token（含第三方 local@domain.tld）。其它非空公开昵称按原字节返回，包括中文、空格、标点和非邮箱用途的 @；不禁止所有公开昵称。任意部分昵称与邮箱的相关性、混淆字符、刻意编码邮箱不在此批已证明的闭包内。

风险判定统一在一个 SQL 实现中：显式 trim ASCII SP/HT/LF/VT/FF/CR，ASCII A–Z 用 translate 折叠；自己的完整邮箱使用 position 的字面包含，不能把邮箱当 LIKE pattern；通用邮箱 token 用明确同一组空白边界，避免 JS trim/Unicode lower 与 PostgreSQL locale 分歧。不要在此批加入未要求的 Unicode 正规化或名单过滤。

## 别名和统一投影

固定格式为 用户- 加 24 个小写十六进制字符：SHA-256(UTF8(admin-user-display:v1: + canonical lowercase UUID)) 的前 24 字符。SQL 可用项目已经使用的 sha256/convert_to/encode；例如：

```sql
'用户-' || left(encode(sha256(convert_to(
  'admin-user-display:v1:' || u.id::text, 'UTF8')), 'hex'), 24)
```

输入只有公开 user id，不用 email/name、MASTER_KEY、source_hash、payload_hash 或 definition_hash。相同 id 在列表/详情/导出、重启后、邮箱变化后仍得相同中性标签。96-bit 截断不构成唯一性证明；业务身份仍以 id 为准。id 已在 DTO 中公开，因此该别名不是匿名化，也不承诺阻止用户靠域名与外部资料独立猜测邮箱。

共享表达式语义：contact_allowed 为真时保留现有 name-or-local 行为；否则 risky 为真返回别名；否则返回原 stored name。

最小实现位置是在 [目录模块](../../workmate/backend/src/admin-directory.ts) 导出固定 u alias 的 SQL expression builder，供 [已有导入目录模块的 snapshot](../../workmate/backend/src/admin-data-snapshot.ts#L3) 共用，无需新模块或新依赖。仅接收内部生成的 contact SQL，不接收用户可控 SQL/alias。

列表和详情同一 SELECT 生成内部 directory_contact_allowed 与 directory_display_name；前者严格等于现有 ReadScope.userField(admin.users.contact.read)，后者调用共享表达式。userDto 读取这两个计算字段，用同一个布尔值决定 contact 属性；移除其第二次独立 contact 查询，避免不同 snapshot 的 contact 与 display_name 不一致。计算字段缺失时 fail closed，绝不能退回 row.name/local-part。SELECT 的 u.* 仍为内部数据，继续手工构造 DTO，不 spread 原 row。

## 搜索权限和权威保持

每行的查询规则为 effective_display ILIKE escaped_term OR (contact_allowed AND u.email ILIKE escaped_term)。无 contact 只能搜索实际公开名字，包括别名；隐藏 raw name 不得作为 OR 分支、rank、过滤计数或分页命中的依据。普通公开昵称仍可匹配相同字符串，因此断言须比较 fixture ID，不能简单要求猜测字符串的结果集为空。有 contact 时保持现有原名及完整 email 搜索。别名搜索是有效公开显示值搜索，不增加新权限。

在 SQL 中于 LIMIT/cursor 之前完成，保留现有参数化与 %, _, backslash 转义；不可取回结果后用 JS 过滤。snapshot 的 search 与 jsonb display_name 必须共用同一表达式，preview 总数、选择集合、create/download recapture 均继承该规则。

权威仍是 [ReadScope.userField](../../workmate/backend/src/admin-directory.ts#L97) 的 users.read/contact scope 交集与 noDeniedMembership，不以 has(contact)、global、菜单、前端缓存或 export 权限代替。保留 [readScope](../../workmate/backend/src/admin-directory.ts#L122) 的 access lock/live sensitive-admin 前置、[bindings](../../workmate/backend/src/admin-access.ts#L259) 的当前 auth version/有效绑定，以及 [MFA/live session](../../workmate/backend/src/admin-access.ts#L358) 的 enrolled、未撤销、未过期、最近十分钟检查。A 租户 contact allow 不得使 B 或重叠 project deny 行恢复原名。导出创建/下载各自权限及现有指纹再校验照旧，不重写权限策略。

## root 下一代码批次与真实验收矩阵（均未执行）

实现仅两个产品文件：共享 SQL policy、list/detail 计算投影及 q 条件、snapshot users 分支 search/projection。auth/access/lib/jobs/model 作为取证上下文，不属于本批改动；不修改 stored name、历史会话或 schema。冻结解除且 root 获得实现/验证授权后，再用现有真实 PostgreSQL 集成环境和注册后的 Fastify HTTP handlers 验收，不能把 SQL 字符串 mock 或本报告重写出的镜像函数当最终证明。

可在现有回滚事务 fixture 中插入下列最小 users 字段（其余必填字段由现有 harness 补足，nullability 本轮未读，不允许为 fixture 做 migration）：

```sql
INSERT INTO users(id,email,name,registration_source) VALUES
('00000000-0000-4000-8000-000000000220','mira.quill@example.test','mira.quill','email_otp'),
('00000000-0000-4000-8000-000000000221','mira.quill2@example.test','','email_otp'),
('00000000-0000-4000-8000-000000000222','mira.quill3@example.test','Mira Q / 张三','email_otp'),
('00000000-0000-4000-8000-000000000223','mira.quill4@example.test','联系 <MIRA.QUILL4@EXAMPLE.TEST>','email_otp'),
('00000000-0000-4000-8000-000000000224','mira.quill5@example.test','mira.quill5','email_otp'),
('00000000-0000-4000-8000-000000000225','other@example.test','mira.quill club','email_otp');
```

224 模拟显式自选的同值昵称，数据库没有字段可记录这项测试意图；它必须与默认名同投影。另补 ASCII 空白、大小写 local、完整第三方邮箱、带 %/_/backslash 的合法名字；若 users.name 为 NOT NULL，null 分支用 PostgreSQL VALUES 输入直接运行实际共享 SQL 表达式，不改 schema。

| 项 | 真实执行入口和动作 | 必须断言 |
| --- | --- | --- |
| T1 | 对每个 fixture 运行实际生成的 PostgreSQL 查询；有/无 contact 分别 GET /v1/admin/users 及 /v1/admin/users/{id}，含 operations view | 220/221/223/224 无 contact 为稳定 alias；222/225 原名完全保留；contact 属性缺席；mask 现状保留。有 contact 为原显示行为。列表/详情/导出值一致。 |
| T2 | q=mira.quill；q=MIRA.QUILL4%40EXAMPLE.TEST；分别验证 SQL 返回 ID 与 HTTP items/next_cursor | 无 contact 不命中 220/223/224 的隐藏字段；225 公开昵称允许命中，是反误报 control。增加只匹配隐藏 local 前缀/后缀的查询。 |
| T3 | q 为字面 %、_、backslash、别名与普通昵称；limit=1 逐页 | 原有转义成立，查询基于有效显示值，分页前过滤、集合无隐名旁路。 |
| T4 | 现有 harness 创建 A contact allow、B 无 contact、global allow+重叠 tenant/project deny、无 membership 的 global 行 | 完全按原 userField 逐行授权；不可用仅 has 或 global 授权。 |
| T5 | POST /v1/admin/data-jobs/previews，body 为 {kind:export,source:users,filters:{q或user_id},reason:privacy regression}；POST /v1/admin/data-jobs 用返回 preview_id/definition_hash 与 Idempotency-Key；现有真实 job executor 完成后 GET /v1/admin/data-jobs/{id}/download | preview 选择 ID/总数与 SQL 可见搜索一致；CSV display_name 无默认 local/完整 email；普通昵称保留，alias 与详情一致。真实 JSON 请求须给字符串加双引号。 |
| T6 | preview 后撤销/过期 contact grant 或新增 overlap deny；另撤销 session/更改 auth_version/使 MFA 超十分钟；create、download、续 cursor | 既有 access/MFA/stale 拒绝，不能凭冻结 payload 或旧 cursor 返回旧原名。 |
| T7 | 使用改动前无 contact 且含风险 name 的旧 preview/已完成导出，stored row 不变 | 到指纹比较时 create 为 PREVIEW_STALE，download 为 EXPORT_CHANGED；不得只校验 raw row/version 后放行旧 bytes。原投影未变化的安全快照可以继续有效。 |
| T8 | 前后 SELECT id,name,email,version,auth_version；fixture 内改 email、同一 id 保持风险分类；用现有 SHA-256 helper 独立验证 alias | 只读接口不改 stored name/auth 历史；alias 只依赖 id。SQL 策略主实现与独立 hash oracle 对账。 |

导出真实 payload 可直接使用：

```json
{"kind":"export","source":"users","filters":{"user_id":"00000000-0000-4000-8000-000000000220"},"reason":"privacy regression"}
```

授权 fixture、membership 完整约束、实际测试脚本与 worker 驱动没有在本轮读取，root 应复用已批准 harness，不能猜新的登录或处理接口。旧敏感导出的拒绝依赖现有 current projection + fingerprint 校验，不需要数据库清理/migration。任何后续实现若改这些机制，须重新对账。

## 收束与覆盖边界

本轮实际源码恰为 7 个：[目录](../../workmate/backend/src/admin-directory.ts)、[auth](../../workmate/backend/src/auth.ts)、[jobs](../../workmate/backend/src/admin-data-jobs.ts)、[access](../../workmate/backend/src/admin-access.ts)、[lib](../../workmate/backend/src/lib.ts)、[snapshot](../../workmate/backend/src/admin-data-snapshot.ts)、[model](../../workmate/backend/src/admin-data-model.ts)。在 13:05:43.914Z 到达上限后停止源码取证；最终文档首次落盘为 13:10:18.329Z，报告整理超过六分钟总时限，不能声称时间预算达标。两个同根强变体已落实，未继续扩图；没有全仓渗透、生产部署或运行成功声明。机器可读版本见 [privacy-design.json](privacy-design.json)。
