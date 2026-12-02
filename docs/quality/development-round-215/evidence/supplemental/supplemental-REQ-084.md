# REQ-084 supplemental static review — FINAL

结论：**partial；1 个待独立反证的静态候选，0 个确认缺陷，完整验收不关闭。** 本次只分析 SRS206 用户目录这一条 caller → callee → enforcement + negative/revocation 链，没有运行产品、tests/build/DB/API/app/process/network/browser/virtual，也未修改产品、tests 或 QA。

权威来源为 [authority-bindings.json:5](<D:/dev/copypaste/企业agent/analysis/development-218/authority-bindings.json#L5>) 的 /requirements/0（完整行至295行），原行只引用 source 由 lead 精确绑定，不手工重建长 row。以下四个权威字段原样保留：

- owner：Admin运营＋QA
- current.remaining：

```text
全用户内容资源/角色/字段组合及管理变更跨端及时生效矩阵
各类批量的部分失败/取消/重复恢复/并发审批与撤权组合，按原子目录与异步任务不同语义分别验收
大规模导出、过期下载、并发撤权、正式生产负载与完整运营页面可用性
```

- current.close_criteria：

```json
[
  "全资源治理、字段权限、跨端变更与并发审批逐项有结果/审计证据",
  "大规模导出与部分失败恢复可复核固定目标/版本/失败子集，成功项不重复执行，下载重验当前权限"
]
```

- acceptance：

```json
{
  "original_bounded": {
    "status": "open",
    "scope": "original_requirement",
    "reexecuted_this_round": false,
    "revoked": false
  },
  "full_scope": {
    "status": "open",
    "closed_this_round": false,
    "original_TC095_acceptance_retained": false,
    "scope": "original_full_acceptance_or_conditional_scope_not_signed_off"
  }
}
```

原始要求：[01-srs.md:206](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L206>)：完整用户管理：按全局用户去重提供分页、筛选、搜索、详情和企业成员关系，含注册与登录、状态、费用、VIP、任务及内容入口；联系资料按字段授权展示，不把多企业成员算作多个用户。

## 有界证据链

1. 实际调用：[main.tsx:1100](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1100>) 以 active=users 发 /v1/admin/users，携带 limit=50、view=operations、筛选、q、cursor；1371–1419 搜索/筛选重置游标。1452–1465 链至 /users/:id 并展示字段；2331–2337 请求详情及 management-context；2441–2443 提供有权限的任务/消耗/内容入口。
2. SQL：[admin-directory.ts:443](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L443>) 列表经 requireAdmin → readScope。460–480 以全局 users 为主，关系用 EXISTS，480 按 created_at DESC,id DESC + limit+1，不因多企业关系扩大行数；218–234 另查当前获授权的成员关系。不是预设 LEFT JOIN；无需 DISTINCT 抑制并不存在的列表连接扩行。
3. 字段及负面：[admin-directory.ts:94](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L94>) user/userField/noDeniedMembership 绑定行与字段 scope；238/246 保护原 contact，468 保护邮箱搜索，449–458 对无对应字段权的费用/VIP/余额筛选拒绝403。SELECT u.* 是内部行，返回值由242–257显式 DTO 组装，不能据此单独判定秘密字段全量外泄。
4. 撤权及游标：[admin-access.ts:259](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259>) 仅取 active、enrolled、同 auth_version、未过期 bindings；358–379 锁定会话/管理员并查未撤销、未过期、近10分钟MFA。[auth.ts:73](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L73>) 拒绝后台 bearer/错误 audience、失效会话/版本。[admin-directory.ts:348](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L348>) 游标绑定 owner/auth/session/filter hash/current scope hash，395–414 校验签名、上下文及过期；473–480 使用创建时间上界与复合 keyset。

## 候选 084-C1：无联系字段权时可由默认姓名和掩码重建邮箱

状态：**unverified_static_candidate_requires_independent_refutation**，不标确认漏洞、不作严重性判断。

合法序列：

1. 普通用户合法完成邮箱 OTP 登录、不传 name。[auth.ts:385](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L385>) 在首次建号时把 name 默认设为 c.email.split("@")[0]；例如 alice@example.com 的 name=alice。
2. 当前有效且近MFA的全局目录管理员有 admin.users.read，没有 admin.users.contact.read（或该字段为 global deny）。无成员关系用户由95的global分支可见，contact 查询238不授权。
3. 访问实际列表或详情。[admin-directory.ts:244](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L244>) 无条件回 display_name=alice；42 的 mask 回 a***@example.com；246 省略 contact。实际 UI 在 [main.tsx:1452](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1452>) 及2350–2351并列显示姓名与掩码。
4. 将 local part alice 与掩码中 @example.com 合并可恢复完整邮箱。缺门在244：email-derived name/fallback 没有与 contact 字段同门。

反证已考虑：238/246与468确有直接字段/搜索门，所以并非直接 raw contact 泄漏；若产品明确允许把 email-derived 默认显示名作为独立公开资料且接受其与域名掩码组合，则可能是有意设计，但 SRS206 中没有此例外。自定义不同姓名只消除此实例，不能反证合法的默认建号路径。独立复核由 lead 完成，本次不运行复现。

## 已支持范围与未知

- 多企业去重：该列表查询不连接扩行，有静态支持；未检查全库唯一键，不是生产数据证明。
- 分页/筛选：有稳定复合顺序、query/session/scope绑定；[admin-directory-operational.ts:7](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory-operational.ts#L7>) 定义高级筛选，29–42拒绝非法区间/组合。asof仅约束created_at，不是姓名、状态、VIP、费用等可变字段的完整快照，跨页并发变化未验证。
- 计数：[admin-directory.ts:493](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L493>) count 仅审计当前页 items.length，495–501仅返回items/next_cursor；[main.tsx:1659](<D:/dev/copypaste/企业agent/workmate/admin/src/main.tsx#L1659>) 目录显示每页/当前页并按next_cursor翻页。未声称得到全筛选distinct total；SRS206未明示total_count，故不据此报缺陷。
- 详情：508–550重复当前scope并复用DTO；注册/登录/状态、企业关系与费用/VIP投影有入口。任务/内容下游 enforcement 不扩图，不能认定完整矩阵通过。
- 联系字段候选之外，完整秘密列清单、并发撤权排序、跨端及时刷新、大规模导出/恢复/下载/生产负载仍unknown，原remaining及close_criteria保留。

## 边界与保留

读取6个实际spec/source文件 + 1个authority文件（保守总计7）；有界链建立且达到保守输入上限立即落盘FINAL，没有继续all-admin泛查、没有全树hash、无额外产物。已知实际目录实现为 [admin-directory.ts:443](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L443>)；不存在同名admin-users文件不构成实现absence。

原102/32/89、061–072未定、optional059、REQ095 12 accepted全部保持；215 readiness gate由lead统一运行，本报告不改动、不重跑。静态数量及代码存在均不等于full acceptance。
