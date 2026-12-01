# R210 lock monotonic-deadline 补充只读 readback

## 结论：qualified-readscope-no-open

仅对本轮 **monotonic deadline 变化、已持 guard 的安全收尾、release 核 token** 做静态复核，未发现这一增量范围内具体新增 blocker；active_blocker=false。不是全面锁审计或新增运行验收。

**当前实读：**[lock.ts](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts>) 共 **143 行**，独立 git hash-object 为 **94b78cd5bfe98c36b3e95e9befdcb02fda018edc**。原 [intent-review.md](<D:/dev/copypaste/企业agent/analysis/development-210/intent-review.md>) 所载 **58839e699193a74f81353cf2222dc8c0a1167e18 / 132 行只是旧快照，不是当前源码签收**。本次另写本补充，不改原报告、source、tests。

## 实读不变量

1. **等待预算使用单调绝对截止点，不按每次 IO 后再完整睡眠累计。** [4–12](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L4-L12>) 使用 performance.now()；pause 只睡 min(50ms, remaining)，预算到期不再睡。Acquire 截止点在初始化 mkdir/realpath/lstat 前建立，[35–39](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L35-L39>)，所以这些已用时间也计入等待预算，而不是每轮重新获得5秒。
2. **到期不再开始新的 guard 获取／普通锁获取尝试。** [tryGuard:80–88](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L80-L88>) 在 await validate 后、mkdir guard 前再检查 deadline；[acquire:108–123](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L108-L123>) 同时保留100次上限、绝对时间条件，拿到 guard 后若已到期则跳过 tryAcquire，仍进入 finally 清理已持 guard。不同 await 完成后不追加完整50ms睡眠。
3. **5秒是 admission/retry 预算，不是对已启动安全临界区的抢占，也不是硬实时返回上限。** 一旦 mkdir/owner 初始化或 tryAcquire 已在期限前开始，代码不使用 Promise.race/中断强杀来拆开临界区；已持 guard 的 removeOwned 收尾不受 deadline 打断，[112–120](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L112-L120>)。底层FS或事件循环卡住，或合法开始的临界区完成较晚，仍可超过5秒。Callback 本身不受此等待预算限制，[124–125](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L124-L125>)。不能把新实现宣传成“exclusive 函数总耗时≤5秒”。
4. **Release 有独立的5秒单调等待预算，拿到 guard 后完整安全释放。** [126–141](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L126-L141>) 在 callback 完成后创建 releaseDeadline；期限只限制重新获得 guard 的等待，不因 callback 较长而挤掉 release 预算。gate 已持有时始终执行 removeOwned(lock, owner)，finally 再 removeOwned(guard, gate)，即使中途跨过 deadline 也不遗留一个仅因计时器触发而未收尾的 guard。
5. **token 所有权门与无递归删除保持。** [66–77](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L66-L77>) 比对 pid/token、只允许 owner 一项、validate 父目录，随后 unlink owner + rmdir。Release 调用在 guard 内，[130–135](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L130-L135>)，未把 deadline 到期改成无条件删锁。既有细节仍保留：removeOwned(lock, owner) 返回 false 时 released=true，因此不能声称所有 owner mismatch 都会报错；它不因此删除别人的锁，本次未见由 deadline 增量引出的新 replay 路径。

## 必要保留边界

- [31–34](<D:/dev/copypaste/企业agent/workmate/desktop/src/lock.ts#L31-L34>) 明确协作式协议；guard 自身不自动 stale 回收。Guard 持有者崩溃、owner 初始化失败或 ownerless guard 均 fail-closed，仍需人工确认恢复。绝对期限只让等待有界拒绝，不自动修复这些状态。
- 全部 main/native-host peer 必须升级到同 guard 协议；旧已运行 peer 不理会 guard，混跑不保证互斥。新 deadline 不扩大为恶意同 OS 用户文件系统篡改防护。
- 原 write-ahead、process-restart 与 powerloss／恶意rollback 边界未在本次重审或扩大；本补充仅签收上述143行当前锁的指定增量。
- lead 转述 actual **19/19（8 store + 11 lock）通过且未放宽断言**；本 reviewer **未执行，也未读取这些 raw 日志**，记录为 lead-reported，不计独立 pass。

## 操作记录

只读 read、git hash-object/git diff；初次附带 glob 因30秒超时失败，不把它当“未发现文件”的证据，随后 read 精确输出路径确认不存在再创建。唯一写入 [本 Markdown](<D:/dev/copypaste/企业agent/analysis/development-210/intent-deadline-review.md>) 与 [对应 JSON](<D:/dev/copypaste/企业agent/analysis/development-210/intent-deadline-review.json>)。未改原报告/source/tests，未运行测试、构建、服务、API、虚拟化或 push，无浏览器调用。
