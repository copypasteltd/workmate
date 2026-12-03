# 225 · 恢复后流程子任务的原任务精确修正

Backend **0.5.26**、Desktop **0.7.27**、schema **172**。本轮限定组合修正已通过源码、客户端、原生SQL／HTTP验证；原完整产品、固定Codex、专业、客户和生产验收不随本轮自动关闭。

## 代码与合同

普通本机workflow Codex child在一次实际确认的startup1→2恢复后，原首turn完成并留下精确failed/not_performed/repairable/nonpartial调用，可等待客户一次明确修正文，继续同child/session/thread/grant。原taskattempt1、role、两份独立hold、累计费用、contract和绝对deadline固定；不新建替代任务，不扩预算，不补第三次启动或第二个修正turn。

SQL172从已安装core224经三个独一literal anchor派生core225，保留SQL001–171和旧core224。startup1的私有hash payload值完全不变，升级前活动行仍可匹配；startup2额外要求既有ready恢复证明，并仅在私有hash中绑定恢复摘要，外部workflow_source仍为七字段。source_fencing_token固定恢复目标B，修正凭据轮换至C后不改用C取恢复摘要。source223不反调workflow core，不引入调用环；live/finish wrapper分别固定false/true，结算证明不能授予推理或续行权限。

客户端候选从实际主进程startup.recovery.ready读取来源，保存真实sourceStartupAttempt。checkpoint捕获与重启校验原恢复请求key/body、已消费launch2、原turnKey、A→B来源凭据、contract和精确deadline；缺字段、wrongturn/grant、source2缺hash或降级1继续拒绝。repair.recovered只表示重启后的unknown／原回执对账，不能变成startup ready或新的执行许可。

精确父workflow_run保持pending，其完整ref与root task/session/thread/turn/call/grant绑定不可清除、修正或标成功。父run revision/cursor/activechild/results与输入来源保持冻结，原child成功finish后才允许capture/advance。其他pending/unknown/partial、storagefault、来源撤销、权限撤销、父取消及绝对过期仍阻止继续。

[开发说明](<../../development/225-recovered-workflow-repair.md>) · [剩余原范围](<remaining-work.json>) · [证据清单](<evidence/manifest.json>) · [准确验证汇总](<evidence/summary.json>)

## 整批验证身份

完整backend/Desktop类型通过；18份客户端测试 **246／246**，包括继承233项及新增10helper＋3实际公开LocalAgentController/coordinator测试。覆盖实际initialize失败后的恢复请求与ready2、首次turn seal、typed correction/C、exact repairOf、父pending、丢ACK、source/hash/metadata改变与重复重启。synthetic peers和固定合成runtime身份均明确标注，不执行Codex或真实模型。[客户端原回执](<evidence/checks/desktop-v2/result.json>) · [精确客户端标题](<evidence/scope/exact-desktop-cases.json>)。

完整11份原生SQL／HTTP测试 **89／89**，0fail/cancel/skip/todo，标题multiset与原清单一致。包含原startup／repair／sequential／workflow／source／schema／sharedapproval的83项和新增6项：startup2真实HTTP恢复、30→60累计费用、恢复来源B跨修正C、startup1摘要兼容、原A/B凭据拒绝、撤销／绝对过期、immutable／cp_app权限、两阶段结算之间来源撤销后failed/nulloutput并保留原60费用与report hash。付费请求仅访问本机合成SSE provider，不是实际供应商或客户付款。[89项清单](<evidence/scope/expected-native-cases.json>) · [原生执行](<evidence/native/result.json>) · [原生校验和进程回读](<evidence/native/final-native-evidence.json>)。

合计 **335个不同测试标题**，无重复计数。参数枚举、静态报告、失败或重复尝试、截图和构建步骤不计新测试。六端类型／源码构建 **20／20步骤通过**，这是编译验证，不是安装包、生产部署或专业验收。[构建原回执](<evidence/build/receipt.json>)。

最后完整验证使用全新UUID原生Windows PostgreSQL18.4集群、同一可执行文件摘要及原编译产物，C/UTF8和SCRAM。effective fsync/full_page_writes/synchronous_commit全部on，先确认SELECT1，再原串行11文件逐库应用001–172；原case900000ms限时保持。完整原结果记录server/compiler、binary hashes、fresh identity、liveness、原业务source和实际费用。源码before/after **1124份哈希一致**，原TypeScript产出865份JS／声明产物，禁止修改生成代码。[原编译产物绑定](<evidence/scope/compiled-source-binding-v2.json>) · [冻结源](<evidence/scope/frozen-release-sources-v2.json>)。

最终正常pg_ctl停机，11份本次owned fixture实际回收；PID+CreationTime+image+PGDATA+port身份在操作前核对，事后原owner/launcher/runner的回读仅action:none，不因PID复用终止其他进程。[最终清理](<evidence/native/final-native-settled.json>)。这是QA环境清理，不是产品任意断电／混合旧peer的可靠性验收。

## 保留的失败、超时和前提修正

首次native-v1在54项通过／2项失败后遭会话中断，无完整TAP或正常停机回执，不计89项通过。两项失败均保留原断言：撤销场景循环未及时收尾前variant，后续fixture遇到429；修正为每variant完成后走原cancel／finish／recover，容量策略不变。费用case在finish前读取尚未刷新accrued snapshot，修正为第二次实际推理后POSTheartbeat，再保留原60快照、终态费用、来源撤销、幂等、reporthash和空输出断言。独立复核对容量因果保持unknown，对“最终少收费”的推断给出FP；静态报告不是运行通过。[失败复核](<evidence/review/failure-fixture-review.md>) · [原新增fixture断言保全](<evidence/scope/fixture-correction-preservation.json>)。

中断后旧Postgres／runner／worker被确证退出，stale ready stamp仍在；原生恢复耗时超过启动等待窗口，旧wrapper受继承pipe拖延。接管实例只作normal stop；初次回收因PID复用安全拒绝，另一次脚本变量遮蔽在start/delete之前失败。最终使用此前worker-gone记录和新创建时间，不信任复用PID；只回收该次8份owner登记目录与数据库，正常停机。错误和原日志全部保留，无模糊kill。[尝试历史](<evidence/scope/verification-history.json>) · [中断最终收尾](<evidence/interrupted-cleanup-final/result.json>)。

原集群第二次运行在总30分钟时限内85项通过、零断言失败，余4项未完成；监督器正常停机，完整TAP与原reclaimer结果缺失，不报89pass。之后只回收11份已登记目录，历史数据库集群保持停机未删除。[原超时结果](<evidence/failed-native-2/result.json>) · [目录回收](<evidence/failed-native-2/timeout-v2-directory-cleanup.json>)。最终fresh+serial是执行层隔离，不改断言、权限、费用和业务期限，不将不完整85与其他运行拼成成功。

SQL001–171原字节及26份已发布旧套件完全保留；225的新fixture修正可通过白名单逆向恢复初始原字节。[171历史迁移](<evidence/scope/historical-migrations.json>) · [26份旧套件](<evidence/scope/original-suite-preservation.json>)。独立设计与最终复核只按其实际阅读范围、未读callee、source/time cap偏差记录，不当作runtime证明。[后端设计](<evidence/review/backend-design.md>) · [SQL复核](<evidence/review/sql-fix-review.md>) · [客户端设计](<evidence/review/client-design.md>) · [独立客户端绑定复核：0源文件、unknown](<evidence/review/final-client-proof-review.md>) · [集成lead实际源码复核与单独运行回执](<evidence/review/lead-integration-review.md>)。独立复核因路径错误未读源码，不冒认证；lead实际读取7份正确workmate源码，列出B/C、launch2、stage与旧caller的具体producer→validator依据，与独立unknown结论分开。

## 原完整目标保持

原102项／32组／89mandatory、061–072未定建议、059optional与REQ095原十二条件有界accepted保持；所有owner/current.remaining/current.close_criteria和acceptance字段原值保留。89bounded源码切片不是89条完整验收。team/GEO/solution/handoff/schedule/deliveryrevision/nestedworkflow仍未获本轮修正权限；全本机工具、固定公司Codex二进制匹配、真实专业和客户至少12角色、真实IdP、完整OS/install、生产/NFR/SLA/灾备、历史supplier unknown均未自动闭合。[原DEV01绑定](<evidence/scope/original-authority-binding.json>)。

本轮renderer布局不变，没有新截图／GIF或视觉验收；原实际截图保持历史身份，不冒读屏或完整主题／viewport／OS签收。[现有输入卡证据](<evidence/scope/existing-input-card-evidence.json>)。没有运行不匹配的Codex，没有调用真实供应商，没有Docker／WSL／虚拟化，没有修改服务器网络。This is scoped native SQL/HTTP/source and synthetic-peer controller verification, not full-objective completion.
