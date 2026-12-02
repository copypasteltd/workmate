# REQ-060 补充静态审查 — FINAL

**结论：partial / unknown；无 confirmed 缺陷，无待复核 divergence candidate，不关闭原完整验收。**

## 权威与冻结边界
- 原完整授权对象：[additional-authority-bindings.json:403-L827](<../../analysis/development-215/additional-authority-bindings.json#L403-L827>)，仅 REQ-060，JSON 原样保存于 companion 的 authority_binding.original_row。
- actual SRS：[01-srs.md:182](<../../workmate/main/docs/requirements/01-srs.md#L182>)：| REQ-060 | P0 | 文档与开发约束：所有文档和本套配套契约位于 docs；本地开发/验证不调度 Docker、WSL；浏览器资源在使用后清理。 |
- Owner（不变）：发布QA＋各组件维护者；交付/台账负责人＋QA
- acceptance（整对象不变）：

```json
{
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
```

### 原 current.remaining（原样）
对最终冻结组合列明确适用/不适用/未覆盖的回归与实机矩阵，补受影响真实跨端、协议旧版本、安装/升级/卸载、OS/浏览器/权限/恢复/专业/生产边界，并保留每项结果来源。
不用不同版本数字相加制造全产品全绿；未变源码复用应绑定精确hash并标明原回执，历史失败及复验归因仍可追溯。
QA-only HTTP1.1和特定DNS排序下载不涵盖默认HTTP/2、普通直接出口、正常DNS故障转移、安装或完整目标；签名历史已排除，不加入必修。
本次禁止运行测试，故只做覆盖与来源判定，未断言未跑用例存在新bug或代码未实现。；将旧baseline、最新增量、原需求身份、当前代码及已接受有界范围归一为单一当前状态视图/REQ-TC证据索引
分列已实现/待外部配置/专业验收/生产验收/未确认扩展建议和可选项；明确各状态的冻结SHA/证据时间
按原范围补齐独立检出复现与综合交付验收，不以TODO0、失败清空或新增样例数量计算虚假完成率

### 原 current.close_criteria（整数组不变）
- 最终组合所有获确认适用门禁有唯一、同版本/精确hash可追溯的结果；失败有原回执与归因/修复复验，未验证项明列且有批准，不宣称默认公网/安装/专业/长稳由相关单测替代。
- 32组均有可追溯当前结论，102编号保留但不称102均必修；12扩展建议/1可选明确单列
- REQ095原12条有界accepted不被组级full_acceptance_closed=false抵销；原失败和旧证据保持
- 当前验收值、代码存在、外部服务ready和专业/生产结论不再互相替代；本报告不输出总完成率

## 唯一有界链
[native-workspace-206-v1.mjs:356-L375](<../../workmate/delivery/scripts/native-workspace-206-v1.mjs#L356-L375>) main → parseArguments57–108 / createPlan152–250 → executePlan325–353 → runStep296–322 → [native-workspace-206-process-v1.mjs:47-L126](<../../workmate/delivery/scripts/native-workspace-206-process-v1.mjs#L47-L126>) runOwnedProcess。实际 spawn 在114行 **shell:false**，不是仅检索 Docker 字符串。

1. **命令门**：runner19、40–108 固定 typecheck/build/test，拒绝未知/重复参数、任意透传、不安全 Node 装载参数、execute 与 dry-run 混用；默认 execute:false；152–250 只生成固定 Node argv 计划，未调用 npm lifecycle。
2. **路径/执行门**：[workspace-layout-206-v1.mjs:37-L99](<../../workmate/delivery/scripts/workspace-layout-206-v1.mjs#L37-L99>) lexical＋realpath containment、输出禁止 symlink；113–141 六独立仓库身份/非嵌套；149–169 Git worktree/branch/clean-stage；runner185–238 生成 Node＋本地编译器/worker argv。[native-workspace-206-worker-v1.mjs:166-L190](<../../workmate/delivery/scripts/native-workspace-206-worker-v1.mjs#L166-L190>) 限定 worker action、root/run/artifacts，94–98 对依赖 realpath 约束。**不宣称所有 pnpm/PowerShell/其他入口已审。**
3. **日志/回执/撤销**：[native-workspace-206-v1.mjs:296-L353](<../../workmate/delivery/scripts/native-workspace-206-v1.mjs#L296-L353>) 日志唯一 wx、有界字节、sync/close、receipt；只有 closeObserved 且无退出/信号/取消/超时/日志/cleanup 错误才 passed。[native-workspace-206-process-v1.mjs:5-L38](<../../workmate/delivery/scripts/native-workspace-206-process-v1.mjs#L5-L38>) SIGINT/SIGTERM AbortController；Windows taskkill仅 owned PID /T /F，非按镜像名批杀。62–124 cleanup 超时/失败/无 close 留 unknown；runner346–347停止后续并记 notRun；381 finally移除信号监听。

## 负向与反证
- parser/worker/路径检查均读到实际失败分支；计划未被授权执行、blockers、输入/HEAD改变、取消均不能继续全部 steps（runner285–294、325–353、369–375）。
- **dry-run 不等于零进程**：createPlan162 调 inspectRepository → layout149–162 有只读 Git 子进程；本审查未运行 dry-run。只证明计划任务不执行，不虚报无 Git probe。
- **shell:false 不等于 OS sandbox**：runner248明确 trusted source/test code不是 OS安全沙箱；200–205选定测试会执行源码，worker94–98会 import本地依赖。未据名称宣称所有可传递代码绝不启动虚拟化；也未把这一边界擅自升为确认缺陷。
- runner179–205 是有界输入binding，不证明所有传递依赖/全部源码冻结。absoluteTool140–146验证绝对本地文件而非完整toolchain真实性。本轮未全树hash。
- 技术实现存在不自动满足专业/业务/生产或全产品资格；既无运行验证，也无两位独立反证，confirmed=[]。

## 未覆盖保持 unknown，不作 absence
- docs总目录＋分支README/截图/运行说明：采用用户注入的 main AGENTS明确例外，不把合理独立交付文件误报为SRS违背；未做全树文档盘点。
- 浏览器截图/资源owner cleanup实现本轮未开文件，不声称不存在。main AGENTS要求清理本次创建且不再需要的资源，保留用户原页面；**不要求关闭所有外部/用户tab**。本轮未调用浏览器。
- 其他原生pnpm/PS/214 launcher、实际Windows进程撤销竞态、完整环境矩阵/冻结组合/真实receipt均未覆盖。

## 读取与动作账
1. [additional-authority-bindings.json:403](<../../analysis/development-215/additional-authority-bindings.json#L403>)，actual 403–827。
2. [01-srs.md:182](<../../workmate/main/docs/requirements/01-srs.md#L182>)，actual 182–182。
3. [native-workspace-206-v1.mjs:1](<../../workmate/delivery/scripts/native-workspace-206-v1.mjs#L1>)，actual 1–384。
4. [workspace-layout-206-v1.mjs:1](<../../workmate/delivery/scripts/workspace-layout-206-v1.mjs#L1>)，actual 1–172。
5. [native-workspace-206-process-v1.mjs:1](<../../workmate/delivery/scripts/native-workspace-206-process-v1.mjs#L1>)，actual 1–126。
6. [native-workspace-206-worker-v1.mjs:1](<../../workmate/delivery/scripts/native-workspace-206-worker-v1.mjs#L1>)，actual 1–195。

共6个actual工具读文件（含authority）；另main AGENTS为会话自动注入，最保守合计7，停止扩图。无tests/build/app/DB/API/进程/网络/浏览器/虚拟化调用，无产品/tests/QA修改，无remoteSHA依赖。早期有界lookup超时、候选文件not-found不作absence；214历史authority候选未读/未使用。仅输出本MD及 companion JSON。

## 状态不变
102编号/32组/89 confirmed mandatory、未定061–072、optional059、REQ095原12accepted均不变；owner/current.remaining/current.close_criteria/acceptance整row保留。原full_scope仍open，不发布总完成率。

伴随结构化报告：[supplemental-REQ-060.json](<../../analysis/development-215/supplemental-REQ-060.json>)。
