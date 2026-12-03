# 225 下一批 GEO 来源合同（仅设计，实际采样报告）

采样截止：2026-12-02T23:53:54.477Z。唯一根：`D:/dev/copypaste/企业agent`。本报告及同名 JSON 为本轮唯一写入；产品、test、docs 均未修改。

**结论：建议下一完整包聚焦 GEO 的“来源准入＋跨 SQL/HTTP＋客户端续行撤销＋原调用 outcome 保全”。本轮没有完成源码 source gate，也不能宣称 GEO 现状存在漏洞或已可闭合。成功读取源码为 0/6。** 父代理在纠正产品层级为 `workmate/backend/src`、`workmate/desktop/src` 后明确要求立即停止新增读取；依此交付实际双报告，未以猜测补齐证据。

用户提供的状态作为边界输入：baseline224 已 published；225 SQL172/client 修正源 freeze；225 ordinaryworkflowstartup2 等 runtime pass。本轮未复核、未执行，也未改变这些状态。team/GEO/solution/handoff/schedule/revision/nestedworkflow 原有 open 状态不能由本报告改成 closed；此处只提出下一 GEO 合同。

## 实际执行与证据覆盖

- 已加载 audit-context-building、spec-to-code-compliance。规格权威仅为本轮用户 DEV01 父摘要及 parent governance 要求；没有读取仓库规格。技能的扇出脚本/额外落盘与当前只读、固定输出、子代理深度约束不兼容，未执行。
- working_directory 确认当前根为 `D:\dev\copypaste\企业agent`。
- 按要求先尝试 `*geo*` 定向 glob，但根 glob 报错/超时；错误的根 `backend/src`、`desktop/src` 定向 glob 也报错，没有可用文件清单。
- 根 `backend/src/desktop-repair-scope.ts` read 返回 not found；另两处 read 被大于 2000 行的参数上限拒绝。三者都未返回源码。不能将 not found 理解为产品中不存在实现。
- 有界 OPS glob 返回只读 worker TIMEOUT，effectState=none；没有源码清单、没有文件变更。
- 目标报告 glob 返回空清单，本轮新建指定两个报告。父代理随后提供正确 `workmate` 层级并要求停止。本轮没有再读正确路径。

没有运行 bash、types、tests、build、DB、API、process、browser、network 或虚拟化。没有新增源码扫描、全仓漏洞搜索、子代理或运行期 proof。

## 合同：必须冻结与逐动作复验的边界

以下是**拟议合同，不是已观察到的代码字段**。准入时冻结不可混用的元组：authority（tenant/workspace/account）、governance parent id/version、child task id/revision、subject type/id、channel、plan id/revision、source kind/id/revision/digest。权限冻结 policy version/scope；consent 冻结 id/version/scope/expiry/revocation epoch；hold 冻结状态与版本。预算冻结 parent reservation id/revision、child cap、父级共享剩余额度、单位/币种/会计策略；deadline 为父级绝对 deadline 与更紧子 deadline。状态还需 admission、parent cancel、source withdrawal epoch。

冻结表示后续不可静默切换来源/版本或扩大权利；撤销、hold、cancel、withdrawal 等实时变化必须使旧准入失效。读取旧快照不能覆盖当前权威撤销状态。revision 变化要明确重新准入，不能把既有 pending 调用改绑到新来源。

建议统一判定：**精确 identity/version/binding 一致，permission/consent 仍有效，无 hold/cancel/withdrawal，状态允许动作，deadline 未过且共享 budget reservation 有效，才允许当前动作。** task.parent 非空只证明有引用，不能证明引用对象、授权、source、plan、subject、channel、状态和预算正确。

## source gate／native SQL、HTTP 与 client/controller matrix

所有现状栏均为 unknown，未定位函数和行号；候选路径来自用户/父代理而非成功源码读取。

| 面 | 候选锚点／覆盖 | 本次现状 | 不能只改 task.parent non-null 的 gate |
| --- | --- | --- | --- |
| backend GEO 来源与建 task | `workmate/backend/src/desktop-geo.ts`，未读 | unknown | exact parent/source/subject/channel/plan id+revision；permission、consent、hold、state、共享 budget 与 deadline |
| repair scope／ordinaryworkflow exclusion | `workmate/backend/src/desktop-repair-scope.ts`，未读 | unknown | 不可按“有 parent”把所有 lineage 放行；原 pending/unrelated failure 与 unknown 不能被扩大 repair 清除 |
| native GEO SQL caller | 未定位、未读 | unknown | 原生 SQL 边界必须执行权威同一合同；仅 HTTP/client 做检查不足；准入与预算占用需防竞态 |
| HTTP GEO caller | 未定位、未读 | unknown | 不能信任 client snapshot；subject/channel/plan/source ownership、revision 与撤销必须服务端判定 |
| local GEO prepare/capture | `workmate/desktop/src/local-geo.ts`，未读 | unknown | 等待后、capture 前与结果提交前复验；旧 ticket 不能在 parentcancel/sourcewithdrawal 后继续 |
| local-agent GEO inference branch | 未定位、未读 | unknown | 每个新 turn、provider dispatch 前复验同一冻结元组；未知 outcome 不可当失败重发 |
| client controller resume/restore | 未定位、未读 | unknown | 新 turn、等待、重启、清日志后保留 pending；取消 epoch 需持久；repair 只更新原调用 |

无法给出现有 SQL 表/列、HTTP 路径、函数名、准确最小 diff 或已通过 gate 清单；这些均为未读 unknown，不是 absent 结论。

## possible minimal hooks（待源码 gate 后收敛）

1. **H1 来源准入。** 在权威 GEO task 创建处解析并冻结上述精确元组，使用条件事务或等价防竞态机制把 task 与 parent shared budget reservation 绑定。父/源 revision 已变化即拒绝；不得静默换绑。
2. **H2 双 transport 权威边界。** native SQL 与 HTTP 共享同一准入/恢复判定语义和拒绝分类。不能只改 HTTP 或 client；SQL caller 必须覆盖。当前是否已有可复用 guard 为 unknown。
3. **H3 续行失效。** local GEO、local-agent 分支、controller 在 restore/等待返回、新 turn、inference reserve/send、capture start、capture/result commit 前复验。parent cancel/source withdrawal 使排队 token 失效。已发送调用不能靠事后检查声称从未发生，须保留真实结果/未知与已发生费用。
4. **H4 DEV01 原记录精确更新。** durable task+call identity 只修复原 outcome；独立成功不得清 parent pending 或 unrelated failure。unknown 先做权威 reconciliation，未确认无 effect 不重发；partial 费用保留。gate rejection 不覆盖已有调用结果；无副作用的安全拒绝不自动报漏洞。

以上 hook 是职责边界建议，非要求加四个新函数或四份存储，也不授权修改 freeze 源。能否复用现有机制需下一轮实际读取判断。

## 下一完整包与未来验收（本轮未执行）

建议整包范围为 GEO source/task admission、native SQL/HTTP parity、local GEO + local-agent/controller 撤销续行、durable 精确 outcome/partial usage；这四部分共同交付才能讨论一次闭合。team、solution、handoff、schedule、revision、nestedworkflow 继续 excluded，不能通过所有 lineage 一律 parentnonnull 的改法顺带关闭。

未来验收应至少覆盖：

- 相同精确 parent/source/subject/channel/plan 元组在 SQL/HTTP 取得等价准入；逐一改变 id、revision、permission、consent、hold、state、deadline、reservation 必须在 effect 前安全拒绝。
- parent cancel/source withdraw 分别发生于排队、等待、重启恢复，以及 turn/inference/capture 边界时，不再新发对应动作；已发送效果如实记录与 reconciliation。
- 多 GEO child 共享父预算不超占；部分费用在取消/失败后保留；预算 revision 陈旧不自动继承新额度。
- 原 unknown 调用加一个独立成功调用，跨新 turn/等待/重启/清日志后仍保留原项且不 replay；精确 repair 一项不清父 pending 或其他 failure。
- excluded lineages 仍拒绝或保持既有边界；安全拒绝作为预期行为，不在缺乏可达后果时称为漏洞。

下次获得读取授权后，只在正确 `workmate` 层级定位三处指定文件、native SQL GEO caller 与 local-agent GEO branch；总计仍不超过六源码。第六文件仅留给已有证据指出的 HTTP/controller 缺失边界，非最低数量。未读及运行期事项继续 unknown。

**本轮交付状态：设计报告已落盘，源码 gate 未通过／未证实，未实施，未测试，未闭合 GEO，也没有为其他 open 来源下结论。**
