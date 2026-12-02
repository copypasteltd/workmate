# REQ-090 supplemental FINAL

结论：**partial · 0 candidates · unknown 保留**。本次只做有界静态补充核查，不能 whole pass，也不关闭原验收。达到 7 个源/规格文件上限立即停止扩读；未运行 tests/build/app/DB/API/process/network/browser/virtualization，未改产品、tests、QA。

权威绑定来自 [authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-219/authority-bindings.json>) 的 JSON Pointer `/requirements/2`。同名 JSON 报告的 `authority_binding.original_row` 是通过 exact read → JSON.parse → 序列化程序保存的完整原 row，含 owner、current.remaining、close_criteria、acceptance 与历史，不手工抄写长原文冒称 exact。原 owner 为 Admin运营＋QA，两级 acceptance 仍 open。规范是 [01-srs.md:212](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L212>)；授权管理员可查看全量正文合法，密钥/password 不得由产品敏感字段泄露。

## Caller → callee → enforcement，以及负向/撤销

- Caller：[admin-content.ts:125](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content.ts#L125>) 的 body 路由先 lockAdminAccess，find 查闭集对象，再将对象 tenant/project 交给 permit；139–144 拒绝 deleted。
- Callee/enforcement：[admin-access.ts:259](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259>) 的 bindings 仅取 active/enrolled/当前 auth_version/未过期绑定；267–315 做 global/tenant/project 匹配、显式 deny 优先、无 allow 拒绝以及 SCOPE_ERASED 拒绝。这是实际执行函数证据，不以 DTO/函数名代替。
- 入口认证：[auth.ts:68](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L68>)，requireAdmin→principal(admin)，会话必须未撤销、未到期、主体有效且 auth_version 一致；Admin bearer 被拒绝。
- 撤销负向：[admin-access.ts:50](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L50>) 提升 auth_version 并撤销现存会话；历史入口 [admin-content-history.ts:33](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content-history.ts#L33>) 重验原 session 的当前有效性、双权限、删除/到期状态，58–67 验证签名游标的 actor/session/auth_version/source 与期限。以上仅静态门禁证据，不是已执行负向用例，也不是 candidate。

## 目录 → 正文/密钥 → 新版本 → 历史保全

[admin-content.ts:20](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content.ts#L20>) 列出闭集资源；[admin.ts:145](<D:/dev/copypaste/企业agent/workmate/backend/src/admin.ts#L145>) 将 contentUnion/连接投影纳入目录。默认集合范围在 219–260 使用 scopePredicate，callee 已读于 admin-access326–355。连接目录153显式字段投影不选 encrypted_secret/password，是局部正向证据，不能推广所有正文/历史。

[admin.ts:366](<D:/dev/copypaste/企业agent/workmate/backend/src/admin.ts#L366>) 的资产 versions 路由解析 expected_version、FOR UPDATE 锁对象、permit(version.create, tenant/project)，388–397 调用 saveAsset。**saveAsset callee 未在 cap 前读取，因此 newassetversionwrite 与 priorhistory 保全均为 unknown**，不能据函数名宣布成立或缺失。[admin-content-revisions.ts:712](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content-revisions.ts#L712>) 的其他类型 apply 路径展示 ticket/会话与版本指纹重验、revision fact 插入，795 和 813 是配置/方案新版本 INSERT；这些不能替代资产路径，也不能替代未读 commit callee。

[admin.ts:292](<D:/dev/copypaste/企业agent/workmate/backend/src/admin.ts#L292>) 的下载在发送流之前两次检查对象范围权限/删除状态，第二次失败销毁流；这不证明全部并发撤权/到期下载矩阵。正文 route 返回授权正文是需求允许的正向功能，不提出“一律禁止 Admin 正文”的伪问题。不能因未读嵌套 callee 或名称推测 key/password 泄露。

## 残余 unknown 与候选判断

- U1：saveAsset 实际写入是否 INSERT 新 asset_versions、原有 storage/version 是否保持，未读 callee/数据库约束，unknown，非 absence。
- U2：跨 workflow/matrix/video/business history/profile resolver 等 callee 的密钥保证，未全部读，unknown；仅连接目录投影局部确认。
- U3：完整资源/角色/字段、跨端及时生效、批量部分失败/取消/恢复、规模/生产/导出验收保持原 authority 开放范围。
- U4：所有在途撤权与异步流交错、保留期/删除联动没有动态验证，unknown。

没有同时具备 exact 合法 seq、已证明缺门和已检查反证的强候选，candidate_count=0。已将局部正向链、cap 与 unknown 发给 lead；不把本次正向链或历史开放项登记成新缺陷。

## 实际阅读范围和限制

1. [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)，206–218；spec; REQ-090 at line 212。
2. [admin-content.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content.ts>)，1–594；content catalog, body and action callers。
3. [admin-content-history.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content-history.ts>)，1–140；history session/scope/cursor enforcement。
4. [admin-access.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts>)，1–74、259–379；permit/bindings/session revocation enforcement。
5. [auth.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts>)，68–142；principal/requireAdmin actual authentication callee。
6. [admin-content-revisions.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-content-revisions.ts>)，1–918；requested/read response complete at tool level; run_code rendered output truncated; claims restricted to displayed lines 41–188,393–459,602–918。
7. [admin.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin.ts>)，110–424；directory, download and asset-version caller。

metadata另读 authority 一份。精确路径 admin-resource-revisions.ts 未命中，仅说明该路径未解析；后续定位到实际 admin-content-revisions.ts。src 下 admin*asset*.ts 无命名匹配也不等于资产功能不存在。未 rootglob；没有全树 hash。admin-content-revisions 首次显示有输出截断，报告仅引用实际可见执行段，不把未显示部分作已证明事实。

原 102/32/89、061–072 未定、059 optional、09512 accepted 均不变。215 readiness gate 历史已验证54 cases/六端20仍冻结，本次无改动、无重验、无重新判定。
