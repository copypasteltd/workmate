# Skill event independent refutation — FINAL

结论：**partial_unknown / inconclusive**。已证实服务端在读取并校验全部绑定包后发出 `skills.loaded`，而此时尚未调用 runtime。可证明条件化的版本不匹配失败顺序会停在本次技能落盘与 typed turn 之前；**先发事件本身不能证明 bug**。同样，本次没有证明原 `loaded` 标签的契约就是“服务读入 package”，因此也不能宣布该候选已被最终反驳。确认 TP=0、确认 FP=0、待决=1；全部 qualification 保持 open。

本报告只做独立静态反证，适用 fp-check、spec-to-code-compliance、security-review。用户的 6 实际源/规范文件和 8 分钟限制优先于技能默认的完整自动代理、PoC、测试流程。本代理已在独立上下文核查一个需求；未嵌套委派。没有运行测试、数据库、应用、进程、网络、浏览器或虚拟化，没有修改产品或 QA。

## Code / spec / evidence 与 caller / consumer

| 证据 | 已证明 | 不能据此证明 |
|---|---|---|
| [catalog.ts:741](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L741>)、[catalog.ts:621](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L621>) | 每个绑定按精确 key/version 找包，verifySkill 检查允许路径、真实路径包含、读取 UTF-8、SHA-256，再返回 content。 | 当前资源授权、原生内核安装/解析/执行成功。 |
| [worker.ts:683](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L683>)、[worker.ts:645](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L645>) | boundSkills 成功后才 emit packages；emit 仍做 running/fence、内容源和专属电脑检查；其后还有上下文和依赖检查。 | 每个事件都等同 native kernel loaded；数据库真实运行已观察。 |
| [runtime.ts:187](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L187>)、[runtime.ts:255](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L255>)、[runtime.ts:675](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L675>) | 版本检查先于本次 Skill 写入及 typed skill turn/start。 | 现有磁盘没有历史 Skill；原生逐包 ack；实际执行已成功。 |
| [01-srs.md:197](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L197>) | REQ-075 要求 Codex 发现并在相应步骤加载绑定 Skill、固定版本摘要、记录实际加载/工具调用。 | 该行没有定义 skills.loaded 字面事件或每次事件的精确阶段契约。 |
| [task-tool-state.ts:3](<D:/dev/copypaste/企业agent/workmate/web/src/task-tool-state.ts#L3>)、[task-tool-state.ts:12](<D:/dev/copypaste/企业agent/workmate/web/src/task-tool-state.ts#L12>) | 本次检查的 Web helper 只识别工具结果事件；skills.loaded 的 label 返回 null，也不进入工具结果状态机。 | 完整 UI/transport 调用链、繁中/英文最终展示或所有消费者无误。 |
| [local-codex.ts:301](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L301>)、[local-codex.ts:392](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L392>)、[local-codex.ts:493](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L493>)、[local-codex.ts:977](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L977>) | Desktop 独立先鉴权/验 profile，再写 Skill；thread 校验后发 local.runtime.ready，每个 turn 前再鉴权和 hash，typed turn/start 在后。该文件不发 skills.loaded。 | 云端事件可套用于 Desktop；ready 等同 typed turn 或逐 Skill ack；Desktop hook consumers 已完整审查。 |

Cloud caller 明确仅接 execution_location=cloud 的 queued task（[worker.ts:478](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L478>)）；不能把云 worker 顺序推广为双核共同缺陷。源/规范文件完整读取范围仅上表 6 个文件。定位 grep 曾返回其他路径，但没有打开或对其做完整语义资格判定；没有继续找全客户端 consumer。

## 完整的条件化失败调用顺序

S1 是静态源代码可行序列，**不是执行 PoC，也不是当前机器存在错误版本的断言**。前提为新的云任务、原始 owner/项目/角色/方案/依赖/能力检查通过、capacity claim 成功；绑定包路径、内容与 hash 合法；emit 的 live/fence/source 检查及事务成功；之后 context、pending outcome 读入、tools 构建成功；selection/requestAuthority 合法，signal 未取消，deadline 未到。

1. Worker.run 完成初始授权/上下文检查、claimCapacity、调用 task.started（[worker.ts:457](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L457>)、[worker.ts:497](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L497>)、[worker.ts:556](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L556>)）。
2. catalog.forTask → boundSkills → 每包 verifySkill → 返回 exact version/content/hash（[catalog.ts:671](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L671>)、[catalog.ts:741](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L741>)）。
3. emit(skills.loaded) → db.tx 回调 → running/fencing/source/dedicated 检查 → 调用 event(tx,…,packages)（[worker.ts:645](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L645>)、[worker.ts:685](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L685>)）。event 和 db.tx 实现未在本次读取，因此“已提交持久化”的运行事实是边界假设，没有数据库实证。
4. post-event db.tx → projectAccess → assertInputDependencies → taskCapabilities → resolveWorkContext → source/dedicated → inputDependencyContext，随后读 pending outcomes、构建 tools，调用 runtime.start（[worker.ts:692](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L692>)、[worker.ts:731](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L731>)）。
5. start → startAttempt → selection/authority/signal/deadline 校验 → await version → execFile(CODEX_BIN,[--version]) 得到正常返回但归一化后不等于锁定版本 → 抛 Problem(CODEX_VERSION_MISMATCH)（[runtime.ts:94](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L94>)、[runtime.ts:108](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L108>)、[runtime.ts:183](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L183>)）。这是源中调用说明，本次未运行进程。
6. start 只重试 RecoverableStartupFailure，该 Problem 原样抛回 Worker；Worker catch 的 f=null，stopHeartbeat 后调用 finish(failed,empty,0,0,false,RUNTIME_UNAVAILABLE)（[runtime.ts:114](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L114>)、[worker.ts:781](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L781>)）。**不能写成任务持久化失败码就是 CODEX_VERSION_MISMATCH。**
7. 在任务仍 running/active、没有取消或撤销覆盖，且后续 DB/helpers/结算成功的条件下，finish 更新任务并调用 task.finished(status=failed,error_code=RUNTIME_UNAVAILABLE)（[worker.ts:803](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L803>)、[worker.ts:1063](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L1063>)、[worker.ts:1075](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L1075>)）。finish 的 context 复核失败会覆盖为 cancelled/CONTEXT_REVOKED（[worker.ts:852](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L852>)、[worker.ts:878](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L878>)），因此该尾部不能无条件写死。

本次 attempt 未到 runtime mkdir、writeFile 和 typed turn/start；既有 workspace 仍可能保留历史文件。该序列没有证明攻击者控制，也没有证明消费者把包读取误读成 native load，更没有证明越权、RCE 或披露。

依赖撤销候选只到 **unknown**：assertInputDependencies 在事件之后被 await，heartbeat 与 finish 也有重新检查；但依赖 helper、合法撤销 mutation 与实际事务交错不在六文件范围。不得把“可在此抛错”写成已证明的完整合法撤销序列或全局 trust 失败。版本不匹配序列更完整，依赖撤销仍留待后续。

## 双核与契约判定

服务读取并校验完成、为本次运行物化、typed skill input 提交、原生逐 Skill 确认、业务工具成功是不同事实层。云 runtime 有 typed skill descriptor（[runtime.ts:266](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L266>)）及与 turn/start 输入绑定（[runtime.ts:679](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L679>)）；runtime.turn 只在拿到 turn id 后发出（[runtime.ts:682](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L682>)）。这些都不能回填为更早事件发生时已有 native ack。

Desktop 的 version/hash/profile 验证在写 Skill 前（[local-codex.ts:253](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L253>)），local.runtime.ready 在 thread 校验保存后（[local-codex.ts:493](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L493>)）；ready 仍先于每 turn typed input（[local-codex.ts:985](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L985>)、[local-codex.ts:998](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L998>)）。本次只核对相邻内核边界，没有证据把 Desktop hooks 与云端 skills.loaded 连成同一个消费者或加载承诺。

最强反证解释是：事件可只记录服务端 package 的读取/校验阶段，随后 setup 或撤销失败不会否定该阶段曾完成。该解释与实现相容，但**本次无法证明它就是原 loaded label contract**。SRS 的实际加载要求也不能自动证明每个早期进度事件都必须是内核加载回执。因此 spec compliance=undecidable，候选不报 confirmed contradiction，也不报已消除风险。

若父任务收口为 phase 元数据精确化，应只说明已经由代码支持的 server stage；不能据此声明 native per-Skill ack 或完整 REQ-075 已闭环。

## 反证闸门与未决资格

fp-check 深核查闸门：Process=partial；Reachability=有条件静态调用链，攻击者路径未证明；Real impact=未证明；PoC=静态序列且未执行；Math=bounds 不适用；Environment=未观察。13 类误报检查已应用到本候选：初始及后续防护未忽略，cloud conditional flow 明确，版本检查属于保护，来源是服务 catalog 而非已证任意输入，非算术缺陷，未证明撤销 TOCTOU/并发交错，契约未补猜，未把内部存储当全局可信，未凭事件顺序套模式，未把操作性展示疑点升级为安全影响，主授权/版本控制未被证明绕过。

原 label contract、Cloud 实际运行、Desktop 实际运行、native per-Skill ack、双语消费契约、完整依赖撤销序列、角色/Skill/能力发布资格、安全可利用性及完整 REQ-075 均 **open**。只允许结论 partial_unknown，不使用技能默认二元 TP/FP 强行收口。

未运行任何被禁止的活动，也未修改产品/test/QA。两个定位 glob 超时，两个 grep 表达式初次被拒后已修正；未从超时或检索不完整推出缺失。本次没有取得提交/文件 hash，引用是当前轮实际读取的行号证据。

结构化对应报告：[skill-event-refutation.json](<D:/dev/copypaste/企业agent/analysis/development-216/skill-event-refutation.json>)。
