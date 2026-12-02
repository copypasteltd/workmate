# FINAL — export GET 限定安全复核

生成：2026-12-02T08:15:45.936Z；审查者：r213-final-route-review。

## 结论

**0 confirmed 新漏洞；0 strong 新候选。不是 whole-route pass，更不是全仓安全通过或测试全绿。** 本次仅复核真实 export GET 的权限、live revalidation、预览复用及 operation 边界。此前 standalone 复用报告不作为 route 资格。本次未改 source/tests，未运行测试、应用、DB、API、网络或虚拟化环境。

只读了 4 个 actual 源文件：[creative-packages.ts:111–142](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L111-L142>)、同文件 [498–613](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L498-L613>)（另读 guard/容量/manifest 邻近上下文）；[creative-package-operation.ts:1–56](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L1-L56>)；[creative-package-editable.ts:99–160](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L99-L160>)（含本地品牌上下文）；[access.ts:7–79](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L7-L79>)。未扩大 all-repo audit。第4文件为 access，未另开第5个 reader/auth/test 文件。

## 已核真实路由链

1. **requireUser / principal / projectAccess。** [guard:343–360](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L343-L360>) 的真实 preHandler 是 requireUser(db)，[GET:498–541](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L498-L541>) 传 req.principal；[selectProject:121–141](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L121-L141>) 每次先 await projectAccess 再以 id/tenant/project 参数化查询当前 active、未过期 creative 并比较 exact version。[access:7–79](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L7-L79>) 实际执行 tx-local actor、当前 membership/tenant/user/auth_version、未归档 project、项目绑定检查；owner/admin 是明确分支，不能因其存在就称 weaken。requireUser 本体、db.tx/RLS 未独读，不能宣称认证实现全通过。
2. **scoped live read 不是 cache hit 授权。** [editable:101–140](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L101-L140>) 两次 selector 都先核 service mode、renderer profile、loadEditableResources、font 字节/license/faces、brand，再建立 identity。identity 覆盖 tenant/project/creative/version、input/mode/profile/brand、file 描述、源字节摘要/metadata、chart/image 摘要。nested reader SQL 仅见下文 lead 二手摘录，未独立证明全部依赖实现。
3. **canonical post-manifest 在送流之前。** [export:545–606](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L545-L606>) 顺序为 writer 完成 → 第二次完整 live selector（仅省重复 render）→ canonical manifest 一致 → audit → operation.check → createReadStream/send；没有先把 ZIP 暴露给 HTTP 再校验。
4. **180s 来源区别。** [operation:6–20](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L6-L20>) 合并 disconnect 与 180000ms timeout，以首个 signal.reason 与 timeout.reason 区分 499/504；Date.now 截止补同步工作阻塞 timer 的情况，catch 经 rethrow 重判。[editable checks:101–151](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L101-L151>) 保留耗时阶段前后检查。它是 cooperative check，不是强制中断任意阻塞 I/O；不能声称精确180秒抢占所有执行。
5. **清理及 per-user in-flight。** [504–525](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L504-L525>) 同注册最多2操作、每 principal 最多1；check/add 前无 await。[590–612](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L590-L612>) handed 后由 stream close 清理；之前失败 finally await cleanup；预览在 finally 及 cleanup 都 clear；cleanup 移除 request/reply listener、释放 inFlight、删除临时目录。stream/send/handed 尾结构据 lead 原码比对未变，不把其他 preview/restore 原 controller 不改当本次漏洞。
6. **免费、SQL writes、版本、容量。** [499–510](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L499-L510>) strict 正整数版本，scope UUID；[350–360](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L350-L360>) principal keyed 8/min；[operation:44–48](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L44-L48>) 预览<=20且不重名、总字节限额；[editable:108–130](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L108-L130>) JSON<=4MiB、固定font摘要；[editable:152–159](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L152-L159>) 最终容量含1MiB余量；[614–624](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L614-L624>) 临时盘>=3倍限额。可见 GET 链没有新增 asset/project/job/charge 写入，audit 是已有写，access 的 set_config 是事务局部设置；未独读 audit/writer/renderer，故不把“看不到写”升格成全传递链无SQL writes证明。
7. **不跨请求缓存。** [511–514](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-packages.ts#L511-L514>) 每 GET 新建复用器，[operation:22–56](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L22-L56>) 固定 actor/tenant/project/creative/version，生成一次、验证消费一次；buffer 拷贝、stored hash 校验、状态机拒绝并发building/第三次/清理后 take。模块没有跨请求预览字节、promise 或查询结果缓存。

## 候选、sequence 与反证

| 候选 | 具体 sequence | 反证 / disposition |
|---|---|---|
| 复用绕过撤权/源撤回 | A鉴权/首次选择→writer期间撤权或源/brand/font改变→第二选择→take | 当前 projectAccess、creative version/active/retention 以及 resources/font/brand 均在 take 前重查；identity 和 post-manifest 双门。未形成新 strong；reader 内部证据部分为二手。 |
| 末次读后/HTTP送流期间 TOCTOU | 第二选择/audit完成→撤回→已准备ZIP继续发送 | 当前没有 per-chunk reauth；lead 给出的旧 v6 也是同样 post-select→manifest→audit→send/close 边界。复用减少第二次 render，不删除 live check。保留余窗但**不能据此报 new-vs-old 回归**，也不承诺响应中即时撤权。 |
| 跨请求/跨用户复用或clear后取旧图 | A准备→不同scope、第三次take、或B请求尝试使用 | 工厂是请求局部；canonical scope、finite-state、copy/hash、finally clear 均反证。当前可见实现不成立。 |
| timeout误判/绕过 | 首个timeout/disconnect→资源throw或同步阶段返回→pre-send check | 首因reason判别、wallclock fallback、rethrow及pre-send check反证。lead仍有一项helper取消顺序断言在fresh-process调查；本审查未运行，不宣称其通过。 |
| 其他preview/restore控制器未改 | 不属于本次exportGET | 明确排除，不能作为本次候选。 |

## 二手证据与未知（未冒充独立检查）

Lead 消息提供原 v6 route：AbortSignal.any(controller, AbortSignal.timeout(180000)) → 初次完整 render → writer(signal) → 二次完整 render → canonical manifest → audit → signal.throwIfAborted → stream；stream/send/handed/close cleanup 同当前。原 v6 完整字节由 lead 保留，本审查未另读旧文件，不作独立 byte-equality 断言。

Lead 摘录 reader：参数化 v.id/project 查询、private_owner IS NULL、active/retention、unerased、task source availability、FOR SHARE OF a NOWAIT；storage.get 后核实际length/hash；每次资源加载重跑 brand policy/locale/channel、PNG decode、chart evidence，未缓存 availability。此为 message excerpt，**非本审查独读 reader**。

Lead 报告新增真实HTTP期间撤回及504测试；本审查未读/运行测试。最终消息称一项 helper first-cancel 顺序断言仍在重现，其余26pass也是 caller report，不构成全绿结论。未读 requireUser 内部、DB/RLS、writer或所有 transitive renderer，不能消除这些未知。

**范围限定：** 0发现不等于不存在；无whole-route/whole-repository批准。5分钟约定已超出，未虚称按时完成。仅落本报告与配套 [JSON](<D:/dev/copypaste/企业agent/analysis/development-213/final-route-review.json>)，无源/测试修改。
