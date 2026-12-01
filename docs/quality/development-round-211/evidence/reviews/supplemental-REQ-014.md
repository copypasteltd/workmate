# REQ-014 — 211 轮补充只读 slice

## 结论
- **0 finding，0 new candidate；partial 覆盖，不是完整 REQ 验收。** 未独立声明安全漏洞或实现/测试 absence。
- 聚焦 Web 一条真实素材 caller → resumable create/part/complete → currentACL/replay → checksum → asset SQL；只读现存断言，**未运行任何测试**。
- 211 后端冻结保持；未改产品、测试、脚本、catalog，未启动进程，未调用 DB/API/服务/浏览器/虚拟化/push。仅写本报告和 [JSON 记录](<analysis/development-211/supplemental-REQ-014.json>)。原生 PG 复验由其他 agent 独占，本记录不借用其结果。
- **时间盒偏差如实记录**：03:34:20 开始，03:39 左右停止源码扩读，03:43:29 写出报告；报告撰写已超出八分钟收口目标，03:45:19 收到时间采样后仅更正这项记录并立即结束。未因超时继续扩查。

## 权威与身份保持
权威 [SRS:136](<workmate/main/docs/requirements/01-srs.md#L136>) 原文：文件传输：上传支持大小/类型/校验与完成确认；下载校验项目权限；过期链接、损坏文件和上传中断明确提示。

按 [current-scope](<workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json>) 的 requirements 中仅解析 REQ-014（索引13），没有整份 dump。原 **102 records / 32 groups / 89 confirmed mandatory** 不变；REQ-014 P0、confirmed_mandatory、组23、owner **上传/客户端负责人＋QA** 不变。original_bounded 与 full_scope 均继续 open；本轮无 close、无重分类。B06/B09、DEC-03 保留。

原 close criteria 原样保留：**批准路径实际大小/SHA一致、续传不重复版本/预留、撤权有效、内存磁盘并发受限；例外入口明示限制/降级。** 原 remaining 包括 1GiB/100MiB 真实实传续传、异常/撤权/磁盘满/并发/各端内存/生产对象存储，以及 NATIVE-DEV-02 扩展门槛决策；不把这些外部或完整验收开放项改写为本次代码缺失。

## Actual spec → caller → callee/SQL → testassert
1. **具体 caller**：[main.tsx:1801–1811](<workmate/web/src/main.tsx#L1801-L1811>) 的 Upload material 模态框调用 ResumableUpload，完成回调刷新列表并关闭；不是根据组件名推断所有入口已接线。
2. **客户端协议**：[resumable-upload.tsx:58–217](<workmate/web/src/resumable-upload.tsx#L58-L217>) 按4MiB增量计算整文件SHA；先持久化请求键再发 create；GET既有session后仅对不同SHA的part POST；complete传整文件SHA/size后才 onDone。取消/暂停和普通错误分流可见。w.base 与 api helper 内部本次未追。
3. **first replay 当前授权**：[uploads.ts:189–260](<workmate/backend/src/uploads.ts#L189-L260>) 中 projectAccess(write) 在 replay 前；[access.ts:99–137](<workmate/backend/src/access.ts#L99-L137>) 用 actor/action/key 锁、canonical输入hash、revoked/conflict guard 返回旧结果或执行新效果。未据此承诺在飞行撤权的线性一致性。
4. **part/complete ACL**：[session:64–118](<workmate/backend/src/uploads.ts#L64-L118>) 每次建立当前tenant/project写权限，取得session行锁后再次查project写权限，检查私聊owner及过期/取消；[projectAccess:7–78](<workmate/backend/src/access.ts#L7-L78>) 实读当前membership/user/authVersion、project非归档和project_members角色。tenant owner/admin是显式高权限路径。
5. **part/complete checksum与replay**：[uploads.ts:323–525](<workmate/backend/src/uploads.ts#L323-L525>) part核base64/SHA、索引和实际长度，同片同SHA可重传，不同SHA409；complete先 session/currentACL 与manifest一致性，再进入completed结果分支；pending路径复核磁盘part SHA、整体SHA/size和类型头，再写asset/result。并非仅信任客户端hash。
6. **保存callee/SQL**：[storage.ts:319–466](<workmate/backend/src/storage.ts#L319-L466>) saveAssetFile→saveAssetContent；existing asset FOR UPDATE、expected_version校验、递增版本、asset_versions关联sourceUpload；新asset再建version。putFile与capacity更深callee未完整追踪，不能独立宣称运行时exactly-once/完整对象存储正确性。
7. **存在断言不等于本次通过**：[platform.test.ts:1470–1706](<workmate/backend/tests/platform.test.ts#L1470-L1706>) 明确assert：create同key同id；缺片complete409；错part hash422；同part重复200/换字节409；并发complete同asset且版本count1；SHA及下载返回值；MIME/wholeSHA错误；expiry/cancel410；撤tenant membership后complete404。测试标题含project revocation，但本段actual操作是tenant membership removed，**不升级为project_members撤权或所有replay排列覆盖**。fixture实字节为29MiB+11；1GiB仅manifest被接受，不是1GiB实传。

## Proof（8条封顶）
| ID | actualfile / testassert片段 | 本次用途 |
|---|---|---|
| P1 | [01-srs.md:136](<workmate/main/docs/requirements/01-srs.md#L136>) | 权威单REQ |
| P2 | [main.tsx:1801–1811](<workmate/web/src/main.tsx#L1801-L1811>) | 真实caller |
| P3 | [resumable-upload.tsx:58–217](<workmate/web/src/resumable-upload.tsx#L58-L217>) | 客户端create/part/complete及重试 |
| P4 | [uploads.ts:64–118](<workmate/backend/src/uploads.ts#L64-L118>) | session当前ACL/锁/expiry |
| P5 | [uploads.ts:189–260](<workmate/backend/src/uploads.ts#L189-L260>)、[285–525](<workmate/backend/src/uploads.ts#L285-L525>) | create与part/complete实际callee |
| P6 | [access.ts:7–137](<workmate/backend/src/access.ts#L7-L137>) | 当前ACL SQL与replay |
| P7 | [storage.ts:319–466](<workmate/backend/src/storage.ts#L319-L466>) | 保存和version SQL |
| P8 | [platform.test.ts:1470–1706](<workmate/backend/tests/platform.test.ts#L1470-L1706>) | 上述存在断言，未执行 |

## 已读辅助上下文与查找限制
辅助只读：[016-resumable-uploads.sql:1–24](<workmate/backend/migrations/016-resumable-uploads.sql#L1-L24>) 的tenant/owner RLS与part键；[db.ts:24–63](<workmate/backend/src/db.ts#L24-L63>) 的事务与tenant/actor配置；[resumable-upload.tsx:249–309](<workmate/web/src/resumable-upload.tsx#L249-L309>) 的error/progress/pause/cancel UI。它们不是额外验收proof。Desktop同名组件字节摘要与Web不同，仅比较字节，未读差异来宣称等价。

最初backend分支根的upload glob在30秒超时，无结果未使用；后续收窄至src/tests及Web/Desktop准确源码目录。没有全root glob。grep返回的其他测试名称、download symbol只是locator，不作为absence或完整实现证据。

## 未查 / unknown（不得据此认定absence）
- 下载项目权限、过期链接/损坏下载的完整actual caller/callee链。
- create同key重放、part重传、already-completed结果重放分别在project_members撤权/降级后的所有排列；飞行中撤权的时序/事务线性一致性。
- requireUser/api helper全部内部、task/private conversation更深helper、全部migration/erasure组合。
- 其他Web入口、Desktop差异与native路径、Extension门槛承诺。
- 1GiB/100MiB真实传输、续传、全部OS峰内存、磁盘满/断线/并发/生产对象存储。

**收口：0 finding + partial覆盖；本次无candidate需反证，不形成漏洞或absence结论。原REQ-014完整验收保持open。**
