# REQ-051 supplemental bounded review — FINAL

**FINAL: partial + unknown. 0 confirmed findings, 1 conditional static candidate. Not whole-pass.**

Scope: actual React Admin usage-report caller only. 7 actual source/spec files + 1 authority file = conservative 8-file cap; expansion stopped. No tests/build/DB/API/app runtime/browser/network/Docker/WSL or whole-tree hashing. No product/tests/old evidence edits.

## Authority retained, not repaired

[SRS173](<../../workmate/main/docs/requirements/01-srs.md#L173>): 香港使用体验：繁中与英文、港币展示、时区和指标语言明确；粤语配音作为独立能力按需开放。

The full original [REQ-051 binding row:398–700](<additional-authority-bindings.json#L398-L700>) is preserved below and in the [JSON](<supplemental-REQ-051.json>), including owner/current.remaining/current.close_criteria/acceptance. The original owner SRE＋性能QA and NFR-related current wording are deliberately not repaired or reinterpreted. Original 102/32/89, undecided061–072, optional059 and REQ095 original twelve accepted conditions stay unchanged, not recalculated. No acceptance closed or revoked.

## One actual caller → formatter → business-metadata chain

1. [React report:14–32](<../../workmate/admin/src/usage-reports.tsx#L14-L32>) uses explicit HK +08:00 for datetime-local filters. [Form:75–79](<../../workmate/admin/src/usage-reports.tsx#L75-L79>) labels Hong Kong time. [Create:58–67](<../../workmate/admin/src/usage-reports.tsx#L58-L67>) posts the filter snapshot.
2. [Backend handler:30–40](<../../workmate/backend/src/admin-usage-reports.ts#L30-L40>) validates and captures the report, setting timezone=Asia/Hong_Kong, currency=HKD, and time_basis. [Ledger source:67–88](<../../workmate/backend/src/admin-usage-report-query.ts#L67-L88>) outputs actual ledger/refund created_at and string micros. No DB was contacted.
3. [Business model:31–54](<../../workmate/backend/src/admin-usage-report-model.ts#L31-L54>) groups/selects HK posting day using +8h then UTC ISO day and projects only selected-day entries. [Routes:49–68](<../../workmate/backend/src/admin-usage-reports.ts#L49-L68>) expose metadata/groups and selected work detail.
4. [Actual React caller:99–116](<../../workmate/admin/src/usage-reports.tsx#L99-L116>) keeps day selection when opening View details, then passes ledger/refund created_at and original_charge_posted_at directly to DateText. Amounts use [formatHKD:14–23](<../../workmate/admin/src/financial-money.ts#L14-L23>).
5. [DateText:300–311](<../../workmate/admin/src/ui.tsx#L300-L311>) calls new Date(value).toLocaleString("en-HK", styles) without timeZone or host-zone label. Locale is not a timezone. App bootstrap/transport/deployed host policy were not inspected.

## C1: conditional HK group/detail cross-day disagreement — candidate only

Legal static sequence: authorized in-scope Admin selects ledger_posted_at and HK interval from 2026-01-02T00:00 to 2026-01-03T00:00. The actual filter code emits UTC [2026-01-01T16:00:00.000Z,2026-01-02T16:00:00.000Z). A legitimate existing charge amount_micros="-1000001", created_at="2026-01-01T16:30:00Z" is inside that interval; hkDay puts it under group 2026-01-02. Choose that day and open its accounting detail.

With hypothetical host timezone UTC, DateText standard semantics yield civil fields **2026-01-01 16:30**, while HK business metadata requires **2026-01-02 00:30**. Exact Intl punctuation is unknown/not executed. Missing gate: caller/formatter neither passes report.timezone nor forces HK nor explains host timezone.

**Not a confirmed bug:** no actual time reproduction or deployed host observation here, no independent refutation, no severity. Applicable product policy intentionally displaying/labelling host time or HK-only supported hosts could refute/narrow the candidate. Parent received exact sequence/lines/missing gate/counterevidence before finalization. This is a display-only candidate, not wrong ledger day, wrong billing, or money loss.

## Negative / withdrawal chain

- HK period filter and backend grouping are explicit +08:00/+8h. No fiscal selection corruption shown; candidate disappears for HK host timezone.
- Exact money path: [query:82–88](<../../workmate/backend/src/admin-usage-report-query.ts#L82-L88>) serializes decimal micros text; [model:40–63](<../../workmate/backend/src/admin-usage-report-model.ts#L40-L63>) sums/subtracts BigInt; [formatter:14–23](<../../workmate/admin/src/financial-money.ts#L14-L23>) preserves quotient/remainder. Static arithmetic (not executed): 1000001→HK$1.000001; -1000001→−HK$1.000001; 9223372036854775807→HK$9,223,372,036,854.775807. Adjacent [Number-based Money:285–298](<../../workmate/admin/src/ui.tsx#L285-L298>) is not this caller’s formatter; do not mix it into C1.
- [UI metrics:76–105](<../../workmate/admin/src/usage-reports.tsx#L76-L105>) distinguish work-created vs posting periods, holds outside consumption, lifetime units not additive across day groups, and capability counts without repeated whole-work charges. Full translation matrix remains unknown.
- Withdraw/narrow C1 if an applicable host-time display policy or HK-only supported-host policy is established, independent native semantic diagnosis refutes the civil output, or actual route evidence shows this reviewed component is not used. None established here.

## Coverage / residual unknowns

Cantonese is an independent opt-in controlled capability per SRS173; real voice quality remains external unknown, not missing. No Cantonese control-chain, web/desktop/extension matrix, full dynamic bilingual matrix, app bootstrap or deployed timezone policy expansion. No cross-client/whole-requirement pass.

Broad SRS/backend glob timeouts are not absence. Parsing the whole-document read response failed near line1114; response completeness and cause were not established. Exact target-row extraction and parsing succeeded, so no source corruption is inferred. Other initial search locator snippets are not relied-upon enforcement evidence.

Inputs: SRS; actual Admin usage-reports, financial-money, ui; actual Backend admin-usage-report-model, admin-usage-report-query, admin-usage-reports. The authority file is the eighth conservative input.

## Original authority row (unaltered)

```json
{
  "id": "REQ-051",
  "title": "香港使用体验",
  "priority": "P0",
  "origin": "existing_requirement",
  "optional": false,
  "mandatory": true,
  "confirmed_scope": true,
  "scope_identity": "confirmed_mandatory",
  "scope_decision": "confirmed_requirement",
  "spec": "香港使用体验：繁中与英文、港币展示、时区和指标语言明确；粤语配音作为独立能力按需开放。",
  "spec_line": 173,
  "mapping": {
    "original_group_ids": [
      "25"
    ],
    "suggested_group_ids": [],
    "view_group_ids": [
      "25"
    ],
    "status": "original",
    "note": "沿用205原有组映射。"
  },
  "owner": "SRE＋性能QA",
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
  },
  "current": {
    "status": "已有实现/证据；原完整验收未全部闭合",
    "implemented": "公平调度/能力并发已有；NFR固定负载P95/大列表/长任务/月度可用性未证明",
    "remaining": "用批准后的NFR设计基线在固定机器/数据库/网络/缓存条件取证：10企业、50登录/20交互、10 Agent＋2渲染；每企业1万素材/10万报表，普通接口30分钟P95≤800ms且错误率<1%、接受≤2s、持久事件≤3s。\n补后台负载：10万用户、1000企业、100万用量/审计、5管理员，同时保留普通用户负载；分页P95≤1s、指定聚合≤3s。模型生成/平台等待/编码须分开计时。\n长媒体、跨企业公平性、队列/长任务/资源回收、大列表及默认网络路径长期观测；登录后可提交并查询的月度业务探针按明确故障计入口径计算99.5%。\nNFR数值被原文标为可调整且未压测/未合同确认，先确定准入基线；当前不能用配置上限/单次HTTP200/QA HTTP1.1下载声称达标。现有实现不足与否须由该验收触发，再独立反证后才开开发缺陷。",
    "close_criteria": [
      "固定版本/硬件/数据集/负载下保存原始延迟、错误率、公平性、取消/长媒体/资源回收及Admin大列表结果；批准的持续观测窗口和月度业务可用性口径达标，并保留默认网络失败及恢复证据。"
    ],
    "evidence_scope": "repository_static_review_and_historical_receipts",
    "runtime_reverified_this_round": false
  },
  "development_round_206": {
    "status": "documentation_implemented_pending_unified_verification",
    "work_item_ids": [],
    "does_not_close_full_acceptance": true
  },
  "external_open_item_ids": [
    "B09",
    "B10"
  ],
  "decision_open_item_ids": [],
  "historical": {
    "historical_167_assessment": "partial_verified",
    "historical_167_acceptance": "open",
    "implemented_scope_at_167": "繁中/英文、港币与部分时区及指标展示",
    "historical_remaining_scope": "全动态文案、时区转换和指标语言完整性；粤语效果另验。",
    "current_194_overlay": "本轮未独立重做此项完整验收；保留原范围及后续证据，不把开放状态当作新发现缺陷。",
    "current_group_references": [
      "25"
    ],
    "full_acceptance_reclassified_this_round": false,
    "round195_overlay": [
      {
        "group": "25",
        "status": "保留194开放范围",
        "update": "本轮不以已有代码替代真实外部接入、专业或生产验收。"
      }
    ],
    "round196_overlay": [
      {
        "group": "25",
        "status": "本轮观察到连接超时，长期稳定性开放",
        "update": "实际浏览器与Node/Electron传输有间歇连接超时；有界只读重试完成验收，不能证明默认公网长期SLA。"
      }
    ],
    "round198_overlay": [
      {
        "group": "25",
        "update": "当前公开包完成真实完整下载；原导航超时及网络错误保留。单轮恢复成功不能证明长期连接SLA。",
        "full_acceptance_closed": false
      }
    ],
    "round199_overlay": [
      {
        "group": "25",
        "update": "预览沿用每用户1／全局2并发及每用户4／全局16等待上限，最新匹配响应才显示；非长期容量或SLA验收。",
        "full_acceptance_closed": false
      }
    ],
    "round200_overlay": [
      {
        "group": "25",
        "update": "素材每页20、证据每页64／最多12800，PNG10MiB／分析4MiB，沿用有界渲染；本轮不是压力／长期容量与SLA验收。",
        "full_acceptance_closed": false
      }
    ],
    "round201_overlay": [
      {
        "group": "25",
        "update": "沿用上一轮完整范围与开放边界，本轮未新增此组验收结论。",
        "full_acceptance_closed": false
      }
    ],
    "round202_overlay": [
      {
        "group": "25",
        "update": "保留上轮完整范围及开放边界；本轮没有此组的新增完整验收。",
        "full_acceptance_closed": false
      }
    ],
    "round203_overlay": [
      {
        "group": "25",
        "update": "保留上轮完整范围及已记录增量；本轮没有此组的新增完整验收。",
        "full_acceptance_closed": false
      }
    ],
    "round204_overlay": [
      {
        "group": "25",
        "update": "保留上轮原始范围、现有代码与开放边界；本轮不新增该组完整专业／生产验收结论。",
        "full_acceptance_closed": false
      }
    ],
    "round205_overlay": {
      "full_acceptance_closed": false,
      "update": "See205 exact-call delivery evidence and retained original professional/external/production scope."
    }
  },
  "updates": [
    {
      "round": 195,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": [
        {
          "group": "25",
          "status": "保留194开放范围",
          "update": "本轮不以已有代码替代真实外部接入、专业或生产验收。"
        }
      ]
    },
    {
      "round": 196,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": [
        {
          "group": "25",
          "status": "本轮观察到连接超时，长期稳定性开放",
          "update": "实际浏览器与Node/Electron传输有间歇连接超时；有界只读重试完成验收，不能证明默认公网长期SLA。"
        }
      ]
    },
    {
      "round": 198,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": [
        {
          "group": "25",
          "update": "当前公开包完成真实完整下载；原导航超时及网络错误保留。单轮恢复成功不能证明长期连接SLA。",
          "full_acceptance_closed": false
        }
      ]
    },
    {
      "round": 199,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": [
        {
          "group": "25",
          "update": "预览沿用每用户1／全局2并发及每用户4／全局16等待上限，最新匹配响应才显示；非长期容量或SLA验收。",
          "full_acceptance_closed": false
        }
      ]
    },
    {
      "round": 200,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": [
        {
          "group": "25",
          "update": "素材每页20、证据每页64／最多12800，PNG10MiB／分析4MiB，沿用有界渲染；本轮不是压力／长期容量与SLA验收。",
          "full_acceptance_closed": false
        }
      ]
    },
    {
      "round": 201,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": [
        {
          "group": "25",
          "update": "沿用上一轮完整范围与开放边界，本轮未新增此组验收结论。",
          "full_acceptance_closed": false
        }
      ]
    },
    {
      "round": 202,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": [
        {
          "group": "25",
          "update": "保留上轮完整范围及开放边界；本轮没有此组的新增完整验收。",
          "full_acceptance_closed": false
        }
      ]
    },
    {
      "round": 203,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": [
        {
          "group": "25",
          "update": "保留上轮完整范围及已记录增量；本轮没有此组的新增完整验收。",
          "full_acceptance_closed": false
        }
      ]
    },
    {
      "round": 204,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": [
        {
          "group": "25",
          "update": "保留上轮原始范围、现有代码与开放边界；本轮不新增该组完整专业／生产验收结论。",
          "full_acceptance_closed": false
        }
      ]
    },
    {
      "round": 205,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": {
        "full_acceptance_closed": false,
        "update": "See205 exact-call delivery evidence and retained original professional/external/production scope."
      }
    }
  ],
  "evidence": [
    {
      "branch": "main",
      "path": "docs/quality/integrated-round-205/requirements-overlay.json",
      "line_ranges": [
        [
          5834,
          5914
        ]
      ],
      "revision": "5bfcc568b1313484ce51182bd81229eed4376d30",
      "claim": "205原需求身份、原文历史、映射及逐轮updates（历史不改写）",
      "evidence_scope": "repository_record_not_reexecuted",
      "github_branch": "main",
      "github_urls": [
        "https://github.com/copypasteltd/workmate/blob/5bfcc568b1313484ce51182bd81229eed4376d30/docs/quality/integrated-round-205/requirements-overlay.json#L5834-L5914"
      ],
      "repository_relative": "docs/quality/integrated-round-205/requirements-overlay.json"
    },
    {
      "branch": "main",
      "path": "docs/requirements/01-srs.md",
      "line_ranges": [
        [
          173,
          173
        ]
      ],
      "revision": "5bfcc568b1313484ce51182bd81229eed4376d30",
      "claim": "原始需求与完成条件；来源身份另见SRS第113行",
      "evidence_scope": "specification_not_acceptance",
      "github_branch": "main",
      "github_urls": [
        "https://github.com/copypasteltd/workmate/blob/5bfcc568b1313484ce51182bd81229eed4376d30/docs/requirements/01-srs.md#L173"
      ],
      "repository_relative": "docs/requirements/01-srs.md"
    }
  ],
  "group_evidence_ids": [
    "25"
  ],
  "latest_updates": [
    {
      "round": 205,
      "evidence_scope": "historical_repository_overlay_not_rerun",
      "data": {
        "full_acceptance_closed": false,
        "update": "See205 exact-call delivery evidence and retained original professional/external/production scope."
      }
    },
    {
      "round": 206,
      "status": "documentation_implemented_pending_unified_verification",
      "update": "叠加205原记录与206开发状态；工程开发状态不等同完整验收。",
      "evidence_scope": "new_documentation_implementation_not_acceptance"
    }
  ]
}
```
