# 211 V2 failure 1：逐令牌生命周期契约复核

## 结论

**L78 应严格为 HTTP 401 / DESKTOP_CREDENTIAL_REQUIRED；L79 保持严格 HTTP 409 / DESKTOP_REPAIR_TURN_NOT_ADMITTED。不能把两行都改成401，不能接受[401,409]。**

这是一处测试预期错误，不是“旧 A 凭证能够授权 B”的安全漏洞。针对“L78 返回401是认证回退漏洞”的怀疑：FALSE POSITIVE（0 TRUE POSITIVE / 1 FALSE POSITIVE）。仅只读源代码与既存日志；未执行测试、DB、API、服务或 provider；未修改 source/tests。此前21/18/3 settled和DB stop confirmed为委托上下文，本报告不重启或重新证明。

## 原始失败与覆盖边界

- [raw stdout:541–557](<qa-host/newr211-batch-v2/resume-newr211-batch-v2-tests.stdout.log#L541-L557>)只证明新用例L78实际401、期望409；该断言抛错，**L79以及L80–86在这次用例运行中未被执行**。后续结论是静态契约判定，不能声称已通过复跑。
- [新测试:75–86](<../../workmate/backend/tests/desktop-repair-second-root-211.test.ts#L75-L86>)在sequentialFixture({aRepair:true})后调用A的两代credential。
- [fixture:138–164](<../../workmate/backend/tests/desktop-repair-second-root-211.fixture.ts#L138-L164>)先对A checkpoint、发放修复token、准入修复turn，再finish A成功并快照，最后start B。此时不是“两个A token都仅因finished而拒绝”的相同状态。

## 完整拒绝链与优先级

1. [inference:1323–1338](<../../workmate/backend/src/desktop-executions.ts#L1323-L1338>)只接受43字符Bearer secret，按hash(secret)查当前desktop_executions.credential_hash；无记录立即401 / DESKTOP_CREDENTIAL_REQUIRED。该路径没有B task id、没有按same-session找新执行、没有回退到B。
2. 有记录才锁task/execution并重验hash；[1360–1364](<../../workmate/backend/src/desktop-executions.ts#L1360-L1364>)依次执行startup authority、repair authority、authorize。不能跳过前面的repair guard而猜最终active-state错误码。
3. [checkpoint:113–116](<../../workmate/backend/src/desktop-repair-continuation.ts#L113-L116>)在关闭调用前，把原token的hash换成未公开fenceSecret的hash；[continuation:161–166](<../../workmate/backend/src/desktop-repair-continuation.ts#L161-L166>)再用全新修复token替换hash。因此原A token不会再命中entry lookup。
4. [finish:1213–1219](<../../workmate/backend/src/desktop-executions.ts#L1213-L1219>)调用closeDesktopRepair；[close:78–80](<../../workmate/backend/src/desktop-repair-continuation.ts#L78-L80>)只关闭repair状态，**不清除credential_hash**；[finish:1277–1279](<../../workmate/backend/src/desktop-executions.ts#L1277-L1279>)只写finished/reconciling与finished_at。因此正常修复finish后最新修复token仍命中A。
5. A startup_state仍turn_admitted，[startup authority:51–55](<../../workmate/backend/src/desktop-startup-recovery.ts#L51-L55>)通过；repair_state已closed，[repair authority:54–56](<../../workmate/backend/src/desktop-repair-continuation.ts#L54-L56>)先抛409 / DESKTOP_REPAIR_TURN_NOT_ADMITTED。不是401，也不是稍后authorize中的DESKTOP_EXECUTION_UNAVAILABLE。

## 逐令牌契约（相同有效权限、未过期且无其他撤权条件）

| token / 阶段 | 严格status | 严格error code / 结果 | 原因 |
|---|---:|---|---|
| A/B自身start token，startup尚preparing | 409 | DESKTOP_TURN_NOT_ADMITTED | hash当前，但startup turn未准入 |
| 自身start token，初始turn admitted、running | 200 | 正常inference | 仅归属自身task |
| A原始token，checkpoint轮换后（waiting / preparing / admitted / finish后） | 401 | DESKTOP_CREDENTIAL_REQUIRED | 原hash已被替换；不是终态检查 |
| A修复新token，continuation已prepared、修复turn未admitted | 409 | DESKTOP_REPAIR_TURN_NOT_ADMITTED | 当前hash，但repair_state=preparing |
| A修复新token，修复turn admitted且A运行中 | 200 | 正常inference | 同A、同hold/deadline，不是B授权 |
| **A原token，211 L78时点** | **401** | **DESKTOP_CREDENTIAL_REQUIRED** | checkpoint时早已撤销 |
| **A修复新token，211 L79时点** | **409** | **DESKTOP_REPAIR_TURN_NOT_ADMITTED** | finish保留hash但repair closed |
| B新token，L75 fixture结束尚未turn-admitted | 409 | DESKTOP_TURN_NOT_ADMITTED | B独立startup epoch，A keys不授权B |
| B新token，自身B初始turn准入且其他条件有效 | 200 | 正常inference | 新task自己的预算/hold/epoch |

补充区分：waiting取消分支[1164–1168](<../../workmate/backend/src/desktop-executions.ts#L1164-L1168>)明确清除hash/cipher/expiry，故不能将“该取消分支”语义泛化到正常finish。未发生修复的正常finish若保留当前hash，且repair_state=none，则会到active授权拒绝409 / DESKTOP_EXECUTION_UNAVAILABLE；这也不是本案L79的closed-repair路径。43字符格式不成立或未知secret同样401 / DESKTOP_CREDENTIAL_REQUIRED。

## L80–83证明key不是Bearer credential

在该fixture B正常running、startup_state=preparing、repair_state=none且无repair row的前提下，建议逐项严格契约（不是本轮动态观察）：

| 行 | 操作 | status / code | 第一项确定拒绝条件 |
|---|---|---|---|
| 80 | 用A checkpoint body/key请求B repair-checkpoint | 409 / DESKTOP_REPAIR_PROOF_INVALID | B startup未turn_admitted，且A epoch/contract不属于B；repair模块110–112 |
| 81 | 用A continuation body/key请求B repair-continuation | 409 / DESKTOP_REPAIR_BINDING_CHANGED | B不存在该repair row；repair模块150–152 |
| 82 | 用A startup binding/key请求B turn-admission | 409 / DESKTOP_STARTUP_EPOCH_CHANGED | B自身contract/epoch不等于A；startup-recovery169–171 |
| 83 | 用A repair turn/key请求B repair-turn-admission | 409 / DESKTOP_REPAIR_BINDING_CHANGED | B无A checkpoint row；repair模块176–178 |

request idempotency keys、startup fencing token、repair continuation key/turn key与scoped inference secret属于不同命名空间。共享device/session/family不构成跨task授权；inference没有把A secret路由到B的路径。

## 旧208契约交叉验证与反证复核

[208:113–140](<../../workmate/backend/tests/desktop-repair-continuation-208.test.ts#L113-L140>)已明确：旧原token在waiting时401；新修复token未准入409（L128）、准入后200（L135）、finish后repair closed（L137）。这支持“轮换撤销”和“当前token状态拒绝”必须分开，而不是统一宽松接受。

反证核验：①不是因token看起来危险判漏洞；已追踪exact hash lookup。②不假设攻击者能修改存储hash。③无B解析回退或新的授权来源。④有hash也会在provider gateway创建之前受startup/repair控制。⑤不把正常finish误称清hash。⑥不以复杂性否定漏洞，已逐分支读close/finish/guard。⑦不从L78失败推断L79动态状态。FP gate：可达拒绝路径明确；攻击成功路径及真实越权/花费影响不能成立；PoC为“旧token=>hash miss=>401”与“当前修复token=>closed=>409”两条静态反证；无运行测试来补证。

## 后续允许实施时的精确建议（本轮未实施）

- L78仅将错误预期409纠正为401，且检查error code严格DESKTOP_CREDENTIAL_REQUIRED。
- L79必须继续409，并严格检查DESKTOP_REPAIR_TURN_NOT_ADMITTED；不能一并改成401。
- 保留L80–83全部409（可再加上述精确code）；保留L84 provider calls===before、B repairRow undefined、L85 B startup_turn_key===null、L86 A完整快照不变。
- 不以恢复旧hash、为401造历史映射、放宽状态码集合或改变providerCalls/taskA/taskB不变断言来追绿。可在授权的未来测试中额外采集B完整before/after快照，但不能替代已有断言。

## 交付权限与限制

本轮仅新增本报告及对应JSON。未改source/tests，未调用DB/API/运行服务/测试，未动已停止进程。401与L79精确409结论来自源代码先后顺序，L79及剩余断言本轮未动态验证。
