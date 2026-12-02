# REQ-097 静态补充审查

结论：**partial；新增 confirmed 0、candidate 0；完整 qualification open。** 只读五个 actual spec/source 文件；源码读取止于约 4 分 34 秒，报告落盘约 5 分 50 秒，超出五分钟总上限，现立即停止并保留 unknown actual。没有运行 tests/build/app/DB/API/process/network/browser/virtual。

权威绑定为 [authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-221/authority-bindings.json#L589-L879>) 的完整 REQ-097 对象精确 pointer；已读全 291 行并程序 JSON.parse 校验 id，未手工抄 row 冒充 exact。中央要求为 [01-srs.md:219](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L219>)。已加载 spec-to-code-compliance、audit-context-building、security-review；本身就是 lead 指定的单需求子审查，不再次派生。

## 实际正向链

- preview 的 authorize→capture→definition/manifest 冻结 command、access hash、id/version/fingerprint 和 filters：[admin-data-jobs.ts:178](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L178-L214>)。users 的 source、权限投影及 SQL 选择在 [admin-data-snapshot.ts:52](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L52-L76>)，固定 ID 限制、单语句 source_hash/row 指纹见 [admin-data-snapshot.ts:137](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L137-L155>)。
- create 校验 preview/hash/session/auth/expiry 与 access，重取 frozen IDs 比较 sameTargets，再写 queued 与逐项加密快照：[admin-data-jobs.ts:386](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L386-L482>)。sameTargets 比较排序后的 id/version/fingerprint：[admin-data-jobs.ts:147](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L147-L154>)。
- queue 执行函数 fresh 后只选 pending；每项以 target_id 再 capture，对版本和指纹不符报 TARGET_CHANGED：[admin-data-jobs.ts:887](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L887-L941>)。失败回滚 savepoint，transient 最多三次、写 item outcome 和 partially_succeeded：[admin-data-jobs.ts:967](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L967-L1022>)。外部调度 caller 未读，不能由函数存在推断真实调度完成。
- download 经过 load/fresh、download permit，仅重取 succeeded frozen IDs 且 downloading=true，current projection 的同一指纹不符拒绝 EXPORT_CHANGED：[admin-data-jobs.ts:720](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L720-L768>)。

## 聚焦检查与反向证据

CSV 真实 sink 的 headers 与每个 cell 均调用 dataCsvCell：[admin-data-jobs.ts:807](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L807-L822>)。callee 对前导空白/控制字符后的 =、+、@、- 和前导 tab/CR/LF 加 apostrophe，同时双写引号并整体 quoting：[admin-data-model.ts:90](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-model.ts#L90-L98>)。这构成 sanitizer 到 sink 的静态正向证据，本轮没有具体可达 bypass，不列 candidate。

partial retry 只从 failed 子集读取 target_id，export 沿用原 filters 但 capture 加精确 ANY(ids)；缺项返回 RETRY_SELECTION_CHANGED：[admin-data-jobs.ts:672](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L672-L701>)、[admin-data-jobs.ts:179](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L179-L184>)、[admin-data-snapshot.ts:137](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts#L137>)。确认子任务还重验 parent revision/fresh 与单子任务条件：[admin-data-jobs.ts:411](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L411-L425>)。成功项未被纳入重试。部分下载要求 accept_partial=true：[admin-data-jobs.ts:735](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L735-L743>)。

撤权/并发变化的拒绝点：fresh 重验 authorize/accessHash/expiry（[admin-data-jobs.ts:293](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L293-L302>)），worker 转 needs_authorization（[admin-data-jobs.ts:895](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L895-L905>)），下载重验权限与 current projection。实际 readScope 读取 bindings 并拒绝无可读 scope，userField 同时包含 noDeniedMembership：[admin-directory.ts:109](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L109-L116>)、[admin-directory.ts:134](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts#L134-L140>)。过期检查和擦除快照见 [admin-data-jobs.ts:853](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts#L853-L877>)。这里只证明已读 caller/callee 的显式门禁；更深层锁与 session 实现不冒充已核验。

## Unknown actual / 边界

- 未读 advanceAdminDataJobs 的外部注册/调度 caller；真实异步触发未核验。
- 未读 bindings、permit、requireSensitiveAdmin、lockAdminAccess 等更深实现；并发撤权锁序、当前 session 完整语义未知。
- 未读 db.tx 与 canonical/hash/seal/unseal 实现；数据库事务与加密原语正确性未知。
- 未运行任何动态验证，所有资源/字段/角色/并发/规模矩阵仍开放；只选 users source。

实际五文件：中央 SRS，以及 [admin-data-jobs.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-jobs.ts>)、[admin-data-snapshot.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-snapshot.ts>)、[admin-data-model.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-data-model.ts>)、[admin-directory.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-directory.ts>)。没有全 root glob，没有继续切 callee，没有第六文件。

已 confirmed 的 email/name 脱敏与 shared projection 修复不重复报；215 published54/20、220 独立 privacy 开发不变。原102/32/89、061–072未定、059 optional、REQ095 原12accepted 均不变；本报告不关闭完整 qualification。
