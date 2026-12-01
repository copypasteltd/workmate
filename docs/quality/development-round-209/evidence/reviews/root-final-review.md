# M209-FILE-ROOT01 只读 final review

## 最终结论：fixed-static-bounded；总体 qualified，非全安全 / 非运行验收

原 canonical 根的命令前链接／普通新目录替换，以及本次具体发现的 **同一 LocalFiles 实例内** late-write unknown 保存故障回退旧 success / 重新 IO 序列，均已读取最终冻结代码确认修复。**当前没有该 bounded sequence 的 confirmed open blocker；这不代表所有持久化故障、跨实例／跨重启或强主动 TOCTOU 已闭合。**

本 reviewer 仅只读审查源码与测试，未执行测试或构建。唯一写入为本报告及 [root-final-review.json](<D:/dev/copypaste/企业agent/analysis/development-209/root-final-review.json>)。

## Scope 与必要权限前提

- 原反证基线：[root-refutation.md](<D:/dev/copypaste/企业agent/analysis/development-209/root-refutation.md>)。审查对象为 [files.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts>)、新增 [file-grant-root.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-grant-root.ts>) 及新 root FS suite；实际 helper 名不是 newfile-grant-root。
- 原问题：有效授权 R 的 **已保存 canonical 路径**被提前换成指向 S 的链接，或同路径不同 identity 的普通新目录后，fresh read/list/write 或 cached 结果越过用户选定范围。
- 必需前提：同 OS 用户修改者对 canonical R 目录项及其父目录具备替换／rename 权限；调用方本身有使用有效 grant 的权限；桌面 token 对 S 有相应 OS 读写权限。这里是“用户选定范围 → capability 接收方”的应用授权边界，不是绕过 OS ACL、设备签名／配对或远程匿名提权。

## 已读冻结身份

下列 Git blob identity 由只读 git hash-object 获取；不是测试结果，也不是 owner 的 SHA256 转述：

| 已读文件 | 最终 Git blob |
|---|---|
| [files.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts>) | a79d75070fa06e1c890dd9ecb71e7027a38a261c |
| [file-grant-root.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-grant-root.ts>) | 640cb9b6b6f7deb4703373e2d45b834dce809d3c |
| [file-grant-root-209-v1.test.ts](<D:/dev/copypaste/企业agent/workmate/desktop/tests/file-grant-root-209-v1.test.ts>) | ab3fae9ac72ed14e030c165c274b214e2f6d50da |

## fixed：根 identity 与授权门

1. **Private journal pin**：protocol=1，canonical 与 root 对应，dev/ino 字符串来自 bigint lstat；拒绝非目录、链接、无效 ino、前后 dev/ino 改变及 realpath 不一致。[helper:5–34](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-grant-root.ts#L5-L34>)、[helper:64–72](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-grant-root.ts#L64-L72>)。
2. **新 issuance 真实 capture、旧 loaded 无补 pin**：newGrant 保持同步直接返回，默认调用真实 captureRootIdentitySync；异步 .grant capture 后传入 pin；loaded missing/malformed identity 在 execute/grants fail-closed，不在首次使用时自动升级。[files:37–51](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L37-L51>)、[files:127–147](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L127-L147>)、[helper:37–59](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-grant-root.ts#L37-L59>)。
3. **publicGrant/grants 无完整 root/identity 泄漏**：publicGrant 去除两项 private 字段，grants 先过滤 expiry/identity 再输出；basename label 是原有产品信息。[files:37](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L37>)、[files:127–135](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L127-L135>)。
4. **每次 cachedreturn 前门**：command expiry、grant expiry/revoke/operation、root assert 均在 previous.result 前；同 request 的 in-memory unknown fence 更早拒绝，但不返回任何 cached 数据。[files:165–195](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L165-L195>)。
5. **IO 后 / 保存后再检**：持续到后检的根改变不返回 read/list bytes/result，write 已产生可能效果则转 unknown。[files:221–232](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L221-L232>)、[files:289–311](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L289-L311>)。
6. **unknown 不被 count/byte 裁剪删除**：两种 pruning 均排除 outcome=unknown；2000 bound 取 journal unknown 与 instance Map keys 并集，不因 memory fence 而绕过。[files:199–203](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L199-L203>)、[files:295–303](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L295-L303>)。
7. **原门未扩大**：相对路径／绝对路径／ADS冒号／NUL／..／设备名／尾点空格、child link 拒绝保留，read O_NOFOLLOW+regular-file+大小门、write wx/create-only 保留。[files:53–102](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L53-L102>)、[files:252–287](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L252-L287>)。

## confirmed → fixed-static-bounded：SAVEFAULT 具体 blocker 复核

### 发现历史（保留，不抹去）

原冻结 blob 7f4e123f5f5848c8d1e63fd2e29b3d661b0a95f7 中，保存 success 后 root 再检检测 late 替换，却吞掉 unknown tombstone save 失败；恢复原 root 后，同 request 可加载旧 success 并返回，或者未知记录未落盘而重新走 IO。此代码 gap 静态 confirmed，实际影响还需要上述本地替换权限及持久化故障，未执行 PoC。已即时双报 lead + root-implementation，owner 认可，lead 定点授权修复；reviewer 未改源码。

### 最终代码实读闭合的有限序列

- [fields:106–110](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L106-L110>) 的 uncertainWrites Map 与 writesFaulted 在实例内保留；[unknownWrite:205–219](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L205-L219>) **先同步 set(request,digest)、写 j.unknown、置 fault latch，后 await save**。因此 unknown 保存失败不能取消已知的不确定性。
- [precache:182–195](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L182-L195>) 在任何旧 success cachedreturn / fresh IO 前拒绝 fenced request；不同 digest 也拒绝，不能通过改 grant/input 复用该 ID。
- [new-write gate:197–203](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L197-L203>) 在 unknown 记录持久化故障后拒 fresh write；已授权且不涉及 unknown ID 的 read/list 可继续。fault latch **不被 revokeAll 或重新 grant 清除**，比“重新授权就解新写锁”更保守；不能在报告声称已提供恢复解锁流程。
- [success-save catch:305–308](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L305-L308>) 将实际 write 后 success 持久化故障也交给同一个 unknownWrite，不只处理 root 改变分支。
- [revoke/regrant:137–163](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L137-L163>) 没有清掉 instance Map/latch；不会通过显式重新授权释放该实例中已知 unknown ID。

因此原“旧 success 留存 → 还原 root → 同实例同 ID 返回 success／重新 IO”路径在最终快照被阻断。**这里只确认同一 LocalFiles 实例的有限修复；没有把它偷换为进程-wide、跨 native-host／desktop 实例或任意崩溃重启的 durable 幂等保证。** constructor 仅 load/save/exclusive；未添加未知 sidecar 路径。

## 新旧测试 / fixture：只读，不计 pass

- [new root suite](<D:/dev/copypaste/企业agent/workmate/desktop/tests/file-grant-root-209-v1.test.ts>) 当前共 **14 实例（原12 + fault2）**，真实 node:fs；Windows junction / POSIX symlink 创建失败没有 skip 分支。根替换、cached/fresh read/list/write、alias、还原原对象、legacy、原路径门、late IO、pruning 与 invalid-root 均有方案。
- [fixture:10–36](<D:/dev/copypaste/企业agent/workmate/desktop/tests/file-grant-root-209-v1.test.ts#L10-L36>) 在固定 base 下 mkdtemp(UUID-prefix) 独占 home，close 仅 rm(home)，不 rm(base/父目录)；root/other/held 与所有链接 target 均在该 home。未见误删 unrelated 目录的源码路径。URL ../../.data 实际位于 workmate/.data，仍属允许工作根。未实际验证 Windows rm 语义，不许把此审查算动态证明。
- [new fault cases:207–249](<D:/dev/copypaste/企业agent/workmate/desktop/tests/file-grant-root-209-v1.test.ts#L207-L249>) 覆盖：先有 persisted success + late root 替换 + unknownsave fail，以及 success/unknown 两次保存均 fail。还原 root 后删除真实 effect file，再执行同 ID 并断言文件未重建；拒 unrelated fresh write、允许普通 read/list、revokeAll/regrant 仍拒旧 ID。这是 **真实 FS + 注入保存函数故障**，不是实际磁盘 ENOSPC/崩溃实验。
- [prune case:193–205](<D:/dev/copypaste/企业agent/workmate/desktop/tests/file-grant-root-209-v1.test.ts#L193-L205>) 有 count/2000 bound 用例；未见 >16MB 强制触发 byte loop 的独立用例。byte 保护结论来自实读分支，不算动态覆盖。
- 旧同步消费者 [nativeRemoval:176–195](<D:/dev/copypaste/企业agent/workmate/desktop/tests/desktop-removal.native.test.ts#L176-L195>) 对已创建真实目录直接 newGrant 后 JSON 序列化；当前 API 同步 capture 并直接返回，静态兼容。[old fixture:32–43](<D:/dev/copypaste/企业agent/workmate/desktop/tests/desktop-removal.native.test.ts#L32-L43>)、[old files cases:19–78](<D:/dev/copypaste/企业agent/workmate/desktop/tests/files.test.ts#L19-L78>) 已读，git diff 未见改这两旧测试。未由 reviewer 运行 nativeRemoval；最终 bundled host 是否与新版一致由 lead 构建回归验收。

## qualified remaining / 明示边界

1. **强主动同用户 TOCTOU**：有能力在多个 await 之间反复 swap/restore 的修改者，不在 bounded lstat/realpath 身份前后检查的完整防御保证内。[helper:62–63](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-grant-root.ts#L62-L63>) 明示并非 root-relative kernel handle。本批不把巨大 kernel-handle 框架追加为 mandatory。
2. **全持久化失败后的跨实例／跨重启**：unknown 若完全无法落盘，Map/latch 仅存在当前 LocalFiles 实例；新对象／另一个进程可仍读旧 success 或空记录。[fields:106–110](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L106-L110>) 明示无 crash guarantee。不能写“durable noreplay 已在任意 restart/storage fault 下保证”。这是未闭合的保证边界，不因 boundedfix 而假装全安全；本次按 lead 指定不继续扩造 sidecar/writeintent 子系统。
3. 恢复 **同一原目录对象**会恢复根有效性是明确语义；普通新目录不可自动冒充原授权，旧 loaded legacy 不升级。

## 执行记录 / 交接

- 本 reviewer 实际只做 read/glob/grep 和只读 git status/diff/hash-object；未修改 source/新旧 tests，未运行 tests/typecheck/build/服务/API/PoC/虚拟化/push，无浏览器操作。
- lead 在 fault 修复前转述主 type+renderer/rootfocused44（含原新12）通过、six-build/nativeRemoval 已启动；owner 转述 fault 后 node--check exit0。**本 reviewer 没有读取这些执行原始日志，也没有执行它们；尤其不能把旧44结果挪作新增2 fault 用例的 pass。**
- 此 final review 的 bounded code blocker 已 readback 更新为 fixed-static-bounded；14 测试及最终构建／运行验收仍由 lead 统一完成。任何源码变更使上述 blob 过时，不能继续复用此快照的 final 结论。

## Postfix readback / 最终保存

- **active_blocker=false，仅限本报告实际复核的同一 LocalFiles 实例 SAVEFAULT 序列**；修前 confirmed finding 保留在上文，不抹去。不是跨实例／跨重启、全持久化故障或全安全闭合。
- 最终 readback 基于上述 a79d750 / 640cb9b / ab3fae9 三个 Git blob；没有修改 source/tests。
- 归档更新：lead 最新消息转述 **postfix rootfocused-v2 46/46 pass，包含新14 FS 实例（其中2个storagefault）**；本 reviewer 未执行测试、未读取此次 raw，不计独立 pass。更大完整回归实际数量和状态仍以 lead raw 为准。
- JSON 已新增明确的 post_fix_readback 节：active_blocker=false 限同实例有限序列；原 finding 与原三文件快照保存在 history/historical_snapshot_preserved。最终源码 SHA256 29e19fbd9dab6f8ece32b6c3f548736bbfb9148e31ce4966dd96952fb1f6665d 来自 owner/lead 转述，独立实读身份以本报告 Git blob 为准。
