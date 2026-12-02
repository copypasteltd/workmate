# REQ-083 有界补充审查（217）

## FINAL

**partial · 0 新确认缺陷 · 完整验收 unknown/open · whole_acceptance_delta = 0。** 未发现可由实际 caller→callee→缺失门禁成立的新增candidate；这不是 whole-pass。达到 **7/7 actual 源码／规格文件 cap 后停止产品读取并落盘**。

## 权威与原状态

- SRS：[01-srs.md:205](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L205>)。
- Authority：[authority-bindings.json:1213–1515](<D:/dev/copypaste/企业agent/analysis/development-217/authority-bindings.json#L1213-L1515>)，选择 REQ-083。完整row由read返回的JSON文本经JSON.parse后程序性嵌入[supplemental-REQ-083.json](<D:/dev/copypaste/企业agent/analysis/development-217/supplemental-REQ-083.json>)的 authority_row；owner、current.remaining、current.close_criteria、acceptance直接取原对象，不手抄长row。保存的是原JSON值，不宣称磁盘字节／换行序列逐字相同。
- owner：安全QA＋各领域维护者
- 原 remaining（原值；换行保留）：

连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合
角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验
真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收

- 原 close_criteria：
- 每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验
- 在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致
- acceptance.original_bounded.status = open；acceptance.full_scope.status = open。所有验收字段原值见JSON，不关闭原open。

## 实际 caller → callee → enforcement

- **E1** [01-srs.md:205](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L205>)：独立管理员身份、MFA/CSRF/权限版本，以及撤销旧会话和排队操作要求。
- **E2** [server.ts:498](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L498>)：服务实际调用 registerAuth(app, db)；578、586、587 注册管理员操作、审批与身份路由。
- **E3** [auth.ts:68–107](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L68-L107>)：requireAdmin 138–141 调 principal(admin)：cp_admin_session、拒Bearer、admin_principals JOIN、admin audience/enrolled/active/auth_version、revoked/expiry、变更方法CSRF。
- **E4** [auth.ts:356–404](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L356-L404>)：管理员登录检查已登记主体、TOTP、时间步防重放，成功才创建 admin session/mfa_at。独立cookie 190–202；verify 实调createSession 453。
- **E5** [admin-identities.ts:656–695](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-identities.ts#L656-L695>)：撤销路由 requireAdmin→lockAdminAccess→permit→requireRecentMfa→revokeAdminSessions。
- **E6** [admin-access.ts:50–73](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L50-L73>)：撤销增加管理员 auth_version/version 并标记其 sessions.revoked_at。
- **E7** [admin-access.ts:259–308](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259-L308>)：permit→bindings 重查active/enrolled/auth_version，按动作/范围匹配，显式deny优先、缺allow拒绝。
- **E8** [admin-access.ts:358–378](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L358-L378>)：requireSensitiveAdmin 行锁定具体session/principal，再 requireRecentMfa 检查admin audience、auth_version、状态、enrollment、未撤销、未过期及10分钟MFA。
- **E9** [admin-operations.ts:249–264](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-operations.ts#L249-L264>)：validate 实际调用 permit 与 requireSensitiveAdmin；创建操作700再validate、723–724保存原actor session/authVersion。
- **E10** [admin-operations.ts:796–849](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-operations.ts#L796-L849>)：decideLegacyOperation 从保存的原actor session/authVersion 构造actor，819先validate，再核policy/target/payload，848重查reviewer后849 execute。
- **E11** [admin-approvals.ts:337–388](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-approvals.ts#L337-L388>)：审批路径实际fallback调用decideLegacyOperation(tx, req.principal, op, b) 于387；外层commitApprovalDecision未在本次进入其callee。requireAdmin守卫163和app.post(path,auth...)284为定向grep观察。

## 合法顺序与先行反证

1. 平台管理员已active/enrolled，经过管理员audience绑定的邮件OTP与未重用TOTP，verify才mint admin session；普通user/企业Owner身份不是admin_principals身份。
2. 后台请求 requireAdmin→principal(admin)，用独立cookie与主体表，明确拒Bearer，检查当前版本／未撤销／未过期及写请求CSRF。
3. validate→permit＋requireSensitiveAdmin在提交时重查当前权限和具体live session；pending_approval保存原actor session/authVersion。
4. 审批实际fallback→decideLegacyOperation，先以原actor快照validate，再重查reviewer，最后execute。
5. 若撤销在审批重查前已提交，revokeAdminSessions的version bump及revoked_at使旧cookie和原actor校验失败。这里只分析该合法顺序，不把未运行的所有锁竞争当作已验收。

反证：
- “Bearer／普通用户／Owner直接入平台后台”：在本链上被独立admin凭据选择、admin主体JOIN与audience检查反驳。
- “队列不重查原actor”：在本legacy fallback上被持久化actor_session_id/auth_version及审批validate→permit／live-MFA反驳。
- “撤销仅UI失效”：被实际auth_version增加、sessions撤销及消费端当前版本／会话重查反驳。
- 因此没有应升级为新增缺门candidate的具体legal序列；已先向lead发送此反证状态。

## Unknown／不扩称

- **U1 complete_original_acceptance**：authority 原完整拒绝矩阵、连接器/导出/异步/媒体/团队、旧设备令牌/离线重连与实际区域流向仍open。
- **U2 runtime_mfa_session_qualification**：未启动DB/API/app/browser，不执行真实MFA/登录/撤销竞争；本次静态审查不构成session真实MFA资格。
- **U3 all_queued_operation_families**：仅追到legacy审批fallback；其余typed operation authority/decide callees与commitApprovalDecision未读，不推断这些路径全通过或缺失。
- **U4 deployment_config_and_concurrency**：未读cookie-policy/db/migrations，未核部署origin/安全cookie或事务隔离实际值；在途撤销和锁竞争仅有有界静态证据。
- **U5 cross_end_roles**：不将企业Owner/device视为admin；所有端的完整负向组合未实跑。

- 214 published 八clone clean是给定背景，未在本次复验；215 readiness gate新修改在统一测试，readiness不计professional qualification。
- readonly/noDB/session真实MFAqualification与原完整验收保持open；代码中存在MFA逻辑不等于真实MFA运行通过。
- 已加载spec-to-code-compliance、audit-context-building、security-review；本agent是lead委派的单REQ审查单元，权限深度不允许再委派，不宣称独立refuter或工具流完整验收。

## 边界与检索记录

仅7个actual源／规格文件：
- [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)
- [auth.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts>)
- [admin-access.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts>)
- [server.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts>)
- [admin-identities.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-identities.ts>)
- [admin-operations.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-operations.ts>)
- [admin-approvals.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-approvals.ts>)

精确路径 admin-operation-auth／known-admin-identities 首次查询不存在，未据此判定enforcement缺失；仅对绝对backend/src定向glob定位现有身份文件。authority整文首读因交付截断未能parse，改为完整REQ-083行1213–1515读入并parse成功。产品仅read／grep；未运行tests、build、app、DB、API、process、network、browser、虚拟化，未改产品／tests／QA，未rootglob或全树hash。最终只写本MD和[supplemental-REQ-083.json](<D:/dev/copypaste/企业agent/analysis/development-217/supplemental-REQ-083.json>)。
