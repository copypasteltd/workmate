# Development 225 — 下一批 Desktop team 来源修正合同

设计稿，非生产实现。选定唯一候选来源：**一个 frozen Desktop native agent-group run**；成员与 coordinator 分别立分支合同，共用 run 来源门。**当前不是 proof-complete**：只读取 3 个源文件，未读取 SQL scope 函数体或实际客户端控制器，不以函数名补全证据，不认定 safe rejection 是漏洞。

## 实际边界与停止记录

唯一根：D:/dev/copypaste/企业agent。开始 2026-12-03 07:49:52 +08:00；源码读取实际停止时间 2026-12-02T23:52:35.762Z（163.762 秒）。初版双报告写完 2026-12-02T23:54:31.618Z（总 279.618 秒），报告起草/写入导致总时限超出 39.618 秒；本次如实修正再增加收尾时间，不能声称时间 cap 合规。上限 6 source files / 240 秒，实际 3 文件；路径定位错误和超时全部计时，没有重置。最初根/backend/src、apps/backend/src 不存在；递归 glob 与浅层 OPS glob 超时后，通过根目录名字确认 workmate，再完成规定 src 内 group glob。之后按 parent 要求停止扩展。未运行 bash、types、tests、build、DB、API、process、browser、network 或虚拟化；未改产品、test、docs，仅写本报告及同名 JSON。

224 published、225 SQL172/client frozen 与 ordinaryworkflowstartup2 等待 runtime pass 均来自本次父摘要，未重新验证。两个指定技能已加载；用户限额、只设计范围及子代理深度上限优先于技能完整 fan-out 流程。

## 已观察到的合同

- [native-agent-groups.ts](D:/dev/copypaste/企业agent/workmate/backend/src/native-agent-groups.ts:37) 的 lockNativeTeam 对 run 加 FOR SHARE，并绑定 desktop、tenant、project、created_by、conversation、active content；active 参数再检查 running/deadline。它自身不能证明 permission/consent/hold/source 的完整冻结，也不能证明所有入口均调用。
- [批准与冻结](D:/dev/copypaste/企业agent/workmate/backend/src/native-agent-groups.ts:115) 检查 review/group version、hash、budget、expiry、binding，调用 validateFrozenGroup，保存 definition 与 nodes，创建 deferred coordinator；callee 未读。
- [advance](D:/dev/copypaste/企业agent/workmate/backend/src/native-agent-groups.ts:244) 锁定 run 并比对 revision/deadline，失败/cancelled/reconciling 成员使 run 停止；成功节点还检查 content sources 和 media/audio 的终态。native_group_audio_states 的 SQL 函数体未读。[成员创建](D:/dev/copypaste/企业agent/workmate/backend/src/native-agent-groups.ts:301) 显式使用 coordinator_task_id 为 parent_id；[coordinator 放行](D:/dev/copypaste/企业agent/workmate/backend/src/native-agent-groups.ts:283) 要求所有节点 succeeded，且 paused/attempt0。
- [cancel](D:/dev/copypaste/企业agent/workmate/backend/src/native-agent-groups.ts:316) 调用 stopAgentGroupRun；传播内部及 source-withdrawal writer 未读。
- [ordinary repair 来源门](D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts:5) 明确排除 workflow/group/team/geo/solution/handoff/schedule/revision/dispatch 与 conversation；[顺序父链](D:/dev/copypaste/企业agent/workmate/backend/src/desktop-repair-scope.ts:49) 则要求父任务 succeeded/active/noncancelled/finished/settled。因此团队治理父不能混入 ordinary succeeded sequential ancestry。startup223/workflow224 SQL 调用存在，但函数体未读。
- [client review/run parser](D:/dev/copypaste/企业agent/workmate/desktop/src/local-team.ts:47) 固定 definition digest、version、budget、run identity/revision；[assignment parser](D:/dev/copypaste/企业agent/workmate/desktop/src/local-team.ts:93) 固定 member/task/session、agent version、role、prompt、budget、runtime/device/workspace。它们只证明解析合同，不证明 controller 持久 outcome 或续行 gate。

## 唯一来源门与分支合同

建议设计名 desktop_repair_native_team_source_matches，尚未发现或实现。只允许 existing original Desktop task/execution，绑定唯一 frozen run 及 exact member/coordinator slot；不新建 task、run、hold 或 dispatch，不借修正调用 advance/enqueue。

冻结 run/group identity、group_version、definition/hash、tenant/project/owner/actor/authVersion、conversation、coordinator_task_id、node/member task map/dependencies、agent version/role hash、task/execution/attempt/startup source/fence、native family/device/session/workspace/runtime、source identity/version/digest closure、permission scope、原 consent identity/version、parent approved budget/deadline、原 task budget 与 reservation/hold identity/amount。这里列的是**应实现字段合同**；未声称这些字段当前全部存在。

冻结的是原授权与内容快照；运行态只按明示状态机与 CAS revision 演进，不把 mutable revision 永久钉死，也不因 refresh 自动重绑来源。当前 permission 仍须有效且不能扩大冻结 scope；历史 consent 不覆盖撤权。run 必须 running、active、未过原 deadline、未撤回，原 task/node 不得取消、擦除或替换。parent cancel/source withdrawal 必须与来源门串行，并阻断后续 continuation、新 turn、inference、capture admission，包括等待后与重启恢复。已发生不可逆 effect 的 acknowledgement 仅可补记同一 invocation 的事实与费用，不授权新工作。

成员合同：node.task_id == original task.id，task.parent_id == frozen coordinator_task_id，exact node definition 与已有 dependency authority。coordinator 是 deferred 治理父，不能套用“父已成功”条件。coordinator 合同：task.id == run.coordinator_task_id、node_key == coordinator，仍须已有 release；修正不能伪造成员完成、把 attempt0 deferred 任务放行或再触发 advance。无 parent_id 的 team coordinator 也不能冒充 ordinary root。普通 root 继续其原合同。

锁序设计应在 task/execution 锁之前固定 run 与 source governance，兼容现有 shared run lock，再复核全部 frozen identity；确切 source writer 锁序未知，不能仅凭注释断言 race 已闭合。任务只能使用自身 exact reserved hold，另核对 parent envelope；已结算祖先 hold 或 sibling success 不能供给新 authority。

DEV01 不变量：按 original task/execution/invocation/fence 精确更新原持久 outcome；新 turn/等待/重启/清日志不丢项；独立成功不清其他项；unknown 仅 reconcile 同一 invocation，不能自动重做、重新推理或重建 hold；partial fees 保留；修正绝不 clear parent pending、unrelated failure。

## Native SQL / HTTP / client controller matrix

| 面 | 实际证据 | 最小候选 hook | 状态 |
|---|---|---|---|
| native SQL scope | 未读函数体；看到 native_group_audio_states 调用 | 显式 team 来源谓词、immutable snapshot/CAS/hold 校验覆盖 repair-sensitive SQL transition | unknown：最新 migration path / scope symbol 未核对 |
| HTTP run authority | lockNativeTeam、approve、advance、cancel | dedicated original-task repair gate；复用冻结来源，不调用创建/调度作为 repair | 部分路径可见；repair/turn/inference/capture caller 未读 |
| cancel / source withdrawal | run lock、stop helper 与 content-source 调用 | 同一串行边界，撤回后拒绝新工作，只收同 invocation 事实回执 | helper、writer 锁序 unknown |
| Desktop parser | review/run/assignment identity 校验 | 携带来源合同与 original invocation/outcome references；拒绝不能清项 | 现有 parser 已读；字段设计非实现 |
| Desktop controller | 本轮未读 | durable per-invocation outcome map；resume/new turn/inference/capture gate；startup restore | unknown，不能证明落盘或重启恢复 |
| fee / capture | charged/reserved 数值 parser；reconciling stop | 精确 partial ledger，同 invocation evidence-only settlement，不以 sibling success cleanup | settlement/capture unknown |

## 下一批 proof packet 与闭合条件

本轮选择的是一个可封闭**设计边界**，并未选择一个已经证明全链闭合的实现。后续仅补该来源的最新 native SQL scope、实际 local-agent team controller branch、source withdrawal/cancel 串行点、原 invocation outcome/费用 transition；不扩仓找所有漏洞。需要逐项证明：SQL/HTTP/client identity 一致；parent cancel/withdrawal 挡所有续行 admission；持久 outcome 跨 wait/turn/restart/log clear；unknown 无 replay 且 partial fees 不丢。成员与 coordinator 可以同一来源批次验收，但必须分别证明，不能 blanket parent exception。

当前 verdict：**候选合同已交付；production closure / complete proof = unknown**。GEO、solution、handoff、schedule、revision、nestedworkflow 和其他来源继续 open。
