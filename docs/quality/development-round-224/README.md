# 224 · 原流程子任务的显式精确修正

Backend **0.5.25**、Desktop **0.7.26**，schema **171**。限定代码修复已经过完整回归；原完整产品、客户、专业及生产验收仍开放。

## 变更

普通本机流程 Codex 子步骤 startup1/taskattempt1 的原首轮发生确认未执行、可修正、非 partial 的精确调用失败时，先关闭首轮本机资源，再通过已有输入卡等待客户填写一次明确修正文。修正继续同 child/task/thread/session/grant，沿用原预算、独立 hold、credential expiry、contract 和绝对 deadline，不新建收费子任务。

父流程的 run id、版本、revision、cursor、active_task、results、角色及输入来源冻结。SQL171 从已安装170守卫以计数锚点派生新守卫，七字段 workflow_source 在checkpoint捕获并持久；后续重新计算当前source并与原快照比对。advance在合法 repair 状态只返回 wait，不清 child、不推进cursor、不捕获交付或预留新费用。原child成功finish后才走既有输出核对及advance。

父任务原 workflow_run 仍在等待子步骤：完整ref及task/session/thread/turn/call/grant精确绑定，保持pending，绝不由子任务清除、标成功或当作子失败修正。普通global nativeOutcomeGate没有放宽，仍看到这条pending。其他unknown/pending/partial义务、coverage或storage fault继续阻止修正。

一次permit、launch、turn均在effect前持久消费。响应丢失、停止、撤权及重启只能核对原回执，不能自动重发；重启后父pending转unknown仍可重复读取对账。团队、GEO、方案、交接、计划、交付修订、嵌套workflow等其余来源继续排除。

[开发说明](<../../development/224-workflow-child-repair.md>) · [原剩余范围](<remaining-work.json>) · [完整原证据](<evidence/manifest.json>) · [验证汇总](<evidence/summary.json>)

## 整批验证

完整Backend／Desktop类型通过；客户端16文件 **233／233**，含真实LocalAgentController公开create/permission/send/answer的完整修正协议、lostACK、staleanswer、parentwithdrawal及重复重启。公司请求和native peer为明确合成的协议fixture，不能冒充真实SQL／HTTP或固定Codex实机证明。

六端类型与源码构建 **20／20步骤通过**；这是源码验证，不是安装包、生产部署或客户专业签收。

原生PostgreSQL／注册HTTP完整10文件 **83／83**，精确标题multiset、0skip/cancel/todo，包含全部原startup／ordinary repair／sequential／workflow／源读取／schema／shared approval断言。付费回归仅连接本机合成SSE provider：child实际费用30→60、原task和两份hold不变；原父调用继续等待，同child成功结算才capture/advance。实际存储输出bytes与hash有核对。

合计 **316个不同测试标题**通过，重复尝试、输入枚举、静态审查、截图及构建步骤不累计为新测试。[客户端原回执](<evidence/checks/desktop-v4/result.json>) · [83项精确清单](<evidence/scope/expected-native-cases.json>) · [原生回执](<evidence/native/final-native-evidence.json>) · [六端构建回执](<evidence/build/receipt.json>)。构建是源码类型／编译，不是安装包、生产或客户专业资格。

数据库正常pg_ctl停机，10份夹具实际回收，三个精确原进程gone、所有后续action:none；fsync/full_page_writes/synchronous_commit全on。1122份后端源码before/after哈希一致，编译产物由原TypeScript完整输出并再次核对，没有编译JS改写。[进程回读](<evidence/native/final-native-settled.json>) · [编译来源绑定](<evidence/scope/compiled-source-binding-v4.json>)。

## 原失败与集中修正

最初慢速源码运行18项通过后因逐文件编译／夹具准备吞吐主动停止，未到达项目不记通过；原回收器回收两份夹具并正常停机。改用原TypeScript编译产物与3个独立数据库worker，保留原CWD、catalog、SQL、断言和业务超时。第二次在59通过／6失败后停止，其九份夹具回收，pg_ctl等待超时；数据库在原fast shutdown请求下完成落盘后正常停机，追加回读不改写原失败。第三次完整72项为71通过／1失败，正常停机回收。全部原日志与结果保留，不能把部分尝试当完整绿灯。[尝试历史](<evidence/scope/verification-history.json>) · [延迟正常停机补证](<evidence/scope/delayed-shutdown-v2-addendum.json>)。

真实来源撤销缺口由负向回归暴露：已admitted的workflow repair若输入被撤销，原finish仍可仅凭completed写succeeded。独立反证确认为限定TP。修正为成功提交前完整authorize，关闭调用后再次使用私有finish-source核对冻结来源，期间撤销或证明缺失时failed/output=null，保留原report hash及实际费用；live source wrapper不接受finalization状态，不增加推理权限。两个新增原生case验证已接受报告幂等重试及两阶段之间撤销，不重放上游、不丢费用。[反证](<evidence/review/failure-refutation.md>) · [修复静态复核及当时未闭合空值意见](<evidence/review/settlement-fix-review.md>)。最终版本另以NULL-safe status与必须非空的冻结source拒绝异常报告；该两文件静态复核记录不是最终运行证明，最终83项才是本次执行回执。

旧workflow测试的18个case和全部原assert经白名单逆向恢复原字节；fixture只补真实鉴权8秒heartbeat，不能直接写lease或延长deadline；刻意expiry前停止并drain目标pump，过期后仍拒绝。[旧断言保全](<evidence/scope/workflow-fixture-preservation.json>)。审批状态码剩余差异修正为：当前拥有者的原Desktop family对自己active private native run只能取得409明确拒绝提示，其他调用者、私有cloud、隔离或不存在记录继续404；没有共享审批效果／重放记录。原private-cloud404和共享审批全套均通过。

## 原范围保持

SQL001–170与已验证223字节完全一致，仅SQL171向前新增。原102项／32组／89mandatory、061–072未定建议、059optional和REQ095原十二条件有界accepted全部保持；89条bounded源码切片不是89条完整验收通过。[原DEV01整行绑定](<evidence/scope/original-authority-binding.json>) · [170历史迁移](<evidence/scope/historical-migrations.json>)。

本轮没有renderer新布局，不声明新的视觉、全OS、安装包、生产或读屏验收。现有输入卡源码支持有界8000字符自填、精确session/requestid提交和停止；控制器回归证明接线，不冒真实客户桌面签收。[现有输入卡证据](<evidence/scope/existing-input-card-evidence.json>)。固定公司Codex SHA不匹配仍failclosed，没有运行不匹配原件或把合成runtime身份称为native E2E。

其他特殊父链、专业／客户／生产／NFR／灾备及历史供应商unknown继续开放。没有调度Docker／WSL／虚拟化，没有更改服务器网络。This is scoped source/SQL/HTTP/protocol verification, not full-objective completion or professional/production/pinned-Codex qualification.
