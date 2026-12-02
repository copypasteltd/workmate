# Readiness fix review — FINAL

结论：**0 个已确认新 finding**。本报告是五个实际源码文件的有界静态审查，不是完整安全保证、上线资格或专业交付验收。已加载 security-review / fp-check；复核以固定嫌疑为范围，未扩展全图。

生成时间：2026-12-02T12:35:34.910Z。初始简称路径缺少 workmate，直接读取未命中、文件名定位超时；主代理给出准确路径后直接完成五文件读取。未把未读条件当作 refuter。

## 范围与来源

- [共享配置谓词](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-configuration.ts#L1>)：全部 16 行。
- [catalog](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L758>)：仅读 1–70、700–864 行，重点 usable / available。
- [后端 readiness](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L1>)：全部 41 行。
- [管理界面](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx#L1>)：全部 23 行。
- [gatewayFingerprint](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-bindings.ts#L101>)：读 1–200 行，核心 101–105 行；没有读其他项目文件。

仅写指定 Markdown / JSON 报告；未修改 prod/tests；未运行 tests、types、build、DB、app、process、network、browser、virtual。未运行 git/diff，故原始谓词和不变更要求以主代理提供的前因为基线，不冒充独立 diff 结论。

用户/主代理已提供：合法 A→B 的 URL/allowed-host 配置；runtime profile fingerprint 不含 gateway；seed 不删 published A；SQL view 不按 gateway 过滤；published catalog heads 覆盖 fallback。前四项未在本次重新读取。当前 [catalog](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L40>) 的 published 读和 set 覆盖在本次已见。其他未读保护仍 unknown。

## 具体 claim 与反证

1. **新增 runtime import cycle：FALSE POSITIVE（有界）。** [helper](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-configuration.ts#L1>) 运行时仅依赖 node:crypto，Config 是 import type；没有返回 catalog/bindings 的运行时边。可排除此新 helper 导致的环，不推断整个既有图无环。
2. **旧 A 在合法切 B 后仍把当前 readiness 标为 ready：FALSE POSITIVE（以 A、B 指纹不同为前提）。** [helper](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-configuration.ts#L7>) 依次检查 ready、revoked、body.data_mode、SHA-256；不匹配返回 CAPABILITY_GATEWAY_CHANGED。[readiness](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L17>) ready 由同一函数是否为 null 决定，所以此路径 false；verified_ready 可以独立保留。
3. **丢历史验证或 configuration_issue 泄露 URL/key：FALSE POSITIVE（指定字段）。** [readiness](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L17>) 保留 !!v.ready&&!v.revoked；issue 仅为 null、CAPABILITY_NOT_VERIFIED、CAPABILITY_REVOKED、CAPABILITY_DATA_MODE_CHANGED、CAPABILITY_GATEWAY_CHANGED。[UI](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx#L20>) 显示“配置已變更，請重新驗證”与“保留原驗證記錄；不代表目前可用”。不将 revoked 记录误作仍有效历史验证。
4. **共享 gate 新移除了 catalog 的 rate/publication/role 检查：FALSE POSITIVE（当前可见条件）。** [catalog](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L770>) 仅委托 usable，776–806 仍分别处理 publication_id/verified、费率，789–791 保留 video protocol/rate 条件，809–849 保留模型/计费/角色检查。[readiness](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L13>) 仍出现 requireAdmin 和 capabilityAuthority。没有原始 diff，不能独立断言全部 authority 调用链零变化。readiness 的配置 ready 不等于完整 catalog execution availability。
5. **独立模型 upstream 新受 whole URL gate 误伤：作为“本修复新增” claim 为 FALSE POSITIVE（旧基线由主代理提供）。** [helper](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-configuration.ts#L10>) 仍对完整 AI_BASE_URL/simulated sentinel 求 SHA，且不豁免 model_connection_id；这是所给旧 catalog gate 的保留。[gatewayFingerprint](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-bindings.ts#L101>) 输入表达式相同。不能把这一既有全局 gate 误报成新增回归；是否应改变独立 upstream 的既有政策不在本任务。

计数：TRUE POSITIVE 0；上述窄范围 FALSE POSITIVE 5；保留 unknown / 未执行事项 4。没有把“缺证据”写成全局 false positive。

## 手工状态推演（没有执行 PoC）

| 输入状态 | shared helper / readiness 结果 | 其他限制 |
| --- | --- | --- |
| ready、非 revoked、mode 与 gateway 相同 | issue=null，当前 ready=true | catalog publication、rates、model/role gate 继续独立生效 |
| 已验证 A，当前 B 且 SHA 不同 | CAPABILITY_GATEWAY_CHANGED，当前 ready=false；历史验证可 true | UI 提示配置变更，历史验证不覆盖当前状态 |
| mode 改变 | CAPABILITY_DATA_MODE_CHANGED，false | 先于 gateway 判定 |
| revoked / 未 ready | CAPABILITY_REVOKED / CAPABILITY_NOT_VERIFIED，false | 不被 UI 历史字段重新激活 |
| ready 且非 revoked，但缺 body | helper optional chaining 返回 DATA_MODE_CHANGED / false | 不推出 endpoint 无 throw；两调用方仍有 helper 外 body 解引用 |

缺 body 时，[helper](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-configuration.ts#L9>) 的 false 比用户给出的旧 throwing predicate 更严格；但 [catalog](<D:/dev/copypaste/企业agent/workmate/backend/src/catalog.ts#L773>) 的 body.model_alias/rates、[readiness](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L16>) 的 body.model 读取仍可能先 throw。本修复没有证明所有 malformed record 都能被友好拒绝，也没有由此新放宽允许集。text/image/speech 的当前各自 publication 与费率语义仍可见；完整 legacy 等价性未执行验证。

## 剩余 unknown 与 qualification 边界

- bindings 的 imported hash 实现在范围外；只证明 [gatewayFingerprint](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-bindings.ts#L101>) 与 [helper](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-configuration.ts#L10>) 输入表达式相同，不虚构已读取 hash 的 SHA/编码实现。
- 未读 baseline diff，不能独立出具全量 rate/publication/authority 不变证明。
- 未读 config/runtime-profile/seed/SQL 及完整 caller/import 图，其他 refuters 仍 unknown；不会为了全图扩读。
- 未运行动态检查，实际部署/可用性/全 legacy 兼容性均未验证。没有证明 attacker 路径、权限提升或数据泄露。

[后端 acceptance_policy](<D:/dev/copypaste/企业agent/workmate/backend/src/operational-readiness.ts#L39>) 和 [UI](<D:/dev/copypaste/企业agent/workmate/admin/src/operational-readiness.tsx#L12>) 均区分配置就绪、专业交付与正式环境验收。**0 finding 仅是 bounded static review，不构成 qualification。**
