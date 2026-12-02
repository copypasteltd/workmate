# REQ-099 补充静态审查（221）

结论：**partial；新增 confirmed 0；candidate 0；未覆盖项 unknown actual；完整 qualification 继续 open。**

达到六个实际 spec/source 路径的保守计数上限即停止扩读。本轮只作静态读取，未执行测试、构建、应用、DB/API、进程、网络、浏览器或虚拟化；没有修改生产源码、测试或 QA。正向门禁证据不计为候选问题；没有建立“合法操作序列＋缺失门禁”的新问题，因此没有未经双反证的 confirmed。

权威绑定采用**精确来源指针，不手工重抄长 row**：[authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-221/authority-bindings.json#L1287-L1577>) 的完整对象，selector 为 id=REQ-099；对象从 L1287 到 L1577。mandatory=true、optional=false；original_bounded 与 full_scope 均 open。原文为 [01-srs.md:221](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L221>)，要求受控平台配置，固定 Codex 与内部 AI 路径，验证后发布，禁止客户端供应商密钥、静默换模型或开放未合格角色。绑定已交 lead。

## 已读正向链与负向门禁

| 环节 | 直接可见证据 | 本轮能支持的结论 |
|---|---|---|
| 发布／回滚 caller | [capability-releases.ts:1523–1589](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts#L1523-L1589>)；[提交:1591–1664](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts#L1591-L1664>) | 预览先 authority→inspect，再存五分钟快照；提交锁定预览，重查 consumed、expiry、target、hash、session、auth version，再次 inspect、核对 policy 和 before。 |
| 实际 inspect | [capability-releases.ts:248–352](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts#L248-L352>) | 持有 profile head advisory lock；核对 exact version／发布历史／当前 head。最新 validation 必须 passed 且 expires_at>now()；runtime ID/pin、gateway、definition hash、data mode、Codex version/binary hash 均须匹配。调用 capability lock 后拒绝 absent/revoked/not-ready/fingerprint mismatch。 |
| 校验值的实际生成 | [capability-verification.ts:23–40](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-verification.ts#L23-L40>)；[112–155](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-verification.ts#L112-L155>) | kernel/gateway_policy 为 codex/company_internal_only 字面值；text schema strict。binary hash 函数要求绝对路径并读取配置的 Codex 文件；evidence 绑定 document/gateway/mode/version/hash。本轮没有执行该函数。 |
| 当前 runtime callee | [runtime-profiles.ts:156–175](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime-profiles.ts#L156-L175>) | 重新读 DB runtime；拒绝 absent、disabled、非 Codex/stdio、fallback 和 pin drift。 |
| 发布写入 | [capability-releases.ts:388–439](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts#L388-L439>) | 参数化 INSERT publication，保存 previous_publication_id/operation，再 INSERT 或 UPDATE head 并增 revision，记录 operation result/audit。仅证明应用发出的 SQL；未读 DB trigger/grant/append-only invariant，不能宣称 controlled SQL 已闭合。 |
| 审批后的重验 | [capability-releases.ts:464–499](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts#L464-L499>) | 再查 actor authority/current policy、inspect 和 before，然后 publish。审批独立性完整 caller 不在本轮覆盖内。 |
| 校验失败／撤销负向 | [capability-releases.ts:1221–1272](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-releases.ts#L1221-L1272>) | 保存结果前再查 actor/runtime；只有 passed 且授权仍有效才创建 capability。已撤销 fingerprint 转 failed，授权/context denied 转 cancelled；仅 passed 设置 24 小时有效期。 |
| 当前使用门禁 callee | [capability-bindings.ts:129–198](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-bindings.ts#L129-L198>)；[380–403](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-bindings.ts#L380-L403>) | usable resolve 锁定并重读 runtime/capability，拒绝 policy/version/gateway drift、revoked 和 body mismatch；taskCapabilities 读取 task+tenant 已冻结的 binding，缺失即拒绝。实际 worker/task caller 未展开，不能将 callee 局部证明升级为全执行链证明。 |

负向路径分别在发布前抛出 CAPABILITY_VERIFICATION_REQUIRED、CAPABILITY_VERSION_UNAVAILABLE、PREVIEW_INVALID、POLICY_CHANGED 或 TARGET_CHANGED；消费 resolve 对撤销／当前 runtime/gateway 失配返回 unavailable。这里只证明读到的静态分支，没有真实撤销或发布执行证据。

## 文件预算与限制

实际 spec/source 路径保守计数 **6/6**：中央 SRS；发布、校验、runtime、binding 四个源码文件；以及 [db.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/db.ts>) 的 exact-path grep（capability_publications／capability_heads／lock_task_capability／migrat／append，结果 0）。后者未读正文，仍计入触达预算；零匹配不证明数据库没有约束。正文实际读取为五个文件。

部分较长读取的返回被工具截断。本报告只以能在回传中实际看到、上表明确列出的代码支持结论，未把请求读取范围当作完整已观察范围。详细清单见 [supplemental-REQ-099.json](<D:/dev/copypaste/企业agent/analysis/development-221/supplemental-REQ-099.json>)。

以下保持 unknown actual：

- SQL migration/function/trigger/grant/RLS 与事务隔离／append-only 约束；实际 revoke writer。
- 完整角色 qualification 与开放入口；**ready 或 215 readiness 不等于 qualification**。
- 真正 worker/task 对 resolve 的调用覆盖，以及权限 helper 和审批独立性的完整 caller。
- 实际 Admin UI、客户端供应商密钥输入边界；全部 Skill、版本、价格、alias adoption 组合。
- 内部 AI transport 的实际执行及部署 kernel pin；已有 known DOC kernel-pin 不执行、不重新定性。

保留 215 published 54/20、220 privacy 独立开发状态；原 102/32/89、061–072 未定、059 optional、REQ-095 原 12 accepted 均不变。本报告不增加验收、不撤回历史验收，完整 qualification open。
