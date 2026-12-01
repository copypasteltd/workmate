# R210 文件写前意图独立只读审查

## 结论：qualified-static-bounded；新状态机与协作进程锁已读回，未计运行验收

本次从 2026-12-02 00:31（Asia/Taipei）开始，原定 8 分钟；因 lock/helper 最终落盘读回延至约 00:41 收口，不冒充准时 8 分钟。新 write-ahead 实现已实际落盘并整段 readback；**未发现所读新意图状态机中的具体自动重写 blocker**。这不是全面安全、测试通过、掉电安全或恶意同 OS 用户防护结论。

已确认并双报的旧跨进程锁 double-stale-reclaim race，现已在 guard 修复落盘后独立读回，状态为 **fixed-static-bounded，active_blocker=false**，仅限全部使用新协议的协作进程。历史 finding 保留，不抹去；不是动态测试通过。最终证据见末尾 lock readback。

本 reviewer 唯一写入：[intent-review.md](<D:/dev/copypaste/企业agent/analysis/development-210/intent-review.md>) 与 [intent-review.json](<D:/dev/copypaste/企业agent/analysis/development-210/intent-review.json>)。未修改 source/tests；未执行 tests、typecheck、build、API、服务、虚拟化、PoC 或 push，无浏览器调用。

## 规格及方法

- 任务本轮直接指定的 write-ahead / restart / same-ID / metadata / exclusive 不变量。
- [产品恢复合同:77–85](<D:/dev/copypaste/企业agent/workmate/docs/docs/technical/125-controlled-publishing-and-native-media.md#L77-L85>)：外部写先持久意图，未知不盲目重发，原键查询不新建第二次写，恢复数据库不代表外部效果未发生。
- [209 最终审查:59–63](<D:/dev/copypaste/企业agent/analysis/development-209/root-final-review.md#L59-L63>) 明确旧保证仅同实例 Map/latch，不含跨实例／重启，主动 swap/restore 不强制扩成巨大框架。
- 已加载 security-review、spec-to-code-compliance（并读取 domain notes）；本 delegation 深度为 0，不能运行技能要求的额外独立 fanout/refuter；因此这是指定范围的单 reviewer 静态反证，不伪称完整 spec-compliance 流程或独立动态验收。

## 实读代码身份

Git hash-object 只读采样；不是运行证明。真实独立仓库是 desktop。最初一次 git status 在上级 workmate 报 not-a-repository，已保留且随后在正确仓库重做，未把组合命令最后 hash exit0 当作前条 status 成功。

| 文件 | Git blob |
|---|---|
| [files.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts>) | 893bcab27adbbb539b1bd6005fefeacde79a7afc |
| [file-write-intents.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-write-intents.ts>) | bb2bb58c7414b5fa3194a8dd44075460602705fe |
| [lock.ts（最终读回）](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts>) | 58839e699193a74f81353cf2222dc8c0a1167e18 |
| [vault.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/vault.ts>) | 77abcaa511e22cec37135fcb4e0c83980e576fb6 |
| [main.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts>) | bc0563c1c6ff1f37979c042bc1144830b0a3193e |
| [native-host.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-host.ts>) | 07d122a9874ff850989efb5614b4b07c5d3ebe35 |
| [file-grant-root.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-grant-root.ts>) | 640cb9b6b6f7deb4703373e2d45b834dce809d3c |

## 新写入协议：实读成立的有限不变量

1. **持久化失败→零用户文件效果仅能在 open 前断言。** [files:248–275](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L248-L275>) 先校验内容、插入 prepared、await save ACK、fresh load 验证同 digest/grant/rootHash/prepared；随后再查有效期、当前 grant、root 并重新 resolve 子路径，才 open(create-exclusive + nofollow)。prepare save/readback 失败只设置实例 fault fence，不到用户文件 open；不把 post-effect save fault 说成零效果。
2. **prepared 重启绝不自动新写。** [files:184–204](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L184-L204>) 先当前权限/root，再读 intent；prepared/unknown 在任何 completed receipt 之前拒绝。changed operation、输入、grant 或 rootHash 也拒，不能换参数复用 ID。
3. **success 采用三次保存的两阶段结果提交。** [files:293–336](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L293-L336>)：完成 IO 后先存 completed result、intent 仍 prepared；fresh load 验证 exact minimal result；root 后检通过后才写 succeeded + minimal result。final save 抛错仅允许 read-only exact succeeded proof 作为原操作成功证据，否则同步 Map fence + unknown 持久化尝试；无 new open/retry。最终 commit 后不递归 rootcheck 是已声明线性化点，不能扩大为 actively-swapping root 安全。
4. **failure ACKloss 也不变 newwork。** [files:274–291](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L274-L291>) EEXIST 将 intent 置 not_performed；save 失败仍原 prepared，之后同 ID 始终拒绝并要求新的显式 ID。成功 open 后 writeFile/sync/close 任一失败，即使 root 未变也 unknown，不只处理 late-root 分支。
5. **持久化 unknown 失败不抹掉已知不确定性。** [files:212–230](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L212-L230>) 先 Map，再 intent unknown/completed unknown，再 await save；失败留 latch。准备成功后的任何进程重启只应看到 prepared/unknown/已证 succeeded，而不是全无记录；这里依赖 store 不被外部回滚/删除及正确 exclusive。
6. **prune/revokeAll 保留 fences。** [helper:52–80](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-write-intents.ts#L52-L80>) 全部状态的 intents 不自动裁剪，2000/2MB 预先拒绝；[files:157–166](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L157-L165>) revokeAll 清 grant 和 plaintext read/list result，但保留全部 intents、null-result legacy unknown，且将无 intent 的 validWriteResult 旧 success 降为 digest/null/unknown 墓碑；[files:294–300](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L294-L300>) completed pruning 不碰新 intent map。保守地连 succeeded/not_performed 都占容量，后续可用性/人工整理不等于已有自动解锁。
7. **metadata 精确绑定且不复制敏感输入。** [helper:4–50](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-write-intents.ts#L4-L50>) whitelist 为 protocol/requestId/digest/grantId/rootHash/state/result；rootHash 固定键序列化 canonical/dev/ino，command digest 包含原指令；result 只 basename、bytes、created，不含完整 root、相对 path、args 或 write content。元数据仍在原加密 journal 内；普通 SHA256 不是防字典猜测承诺。
8. **legacy 不伪造新成功。** [helper:52–63](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-write-intents.ts#L52-L63>) 旧无版本无map只迁移空集合，不遍历历史补 intent；[files:199–204](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L199-L204>) 旧 completed 仍按旧 receipt 返回，不称为新协议 durable-success 证明。历史已裁剪且没有 fence 的旧 ID 无法事后追溯，不把迁移升级成历史 crash 保证。

## 全客户端路径、store/key/lock 与撤权

- [main:79–118](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L79-L118>) 与 [native-host:9–38](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-host.ts#L9-L38>) 在标准 Windows 默认配置、同一个绝对 COPYPASTE_USER_DATA 下使用同 folders.enc、同 vault/key.dpapi、同 folders.lock。main legacy safeStorage fallback 与 native-only CPVAULT1 的差异保留，native 不读得出旧格式即 fail-closed，不能宣称旧格式跨端成功迁移已动态验证。不同 env/不同相对 CWD override 不纳入同 store 保证。
- main 云派发 [636–640](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L636-L640>)、renderer [833–836](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L833-L836>)、native [82–104](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-host.ts#L82-L104>) 都进入同 LocalFiles.execute。serial 将 load→prepare→IO→finalsave 全 callback 包进 exclusive；grants() 是只读且不加同锁，不造成 load-save 覆盖，不应拿它作写互斥测试替代。
- 撤权经 [main:157–163](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L157-L163>) 队列 revokeAll；[native-session:215–224](<D:/dev/copypaste/企业agent/workmate/desktop/src/native-session.ts#L215-L224>) 本地 signOut 后触发 changed；[desktop-removal:224–234](<D:/dev/copypaste/企业agent/workmate/desktop/src/desktop-removal.ts#L224-L234>) marker 的写入也在同 exclusive 内。正确锁下不会用一份旧 journal 覆盖另一份撤权。
- 当前 main/native save callback 没有 StoreClosed/AccountWithdrawals 式“撤权后不准最后保存”的 guard；native 的 enabled check 仅在进入 callback 前，不阻止该 callback 内 post-effect unknown save。这使 in-flight 文件写仍能落最后 unknown，然后排队 revokeAll 撤 grant而保留intent。仅据此闭合这条持久化路径，**未宣称完整账户生命周期、异进程signout全部行为或任意进程被杀之后仍能保存**。

## 具体 blocker：旧 stale-owner 双回收破坏实际跨进程 exclusive

旧 lock（历史 Git blob 24228aeb1243cd55dccd14a07128718516c2d654，旧17–30行）的 read PID→kill(pid,0)→rm(path) 未序列化：A/B 均读取同一已死亡 holder 且得到 ESRCH；A 删除旧 lock，50ms 后重新获得目录并运行 callback；B 在旧判定后暂停更久，随后删除 A 的新 lock 并再 acquire。A/B 可以同时持有不同旧 journal 并最终相互覆盖，prepared record 也可丢失。旧 finally 无 owner/token 核对，可再删除他人的锁。

这是普通多进程加 crash-recovery 时序，不需要恶意同用户篡改；本 reviewer 静态 confirmed，未执行 PoC。已发送 lead + writer + store-tests；lead 已另派 lock owner。不能用“活 holder 两调用串行”或“单个死 holder可恢复”的 pass 当作 double-reclaim 已证。

lead guard 设计可在指定可信 peer 范围内成立：所有普通 acquire/release/reclaim 都先拿同 mkdir guard；读取死 owner、PID判断与删除都在 guard 中；callback不持guard；release核token；guard自身绝不自动stale回收，因此其崩溃永久fail-closed需人工恢复。只有代码落盘实读后才标 fixed-static-bounded；不要求此批追加巨大恶意同用户框架。

## 持久性及未核边界

- [atomicFile:342–349](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L342-L349>) 只有 temp writeFile→rename，无临时文件 fsync、目录 fsync、设备flush证明；[vault:62–83](<D:/dev/copypaste/企业agent/workmate/desktop/src/vault.ts#L62-L83>) 首次key wx写也没有 fsync。write result file 本身有 sync，不代表 journal namespace 或 key已掉电耐久。Save ACK+readback 仅为正常文件系统下的过程重启可见边界，不是 power loss/磁盘回滚/文件系统损坏保证。
- 同 OS 用户可读取/替换其配置并重放旧加密文件；DPAPI CurrentUser + GCM 验完整性，不提供反回滚计数或针对该同用户的隔离。缺文件 fallback 空集与外部删除／备份回滚不被本协议“自动修复为无效果”。
- 根检查仍为 bounded lstat/realpath，不是 root-relative kernel handle；反复主动swap/restore不在本批mandatory，不因其存在抹掉新prepared fence的普通崩溃收益。
- 实际加密跨进程 load/save、两个不同 request 的最终state并存、同ID只有一次effect、commit ACKloss、stale双竞争、StoreClosed/withdraw race 的动态测试归 lead/QA。r210-store-tests正在写fixture/tests，本review不计pass。

## Lock 最终 readback

已实际读取最终 132 行；Git blob **58839e699193a74f81353cf2222dc8c0a1167e18**。旧 double-stale finding 状态改为 **fixed-static-bounded，active_blocker=false**：

- [guard:75–82](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L75-L82>) 独占 mkdir，写 token owner；EEXIST 不读取／自动清理 guard，即使死 owner 或无 owner 也有界拒绝。guard crash/初始化失败需人工确认恢复，是明确可用性代价。
- [acquire/reclaim:85–110](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L85-L110>) 普通 lock 的 read-owner、ESRCH、removeOwned、replacement mkdir 全在同一 guard 内；第二个合规进程不能持旧判断删除第一个的新普通锁。
- [release:115–130](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L115-L130>) 长 callback 不持 guard；finally 重新拿 guard，按本实例 token 清理 ordinary lock。owner 无法识别、活 PID／PID复用均 fail-closed，不凭时间抢锁。
- [removeOwned:61–72](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L61-L72>) 检查 PID/token、仅 owner 一项；不 recursive rm，使用 unlink+rmdir。parent canonical/dev/ino/realpath 检查见 [31–45](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L31-L45>)。
- 注意 release 的 removeOwned(false) 被 released=true 吞掉，不能宣称 owner mismatch 一定报错；这里不删除别人的锁，剩余锁的可用性另计，未构成所读协作 peer 下的 replay 路径。
- 必须将主进程及 native-host 实际产物同时升级；旧已运行 peer 不理会 guard，混跑不在新互斥保证内。动态双竞争及构建归 lead，不计本 reviewer pass。
- helper 最终小幅收紧为 plain-object/null-prototype、state 必须 string、bytes 必须 number、insert clone，并在 prepare 为最终 minimal result 预留 2MB 容量；已重读 80 行并更新最终 blob **bb2bb58c7414b5fa3194a8dd44075460602705fe**。files 主体仍 **94806f5b2d6863712ce8dc5ec2c7c0ce8f371183**。源码再变需重审对应部分。


## 最后冻结补读

writer 在本报告首次交接后通知最终 freeze，已再次实读 [helper:36–80](<D:/dev/copypaste/企业agent/workmate/desktop/src/file-write-intents.ts#L36-L80>) 与 [execute:169–336](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L168-L336>)，并用 git hash-object 独立核对 files **94806f5b2d6863712ce8dc5ec2c7c0ce8f371183**、helper **bb2bb58c7414b5fa3194a8dd44075460602705fe**；lock **58839e699193a74f81353cf2222dc8c0a1167e18** 未变。新增 prepare 预留最终 result 容量仅收紧 open 前 gate，没有添加 replay 分支；bounded-static 结论不变。writer 转述新 suite14/root14/mapping 已落盘未运行，本 reviewer 仍不计 pass。

## Legacy revoke 定点补读（最新冻结身份）

lead 授权的最后补丁已实际读回 [revokeAll:157–166](<D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L157-L166>)：既有 unknown，以及 **无 intent 且 result 符合旧写成功最小形状** 的 completed 项，保留原 digest、清 result 为 null、置 unknown。没有生成历史 succeeded/prepared intent，不把旧成功升级成新协议证明；也不清 prepared/unknown。其余新 intent 状态保留。此为保守撤权封存，未见新增自动写路径。

最新独立 hash-object：files **893bcab27adbbb539b1bd6005fefeacde79a7afc**（349行）；helper **bb2bb58c7414b5fa3194a8dd44075460602705fe**、lock **58839e699193a74f81353cf2222dc8c0a1167e18** 未变。前节 94806f5b freeze 保留作历史，当前主要链接行号已按插入一行调整。writer 转述额外 legacy-revoke 用例落盘，未由本 reviewer 执行，仍不计 pass。**最终 qualified-static-bounded / active_blocker=false 不变，动态与权限/掉电边界不扩大。**
