# 211V2 failure2 — index fixture 只读复核

## 结论

**TRUE POSITIVE：测试 fixture 前置条件错误。不是已证实的 UNIQUE/index 产品缺陷。** 原 test113–122 用不存在于 tasks 的 randomUUID 作为新 execution.task_id；BEFORE INSERT 的 owner guard 已以 Invalid local task owner / 23514 拒绝，根本没有到 desktop_one_active_session / 23505。raw 只显示错误消息；23514 来自已读取的 SQL148 明确 USING ERRCODE，不冒充 raw 记录了该字段。

**最小且最稳的 proposal：同一个 control rollback-only transaction 内调用 production enqueueTask，创建一条全新 queued/private/desktop/attempt=0 的 task，再 INSERT 一条 prepared execution，仅复制 B 的 native/session identity。** 不调用 desktop create API、不结束 B、不禁 trigger、不改原 UNIQUE；assert.rejects 必须同时验证 SQLSTATE=23505 与 constraint=desktop_one_active_session。此报告只做静态复核，未执行 SQL、测试、服务或 API。

## 证据链

1. 原失败位置：[resume-newr211-batch-v2-tests.stdout.log:559-583](<D:/dev/copypaste/企业agent/analysis/development-211/qa-host/newr211-batch-v2/resume-newr211-batch-v2-tests.stdout.log#L559-L583>)；原 fixture/错误断言：[desktop-repair-second-root-211.test.ts:113-122](<D:/dev/copypaste/企业agent/workmate/backend/tests/desktop-repair-second-root-211.test.ts#L113-L122>)。
2. SQL148 [148-scope-erasure-team-guards.sql:17-30](<D:/dev/copypaste/企业agent/workmate/backend/migrations/148-scope-erasure-team-guards.sql#L17-L30>)：必须已存在 desktop task，tenant/project/created_by/private_owner 对齐；普通 task 必须 queued 且 attempt=0；NEW.state=prepared、credential_hash/client_report 为 NULL。不存在 task 首个 IS DISTINCT FROM 检查必拒绝。
3. SQL092 [092-desktop-execution-ownership.sql:65-85](<D:/dev/copypaste/企业agent/workmate/backend/migrations/092-desktop-execution-ownership.sql#L65-L85>)：execution guard 是 BEFORE trigger；tasks 的 desktop_owner_record 是 DEFERRABLE INITIALLY DEFERRED 的 AFTER INSERT constraint trigger。**合法 task 可以先在同一 tx 插入，等待 execution；因预期 index 错误导致整个 tx 回滚，不会走缺 execution 的 COMMIT。** 不要 SET CONSTRAINTS ALL IMMEDIATE。
4. 当前 UNIQUE 不是仅 SQL092 初版：[168-desktop-repair-continuation.sql:1-9](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L1-L9>) 的 predicate 包含 repair_pending。B 保持 repair_pending 即占用该 unique key。
5. 生产创建：[task-service.ts:31-85](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L31-L85>)；任务 INSERT 及 private_owner=actor、queued/default attempt：[task-service.ts:265-323](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L265-L323>)；capability/skill 冻结、dependencies、reservation、event/audit，且 desktop 不出 cloud outbox：[task-service.ts:329-370](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L329-L370>)。
6. tx 回滚契约：[db.ts:24-62](<D:/dev/copypaste/企业agent/workmate/backend/src/db.ts#L24-L62>)；只有 callback 正常返回才 COMMIT，任何 SQL exception 或主动 sentinel 都 ROLLBACK。

## 精确 proposal（只建议，未写 source/tests、未运行）

前提：复用未来测试当时 B 的 current authenticated native Principal（完整字段见 [auth.ts:28-37](<D:/dev/copypaste/企业agent/workmate/backend/src/auth.ts#L28-L37>)），不是把 fixture 的简化 b.c 冒充 Principal。authVersion 必须是当前 users/session auth_version；projectAccess 实际比较当前版本和成员权限：[access.ts:14-27](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L14-L27>)。优先取得已认证 Principal；若测试 fixture 只持 token，未来可通过真实 production principal parser/只读 session lookup 获取；不要硬编码 authVersion=1、空 sessionHash，或借用过期 B task.actor_auth_version。

```ts
// Proposal only. Imports would be enqueueTask, Principal, randomUUID, assert.
// actor is the CURRENT authenticated native Principal of b.c, not a forged object.
const requestKey = randomUUID();
const unexpectedSuccess = new Error("index probe unexpectedly inserted execution");
let probeId: string | undefined;
await assert.rejects(
  s.db.tx(async tx => {
    await tx.query("SET LOCAL lock_timeout='3s'");
    await tx.query("SET LOCAL statement_timeout='15s'");
    const { rows: [be] } = await tx.query(
      "SELECT * FROM desktop_executions WHERE task_id=$1", [b.created.task_id]);
    const { rows: [bt] } = await tx.query(
      "SELECT * FROM tasks WHERE id=$1", [b.created.task_id]);
    assert.equal(be.state, "repair_pending");
    assert.equal(be.actor_id, actor.id);
    assert.equal(be.tenant_id, b.tenant);
    assert.equal(be.project_id, b.project);
    // The existing 211 fixture uses a bare fullstack specialist, no handoff/group.
    assert.equal(bt.role_key, "fullstack");
    assert.equal(bt.agent_group_run_id, null);
    assert.equal(bt.input_context?.local_handoff_id, undefined);
    assert.equal(bt.input_context?.agent_id, undefined);
    const t = await enqueueTask(tx, s.db, s.catalog, actor, b.tenant, b.project,
      { title: "211 rollback-only index probe", prompt: "Index fixture only; no execution",
        role_key: bt.role_key, budget_micros: 1000000, mode: "execute" },
      requestKey,
      { execution_location: "desktop", role_hash: bt.role_hash });
    probeId = t.id;
    assert.notEqual(t.id, bt.id);
    assert.equal(t.status, "queued");
    assert.equal(t.attempt, 0);
    assert.equal(t.execution_location, "desktop");
    assert.equal(t.created_by, actor.id);
    assert.equal(t.private_owner, actor.id);
    assert.equal(t.role_hash, bt.role_hash);
    // No parent is supplied: this is an independent rollback-only control fixture,
    // NOT a claim that real same-session API follow-up C is parentless.
    const r = await tx.query(
      `INSERT INTO desktop_executions(task_id,tenant_id,project_id,actor_id,
       device_id,local_session_id,native_family_id,workspace_hash,runtime_sha256,method_tools_version)
       SELECT $1,tenant_id,project_id,actor_id,device_id,local_session_id,
       native_family_id,workspace_hash,runtime_sha256,method_tools_version
       FROM desktop_executions WHERE task_id=$2`, [t.id, bt.id]);
    // If a regression removed index protection, never COMMIT this test fixture.
    assert.equal(r.rowCount, 1);
    throw unexpectedSuccess;
  }, b.tenant, true, actor.id),
  (e: any) => e.code === "23505" && e.constraint === "desktop_one_active_session",
);
// Optional future postchecks: probeId absent in tasks/executions/reservations;
// B snapshot/repair.id and hold unchanged; same-session execution count remains 2;
// no new task-local provider requests / generation calls.
```

未调用 start/admit/inference，不创建 provider envelope 或执行原生任务。enqueueTask 自身仍执行真实 budget/reserve/capability/skill/source 合法性；如果这些前置条件不满足，测试应暴露该 setup error，不能把它当 23505 或放宽 matcher。rollback 移除新 task/hold/bindings/events/audit 等事务行及 reservation 变化；PostgreSQL sequence 值不保证回退（不应断言无 sequence gaps）。

### 为什么全部 execution BEFORE guards 都能通过

- **desktop_execution_guard / SQL148**：新 task 所有 owner/queued/attempt=0 条件满足；SELECT B 复制 tenant/project/actor/device/native_family/workspace/runtime，亦与同 session 中 A 的既有不可变 tuple 一致。其 previous 查询没有判 active 的拒绝分支，也**不要求新 task 已无另一 execution**，active 排他交给 unique。
- **desktop_method_tool_guard**：复制 B.method_tools_version，与 A/B 一致，见 [113-native-solution-trials.sql:61-74](<D:/dev/copypaste/企业agent/workmate/backend/migrations/113-native-solution-trials.sql#L61-L74>)。
- **desktop_repair_execution_guard**：不复制 B 的 repair/startup/secret/state，使用 repair_protocol NULL + repair_state none，见 [168-desktop-repair-continuation.sql:88-101](<D:/dev/copypaste/企业agent/workmate/backend/migrations/168-desktop-repair-continuation.sql#L88-L101>)。
- **desktop_startup_state_guard**：默认 startup_protocol NULL/startup_attempt 0/startup_state not_started/contract,deadline,turn_key NULL，见 [133-desktop-startup-recovery.sql:78-86](<D:/dev/copypaste/企业agent/workmate/backend/migrations/133-desktop-startup-recovery.sql#L78-L86>)。
- **native_group_execution**：新 task 无 group run 直接返回，见 [137-native-agent-groups.sql:49-72](<D:/dev/copypaste/企业agent/workmate/backend/migrations/137-native-agent-groups.sql#L49-L72>)。
- **handoff_execution_binding**：新 task 无 local_handoff_id 跳过绑定校验，见 [141-task-local-handoffs.sql:115-142](<D:/dev/copypaste/企业agent/workmate/backend/migrations/141-task-local-handoffs.sql#L115-L142>)。
- **native_session_specialist_guard** 是 AFTER INSERT，不会先于 unique；仍让新 task role_key/hash、agent_id/version 与 B/A 一致，避免 alternate successful insert 被错误 role 掩盖，见 [114-preset-specialist-brand-bindings.sql:33-51](<D:/dev/copypaste/企业agent/workmate/backend/migrations/114-preset-specialist-brand-bindings.sql#L33-L51>)。

因此在当前已部署迁移与该 fixture 条件成立时，新的 task_id 主键/FK 都合法，唯一故意冲突的是 active local_session_id：**推导应返回 desktop_one_active_session /23505；本轮没有动态复现。**

## JSON clone INSERT tasks 的风险与判定

不建议 `jsonb_populate_record(NULL::tasks,to_jsonb(B)||patch)` + `INSERT INTO tasks SELECT (...) .*`：它不是 production new-task create。

- **identity**：只换 task.id 不换 idempotency_key，会撞 UNIQUE(tenant_id,created_by,idempotency_key)；需新 initial_attempt_id/event cursor、全新 id/version/timestamps 等，不能复制 task 的运行 identity。tasks.id 不是 generated-always identity，真正自动生成 task-event id 在其他表；不要误称 tasks 表拒绝所有显式 UUID。参见 [001-foundation.sql:81-95](<D:/dev/copypaste/企业agent/workmate/backend/migrations/001-foundation.sql#L81-L95>)、[020-durable-event-sequences.sql:1-17](<D:/dev/copypaste/企业agent/workmate/backend/migrations/020-durable-event-sequences.sql#L1-L17>)。
- **attempt/status**：原 B status=needs_input、attempt=1；clone 不重置 queued/0 必定再次被 SQL148 拒。还应清 fencing_token/lease/runtime_thread/runtime_turn、output/error/accounting/cancel/pause 等运行态；重置运行态只用于新行，不能改 B 原行。
- **payer**：copy actor/tenant/account/data_mode 不一致会触 default/stamp/validate_task_payer 23514；同 subject 可以通过，但不等于获得 reserve/plan 授权。更新 billing identity 的 immutable guards 不因新 INSERT 本身触发。见 [042-billing-account-subjects.sql:48-77](<D:/dev/copypaste/企业agent/workmate/backend/migrations/042-billing-account-subjects.sql#L48-L77>)。
- **role/context**：tasks 并没有一个通用“role_hash 自动生成”INSERT trigger。role 解析/固定 hash/plan/capability 在 enqueueTask；agent_id/version context 则另有 native_specialist_context_guard，见 [114-preset-specialist-brand-bindings.sql:7-31](<D:/dev/copypaste/企业agent/workmate/backend/migrations/114-preset-specialist-brand-bindings.sql#L7-L31>)。盲 clone 还可能继承 handoff/workflow/reviewed-media/solution/group/project configuration/source bindings，命中其专属 INSERT guards。不能以拷贝完整 JSON 代替冻结和预算真实 callee。
- **deferred owner**：无 execution 的 desktop clone 若正常 COMMIT 会触 SQL092 desktop_owner_record；本 proposal 预期 unique throw 整 tx 回滚，不禁用或改 deferred trigger。

## 独立 session API task 与“已有 execution 再插”

**可以先合法创建新独立 session 的 task，但不是最小 rollback-only 方案。** desktop create API [desktop-executions.ts:707-852](<D:/dev/copypaste/企业agent/workmate/backend/src/desktop-executions.ts#L707-L852>) 对当前 B 的原 local_session 会先因 previous.state != finished 抛 DESKTOP_SESSION_BINDING_CHANGED；换随机独立 local_session_id、保留同 device/native family/角色且不 start，可得到 queued/attempt0 的真实 task **和已存在 prepared execution**。

再次以该 task_id INSERT 指向 B.session，SQL148 的 owner guard 可以通过（它不检查 task 已有 execution 的 existence），但 **desktop_executions.task_id PRIMARY KEY 也重复**。同时命中 PK 与 session unique，不可保证报告的 constraint 一定是 desktop_one_active_session；这种方案不适合作为精确 index 断言。INSERT 后才换另一随机 task_id 又回到“无合法 task”的原 23514；UPDATE 现有 execution 的 local_session_id 则直接被 immutable ownership 23514。不要用删除已有 execution/结束 B/改 constraint 来“修测试”。

**推荐维持 production enqueueTask + raw execution INSERT 的单一 rollback tx**：只绕开 API 的 same-session 前置门以独立考察数据库最后一道 unique，保留全部业务创建 callee 与 SQL triggers。真实 API 拒绝仍由 test115–118 单独验证，两种边界不混淆。

## 安全/FP gate 摘要

已精确限定 claim、追踪 source→owner guard→unique、核查反证（deferred FK 不会绕 BEFORE guard，PK 不会成为目标 unique 证据），没有从错误 fixture 推断产品缺陷。安全结论：0 confirmed product vulnerabilities；1 confirmed test-fixture coverage defect；修正 proposal 的真实 23505 仍待另行授权动态测试。权限范围仅新增本 MD 与同名 JSON；未改变既有 21/18/3 settled 或 DBstopconfirmed 状态，也未独立重新查询运行态。
