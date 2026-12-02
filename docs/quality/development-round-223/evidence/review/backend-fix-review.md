# Backend fix review — development 223

**结论：有界静态审查完成，存在明确 unknown；不是 runtime PASS，也不是安全总通过。确认候选 0。**

- 严格仅 7 个实际源码文件；达到上限后停止扩读。7 分钟内结束；无测试、types/build、app、DB、shell/process、浏览器、网络或虚拟化操作；无产品/测试代码修改。
- 仅写本报告和 [JSON 报告](<analysis/development-223/backend-fix-review.json>)。读取的 [实现合同](<analysis/development-223/implementation-contract.json#L8-L37>) 是控制材料，不计源码上限。
- 加载 security-review / audit-context-building / fp-check；因委派深度、只读与上限限制，不派生子审查、不执行 PoC；不足证据保留 unknown。

## 范围与上下文

目标只有 ordinary root task attempt1、真实 ready recovery 的 safe **JSON boolean true** 与零 admissions 支持的一次 startup1→2，仍在原 task、原完成首轮、原失败边界内做一次 exact repair；原 startup1 sequential 不变。客户端主进程提交结构化 checkpoint，不把模型正文当授权。

七个实际源码文件：
1. [SQL170](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql>)，1–119。
2. [TS scope](<workmate/backend/src/desktop-repair-scope.ts>)，1–108；主要证据 14–69。
3. [TS continuation](<workmate/backend/src/desktop-repair-continuation.ts>)，1–196。
4. [SQL169](<workmate/backend/migrations/169-desktop-repair-sequential-scope.sql>)，1–76。
5. [SQL133](<workmate/backend/migrations/133-desktop-startup-recovery.sql>)，请求 1–157；工具展示省略了部分 99–144，省略区域不作为结论依据。
6. [SQL168](<workmate/backend/migrations/168-desktop-repair-continuation.sql>)，1–181。
7. [真实 caller](<workmate/backend/src/desktop-executions.ts#L380-L514>)，仅 380–514 的 inference admission/revalidation 相关片段；不是整文件/全部注册链覆盖。

## 精确候选验证与反证

### C1 — BEFORE INSERT 自拒：当前代码反证成立（仅静态）

- [checkpoint:121–125](<workmate/backend/src/desktop-repair-continuation.ts#L121-L125>) 先把 execution 变为 repair_suspending/suspending，再 INSERT record。
- [helper:55–68](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L55-L68>) 在 record 尚不存在时，明确允许 repair_state 为 none **或 suspending**。因此不会因触发器看不到 NEW row 而自己拒绝这一步。
- [旧 INSERT guard](<workmate/backend/migrations/168-desktop-repair-continuation.sql#L48-L59>) 正要求 execution suspending；[169 scope 注入](<workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L61-L67>) 和 [170 派生替换](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L98-L108>) 保留身份/hold/deadline约束，并额外校验 NEW source/hash。
- **反证限制**：没有运行 INSERT/触发器，也未读取完整基础 task schema，故非 SQL runtime PASS。

### C2 — recovery B 被 rotated C 自拒：当前代码反证成立（仅静态）

- [170:26–30](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L26-L30>) 校验 recovery.target 与传入 source；[170:66](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L66>) 有 record 时传入 record.source B，不是 current C。
- [170:72–75](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L72-L75>) 等待阶段要求 current=B，preparing 允许 B 或 C，turn_admitted 要求 current=record.target C。
- [continuation:164–175](<workmate/backend/src/desktop-repair-continuation.ts#L164-L175>) 先持久化 preparing+target，再调用 capacity；[旧 capacity:128](<workmate/backend/migrations/168-desktop-repair-continuation.sql#L128>) 原地旋转 task fence，没有新 task attempt。

### C3 — all-path helper 缺 cp_app EXEC：当前 SQL 已有相应授权，角色映射未独立验证

- [scope:57–61](<workmate/backend/src/desktop-repair-scope.ts#L57-L61>) 每次 scope 检查调用 helper，且要求 SQL 结果严格 === true。
- [caller:417](<workmate/backend/src/desktop-executions.ts#L417>) 进行 authorize；[caller:452–465](<workmate/backend/src/desktop-executions.ts#L452-L465>) 明示 admission 和 permit revalidation 使用 control:false。
- [170:59–61](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L59-L61>) 对非 cp_control 会话要求当前 tenant/actor/private-owner/active；[170:77–79](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L77-L79>) 仅对 scoped boolean 授予 cp_app EXEC。私有 [digest 权限](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L44-L46>) 与 [broad scope 权限](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L111-L113>) 仍仅 cp_control。
- **unknown**：数据库交易实现不在已读 7 文件内，control:false 是否实际映射 cp_app 未独立查证；authorize 调 scope 与完整注册链也未获得本次完整源码证据，不能据父代理消息冒称完整覆盖。

### C4 — closed/no-target 阻塞收尾：helper 已处理该 case，完整 finish/cancel 仍 unknown

- [170:75](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L75>) closed 使用 coalesce(target,source)，从未进入 preparing 的 record 无 target 时可接受 current=B。
- [旧 record guard:61–81](<workmate/backend/migrations/168-desktop-repair-continuation.sql#L61-L81>) closing 不要求仍存 live owner/hold；[169:65–67](<workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L65-L67>) 同样豁免 NEW.state=closed 的 scope gate。
- [旧 cancel boundary:148–176](<workmate/backend/migrations/168-desktop-repair-continuation.sql#L148-L176>) 关闭 waiting record 并清空 credential；[TS close:80–82](<workmate/backend/src/desktop-repair-continuation.ts#L80-L82>) 也是先关 record 再 execution。
- **unknown**：实际 finish/cancel caller 是否再次 authorize、内容失活后顺序及跨请求行为没有完整追踪；只确认本 helper 的 closed/null-target 分支，不声称端到端收尾通过。

## 边界、安全与稳定性

- **真实 proof**：[170:17–34](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L17-L34>) 要求 ready/finished、task/tenant/actor/fence 一致，safe/turn_admitted 使用 JSONB 类型精确比较，worker_attempt 与六个 admissions counts 也比较 JSON 数值。缺键、null、字符串 true/0 不会冒充。与 [133:61–72](<workmate/backend/migrations/133-desktop-startup-recovery.sql#L61-L72>) COUNT 与 proof 生成字段吻合。此处不是重算整个原任务累计 admissions（恢复后合法的首轮已有 admissions，不能一概强制当前计数为零）。
- **三层 fail-closed**：HTTP failure [schema:19–30](<workmate/backend/src/desktop-repair-continuation.ts#L19-L30>) 强制 failed/not_performed/repairable=true/partial=false；TS [scope:58–61](<workmate/backend/src/desktop-repair-scope.ts#L58-L61>) 严格数字 attempt 与 SQL boolean true；SQL [170:17–34](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L17-L34>) 缺 proof fail-closed。但 SQL 还有 inherited 字段使用 <>、RETURN fence equality 与派生 NOT helper；没有基础 schema 的 NOT NULL 证据，不能将所有 SQL 三值逻辑都关闭为安全。
- **digest**：[170:35–42](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L35-L42>) 以 DB JSONB + epoch + UTF8/SHA256 计算，不经过 JS Number 重建；[capture:115–125](<workmate/backend/src/desktop-repair-continuation.ts#L115-L125>) 冻结 DB 返回值。epoch 避免连接时区文本差异。数值使用 JSONB 数值比较，不接收字符串；同一存储 proof 读回可重复序列化，但跨会话/版本、proof 数值表示及完整 immutable guard 未运行验证，不能报告 hash runtime 稳定。
- **派生及原功能**：[170:85–109](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L85-L109>) 所有替换锚点检查唯一计数（scope caller 两处），从当前已安装169定义生成新函数，保留旧名定义；[169 ancestry:11–41](<workmate/backend/migrations/169-desktop-repair-sequential-scope.sql#L11-L41>) 的 startup1 祖先、identity、settled hold 条件仍保留，startup2 被 [170:65](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L65>) 限 root。没有 git 历史字节比对，也没有安装定义 catalog 验证。
- **预算/RLS/权限**：[168:33–41](<workmate/backend/migrations/168-desktop-repair-continuation.sql#L33-L41>) 的 FORCE RLS 与 app SELECT-only 未被新 migration 改写；[168:105–133](<workmate/backend/migrations/168-desktop-repair-continuation.sql#L105-L133>) 原容量/hold函数不变。新 SQL 未提供新预算/hold/deadline/业务权限；新增 boolean EXEC 是刻意且有主体过滤的兼容入口，不等于全权限保持完全字面不变。

## 明确保留的 unknown / 后续交接

1. DB 角色实映射、全部 authorize/route registration、finish/cancel 收尾与 SQL 布尔 nullability，因 source cap 不再读取。
2. native SQL/HTTP 的 startup2 INSERT、B→C continuation、cp_app admission/revalidation、closed/no-target cancellation、跨时区 digest 与 startup1 sequential regression 全部未执行。
3. [170 结尾:110–119](<workmate/backend/migrations/170-desktop-recovered-first-turn-repair.sql#L110-L119>) 未见显式 INSERT schema_migrations(version) VALUES(170)，与可见 [168:181](<workmate/backend/migrations/168-desktop-repair-continuation.sql#L181>) / [133:157](<workmate/backend/migrations/133-desktop-startup-recovery.sql#L157>) 不同。**只列部署候选 unknown**：runner 未读，不能确认无人记账或判定必然失败。
4. 审查期间作者可并行修改；本结论只对应实际读到的文本，不保证之后冻结批次同字节。

**交付状态：0 confirmed security vulnerabilities；0 完成全部安全六门验证的 false-positive verdict。上述静态反证单独列示，不把 unknown 记作 pass。由 lead 冻结整批后，在其独立授权下进行 runtime/完整 caller/schema 验证；本审查达到 cap 即结束，不继续全仓。**
