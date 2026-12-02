# REQ-085 有界静态补充（218）

结论：**partial；确认新增候选 0；其余 unknown；不关闭完整验收**。仅针对 SRS 第207行。达到7次 actual spec/source read上限后停止取证并落盘。未运行任何 tests/build/DB/API/app/process/network/browser/virtual，未修改产品、tests、QA或authority。

## Authority原样绑定

完整原始row以 [authority-bindings.json](D:/dev/copypaste/企业agent/analysis/development-218/authority-bindings.json#L296-L586) 的 REQ-085 为唯一来源；不手工重建长row，交lead精确绑定。原owner见[第319行](D:/dev/copypaste/企业agent/analysis/development-218/authority-bindings.json#L319)，current.remaining见[第337行](D:/dev/copypaste/企业agent/analysis/development-218/authority-bindings.json#L337)，current.close_criteria见[第338—341行](D:/dev/copypaste/企业agent/analysis/development-218/authority-bindings.json#L338-L341)，acceptance见[第320—333行](D:/dev/copypaste/企业agent/analysis/development-218/authority-bindings.json#L320-L333)。这些字段和整个历史row保持原样。

需求原文：[01-srs.md:207](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L207)：“账号与企业控制：可按权限冻结或恢复用户、停用成员关系、限制企业和撤销会话，冻结范围及在途任务策略明确；恢复不自动恢复旧会话、已撤销授权或旧公开链接。”

## Caller → callee → enforcement

1. [admin-directory-lifecycle.ts:20](D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory-lifecycle.ts#L20-L31) 定义严格的用户冻结/恢复、企业限制/恢复命令；目标显式去重且带正版本号。其 [35—57行](D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory-lifecycle.ts#L35-L57) 调用敏感管理员及逐目标权限检查；权限/MFA helper内部未读，不能据调用名称认证完整矩阵。
2. [命令事务184—211行](D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory-lifecycle.ts#L184-L211) 在db.tx内重验preview所有者、hash、权限、有效期、消费标记、策略和before；[82—92行](D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory-lifecycle.ts#L82-L92) 锁定目标并检查选定版本。数据库事务实现未读。发现记录仅有[server.ts:71](D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L71) import；未把lead提供的挂载行当成本次已读证据。
3. [execute:123—127](D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory-lifecycle.ts#L123-L127) 调用 changeAccountStatus，目录状态命令固定 inflight=stop_new。不能写成此入口主动取消在途任务。
4. [admin-accounts.ts:278—335](D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L278-L335) 对users始终递增auth_version并撤销sessions、refresh_tokens、native_auth_codes；恢复active也再次撤销。非active撤销邀请并取消递送。单账户命令的[40—54行](D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L40-L54) 允许request_cancel，[326—333行](D:/dev/copypaste/企业agent/workmate/backend/src/admin-accounts.ts#L326-L333) 按用户/企业范围锁定任务并调用取消请求。
5. [auth.ts:68—103](D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L68-L103) 按原cookie值的hash读取未撤销、未过期session，并检查active与auth_version；[520—525行](D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L520-L525) 的 /v1/me 经requireUser。因此用户冻结→恢复后重放原cp_session，静态路径为401 SESSION_EXPIRED，不能以重新登录替代。
6. [access.ts:7—27](D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L7-L27) 对企业状态、用户状态、membership active及actor版本做访问围栏。[task-control.ts:16—49](D:/dev/copypaste/企业agent/workmate/backend/src/task-control.ts#L16-L49) 将取消明确当作请求；running/reconciling这里只置cancel_requested，不表示外部工作已停。
7. [task-control.ts:124—178](D:/dev/copypaste/企业agent/workmate/backend/src/task-control.ts#L124-L178) resume拒绝cancel_requested，并使用原task.actor_auth_version经projectAccess授权；恢复用户不会把此旧版本更新为新权限。

## 有界负向序列与反证

- N1：合法管理员以当前目标版本preview并提交冻结→按更新版本恢复→向/v1/me发送**同一个原cp_session**。用户分支两次递增auth_version且sessions.revoked_at不清空；认证只查未撤销session，故静态推导401。反证检查：[auth.ts:389—405](D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L389-L405) 的OTP登录产生新token/session，不能算旧cookie复活，也不是本轮执行证据。
- N2：preview(v)→另一合法命令更新目标→提交旧preview。选定版本或before/policy比较失败，静态分支PREVIEW_CHANGED；未执行竞争测试。
- N3：单账户request_cancel→取消请求置位→请求resume；可见resume门拒绝cancel_requested。目录入口本身stop_new；worker消费、外部取消与结算不在本次覆盖内。

没有达到“合法具体序列＋精确缺门＋排除反证”的新增确认候选，candidates=[]。静态实现数量和函数存在均不等于full acceptance。

## Unknown保留

- 企业恢复旧cookie：企业状态更新不在此函数递增用户auth_version或调用用户凭证撤销；tenantAccess在suspended时拒绝，active后只见当前状态。企业特定撤销是否另处持久化未读，不能声称恢复后旧cookie必拒绝，也不据此下完整漏洞结论。
- current未读队列边：worker/claim/outbox、event与settleIdleTask未读，stop_new和取消请求在并发冻结/恢复后的真正消费仍unknown。
- 停用成员关系、admin_suspended/已撤销grant及旧公开链接的实际读门未覆盖；不声称缺实现或恢复安全。
- 原权限/MFA政策不改；静态调用点不证明所有角色、deny、范围和撤权结果。
- 原current.remaining/current.close_criteria覆盖的全矩阵、跨端、规模、生产专业验收保持开放；215 readiness gate由统一运行处理。

## 读取预算与交付边界

7次actual spec/source read，6个不同文件：spec一次；directory lifecycle两次（第一次工具对象输出有省略，第二次补全110—213）；accounts一次；auth一次；task-control一次；access一次。完整authority row为单独绑定材料，不挪作产品证据；source发现仅一次server import grep。没有全树hash。

原102/32/89、061–072未定、optional059、REQ095 12 accepted全部保持。仅写本文件及对应JSON；JSON包含精确读取ledger、链、负向序列与unknown。
