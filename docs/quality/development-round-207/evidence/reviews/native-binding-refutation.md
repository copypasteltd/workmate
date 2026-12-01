# Native workflow-child program identity refutation

## Verdict: **confirmed** (high confidence; static and conditional)

合法批准的程序被已授权 workflow child 调用时，**生产接线把 root 的审批身份写进执行回执，而 durable child runtime 要求 child 的执行身份**。即使真实程序 exit 0，也会被归入 unknown/fatal。此结论不是运行复现；未运行测试、服务、API、虚拟化，也未修改源码。仅写本报告与配套 JSON。

这是正确性/可用性与结果证据绑定的集成缺陷；**没有证实越权、RCE 或数据泄露**。root 审批归属是刻意且应保留的安全约束，不是漏洞本身。

## 完整源到汇反证

令 R=root local session、C=workflow child local session。

1. 新 root 在有 program port 时保存 programToolsVersion=1：[local-agent.ts:730–750](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L730-L750>)。workflow-consultant 的合法 workflow_run 确实接入 executeLocalWorkflow → executeWorkflowChild：[local-agent.ts:1663–1727](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1663-L1727>)。
2. child 字段检查明确禁止 C=R；不是可以选成相同 ID 的推测：[local-agent.ts:1923–1933](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1923-L1933>)。
3. child 授权重新验证 parent 和 child lease：[local-agent.ts:1961–1976](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1961-L1976>)。root programToolsVersion=1 时，child 建立 programs hook，runtime binding.sessionId=C，同时启用 durable native outcomes 与 child outcomePort：[local-agent.ts:2040–2094](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L2040-L2094>)。
4. createPrograms 已经分开传入 sessionId=C、approvalSessionId=R，且保留 actor/epoch/tenant/project/task/workspace 及 full-access/authorize 检查：[local-agent.ts:1883–1904](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L1883-L1904>)。
5. **丢失执行身份的具体位置**：生产 adapter 只取 owner.approvalSessionId 作为 controller 的单一 sessionId；owner.sessionId 被丢弃：[main.ts:246](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L246>)。
6. controller 用此单一输入查 root owner 和 root approved catalog，因此 root 审批程序可以通过门控；随后 receipt.sessionId 原样取 invocation.sessionId=R：[local-programs.ts:145–190](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L145-L190>)。可执行文件重新核验后确实进入 execute；结束状态可为 succeeded，且无重写 session 的逻辑：[local-programs.ts:198–208](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L198-L208>)、[local-programs.ts:226–269](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-programs.ts#L226-L269>)。
7. durable runtime programEvidence 先要求 receipt.sessionId===binding.sessionId=C，不等即返回 LOCAL_PROGRAM_RECEIPT_UNCONFIRMED；因此执行成功分支也到不了：[local-codex.ts:542–557](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L542-L557>)。dispatch 记录 unknown 并设置 fatal：[local-codex.ts:636–640](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L636-L640>)，最终 markUncertain + LOCAL_NATIVE_OUTCOME_UNKNOWN + stop：[local-codex.ts:670](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L670>)。

故 R != C ∧ receipt.sessionId=R ∧ requiredSession=C ⇒ unknown/fatal。无需并发、篡改、越权或时间窗口。

## Child 工具门控是否真实可达

是，**以有效新 root、full-access、有效 parent/child company authority、有效程序批准及宿主/程序 identity 为前提**。child 构造不根据 role 移除 program tools；上述 hook 条件来自 root programToolsVersion。实际 runtime 在 thread/start 注册 copypaste_programs namespace：[local-codex.ts:421–429](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L421-L429>)；program dispatch 只需版本/hook、full-access、合法参数：[local-codex.ts:612–625](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-codex.ts#L612-L625>)。

legacy 缺版本、read-only、撤权、公司 lease 无效、未批准程序当然会提前拒绝；这些均不是满足前提场景的反证。list 自身走无 receipt 的成功分支，也不能反证 run/status 的身份错配。

## 测试证据强度与 mock 掩盖

- 新 durable runtime fixture 明示 protocol doubles，直接注入 message/dispatch；programTool 返回手工 JSON，且**自行填写 sessionId=binding.sessionId**。它检查非零退出不能伪称成功，却绕过真实 receipt producer 和生产 adapter：[native-runtime-outcomes-206-v1.test.ts:14–43](<D:/dev/copypaste/企业agent/workmate/desktop/tests/native-runtime-outcomes-206-v1.test.ts#L14-L43>)、[native-runtime-outcomes-206-v1.test.ts:155–165](<D:/dev/copypaste/企业agent/workmate/desktop/tests/native-runtime-outcomes-206-v1.test.ts#L155-L165>)。这是覆盖缺口，不是错误构造的反证，也不意味着这些测试全无价值。
- 现有真实 native program 集成测试确实用了 LocalProgramController，但 approve 和 session 都用同一个 binding.sessionId，且直接自接 hook，没有生产 adapter；公共 binding 没有 nativeOutcomesVersion/taskId/epoch，因此是 session-only，不走本次 durable 证据检查：[local-codex.native.test.ts:130–138](<D:/dev/copypaste/企业agent/workmate/desktop/tests/integration/local-codex.native.test.ts#L130-L138>)、[local-codex.native.test.ts:522–554](<D:/dev/copypaste/企业agent/workmate/desktop/tests/integration/local-codex.native.test.ts#L522-L554>)。
- controller fixture 只构造一个 session ID：[local-programs.test.ts:19–30](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-programs.test.ts#L19-L30>)。
- root controller 工具测试注入 program mock，断言 sessionId=approvalSessionId；没有 child 差异：[local-agent.test.ts:222–235](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-agent.test.ts#L222-L235>)。
- workflow fixture 的 child 只是 stub，没有执行 native controller：[local-workflow.test.ts:31–34](<D:/dev/copypaste/企业agent/workmate/desktop/tests/local-workflow.test.ts#L31-L34>)。

**root=root 成功、手工 receipt 与 binding 相等、只有 workflow stub 通过，都不能反证 C!=R 的生产路径。** 本次只读阅读，未验证这些测试目前是否通过。

## 最小修复接口（建议，未修改）

```typescript
type ProgramInvocation = {
  approvalSessionId: string;   // R: approval / root authority
  executionSessionId: string;  // C: actual invoking runtime
  taskId: string;
};
```

生产 adapter 两个字段都必须传：approvalSessionId=owner.approvalSessionId，executionSessionId=owner.sessionId。

- owner/context/grant、approved catalog 归属、撤销和 trusted root UI 权限仍按 approvalSessionId=R，保留完整 owner exact matching。
- 新执行回执 sessionId=executionSessionId=C，taskId 仍是 child task；status 仅允许精确 C+taskId+owner 的原回执。
- 为 root 的 list/review/撤销展示及按所属 root 收口进程保留显式 receipt.approvalSessionId=R（或等价不歧义关联）。否则只改 receipt.sessionId 会让现有按 root receipt.sessionId 过滤的 UI/review 丢失 child 回执。旧回执迁移只能根据已知旧语义保留原身份，不伪造 child 绑定。
- **不要删除/放宽** actor、epoch、tenant/project、workspace、grant revision/permission、pinned runtime/profile、startup authority、receipt UUID/task/session/key/call/status 的 exact checks；保留未知结果不重放及 durability/cancellation。
- 不能简单把 controller.sessionId 改为 C：会导致 root-approved program 查找失败。不能把 receipt 检查改成接受 root 或 child，也不能关掉 durable outcomes。

## 建议后续回归（本次未运行/编写）

以真实 production-equivalent adapter + LocalProgramController + durable LocalCodexSession dispatch 构造 R!=C；只在 R 批准，child C list/run/status，成功执行后要求 receipt C 与 outcome succeeded；负例继续拒绝 root-labeled/foreign child/task/key/owner receipt，并维持撤权与 grant 检查。需由主 agent 在用户允许测试后实施。

## 范围与限制

依据本次读到的工作树，不保证并行编辑后的状态；未调用 API、浏览器或服务。结论为高置信静态 integration defect，**不是动态已复现声明，也不是绕过审批的安全漏洞结论**。
