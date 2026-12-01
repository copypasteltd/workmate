# 210 · 写前意图、协作锁与当前步骤审批 / Scoped source delivery

**Backend0.5.17／Desktop0.7.23／Web0.5.15；schema168。总目标active，goal_complete=false，full_acceptance=false。** 全部102条／32组、89mandatory／12未确认建议／1optional及REQ095原有界接受不变；本批局部修复不等于全部需求完成。

## 1. 实际改动

| ID | 已实现 | 保留的边界 |
|---|---|---|
| ROOT-PROCESS-RESTART | 新write持久保存并读回prepared后才create-only I/O；stage-two结果仍prepared，根复核后才提交succeeded。重启prepared/unknown先于completed拒绝，最终ACK丢失只读精确commit证明，不再写文件。 | 原grant/expiry/root/子路径/NOFOLLOW不放宽；无fsync掉电或恶意回滚保证。 |
| ROOT-LEGACY-SIGNOUT | 注销不清新writeintent；旧无intent成功写receipt转digest/null/unknown墓碑，不伪造历史prepared，不留read/list正文。 | 容量2000／2MB满后故障安全拒绝，不自动删除可能解除原ID围栏的记录。 |
| STORE-STALE-RECLAIM | 普通acquire/reclaim/release同一guard串行，修复两个stale回收者删除新owner锁的竞态；只删除本owner记录，保留未知内容／live／EPERM／ownerless。 | 全部主进程/native-host必须升级；guard崩溃需人工确认恢复，不冒混跑旧进程或任意崩溃全自动。 |
| STORE-DEADLINE | performance.now单调5秒重试准入预算含FS用时，已持guard完成安全收尾；release独立预算。 | 不是函数总时长硬上限、FS中断保证或callback截止。 |
| M210-WORKFLOW-APPROVAL01 | 当前cursor/revision/原冻结version/definition hash强绑定，actor/run/key/body幂等；shared active scope与现行审批权在replay前复核。 | 原已授权审批的陈旧意图不能越后一步；不是未登录任意人越权，也不声称绕过所有下游tool审批。 |
| ACTUAL-UI | Web和Desktop renderer两个实际caller只复制观察到的绑定，pending同步围栏；刷新／会话／项目变化后旧promise不能写新scope。缺绑定明确要求刷新。 | 不在UI重算hash或推断下一step；SSR是synthetic fixture，不冒真实浏览器签收。 |

## 2. 验证与原始证据

- 六端类型与源代码构建20步骤通过；完整Desktop **512／512**、完整Web当前范围 **86／86**、nativePG **23／23**，零fail/skip/cancel。不重复限定通过数 **621＝512＋86＋23**；focused38、store19、UI各10及discovery1均已纳入完整范围，不再次累加。见[精确统计](<evidence/summary.json>)及[原字节manifest](<evidence/manifest.json>)。
- 实际nativePG三完整文件 **23／23**（审批9、原manual snapshot10、fairness4）；1118源哈希全一致，fsync/full_page_writes/synchronous_commit全on，精确数据库stop及三个fixture回收confirmed。
- 真实CurrentUser DPAPI/AES＋最多双原生Node＋生产LocalFiles/atomicFile/exclusive跨实例组19／19通过；不是fakeCodex或虚拟化。
- 默认Desktop入口通过原字节SHA＋可逆4处fixture-hook映射选择新root21014用例，原20914全部case/assert不变且历史文件保留。原manual207v1→v2只新协议GET绑定接线，全部10case及原assert保留，逆映射在证据中。

## 3. 修前失败一律保留

[失败与纠正](<evidence/scope/failures-and-corrections.json>)：TS7宿主API缺失、计数型锁时限超限、WebSSRprops重载、discovery脚本换行语法及首轮PG23/22/1均保留原stdout/stderr/receipt。首PG唯一失败为新test179访问被RLS正确隐藏的隔离行；修为明确GET不含行/ID后完整原23复验，生产source逐hash未改，不降低权限或删case换绿。

独立[写意图审查](<evidence/reviews/intent-review.md>)、[当前143行锁deadline补审](<evidence/reviews/intent-deadline-review.md>)、[审批修前反证](<evidence/reviews/approval-refutation.md>)与[修后限定读回](<evidence/reviews/approval-final-review.md>)区分静态与实际运行，原锁132行快照不挪作新签收。

## 4. 不隐含完整验收

[剩余清单](<remaining-work.json>)保持原需求身份和closecriteria：强主动同用户TOCTOU、掉电/全vault丢失与恶意回滚、混跑旧peer、guard人工恢复、非首次/团队流程本机续接、固定Codex原件与E2E、真实视觉以及全部mandatory收敛和外部专业生产验收仍开放。累计21个local source slices＋1spec-only＋67未深读不是21条完整implemented；本批REQ010/004/032/013仅局部核查。

BrowserSkill支持的foreground恢复实际仍见peer2.0/local1.9主版本不兼容；未创建session／触碰用户tab，daemon已停并collect，没有升级工具或换后端绕限。没有210实际截图、生产部署、安装包发布或服务器网络改动。

English: new writes establish a read-back prepared fence before file effects, with an explicit final receipt commit and no automatic replay of uncertain work. Cooperative lock metadata operations now share a guard; workflow decisions bind the observed approval step in both real clients. Evidence is scoped and preserves failures. This is not global completion, arbitrary crash/power-loss durability, malicious same-user filesystem protection, native/visual qualification or production acceptance.
