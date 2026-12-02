# REQ084-C1 联系字段限制：独立代码反证报告

**状态：FINAL · TRUE POSITIVE（静态条件反例成立，未被本次反证推翻）**

## 1. 结论与主权威

[SRS:206](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L206>) 要求「联系资料按字段授权展示」。本次 C1 指该子句，不扩写整个 REQ-084。**精确问题不是“公开昵称与邮箱前缀偶同”，而是系统默认把受限邮箱 local-part 写入姓名，再把该姓名与保留完整域名的邮箱掩码交给缺少联系字段权限的管理员。**

当前已读实际路径允许构造：成功 email-OTP 新用户未传 name → 姓名自动等于 local-part 且未改名 → 合格管理员仅有有效 users.read 而无 contact.read → 同一用户 DTO 给出完整 local-part 与完整 @domain。因此两字段可重组该构造账户的完整规范化邮箱。contact 属性确实被省略，但**省略字段不等于保护信息**。该子句在此路径上被违背；整体 REQ-084 其他能力不在本次总评范围。

仅判定字段保密边界，不主张认证绕过、对象级越权、现有部署已存在所述账户或管理员，也不声称攻击已在部署中成功。

## 2. 读数、边界与停止条件

- 模式：纯静态；预算 8 分钟、最多 7 个实际规格／源码文件。达到 7 文件后停止源码读取并形成双报告。
- 精确读取 7 个实际文件：[SRS:206](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L206>)、[注册与会话源码:304–457](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L304-L457>)、[用户目录源码:218–257](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L218-L257>)、[后台消费端:1447–1468](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1447-L1468>)、[管理员授权源码:259–265](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259-L265>)、[输入规则:21–23](<D:/dev/copypaste/企业agent/workmate/backend/src/lib.ts#L21-L23>)、[UI 数据与渲染:89–131](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L89-L131>)。所有 read/grep 均为绝对且含 workmate 的精确路径；未 rootglob。
- 已加载 fp-check、security-review、spec-to-code-compliance；作为独立受委派反证，未再派代理或启动技能脚本。技能补充引用位于许可读取根外，未越界读取。
- 没有产品、QA、测试文件写入；没有 tests/build/app/DB/API/process/network/browser/virtual 操作；只输出本报告及 JSON。

## 3. 实际链证据（输入 → 持久化 → SQL → gate/mask → 消费）

### A. 合法注册输入与实际返回

1. [输入规则:21–23](<D:/dev/copypaste/企业agent/workmate/backend/src/lib.ts#L21-L23>)：email 规范化为 trim/lowercase 并做格式校验，name 是普通字符串，没有“已主动公开”分类。[注册与会话源码:213–245](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L213-L245>) 的用户 challenge 严格接收 email 并保存该值。
2. [注册与会话源码:297–354](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L297-L354>)：verify 的 name optional；验证码、有效期、次数与 flow 有校验。canonical sessions 的 strict schema.pick 只有 challenge_id/code，**不是要求客户先输入安全昵称，而是不接收 name**。
3. [注册与会话源码:382–427](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L382-L427>) 的实际 SQL：

```sql
INSERT INTO users(email,name,registration_source)
VALUES($1,$2,'email_otp')
ON CONFLICT(email) DO UPDATE SET email=EXCLUDED.email RETURNING *
```

第二参数为 `body.name ?? c.email.split("@")[0]`。因此新用户省略 name 的正常成功分支会把 local-part 保存到 users.name；代码要求 person.status=active。已有用户冲突分支只更新 email，不能推广成“每次 OTP 登录都覆盖旧姓名”。

4. 同段成功返回 person.email/person.name；[注册与会话源码:438–457](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L438-L457>) 的 canonical 返回 user.email 与 display_name=result.user.name，verify 则返回 user.name。这个自有用户响应本身不是本问题的越权点，但证明映射并非审计者凭字段名猜测。[注册与会话源码:520–567](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L520-L567>) 的 /me 也沿用 name；PATCH name 可选，无目录读取前强制改名步骤。

### B. 管理员范围和真实 gate 没有被省略

[管理员授权源码:259–265](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259-L265>) 读取有效绑定及精确 permissions，校验 active/enrolled/auth_version/expiry；[管理员授权源码:358–379](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L358-L379>) 确实要求有效独立管理员会话和十分钟内 MFA。[用户目录源码:122–128](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L122-L128>) 锁权限并调用上述检查后，检查 users.read。

[用户目录源码:45–108](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L45-L108>) 按精确键计算 allow/deny/user/userField。取一个有效全局 allow 的 permissions=[admin.users.read]、没有 contact.read allow 与 read deny 的管理员：users.read 可真、contact.read 可假；不会因为能读用户目录就自动补发联系字段权限。这是给定威胁模型的有效权限状态，不是对现有部署角色的断言。

### C. **实际 SQL projection**：contact=false 时 row.email 并未预脱敏

- 列表 [用户目录源码:442–506](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L442-L506>)：requireAdmin → readScope(users.read) → 用户范围、删除、分页及筛选 → **SELECT u.*, ... FROM users u** → 对每行调用 userDto → return items。
- 详情 [用户目录源码:507–556](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L507-L556>)：同样的管理员和范围检查 → **SELECT u.* FROM users u WHERE u.id=... AND read-scope** → 同一 userDto → return user:dto。

两处不是 CASE/contact-gated email projection，也没有把 row.email 替换成 masked_email。列表搜索对 u.email 的 ILIKE 分支有 contact gate，但 u.name ILIKE 分支没有；本主反例不需要搜索、费用或 VIP 权限。

### D. DTO 只 gate contact 属性，联合输出仍能携带全部信息

[用户目录源码:218–257](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L218-L257>) 先用独立 SQL 检查 contact.read，再无条件执行：

```ts
display_name: row.name || row.email.split("@")[0],
masked_contact: mask(row.email),
...(contact ? { contact: row.email } : {}),
```

[用户目录源码:40–43](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L40-L43>) 的 mask 为 `email.replace(/^(.).*(@.*)$/, "$1***$2")`：普通单 @ 地址会保留首字符和完整 @domain。[用户目录源码:304–316](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L304-L316>) 返回 dto，没有第二个用户名/public-profile gate、安全别名替换或来源判定。即使修正注册默认名，DTO 的 email-local-part fallback 仍应纳入同一保密边界。

### E. **实际 consumer**：列表与详情均并排展示两部分

- [后台消费端:796–806](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L796-L806>) 固定 users 列包括 display_name、masked_contact。[后台消费端:1094–1129](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1094-L1129>) 请求 /v1/admin/users?limit=50&view=operations，将普通 users rawData 直接作为 data。
- [UI 数据与渲染:89–131](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L89-L131>) 的 useData 存储 api 返回结果，没有 contact 权限判断或名称变换；它有 stale/abort 隔离，不能用作反驳本次新鲜响应中的字段组合泄露。
- [后台消费端:1447–1468](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1447-L1468>) 列表输出 r.display_name，联系列取 r.contact ?? r.masked_contact。[后台消费端:910–969](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L910-L969>) 的 Value 对这类字符串最后原样 String(value) 渲染，没有再次截断。
- [后台消费端:2323–2351](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L2323-L2351>) 详情请求 /v1/admin/users/:id?view=operations，标题为 display_name、描述为 contact??masked_contact；[后台消费端:2397–2405](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L2397-L2405>) profile 卡同样显示二者。[UI 数据与渲染:218–237](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L218-L237>) 的 PageHeader 直接输出 title/description。

本次未展开底层 api helper（文件数上限），故上述是实际请求调用、hook 与渲染表达式的静态链，不是浏览器/传输运行验证。**后端 DTO 已组合暴露信息的判断独立于前端是否展示**。

## 4. 最小合法序列与信息重组（只作符号证明，未执行）

使用虚构普通地址 `mira.quill@example.test`，不涉及任何真实用户资料：

1. 新地址持有人合法请求 OTP；使用有效 challenge_id/code 完成 POST /v1/auth/verify，**不传 name**；取成功创建且 active 的正常分支。canonical sessions 亦使用同一默认逻辑，其 authRequest 包装未展开。
2. 保存 email=`mira.quill@example.test`、name=`mira.quill`、registration_source=`email_otp`；用户未再改名。
3. 上述合格管理员读取其范围内用户，不附带要求额外权限的筛选。联系字段 gate 返回 0，于是 DTO 中 **contact 属性不存在**，但存在：

```json
{"display_name":"mira.quill","masked_contact":"m***@example.test"}
```

4. `display_name + masked_contact.substring(masked_contact.indexOf("@"))` = `mira.quill@example.test`，等于注册保存的完整规范化 email，不需要猜测剩余字符或额外接口。

**限定**：这一等式针对已知来自系统默认且未改名的构造状态。DTO 不提供姓名来源证明；registration_source=email_otp 也不能独自证明“从未改名”。任意真实用户的 display_name+domain 可能只是候选，不能据此断言每个用户的真实完整邮箱已被可靠恢复。合法新用户分支存在一个完整反例，已足以否定“无 contact.read 时联系信息总被保护”的普遍保证。

## 5. 主动反证与误报边界

### 1. display_name 是用户主动公开、恰与邮箱 local-part 相同，故不是泄露

仅对主动设置并独立授权公开的名字成立，不能反驳未传 name 的新用户。注册服务主动把受限 contact 的 local-part 持久化；canonical 请求甚至无 name 输入。

证据：[注册与会话源码:297–354](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L297-L354>)、[注册与会话源码:382–427](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L382-L427>)、[注册与会话源码:438–457](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L438-L457>)、[注册与会话源码:520–567](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L520-L567>)。

### 2. users.read 自动附带 contact.read，前提不成立

已读 bindings 和 ReadScope 均按精确字符串判定；以有效全局 users.read allow、无 contact.read allow 的前提可分别得到 true/false。未检查现有部署角色与绑定，不断言该管理员已经存在。

证据：[管理员授权源码:259–265](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259-L265>)、[用户目录源码:45–108](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L45-L108>)、[用户目录源码:122–128](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L122-L128>)。

### 3. 查询已把 row.email 脱敏，DTO 不可拿到域名

列表和详情实际 SQL 均 SELECT u.*；未见 CASE、掩码列或联系权限投影。mask 使用完整行 email，返回完整 @domain。

证据：[用户目录源码:40–43](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L40-L43>)、[用户目录源码:442–506](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L442-L506>)、[用户目录源码:507–556](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L507-L556>)。

### 4. DTO 有 contact gate，因此名字也被保护

gate 仅决定 contact 属性；display_name 和 masked_contact 无条件产生；userDto 返回前没有第二次保护。

证据：[用户目录源码:218–257](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L218-L257>)、[用户目录源码:304–316](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L304-L316>)。

### 5. 用户名前另有 public-profile gate、安全别名或必须改名

已读实际路径使用 users.name 并以 email local-part fallback，无单独 public_profile/username 字段门、provenance 判定或安全别名；/me PATCH 可选。范围外 helper/DDL 未检查，不作全仓不存在声明。

证据：[注册与会话源码:382–427](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L382-L427>)、[注册与会话源码:520–567](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L520-L567>)、[用户目录源码:218–257](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L218-L257>)、[用户目录源码:442–506](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L442-L506>)、[用户目录源码:507–556](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L507-L556>)。

### 6. 消费端只展示掩码或者会再次截断姓名

固定列表列、直传 useData、Value 以及详情标题/卡片均显示两部分；已读 hook/header 不增加门控。底层 api helper 未展开，故 UI 结论为实际消费表达式的静态证据而非浏览器验证。后端 DTO 暴露边界不依赖前端。

证据：[后台消费端:796–806](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L796-L806>)、[后台消费端:1094–1129](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1094-L1129>)、[UI 数据与渲染:89–131](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L89-L131>)、[后台消费端:1447–1468](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1447-L1468>)、[后台消费端:2323–2351](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L2323-L2351>)、[后台消费端:2397–2405](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L2397-L2405>)、[UI 数据与渲染:218–237](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L218-L237>)、[后台消费端:910–969](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L910-L969>)。

### 7. MFA、对象范围与 no-store 已阻止问题

这些机制真实存在并限制攻击者前提；本反例保留它们，采用合格有权限管理员与可读对象，不主张认证或对象级越权。

证据：[管理员授权源码:358–379](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L358-L379>)、[用户目录源码:45–108](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L45-L108>)、[用户目录源码:122–128](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L122-L128>)、[用户目录源码:442–506](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L442-L506>)、[用户目录源码:507–556](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L507-L556>)。

## 6. 影响、未知项与修复方向

- 影响限定：已有用户读取权限的管理员，在已获授权对象范围内，可能重建原应受独立字段权限控制的邮箱；不是扩大对象读取范围、权限自授或任意账户登录。
- 静态强反例高置信；现有部署的用户来源、姓名是否变更、管理员绑定、邮件服务与运行可达性均未验证。未读 DB/DDL/trigger、全局响应钩子或发布构件，不把“本链未见”写成“全仓绝无”。
- 默认显示标识须与 email 独立；保留名称来源及公开意图，对无 contact 权限者不输出 email 派生姓名。历史迁移不能仅凭 name==local-part 把用户主动公开的同名昵称一并认定为默认。
- 在服务器联合输出处修复，兼顾目录 name 搜索与 fallback。只省略 contact、仅修改掩码或仅前端隐藏都不能自动证明字段保密。
- 本次仅两份报告，不改实现、不追加测试或 QA 记录；整体 REQ-084 其他子句未评价。

**FINAL：1 项 TRUE POSITIVE（静态条件成立），0 项 FALSE POSITIVE。主动公开名称的偶然相等情形明确排除；没有部署攻击成功声明。**
