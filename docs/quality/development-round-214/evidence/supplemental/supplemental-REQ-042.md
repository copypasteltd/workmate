# REQ-042 独立静态 spec 检查（round 214）

## Verdict
- verdict: partial
- partial_count: 0
- candidate_count: 0
- strong_candidate: false
- whole_requirement_accepted: false

无强候选。有限静态证据支持任务归属、上下文/页面租约、打开/弹窗失败关闭和销毁后释放的候选链；指定 direct files 在此 clone 不可读，allocator、closePage、云端完整成功/失败/取消汇合点、真实 OS/profile/capacity 和用户原有页面保留未闭合。未读不作 absence。

## Spec 出处
- workmate/main/docs/requirements/01-srs.md:164 — 浏览器资源：任务创建的标签页和上下文有归属及上限，成功、失败、取消后释放不用资源，保留用户原有页面。
- workmate/main/docs/requirements/03-client-execution-amendment.md:1-3 — CLIENT01 stage 88 的三页/两上下文、destroy-before-release、clear-storage-before-reuse描述；不关闭原完整验收。
- analysis/development-214/authority-bindings.json:431 onward — authority row；companion JSON 保留 identity/owner/current/acceptance。

## Scope invariants
原 102 项 / 32 组 / 89 mandatory 保持；061–072 为未定建议；059 optional 保持；REQ095 原十二条件 accepted 保持。本文件仅检查 REQ-042。

## Read/search 记录与 coverage
- read workmate/main/docs/requirements/01-srs.md (164) — REQ-042 SRS row
- read workmate/main/docs/requirements/03-client-execution-amendment.md (1-3,48,62-77) — CLIENT01 stage-88 precedence and local execution boundary
- read analysis/development-214/authority-bindings.json (431 onward) — REQ-042 identity/owner/current/acceptance row; nested current fields retained
- read workmate/desktop/src/local-browser.ts — expected path not readable in this clone; no absence inferred
- read workmate/backend/src/cloud-browser-executor.ts — expected path not readable in this clone; no absence inferred
- read workmate/desktop/src/native-browser.ts (154-157,192-212,245-261,387-407) — bounded available Desktop fallback lifecycle
- read workmate/backend/src/cloud-browser-preview.ts (122-161,197-204) — bounded close/abort/cancel/reclaim setup
- read workmate/backend/src/cloud-browser-reclamation.ts (6-8,30-78) — owner/process/job-empty gated orphan cleanup
- search workmate/desktop/src/native-browser.ts — ownership, page release, popup and close/error hooks located
- search workmate/backend/src/cloud-browser-preview.ts — bounded close, cancel marker, popup denial and reclaim located
- search workmate/backend/src/cloud-browser-reclamation.ts — identity/process/job-empty checks located
- search workmate/backend/src/cloud-program-executor.ts — generic cancellation only; no browser ownership proof

实际 source/spec fragments 为 8 个；仅静态读取。未运行 tests/build/DB/API/host/browser/network/Docker/WSL，未 hash 全树。

## Actual evidence
- **E1** workmate/main/docs/requirements/01-srs.md:164 — REQ-042 requires ownership/upper bounds, release after success/failure/cancel, and preservation of user pages.
- **E2** workmate/main/docs/requirements/03-client-execution-amendment.md:1-3 — stage 88 records three pages per task/two active contexts per executor, destroy-before-release and clear-storage-before-reuse; not closure.
- **E3** workmate/desktop/src/native-browser.ts:154-157 — comment says exactly two reusable contexts after clearing prior storage/cache/connections, then acquire contextLease with owner.taskId; comment is not allocator proof.
- **E4** workmate/desktop/src/native-browser.ts:192-212 — makePage obtains releasePage from resources.page(contextLease); destroyed promise invokes releasePage on WebContents destroyed.
- **E5** workmate/desktop/src/native-browser.ts:387-407 — open creates page; explicit close awaits page.destroyed; open/attach/navigation failure calls closePage(page).
- **E6** workmate/desktop/src/native-browser.ts:245-251 — popup makePage/attach/load async failure catches to closePage(popup); exact release depends on unread closePage/resources.
- **E7** workmate/backend/src/cloud-browser-preview.ts:122-161,197-204 — bounded context.close; pre-run reclaim; abort writes cancel marker; complete success/failure/cancel finally not read.
- **E8** workmate/backend/src/cloud-browser-reclamation.ts:6-8,30-78 — UUID ownership/host identity, owner+host process gone and job_empty gates precede owned directory removal; orphan cleanup only.

## Bounded chain
task owner -> acquire contextLease -> makePage/page lease -> open or popup -> closePage on explicit close/setup failure -> WebContents destroyed -> releasePage; cloud preview abort -> cancel marker and bounded context.close -> later owner/process/job-empty reclaimer

缺失 enforcement：allocator limit/ownership；clear-storage-before-reuse；closePage idempotence/body；cloud executor terminal convergence；user-page preservation and OS/profile capacity。

## Candidate / counterevidence
强 candidate 0，候选序列 0；不新增 defect 结论。可反证点：若 resources.page/closePage 在 destroyed 前释放，则反证 destroy-before-capacity-release；若 context.close/reclaim 删除 live/non-empty profile，则反证归属/清存储；若 open/popup failure 或 cancellation 绕过 close/context.close，则反证 release-after-failure-cancel。上述依赖未读，不作断言。

## 原 owner / remaining / closecriteria（原样）
- owner: SRE＋性能QA
- remaining: 用批准后的NFR设计基线在固定机器/数据库/网络/缓存条件取证：10企业、50登录/20交互、10 Agent＋2渲染；每企业1万素材/10万报表，普通接口30分钟P95≤800ms且错误率<1%、接受≤2s、持久事件≤3s。
补后台负载：10万用户、1000企业、100万用量/审计、5管理员，同时保留普通用户负载；分页P95≤1s、指定聚合≤3s。模型生成/平台等待/编码须分开计时。
长媒体、跨企业公平性、队列/长任务/资源回收、大列表及默认网络路径长期观测；登录后可提交并查询的月度业务探针按明确故障计入口径计算99.5%。
NFR数值被原文标为可调整且未压测/未合同确认，先确定准入基线；当前不能用配置上限/单次HTTP200/QA HTTP1.1下载声称达标。现有实现不足与否须由该验收触发，再独立反证后才开开发缺陷。
- closecriteria: 固定版本/硬件/数据集/负载下保存原始延迟、错误率、公平性、取消/长媒体/资源回收及Admin大列表结果；批准的持续观测窗口和月度业务可用性口径达标，并保留默认网络失败及恢复证据。
- acceptance: {"original_bounded":{"status":"open","scope":"original_requirement","reexecuted_this_round":false,"revoked":false},"full_scope":{"status":"open","closed_this_round":false,"original_TC095_acceptance_retained":false,"scope":"original_full_acceptance_or_conditional_scope_not_signed_off"}}
- whole_requirement_accepted: false

## Unknown / limitations
指定 workmate/desktop/src/local-browser.ts 与 workmate/backend/src/cloud-browser-executor.ts 在此 clone 不可读；不据此判 absence。原生销毁顺序、allocator 上限、真实 OS/profile/capacity、清存储和用户原有页面保留均 unknown。
