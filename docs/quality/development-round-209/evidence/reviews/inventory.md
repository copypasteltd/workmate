# 209 只读 mandatory 核查 — 4 条实读源码 slice

## 结果与边界

**实读 qualified slice=4；confirmed new finding=0；待独立反证 candidate=1；absent=0；完整需求通过=0；完整32组通过=0。**

lead 已要求本子代理收口，唯一候选交由独立 r209-root-refuter 反证；本表**不预判其结果，不改源码**。机器记录见 [inventory.json](<D:/dev/copypaste/企业agent/analysis/development-209/inventory.json>)。仅写本 MD/JSON，未改产品源码、测试、主文档，未运行测试、服务、API、浏览器、虚拟化或 push。

“此前未深查”仅指 [208补充inventory:29–34](<D:/dev/copypaste/企业agent/analysis/development-208/mandatory-inventory.md#L29-L34>) 中 source-not_assessed，不宣称所有历史轮次从没人看过。选中 REQ-019/033/037/048，均有下面完整本地 readsource 调用链；qualified 不等于完整 implemented。

### 基线身份原样保留

先读 [208 inventory](<D:/dev/copypaste/企业agent/analysis/development-208/mandatory-inventory.md#L1-L62>)、[208 remaining-work](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-208/remaining-work.json#L1-L75>)，并追读其继承的 [207 remaining-work](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-207/remaining-work.md#L1-L79>) 和 [206 current-scope](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L1-L139>) / [机器视图计数与身份](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L1-L90>)。

- 原 **102条/32组/89确认mandatory/12未确认建议/1 optional** 不变。REQ059 optional，REQ061–072 unconfirmed，REQ079 mandatory；REQ095原十二条件 bounded accepted 保留，未重跑、未降级。
- 原 owner、remaining、close_criteria 按206原记录链接继承，不重写为新的收口条件。full open、外部未配置、未签收与 not-run 都不是 absent。
- NATIVE03、已在修的 memory 跨项目 replay 不选；本轮不重报旧问题，不拓展 unconfirmed/optional。
- skills 已加载 spec-to-code-compliance/security-review。受子代理 depth1 和人类4条窄scope约束，不执行完整逐REQ fanout；候选必须由 lead 的其他代理反证。

## 1. REQ-033 — 定时任务幂等/停用

> 自动触发：定时或正式事件触发新任务，明确时区、错过执行策略、去重和停用，失败不产生执行风暴。
> — [SRS:155](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L155>)

身份：existing_requirement / mandatory=true / confirmed_scope=true；原组13，原owner工作流负责人＋客户系统管理员。原 remaining/close 保留于 [206:802–818](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L802-L818>)。

**slice判断：实读路径未确认矛盾；whole REQ=undecidable/not_assessed_as_whole，不标 implemented。**

- 真实 caller：[server注册](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L551-L566>) → registerSchedules；[Worker maintenance](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L395-L437>) → advanceSchedules。
- callee 保证：[schedule-time:1–112](<D:/dev/copypaste/企业agent/workmate/backend/src/schedule-time.ts#L1-L112>) 校验IANA时区、daily/weekly；重复墙钟取首个 instant，不存在墙钟只记 skip。
- [advanceSchedules:688–739](<D:/dev/copypaste/企业agent/workmate/backend/src/schedules.ts#L688-L739>) 选active due并在事务中 FOR UPDATE OF s SKIP LOCKED 重验。[740–867](<D:/dev/copypaste/企业agent/workmate/backend/src/schedules.ts#L740-L867>) 重查项目权限和冻结角色，合并错过区间、跳过unresolved在途任务；只有 occurrence INSERT 真插入且runId存在才插 workflow_runs，然后推进下一次。
- DB保证不是函数名推断：[009 SQL:21–40](<D:/dev/copypaste/企业agent/workmate/backend/migrations/009-workflow-schedules.sql#L21-L40>) 有 local occurrence unique、instant unique及一个active schedule run索引；occurrence/run 同事务。
- [status:401–480](<D:/dev/copypaste/企业agent/workmate/backend/src/schedules.ts#L401-L480>) requireUser/projectAccess(manage)、keyed replay、CAS；pause/retire清 next_due_at，resume按新版本准入。[failure:868–875](<D:/dev/copypaste/企业agent/workmate/backend/src/schedules.ts#L868-L875>) 异常将计划 blocked/next_due=NULL，不不断新建收费工作。
- **测试存在且读过断言，未运行：** [schedules tests:213–275](<D:/dev/copypaste/企业agent/workmate/backend/tests/schedules.test.ts#L213-L275>) Promise.all三个tick仅一occurrence/run、review重叠skip、1000次错过仅启动latest、skip/end不回补。
- **searched：** backend/src 的 *schedule*.ts 搜 schedule.*run / schedule_runs / scheduledFor / idempotency；backend/migrations 的 *schedule*.sql 搜 workflow_schedule_occurrences / one_active_schedule，定位009后已read。也命中 cloud-schedules，但未把其命中当阅读。
- **未评：** 正式事件、private-cloud/local schedules、完整workflow executor与一次计费、后续migration全集、真崩溃/断电/生产和外部副作用矩阵。

## 2. REQ-037 — workspace目录授权/撤销

> 基础本地文件：支持上传下载；兼容环境下通过用户选择授权文件或目录，撤销后不再使用。
> — [SRS:159](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L159>)

身份：existing_requirement / mandatory=true / confirmed_scope=true；原组16、23；原owner Extension/Host负责人＋QA、上传/客户端负责人＋QA。原 remaining/close/DEC03 保留于 [206:884–902](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L884-L902>)。

**slice判断：正常撤销门禁确实存在；1个根目录身份候选未独立确认。whole REQ 不判 partial/implemented。**

- caller：[main picker:538–555](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L538-L555>) 明确选目录、1小时read-only/create-new二次同意 → files.grant；[LocalFiles构造](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L114-L118>) 持久加密journal并接exclusive；[签名device命令:600–640](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L600-L640>) 验签后 files.execute；[renderer IPC:826–837](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L826-L837>) 等tokens/reset后同一实例执行。
- callee：[files:98–170](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L98-L170>) serialize grant/revoke/execute；execute查当前grant/expiry/operation之后才返回cached result。**不能据缓存存在捏造“撤权后旧读回放”缺口。**
- [files:47–96](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L47-L96>) 拒绝绝对、..、UNC/ADS、保留名，检查后代symlink及canonical边界；[148–237](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L148-L237>) read用final O_NOFOLLOW，write用wx只创建，拒绝覆盖。
- **测试存在且已read，未运行：** [files tests:19–82](<D:/dev/copypaste/企业agent/workmate/desktop/tests/files.test.ts#L19-L82>) 路径越界、write拒绝/只创建、idempotency、撤销及expiry；[244–281](<D:/dev/copypaste/企业agent/workmate/desktop/tests/files.test.ts#L244-L281>) signout清grant/cache并拒旧command。

### M209-FILE-ROOT-01 — 唯一候选，待独立反证

**候选性质是 A-root capability 的“选中根目录身份”，不是限制客户主动授予的 full-access Agent 权限。两条边界不可混同：客户可以给本机Agent全盘能力，但这不自动允许一条独立root-only文件capability悄然改指未选目录。**

静态序列（未执行）：客户选普通目录R，仅授该目录；本地某主体能把R挪走并用 R→S junction/symlink 替换；原grant发新request_id读取相对p。[Grant定义及保存](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L14-L19>) 只有root字符串，[grant:121–130](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L121-L130>) 只存realpath字符串；[resolve:70–95](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L70-L95>) 每次重新realpath(saved root)，canonical变成S后所有within/lstat都从S开始，**root自身没有选中身份pin**。[read:190–204](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L190-L204>) 最终打开S/p，final O_NOFOLLOW不等价于原根身份验证。

反证必须核对：该入口是否可达；授权契约绑定路径还是原目录对象；本地主体替换能力和Windows junction实际语义；是否有未见上游保护。本候选不证明远程攻击者能改本地目录，未执行PoC，不是 confirmed exploit。

- searched：完整247行 [files source](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L1-L247>) 搜 dev/ino/verifyDirectory/realpath/lstat/root，没有原目录device/inode记录或检查。
- searched tests：[files tests](<D:/dev/copypaste/企业agent/workmate/desktop/tests/files.test.ts>) 搜 root/junction/symlink/identity/replace，仅fixture root、symlink import和普通replace内容断言，未定位 LocalFiles 根替换测试。跨 desktop/tests 的 root-replacement/junction 搜索命中**其他子系统**的 [local schedule test:40](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-schedule-files.test.ts#L40>)，不能算本入口已有覆盖。
- 对照非补强：[local-schedule-files:22–31](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-schedule-files.ts#L22-L31>) 真有 root lstat/canonical/dev/inode验证，但没有在上述 LocalFiles caller链调用；不把其他实现当这里的保证。
- 已发lead；lead已委派 r209-root-refuter。**本代理收口时仍pending，不抢先写入产品修复。**
- 如确认，最小方向才是原root身份pin/重解析拒绝及I/O前后重验，保留撤销-before-replay；Windows dev/inode语义须按现有惯例设计，不机械套POSIX。
- **未评：** full-access native grant/runtime、Host/Extension全上传下载/1GiB、OS实证、其他TOCTOU；未找到特定测试不等于整个需求 absent。

## 3. REQ-019 — 付费视频取消/未知费用

> 生成式视频：经内部服务提交、查询、取消或对账异步作业，保存真实媒体、费用和失败原因。
> — [SRS:141](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L141>)

身份：existing_requirement / mandatory=true / confirmed_scope=true；原组01、公司能力负责人＋媒体QA，原remaining/close见 [206:515–531](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L515-L531>)。

**slice判断：读过的取消/成本路径未确认新矛盾；完整REQ、财务结算和真实服务仍未评。**

- [route:22–38](<D:/dev/copypaste/企业agent/workmate/backend/src/video-job-routes.ts#L22-L38>) requireUser → [cancel:147–162](<D:/dev/copypaste/企业agent/workmate/backend/src/video-jobs.ts#L147-L162>) projectAccess(write)、private owner、job锁、request replay/CAS，只置 cancel_requested 不把付费改零。
- [uncertain:197–265](<D:/dev/copypaste/企业agent/workmate/backend/src/video-jobs.ts#L197-L265>) 只有无dispatched_at才本地证明0；已dispatch保留unknown。resource-only reconciliation允许撤权后查原费用，不能读取prompt/reference或再发generation。
- [advance:331–401](<D:/dev/copypaste/企业agent/workmate/backend/src/video-jobs.ts#L331-L401>) 耐久45s lease；unknown只原operation lookup/retrieve；cancel待provider_id且未known/terminal才请求，保留cancel发送/观察；取消/超预算完成禁止产物发布，lease释放不是付费释放。
- [observe:164–194](<D:/dev/copypaste/企业agent/workmate/backend/src/video-jobs.ts#L164-L194>) 身份、event/hash、sequence/status/usage一致校验与真实usage保存。[gateway](<D:/dev/copypaste/企业agent/workmate/backend/src/video-job-gateway.ts#L12-L48>) 只内部网关；[内部dispatch:514–565](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L514-L565>) authorize及dispatch门禁确有调用。
- [SQL097:124–139](<D:/dev/copypaste/企业agent/workmate/backend/migrations/097-generated-video-jobs.sql#L124-L139>) 固定operation/terminal/known usage；[165–205](<D:/dev/copypaste/企业agent/workmate/backend/migrations/097-generated-video-jobs.sql#L165-L205>) unknown保留quoted hold，receipt单列uncertain/null，不当0。
- **测试存在且read断言，未运行：** [video tests:121–176](<D:/dev/copypaste/企业agent/workmate/backend/tests/generated-video-jobs.test.ts#L121-L176>) 丢提交响应仅1个POST、原operation lookup；未知usage保留hold/null；dispatch前取消不发服务、dispatch后completion race保留400000费用且无asset。
- searched：backend/src *video*.ts cancel/reconcil、backend/migrations *video*.sql ai_video_jobs/observations/settle，定位route/processor/097后read。
- **未评：** 完整SQL admission、中央网关全URL/model/network约束、最终ledger/reservation释放/财务补偿、真实公司视频、真实媒体质量和取消SLA。已有测试不代表本轮运行或B01关闭。

## 4. REQ-048 — 后台角色/数据范围与异步导出

> 管理运营：提供独立 Admin Dashboard，完整管理用户、消耗、费用、VIP 与用户端内容；按角色和数据范围执行管理，授权内可直接操作，支持人员受限访问，所有敏感行为可追溯。
> — [SRS:170](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L170>)

身份：existing_requirement / mandatory=true / confirmed_scope=true；原组21、32，Admin运营＋QA/SRE＋支持运营。原remaining/close见 [206:1113–1129](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.md#L1113-L1129>)。选其未核的**异步导出权限**，不把208已partial的REQ094再冒充新条目。

**slice判断：读过的导出准入/worker/下载撤权路径未确认新矛盾；全Admin不作 implemented。**

- [route:345–368](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L345-L368>) requireAdmin → [authorize:73–100](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L73-L100>) access锁、live敏感会话/MFA、jobs动作与scope、export与源read权限。
- [auth:68–141](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L68-L141>) 独立admin cookie/audience/auth-version与CSRF；[permit:259–315](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L259-L315>) 当前bindings、scope匹配、显式deny优先、默认拒绝，非单一is_admin；[敏感会话:358–379](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-access.ts#L358-L379>) 活会话重新校验。
- [ReadScope:45–128](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L45-L128>) list/field生成当前allow/deny SQL；[snapshot:22–151](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L22-L151>) users/usage/billing/audit投影逐源检查，users contact在写snapshot前按字段裁剪，project deny不因省略filter失效。
- [fresh:272–311](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L272-L311>) owner load及原principal/session/authVersion/accessHash/policy/expiry重验；[worker:884–965](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L884-L965>) 每item先fresh，失权needs_authorization，重取原target fingerprint后才effect/audit。
- [download:708–779](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L708-L779>) 当前授权、owner、exports.download、原IDs及fingerprint全部再验，变化拒绝导出。
- **测试存在且read断言，未运行：** [admin jobs:539–569](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-data-jobs.test.ts#L539-L569>) 绑定deny后worker暂停、旧snapshot不能重新授权、用户version不动；[649–674](<D:/dev/copypaste/企业agent/workmate/backend/tests/admin-data-jobs.test.ts#L649-L674>) 他人下载404、显式download deny403、global read不能绕project export deny。
- searched：backend/src admin*.ts authorize/registerAction/dataScope定位 job/fresh；对应tests中deny/revoke/expiry/MFA/scope定位以上断言；未把仅grep其他测试名当读完整body。
- **未评：** 全资源/全字段/支持grant、VIP/费用mutation；全部作业create/commit、migrations、account callee、审计不可改约束、生产负载/SLA。测试仅有源码存在性，不是执行证明。

## 覆盖账与未评项（不稀释）

- 本轮只4条局部slice；其余 **85 mandatory本轮not_assessed**，其精确ID数组在 [机器记录coverage](<D:/dev/copypaste/企业agent/analysis/development-209/inventory.json>)，均不是 implemented。
- 208已有13条局部source + 本轮4条 = **17个局部source切片**；另REQ034仅spec，剩余71条mandatory仍source-not_assessed。17不等于17条完整通过；89条整体需求仍未完成收敛。
- 全32原组均 **not_assessed_as_whole_group/full open**；原owner/remaining/close原样继承，不以本轮几个函数的阅读抹去客户/外部/专业/生产矩阵。
- 直接引用本地本轮读取文件，不声称固定commit快照；并行代理可能另改其拥有路径。若最终lead追加反证，只更新候选证据/状态，不应倒推本代理执行过测试。
- 仅窄analysis目录与workmate/<branch>源码/迁移/测试路径glob/grep；没有全根glob。曾错误使用singular test路径和格式不合法grep/超大read，已纠正，失败调用**不当absence证据**。
