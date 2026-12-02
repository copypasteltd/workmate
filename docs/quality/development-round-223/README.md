# 223 · 启动恢复后原任务的精确修正

Backend **0.5.24**、Desktop **0.7.25**，schema **170**。只扩展普通 root 原任务：一次已证实的 startup1→2 恢复后，原首 turn 产生明确 failed/not_performed/nonpartial 的调用，客户可以明确请求一次同原任务的 exact repair。

## 变更与边界

- SQL170新增不可变 source_startup_attempt 和来源摘要，核对同task的 ready recovery、精确JSON boolean safe及零准入证明。后续 repair把fence B换成C时，仍用冻结source B核对原recovery，不拿当前C冒原来源。
- backend scope、checkpoint和数据库触发器共同校验；普通startup1的连续任务支持不变，startup2只允许普通root。cp_app付费重验只取得绑定当前tenant/actor/privateowner的boolean，不能调用私有digest或广域scope函数。
- Desktop journal持久绑定来源次数，第二次必须有ready恢复；第一次可信检查点冻结64位来源摘要，后续回执必须相同。候选和native resumed checkpoint均要求原task/session/thread/turn/call/grant准确一致。
- 原task attempt仍1，原hold、预算、累计费用、contract、credential expiry和绝对deadline不变；用户显式修正只得一次permit及一次turn。unknown/partial/pending、特殊团队或流程父链、过期/撤权及已消费请求继续拒绝。没有第三次startup、额外预算或自动重放。

[完整原字节证据](<evidence/manifest.json>) · [验证汇总](<evidence/summary.json>) · [原生精确回执](<evidence/native/final-native-evidence.json>) · [剩余范围](<remaining-work.json>) · [开发说明](<../../development/223-recovered-first-turn-repair.md>)

## 整批验证

**153个不同测试标题通过**，0skip/cancel/todo：Desktop完整8文件 **113／113**，原生PostgreSQL／注册HTTP完整5文件 **40／40**，包含旧startup／ordinary repair／sequential全部断言及原schema兼容性测试。64个hash位置反例仅计1case，不增加测试数量；首轮失败和重复复验也不累加为新测试。

Backend／Desktop完整类型通过；六端类型及源码构建 **20／20步骤通过**，非生产部署或安装包资格。

[客户端原结果](<evidence/checks/desktop-v2/result.json>) · [客户端原日志](<evidence/checks/desktop-v2/stdout.log>) · [40项精确清单](<evidence/scope/expected-native-cases.json>) · [六端构建原回执](<evidence/build/receipt.json>)。

付费回归仅连接本机明确合成SSE provider：先30micros，修正后累计60，一条原账charge；实际SQL和HTTP验证原task、唯一hold、deadline、contract和费用不重置。禁止把合成runtime身份当公司锁定二进制认证；本批没有启动Codex或真实上游付款／模型。

正常pg_ctl停机、五份夹具实际回收；fsync/full_page_writes/synchronous_commit均on。1119份后端源码before/after哈希一致，三个精确原进程gone，后续action:none；未对PID复用对象操作。[停机回读](<evidence/native/final-native-settled.json>)。

## 失败保留与原断言

首轮SQL170成功，但API requiredSchemaVersion遗漏169→170，38项均被原兼容门在before-hook拒绝，未到业务断言。修正只前移发布所支持版本，保留缺行、部分和未来版本全部拒绝规则，并将原schema兼容性2case加入复验。首轮数据库正常停止、四份夹具回收，source_changes为空。

[首轮原结果](<evidence/failed-native-v1/result.json>) · [失败因果记录](<evidence/scope/first-native-failure.json>)。尝试提前停止失败suite的分析脚本自身有语法错误，未开始任何进程终止；原批次自行完成正常回收，不能把该诊断失败隐藏成成功操作。

三处旧客户端合成fixture仅补当前服务器的来源metadata/startup attempt；全部原case标题、assert文本经白名单逆向恢复原字节，没有放宽parser或删除原断言。[208保全](<evidence/scope/client-fixture-preservation.json>) · [211／209保全](<evidence/scope/additional-fixture-preservation.json>)。

SQL001–169与已验证220字节完全一致，只有SQL170向前新增；runner在同一transaction写version+source SHA，无需migration自身重复INSERT。[169历史迁移](<evidence/scope/historical-migrations.json>)。

## 可见界面与原验收

本轮没有renderer变更，没有新视觉／读屏／全OS验收。组件已有实际截图保留历史身份；不能把协议内存runtime或pre-spawn状态测试当本机Codex实机证明。

原102项／32组／89mandatory、061–072未定建议、059optional、REQ095原十二条件有界accepted全部保留。本轮只关闭“普通原任务startup恢复2之后首turn的exact修正”代码切片；特殊父链、固定公司Codex SHA不匹配、真实客户／专业签收、全部OS／安装／生产／NFR／灾备、三笔历史供应商unknown继续开放，原owner／remaining／closecriteria不改。89条已有bounded源切片不是89条完整验收通过。

This batch verifies scoped SQL/HTTP and Desktop protocol behavior, not pinned-Codex E2E, full product acceptance, customer professional signoff, production deployment or installer qualification.
