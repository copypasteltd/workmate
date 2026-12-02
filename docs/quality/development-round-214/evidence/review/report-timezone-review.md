# Report timezone review — FINAL

结论：在本轮授权的五个 actual source 内，未发现窄时区改进新增的可确认问题。静态检查通过；0 TRUE POSITIVE、1 FALSE POSITIVE（同 zone 旧响应污染候选已被现有 useData 保护反证）。这不是全 SRS 合规结论，也不把原 DateText 的 host-dependent 行为升级为已确认漏洞。

审查员：r214-report-timezone-review。方法：security-review + fp-check；只读 source、只读各分支 scoped diff；只写本报告和同名 JSON。没有执行 app/runtime/test/build、DB/API、网络、browser、Docker/WSL 或虚拟化。lead 在 wholebatch 后统一验证。

## 范围与证据边界

实际源码数显式升为 **5**，新增 helper 已存在并已接线，没有读取第六个源码文件：

| 源码 | 已读范围与用途 |
| --- | --- |
| [date-text.ts](<D:/dev/copypaste/企业agent/workmate/admin/src/date-text.ts>) | 全部 8 行；可选 timeZone、默认 locale、Intl 格式化 |
| [ui.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx>) | 27–35 locale 枚举；89–130 useData 生命周期；300 re-export；邻接显示上下文 |
| [usage-reports.tsx](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx>) | 全部 124 行（本批 import 后行数由 123 变为 124）；报表、明细与 DateText 接线 |
| [admin-usage-reports.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-reports.ts>) | 全部 87 行；40 创建 metadata、54 页面响应、68 明细响应及授权/投影上下文 |
| [usage-report-timezone.ts](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-report-timezone.ts>) | 全部 7 行；新增纯 guard |

未扩展至其他模块、全局 DateText callers、测试源码或 SRS。lead 先前“三个 process 的 SSR 证明原格式依赖 host”属于 lead 提供的上下文，本审查没有重跑，既有独立反证 INCONCLUSIVE 保持不变。

## 检查结果

| 检查 | 结论 | 实际证据 |
| --- | --- | --- |
| 报表 missing/mismatch zone 拒绝 | PASS_STATIC | [helper:5](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-report-timezone.ts#L5>) 返回 expected === Asia/Hong_Kong 且 report.timezone === expected；[报表:57](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L57>) 与 filter 校验共同控制 report，失败置 null，不默补时区 |
| 明细 missing/mismatch zone 拒绝 | PASS_STATIC | [明细:116](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L116>) 以父 timeZone 调同一 guard；失败 data=null，并显示错误。undefined、null、空串、UTC、其他 zone 均不满足严格相等 |
| 父时区传递 | PASS_STATIC | [父报表:110](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L110>) 要求 report.id === work.report，再把 report.timezone 作为 prop；没有独立可漂移的时区 state |
| 跨报表/late useData 不污染 | PASS_STATIC | [useData:94](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L94>) key 包含完整 URL；[110](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L110>) 仅 live 时写入；[121](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L121>) cleanup 关闭 live、abort；[128](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L128>) 旧 key 在 cleanup 前的 render 也返回 null。报表与明细 URL 均包含 report 身份及选择参数 |
| locale 选择 | PASS_STATIC | [ui:27](<D:/dev/copypaste/企业agent/workmate/admin/src/ui.tsx#L27>) 当前仅 zh-HK/en；[报表:47](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L47>)、[明细:115](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L115>) 将 en 映射 en-HK，否则 zh-HK；locale 与 zone 分别传入 |
| 仅报表固定 zone | PASS_STATIC | [DateText:3](<D:/dev/copypaste/企业agent/workmate/admin/src/date-text.ts#L3>) 仅显式 timeZone 才向 toLocaleString 添加 timeZone；未传入时保留原 host-local + en-HK。不是全球 DateText 强制 HK |
| 日期展示接线完整 | PASS_STATIC | [报表:94](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L94>) as_of/expires_at，[明细:118](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L118>) as_of，[122](<D:/dev/copypaste/企业agent/workmate/admin/src/usage-reports.tsx#L122>) ledger/refund created_at 与 original_charge_posted_at 均传 zone 和 locale |
| API timezone 来自 frozen report | PASS_STATIC | [后端:40](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-reports.ts#L40>) 在 capture spread 后强制 Asia/Hong_Kong；41–43 canonical/seal/hash 保存；[19](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-reports.ts#L19>) unseal+hash 校验后解析；54/68 均直接取 report.timezone，未从 query/body/default 猜值 |
| 金额 projection 不变 | PASS_DIFF_STATIC | scoped diff 未改 FinancialSummary、formatHKD、net 或 work/ledger/refund 投影；后端唯一 diff 为第 68 行新增 timezone: report.timezone；exportable 仍在响应前剔除 |
| 授权不变 | PASS_DIFF_STATIC | [后端:14](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-usage-reports.ts#L14>) readScope，15 principal/session 绑定，17 access/auth version，18 expiry，20 payload hash，29 requireAdmin，65–66 selected membership，75 导出权限检查均保留；未审计其未读的依赖实现 |

严格 guard 的静态真值：parent/default expected=HK 且 payload zone=HK 才通过；missing zone 不会走 DateText 的默认 host-local。expected 为 UTC 等非 HK 即使与明细相同也拒绝。这是当前固定香港业务报表的有意收窄。

## 候选 C1：同 zone 的旧报表/旧明细响应污染

**最终：FALSE POSITIVE（静态反证），不是 open finding。** 初始怀疑依据是调用点仅比 zone/filters，明细没有显式 response-id 比较。完整数据流加入现有 useData 保护后，假设不成立。

有界序列（仅伪代码推理，未执行）：

1. A 请求 pending，snapshot 关联 key(A)。
2. 同组件切至 B，report/work/selection 改变使请求 URL/key 变为 key(B)。
3. 如果 A 在 cleanup 前返回，setSnapshot 仍带 key(A)，return 的 key 比较向 B 暴露 data=null。
4. cleanup 后 A 的 closure live=false，成功及错误 callback 都不能写 snapshot；AbortController 进一步取消请求。
5. B 自己的响应才以 key(B) 返回。父层 report.id === work.report 阻止挂载另一个报表的明细；zone prop 从通过 guard 的父报表同步传下。

同 URL 的父/明细 timezone 不会因普通 locale 切换而改变，服务端读取的是固定快照。没有证据表明请求参数可修改 frozen timezone。仅人为伪造 API 对应 URL 的返回体属于另一信任边界，本轮没有相关攻击路径或安全影响证据。

fp-check 记录：源→汇与所有可见防护已追踪；并发窗口分 cleanup 前后分别反证；真实安全影响未证实；伪代码负例足以否定该候选前提，运行验证按直接指令禁止。六门中 Reachability/PoC/Environment 不支持“旧响应会被暴露”的断言，Real impact 也没有成立。数值边界不适用。13 项 false-positive checklist 及条件流项均以已读 guard/生命周期/可信快照来源核对，未把未读模块假设为保护。

## 限制与交接

本报告仅确认当前五份 source 的静态接线与 scoped diff，**不声称 runtime/tests/build 已通过**。Intl/React 实际执行、已有统一测试和后端请求验证由 lead 在 wholebatch freeze 后运行；没有要求额外 runtime，也没有新增测试或实现文件。原广义 SRS/缺陷 claim 保持 INCONCLUSIVE，不与本轮可选显式时区改进混同。无需为零 open findings 继续扩图。
