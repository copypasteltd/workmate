# M209-FILE-ROOT01 独立反证

## 结论：qualified（静态 root 重绑定成立；实际攻击者能力与环境未动态验证）

本次仅对实际产品仓库做源码只读检查，唯一写入为本报告及同名 JSON；未运行 PoC、测试、API、服务、虚拟化或修改源码。没有把“无动态证据”改报为 absent，也没有宣称远程匿名可利用或 OS 提权。

REQ-037 原文要求“通过用户选择授权文件或目录，撤销后不再使用”，见 [01-srs.md:159](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L159>)。实际 picker 进一步明确 read-only 只允许 selected-folder files，见 [main.ts:538–555](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L538-L555>)。

### 能成立的最小静态反例（不是执行过的 PoC）

1. 用户正常选定真实目录 R；LocalFiles.grant 确实先 realpath(root)，再保存 canonical **路径字符串**，并非从未 canonicalize（[files.ts:121–130](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L121-L130>)）。Grant 仅 id/root/label/operations/expires_at，没有保存 root dev/ino 或持有目录 handle（[files.ts:14–20](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L14-L20>)）。
2. 在授权未撤销、未过期时，同 OS 用户身份的进程若具有 **替换 R 目录项及其父目录相应权限**，可先把原 R 移开，再把原 canonical R 路径换成指向未选择目录 S 的 junction/symlink。必须替换已保存的 canonical R，不是只切换选择时某个已被 realpath 消除的别名。
3. 后续新的有效 file.read(grant_id, path=p, request_id) 进入 resolveInGrant；第70行重新 realpath(R)=S，第71行 target=S/p，第73–76行的范围比较以当前 S 为基准。第78–87行遍历的是 S **以下**的 parts（p），未检查原 R 自身；S/p 是普通文件时，第93–95行仍判在当前 S 范围内（[files.ts:70–96](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L70-L96>)）。这不是必须抢在两个 await 之间的窄竞态；替换在命令前完成即可。
4. 执行读取普通 S/p，返回 base64 字节（[files.ts:158–202](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L158-L202>)）。最终 O_NOFOLLOW 只针对最后打开的目标；此时 target 已是 S/p 的普通路径，不能重新绑定到原 R 对象。

### 上游反证与实际边界

- **授权入口真实可达**：picker 调用 files.grant；Desktop IPC 在 token/localAccessReset 后直达 files.execute（[main.ts:826–837](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L826-L837>)）。云端设备命令仍需要已配对租户、可信命令 key 和有效签名，然后 payload 进入同一 files.execute，结果经 /result 返回（[main.ts:585–648](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L585-L648>)）。本报告没有声称绕过签名/设备配对。
- **原生扩展另一个真实入口**：注册 origin 检查后 grant.choose 调用同一 LocalFiles.grant，普通消息走 files.execute（[native-host.ts:34–80](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-host.ts#L34-L80>)、[native-host.ts:82–103](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-host.ts#L82-L103>)）。未证明任意扩展或网页可绕过 origin 检查。
- **撤销有效但不反证本候选**：grant 在执行时检查存在、expiry、operation，撤销删除记录；账户变更 revokeAll（[files.ts:133–164](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L133-L164>)、[main.ts:157–162](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L157-L162>)）。这些分支没有由文件系统 root 对象替换自动触发。候选前提是授权仍有效。
- **序列化不是目录 pin**：LocalFiles serial/exclusive 控制本应用 journal 并发（[files.ts:98–115](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L98-L115>)、[main.ts:114–118](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L114-L118>)），不阻止另一个同用户进程改目录。
- **full-access 不自动扩大 file capability**：LocalFiles Grant 只有操作数组，不含 local-agent mode；full-access 通过独立的 LocalAgentController.permission 和独立提示授权（[local-agent.ts:831–855](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-agent.ts#L831-L855>)、[main.ts:212–226](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L212-L226>)）。完整本机权限是用户可另行授予的功能，不能用来否定仅选 R 的独立文件授权边界。
- **相邻 identity 防护确实存在，但未应用于本 LocalFiles 路径**：schedule 文件帮助器 directoryIdentity/verifyDirectory 拒绝目录 symlink，比较 canonical、dev/ino（[local-schedule-files.ts:22–40](<D:/dev/copypaste/企业agent/workmate/desktop/src/local-schedule-files.ts#L22-L40>)）。本结论来自已读的 LocalFiles caller→callee 路径，而非因全仓搜索未命中就宣称不存在任何保护。

### 威胁模型限定 / 为什么不是“机主可做一切所以没问题”

- 必须有一个仍有效的 R grant，且读取端有正常使用该 capability 的权限；攻击者还必须能改变 **canonical R 目录项**，并让桌面用户 token 能读取 S/p。不能用远程 file.read API 本身来证明它同时具备更换 R 的权限。
- 如果操作者就是主动想向云端披露 S 的机主，那么它本可重新选 S，不产生新的机主权限；这限制严重性。
- 但选目录 capability 的接收者（云端已授权命令方、受限 renderer/扩展）原本只被授权 R。一个同用户的本地修改者或用户无意目录调整把 R 重绑定到 S 后，桥接返回 S/p，跨越的是 **用户已选范围→文件桥数据接收方** 的应用授权/披露边界，不是 OS UID/admin 边界。不能把桌面进程拥有读 S 的 OS 权限等同于用户已向该 capability 授予 S。
- 本次源码证明该静态路径不阻挡完成在前的 root 替换；没有验证具体 Windows ACL、junction 创建权限、杀软、真实安装目录是否可替换，也没有证实某远程对手具备本地协作修改者。因此总体用 qualified，而不是无条件 confirmed/高危远程利用结论。

## 最小修复建议（未实现）

1. grant 时捕获 canonical root 和可信目录对象 identity（dev/ino 或 Windows volume/file id），拒绝不稳定/非目录/root symlink；保存版本化 identity，不能把 legacy root 字符串在首次 execute 时自动重基准成新授权。
2. 每次 execute 在 cached-result 返回前，验证 root 本身仍是目录、不是 symlink/junction、realpath 与原 canonical 相同且 identity 相符；不符则拒绝并要求重选。普通目录被移走又用不同普通目录替换也应拒绝；仅比较 canonical 文本不足。
3. 保留所有现有子路径拒绝、expiry/revocation/create-only 限制；不通过扩大路径范围或 full-access 绕过。本修复不修改 LocalAgent full-access 语义。
4. root 检查与实际文件 IO 之间仍可能发生主动竞态；若要求抵御持续同用户并发替换，应以根目录 handle/平台原语做相对、安全的打开并校验身份，而不是宣称新增 lstat 前后检查完全消灭 TOCTOU。此项是残余风险设计说明，不是本次另报新漏洞。

## 新测试方案（只提出，未写/未跑）

- 首次授权 R 后原路径更换为 S 的 Windows junction / POSIX symlink：fresh file.read 和 file.list 均拒绝，不泄露 S；write grant 下 create 同样拒绝。
- R 换成普通新目录（相同字符串、不同 inode/file id）也拒绝；只改变 R 内普通文件内容不应错误撤权。
- 首次选中的别名已 canonicalize：只 retarget 原 alias 不该误判为切换已保存 canonical root；该负例区分已存在的 realpath 防护。
- cached request 在 root identity 变更后不得返回 retained bytes；legacy 无 identity grant fail-closed，不能静默补 pin。
- 回归原子路径拒绝（..、绝对路径、ADS、子目录 symlink/junction）、expiry、revoke/revokeAll、write create-only；独立 local-agent full-access 不自动影响 LocalFiles。
- [files.test.ts:19–78](<D:/dev/copypaste/企业agent/workmate/desktop/tests/files.test.ts#L19-L78>) 已读范围使用 await f.grant(root)，不是直接同步构造 newGrant；本次未遍历所有外部 consumers，因此改 newGrant 签名之前仍应全量检查调用方，不能先断言兼容或 absent。

## 证据与覆盖

读取实际 workmate/desktop 实现；analysis/native-sources 只通过路径发现而未当权威源码。最初根下 desktop/src 路径不存在后按 glob 定位实际 workmate/desktop；请求中 picker530/命令600 是近似位置，当前源码精确位置分别538/600/833。检查了 files.ts 全文、main 初始化/授权/命令/IPC片段、native-host 调用段、local-agent permission、schedule identity 实现及需求原文。未全面审计 backend 设备入队授权、真实 renderer XSS 可达性、OS filesystem contract、全部测试或其历史；没有把这些未查项当“缺失”。
