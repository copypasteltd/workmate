# REQ-054 supplemental review — FINAL

- **Status:** FINAL
- **Verdict:** **partial**; candidate_count=0; strong_candidate=false; unknown_count=4; no wholepass.
- **Scope:** 215 本 REQ 的单REQ、有界只读静态核查；已达到 8 个 actual 源码/规格文件上限，立即收口。
- **Safety:** 不改产品/tests/QA；不运行 tests/build/DB/API/app/进程/浏览器/网络/虚拟化；不全树 hash；不依赖 remoteSHA。

## Authority / SRS

- Authority source: `analysis/development-215/authority-bindings.json`，REQ-054 original row。
- SRS: `workmate/main/docs/requirements/01-srs.md:176` — | REQ-054 | P0 | 可维护发布：版本、迁移、灰度、回滚和客户端兼容有明确策略；旧客户端拒绝不兼容命令。 |
- accompanying JSON 保留 owner、current.remaining、current.close_criteria、acceptance 的原始值。

## Actual bounded evidence (positive implementation, not candidate)

1. Caller `workmate/desktop/src/desktop-updates.ts:256-287` 调用 `releaseForInstallation(e, this.io.version, installationId)`。
2. 已读 callee `workmate/desktop/src/desktop-update-contract.ts:212-240` 对撤回、minimum_version、版本方向和 deterministic rollout 做拒绝/放行。
3. 负向/撤销 `desktop-updates.ts:233-254` 处理 withdraw、sequence replay/conflict；`:446-483` 在安装前重新拉取并拒绝 changed release。
4. `workmate/backend/src/desktop-update-routes.ts:467-555` 的 publish/rollback 要求 authority、expected_revision、递增 sequence/hash；`:511-523` 要求 exact previously published artifact；`:536-555` 通过 `previous_release_id` 追加 publication history 并更新 head，不篡改历史。

## Conclusion

没有具体违规 candidate。上述是正向实现链，不应命名为候选。未读/未建立的 server-side old Desktop/Extension version report → compat gate → incompatible-command rejection、migration execution、OS真实安装/灰度/回退和 production qualification 均记 **unknown，不是 absence**。`desktop-executions.ts:498-547` 的 role/version 与 native_method_tools_version 只是相邻工具能力门禁，不能等同客户端发行版本兼容拒绝。标准 semver/三段版本比较及 current < minimum_version 的人工升级引导不构成代码缺口或假阳性候选。

## Preserved original fields

```json
{
  "owner": "客户端发布QA＋运维；产品＋SRE/安全；DBA/SRE＋财务/隐私＋QA；发布QA＋各组件维护者；SRE＋支持运营",
  "current": {
    "status": "已有实现/证据；原完整验收未全部闭合",
    "remaining": "干净Windows首次安装/覆盖/卸载、默认浏览器、DPI/安全软件/权限降级及旧客户端兼容。\\n默认直接出口、正常DNS故障转移与下载体验另行运维验收。；生产准入决策：requirements185明确用户保留测试收件箱，该模式不需SMTP；确认现有测试配置可接受的场景与正式production profile的边界，不能未经决策将SMTP或删除测试邮箱列为必修开发。\\n若正式外部邮件/生产profile获准，再由运营配置并验收邮件投递、凭证轮换、依赖变更、容量与故障处置；当前凭证保持不变只证明发布保全，不证明轮换已验收。\\n本地文件存储合法可选，需证实持久卷容量、备份耐久性、告警与故障处置；S3不是唯一合格方案。\\n已有能力注册/依赖提示不替代全部工具/媒体/账号/离线设备及数据流向验收；本次未发现可确认的新代码缺口。；在获授权隔离环境用真实生产数据规模/对象/费用/权限与删除日志演练，量化故障时刻至快照/日志间隙、完整服务恢复时间、异地/独立故障域耐久与35天轮换。\\n205 fallback需实测业务兼容与切回后的权限/删除/费用/未知外部副作用一致性；备份清单可列、单次dump存在、历史195回退健康均不能替代当前schema166完整恢复/回退签收。\\n多节点/灰度及旧客户端兼容的生产发布矩阵仍开放；现有恢复刻意quarantined，不是自动上线缺陷，应由运维授权/核对后切换。没有证据确认需新增代码。；对最终冻结组合列明确适用/不适用/未覆盖的回归与实机矩阵，补受影响真实跨端、协议旧版本、安装/升级/卸载、OS/浏览器/权限/恢复/专业/生产边界，并保留每项结果来源。\\n不用不同版本数字相加制造全产品全绿；未变源码复用应绑定精确hash并标明原回执，历史失败及复验归因仍可追溯。\\nQA-only HTTP1.1和特定DNS排序下载不涵盖默认HTTP/2、普通直接出口、正常DNS故障转移、安装或完整目标；签名历史已排除，不加入必修。\\n本次禁止运行测试，故只做覆盖与来源判定，未断言未跑用例存在新bug或代码未实现。；面向关键业务成功/失败/未知/积压/费用与依赖的端到端监控指标、阈值和真正触发的告警回执\\n明确告警接收人、值班/升级、限时处置与客户沟通，完成真实故障/恢复演练\\n长期SLA/可用性/恢复时效与生产留存验收；不得用日志入口或REQ095有界通过替代",
    "close_criteria": [
      "固定包SHA的干净机矩阵通过；下载完整性、下载体验、OS安装升级分别签收；签名排除保留。",
      "选定配置模式有产品签认；生产场景对应受限身份、真实邮件/依赖、存储容量、轮换/故障/告警和数据流向证据齐全，明确版本、日期、负责人；就绪页面不再混淆配置就绪与完整生产资格。",
      "真实规模数据、独立删除账本及对象恢复可核验，RPO≤15分钟/RTO≤4小时有端到端计时；权限/删除/财务/未知外部操作核对通过、无自动重放，备份耐久轮换及正式切换/应用兼容回退/多节点策略签收。",
      "最终组合所有获确认适用门禁有唯一、同版本/精确hash可追溯的结果；失败有原回执与归因/修复复验，未验证项明列且有批准，不宣称默认公网/安装/专业/长稳由相关单测替代。",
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

## Unchanged scope

REQ-102/032/089、061–072 未定、optional REQ-059、REQ-095 原 12 accepted 不动。214 只归档发布；backend 0.5.21/admin 0.5.3 源码冻结不改变本静态结果。生产安装签名/整OS/真实发布资格保持原 open。

## Actual read-file hashes

- `analysis/development-215/authority-bindings.json` — `7b566db388c1c5e1c03454c143d07b1fcfa8984f03de259bf1fb7d65ef5edd98`
- `workmate/main/docs/requirements/01-srs.md` — `e764c03f02f3cc0d5de5620ce14c20c6a3d46b5cc8ccbcbc7ae59e08aa5c810f`
- `workmate/desktop/src/desktop-updates.ts` — `2e75e106d9eb2a632899fa88849c7893cd6ff068e26a8854868f187d91d9f675`
- `workmate/desktop/src/desktop-update-contract.ts` — `68df90fe16752d065e50e12b6fe7f2244375b548ce75a05c8a490800eaed125d`
- `workmate/backend/src/desktop-update-contract.ts` — `68df90fe16752d065e50e12b6fe7f2244375b548ce75a05c8a490800eaed125d`
- `workmate/backend/src/desktop-update-routes.ts` — `b2dc3cee550e22ebd483fb07ca5bdcf3ac78a710809223a988acc548096b25b9`
- `workmate/backend/src/desktop-update-schema.ts` — `aa2916ca8c1c378ffd4cf200c8a9c140f66a6440ecf1a351fb1aabe9ee19d1f8`
- `workmate/backend/src/desktop-executions.ts` — `b886c210272e5c4bc766b82565297ca5a4d1466460afced82f3ec7311d0cbbab`

