# FINAL — REQ-052 supplemental bounded 静态核查

## 结论

**partial / unknown，0 项已确认 finding；1 项有条件 candidate（C052-01），不构成 whole-pass。** 不改变原 owner、current.remaining、current.close_criteria、acceptance 或原整 row。原102/32/89、未定061–072、optional059、REQ095原十二条件 accepted 全部保持。本轮没有运行 tests/build/DB/API/runtime/browser/network/Docker/WSL、未hash全树，没有改产品/tests/旧证据。

权威：[additional-authority-bindings.json:701–1214](<D:/dev/copypaste/企业agent/analysis/development-214/additional-authority-bindings.json#L701-L1214>) 的 requirements.find(id===REQ-052)；SRS [01-srs.md:174](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L174>)：资源与性能：按企业及能力限流、限并发和限制文件；长媒体任务不阻塞交互查询，目标及负载条件见 NFR。

完整原 row 逐字段保留在 [supplemental-REQ-052.json](<D:/dev/copypaste/企业agent/analysis/development-214/supplemental-REQ-052.json>) 的 original_authority.row，未重写原证据。原 owner：**上传/客户端负责人＋QA；SRE＋性能QA；SRE＋支持运营**。

## 原 current / acceptance（原样保留）

```json
{
  "owner": "上传/客户端负责人＋QA；SRE＋性能QA；SRE＋支持运营",
  "current": {
    "status": "已有实现/证据；原完整验收未全部闭合",
    "implemented": "Web/Desktop100MiB/1GiB分片已有；全实传/异常/内存矩阵及扩展入口承诺待确认；公平调度/能力并发已有；NFR固定负载P95/大列表/长任务/月度可用性未证明；REQ095十二条件有界接受保留；告警触达、值班升级、恢复SLA与长期探针待验收",
    "remaining": "1GiB媒体/100MiB普通资料真实实传续传、校验/撤权/磁盘满/断线/并发/各端内存峰值/生产对象存储。\nNATIVE-DEV-02先确认扩展私聊/Host是否承诺同门槛；确认后才立分块/流式扩展。；用批准后的NFR设计基线在固定机器/数据库/网络/缓存条件取证：10企业、50登录/20交互、10 Agent＋2渲染；每企业1万素材/10万报表，普通接口30分钟P95≤800ms且错误率<1%、接受≤2s、持久事件≤3s。\n补后台负载：10万用户、1000企业、100万用量/审计、5管理员，同时保留普通用户负载；分页P95≤1s、指定聚合≤3s。模型生成/平台等待/编码须分开计时。\n长媒体、跨企业公平性、队列/长任务/资源回收、大列表及默认网络路径长期观测；登录后可提交并查询的月度业务探针按明确故障计入口径计算99.5%。\nNFR数值被原文标为可调整且未压测/未合同确认，先确定准入基线；当前不能用配置上限/单次HTTP200/QA HTTP1.1下载声称达标。现有实现不足与否须由该验收触发，再独立反证后才开开发缺陷。；面向关键业务成功/失败/未知/积压/费用与依赖的端到端监控指标、阈值和真正触发的告警回执\n明确告警接收人、值班/升级、限时处置与客户沟通，完成真实故障/恢复演练\n长期SLA/可用性/恢复时效与生产留存验收；不得用日志入口或REQ095有界通过替代",
    "close_criteria": [
      "批准路径实际大小/SHA一致、续传不重复版本/预留、撤权有效、内存磁盘并发受限；例外入口明示限制/降级。",
      "固定版本/硬件/数据集/负载下保存原始延迟、错误率、公平性、取消/长媒体/资源回收及Admin大列表结果；批准的持续观测窗口和月度业务可用性口径达标，并保留默认网络失败及恢复证据。",
      "关键业务故障确有告警触发/投递/接收/工单/责任人和恢复回执，含未知费用/副作用不盲重放",
      "达到约定SLA观察期与恢复演练目标，支持读取保持限时只读与原身份审计",
      "REQ095原十二条accepted保持；全平台REQ094/055及生产运营SLA分别验收、不重复扩大TC095"
    ],
    "evidence_scope": "repository_static_review_and_historical_receipts",
    "runtime_reverified_this_round": false
  },
  "acceptance": {
    "original_bounded": {
      "status": "open",
      "scope": "original_requirement",
      "reexecuted_this_round": false,
      "revoked": false
    },
    "full_scope": {
      "status": "open",
      "closed_this_round": false,
      "original_TC095_acceptance_retained": false,
      "scope": "original_full_acceptance_or_conditional_scope_not_signed_off"
    }
  }
}
```

## 固定负载与判断边界

固定负载唯一来源为原 current.remaining（authority746），**不是本轮新增门槛**：10企业、50登录/20交互、10 Agent＋2渲染；每企业1万素材/10万报表；普通接口30分钟P95≤800ms且错误率<1%、接受≤2s、持久事件≤3s。后台10万用户、1000企业、100万用量/审计、5管理员且保留普通用户负载，分页P95≤1s、指定聚合≤3s。模型生成/平台等待/编码分开。原文标可调整且未压测/未合同确认，先确定准入基线；本轮不能由源码、配置上限或单次HTTP200证明达标/不达标。长期99.5%、恢复、告警及1GiB/100MiB实传矩阵保持原开放状态。

## 一条最强 caller → callee → enforcement 链

1. 实际 HTTP / Worker 同进程：[server.ts:188–193](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L188-L193>)创建 Worker 与 Fastify，[server.ts:559](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L559>)注册视频route，[server.ts:589–590](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L589-L590>)仅在 worker启用时 start；实际main [server.ts:619–621](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts#L619-L621>) buildApp并listen。不假定生产启用该配置。
2. admission：[video-projects.ts:877–905](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L877-L905>) route 调用 [video-projects.ts:310–394](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L310-L394>) enqueueVideoRender：项目级锁、拒绝同video重复active、项目pending≥20拒绝；权限和输入核验不与资源验收混为一谈。
3. Worker直接调用 [worker.ts:295–309](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L295-L309>) advanceVideoProjects；这是Promise而不是CPU隔离线程。
4. [video-projects.ts:1089–1195](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L1089-L1195>) 使用advisory lock串行claim，全局state=rendering最多2、每tenant最多1，冻结lease token；[video-projects.ts:1277–1285](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L1277-L1285>)直接await默认renderVideoProject。
5. actual renderer [video-render.ts:539–552](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L539-L552>) 每interval先drawFrame后await writeFile；已读callee [video-render.ts:303–362](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L303-L362>)：drawStill、字体测量绘制、canvas.toBuffer(image/png)均在同步调用段；[video-render.ts:150–177](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L150-L177>)、[video-render.ts:196–301](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L196-L301>)给出实际测量/绘制行为。独立交互查询是 [video-projects.ts:784–808](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L784-L808>) GET列表。

### C052-01：条件性共享event-loop候选，未确认为开发缺陷

**具体合法序列**：在renderer/font与权限均有效、worker随HTTP进程启用的前提，授权用户保存1280×720、30/1fps、1800帧、20连续90帧scene的定义；短文字/高对比色、null图片/logo/audio及空字幕、无transition。[video-project-model.ts:44–152](<D:/dev/copypaste/企业agent/workmate/backend/src/video-project-model.ts#L44-L152>)允许此输入；1,658,880,000 pixel-frames小于2.1e9，60s在范围内。提交该固定version的render；worker取走。另一有权限用户在同HTTP进程发GET列表，其JS handler在drawFrame同步绘制/PNG编码期间不能运行，必须等该调用段让出event-loop。**未推断这个等待有多长、是否超已批准响应预算。**

**缺门**仅指这条实际worker→renderer→drawFrame路径没有CPU绘制/PNG编码线程或子进程隔离；不把“有同步函数”普遍判违规，固定字体/一致预览是已知产品要求，未审计字体内部。

**反证/撤回条件**：2全局/1tenant槽位、20pending、schema时长/像素预算及frame间await都在；[video-render.ts:45–58](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L45-L58>)的FFmpeg/ffprobe是带timeout/maxBuffer/signal的异步execFile，不声称它同步阻塞Node。若实际部署HTTP禁用worker/分离进程，该具体同进程前提不成立。无已批准NFR、无原始延迟数据、无独立反证审阅，故保留candidate而不是confirmed finding；不能以此直接开NFR失败结论。已立即sendlead合法seq/exactline/缺门/反证。

## 负向 / 撤回 / release 链

- [video-projects.ts:453–497](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L453-L497>) cancel核验版本与queued/rendering后标cancelled；route为 [video-projects.ts:908–937](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L908-L937>)。
- [video-projects.ts:1204–1240](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L1204-L1240>)每750ms重新查actor/parent/input及state/token/live lease；失效abort，180s deadline；signal到renderer及child process。
- [video-projects.ts:1297–1310](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L1297-L1310>)发布前要求仍rendering+原token+未过期，cancel/stale不发布；成功 [video-projects.ts:1355–1363](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L1355-L1363>)、失败 [video-projects.ts:1392–1399](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L1392-L1399>)离开rendering，后续claim按state计槽位；[video-projects.ts:1419–1423](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts#L1419-L1423>)清timer/listener，[video-render.ts:847–854](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts#L847-L854>)清owned临时目录。
- Cooperative取消不能中断同步drawFrame中段；具体取消时延及旧encoder结束与新claim重叠未证，**不另立finding**。权限撤回与资源负载是不同验收，不因此关闭用户工作目录权限/安全项。

## 未闭合边界，不当作absence

- [resource-quotas.ts:5–22](<D:/dev/copypaste/企业agent/workmate/backend/src/resource-quotas.ts#L5-L22>)只见tenant_resource_state/assert_tenant_storage_capacity SQL边界，SQL callee未读，不能说quota缺失或完整生效。
- [task-service.ts:242–251](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L242-L251>)以及[task-service.ts:329–359](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts#L329-L359>)、[worker.ts:503–553](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts#L503-L553>)只见task admission与claimCapacity调用；claimCapacity/authorizeExecutionPlan的callee未读，故task/capability并发完整性unknown。非以函数名作为证明。
- 字体callee、DB triggers、所有storage分支、完整preview策略、生产拓扑、全端大文件矩阵及实际长媒体负载未读/未跑。不能从未读/搜索失败推出absence。

## 文件预算与执行记录

到8 actual源码/规格文件后硬停止扩图，保存FINAL：

1. [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>) — 已读行 167-182；REQ-052 authority SRS174
2. [resource-quotas.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/resource-quotas.ts>) — 已读行 1-23；storage SQL boundary only; SQL callee not read
3. [task-service.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts>) — 已读行 1-180, 236-371；task admission boundary; capacity helpers not read
4. [worker.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts>) — 已读行 1-300, 193-322, 450-578, 1048-1087, 98-127；actual media worker call and task boundary
5. [video-projects.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/video-projects.ts>) — 已读行 1-54, 310-399, 453-499, 634-644, 700-845, 868-937, 1076-1425；actual admission, render claim, query, cancel and release chain
6. [video-render.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/video-render.ts>) — 已读行 1-75, 130-363, 390-579, 840-856；renderer, drawFrame callee, child-process and cleanup boundary
7. [video-project-model.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/video-project-model.ts>) — 已读行 1-260；legal input envelope and budgets
8. [server.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/server.ts>) — 已读行 180-193, 550-563, 582-601, 610-624；HTTP process Worker and route registration

权威row与指导文件不计产品源码/规格数。根SRS glob曾超时、docs uppercase查找零结果，不是absence；lead提供精确SRS后已读。全authority读取曾被交付截断而parse失败；后续701–1214精确row完整读取且成功parse，冻结row来自后者。最强candidate已在落盘前发送lead。无全仓结论、无完整需求验收、0 finding不代表通过。
