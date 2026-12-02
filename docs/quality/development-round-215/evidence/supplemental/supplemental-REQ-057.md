# REQ-057 — FINAL 有界静态补充报告

**结论：partial；0 个缺陷候选；剩余资格 unknown。原始完整验收保持 open，不作 wholepass。**

本轮只核查云端 `process_run_allowed` 的一条实际 caller→callee→执行门→结果链；共 8/8 个源码/规格文件，达到限额即停止。未运行 tests/build/DB/API/app/进程/浏览器/网络/虚拟化；未改产品、tests 或 QA；无 remote SHA 依赖、无全树 hash。backend 0.5.21/admin 0.5.3 源码冻结按用户输入记录，未独立发布复验。

原始身份及验收来自 [authority-bindings.json:1421](<D:/dev/copypaste/企业agent/analysis/development-215/authority-bindings.json#L1421>)。owner、current.remaining、current.close_criteria、acceptance 与整 row 完整附于文末和 JSON，不改写。102/32/89、061–072 未定、optional059、REQ095 原 12 accepted 均保持。

## 规格及授权边界

[01-srs.md:179](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L179>)：执行边界：不可信网页/文件不能扩大权限；工具、路径、网络及进程能力在执行器端校验。

[03-client-execution-amendment.md:44](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L44>)、[03-client-execution-amendment.md:68](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L68>)–75 明确要求 Desktop 客户主动 full access，范围是当前 OS 用户且可撤回/降级。它不是本次云端限制的绕过；不把该合法授权误报为越权。原 pinnedCodex 未就绪保持 unknown，不用假内核替代。

## 已读实际链

| 步骤 | 精确证据 | 观察到的行为及边界 |
| --- | --- | --- |
| 1 | [task-business-tools.ts:176](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L176>) | Eligible non-desktop role with process.run.allowed in execute mode receives tool; task context supplies workspace, actor and fence, not model arguments. |
| 2 | [task-business-tools.ts:176](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L176>)；[task-tool-reuse.ts:4](<D:/dev/copypaste/企业agent/workmate/backend/src/task-tool-reuse.ts#L4>) | txTool takes task lock, invokes injected current authorization/pause checks, parses arguments, then enters outer replay/reuse with current source manifest in input identity. |
| 3 | [cloud-program-tools.ts:28](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-tools.ts#L28>)；[code-workspace.ts:12](<D:/dev/copypaste/企业agent/workmate/backend/src/code-workspace.ts#L12>)；[cloud-program-executor.ts:21](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-executor.ts#L21>) | Source buffers are snapshotted and manifest checked; entry must exist and match JS/TS extension; fixed native runtime and host must pass integrity admission; no model executable/env selection. |
| 4 | [cloud-program-host.cs:58](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-host.cs#L58>)；[cloud-program-executor.ts:21](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-executor.ts#L21>) | Verified host pins executable, sets fresh no-network AppContainer/child restriction/job/env, then resumes customer code. Zod alone is not the permission gate. |
| 5 | [cloud-program-executor.ts:21](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-executor.ts#L21>)；[cloud-program-tools.ts:28](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-tools.ts#L28>) | Host receipt must match process/exit/cleanup; passed excludes stop/cancel/timeout; saveTaskCheck invokes authorization and source digest check before scoped persistence. |
| 6 | [task-tool-reuse.ts:4](<D:/dev/copypaste/企业agent/workmate/backend/src/task-tool-reuse.ts#L4>) | Successful transactional effect result is recorded. Later prior-attempt reuse checks exact input and output/source availability; unavailable completed output throws instead of recreating. |

关键 exact lines：[task-business-tools.ts:963](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L963>)–989 为 process_run_allowed caller，225–265 为授权/解析/replay wrapper；[cloud-program-tools.ts:58](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-tools.ts#L58>)–81 调用 executor，114–121 为结果二次授权与源码摘要门；[cloud-program-executor.ts:227](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-executor.ts#L227>)–296 为 entry/运行时/固定 host，422–438 为宿主回执门，463–468 为 passed 判定；[cloud-program-host.cs:117](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-host.cs#L117>)–165 为实际 native enforcement，198 为 resume。

## 负向、撤销及反证

- No process tool for desktop in this cloud branch; ask/plan return only listed read/calculation tools; current-authorize call occurs before outer replay.
- Invalid source path/entry or unsupported args reject before spawn; runtime/host mismatch throws unavailable instead of fallback.
- Native job and child policy established before ResumeThread; no network capability entries are provisioned; literal quoted args and fixed environment, no shell.
- AbortSignal sends cancel on host stdin; EOF/cancel watcher terminates owned job, host timeout also terminates it. Executor caps output and rejects unverified host receipt. Signal origin/current revocation timing remains U1.
- Post-run authorize/source digest gate precedes persistence; prior-output unavailability rejects replay without automatic recreation. Unknown uncommitted execution state remains U2.

不能把 Zod schema 或函数名作为权限证明。本次已读取真实 callee：Windows 宿主在 resume 前创建无网络 capability 的 AppContainer，授予 root RX/work modify、设置 one-process job 和 child-process policy（130–165）；取消/EOF watcher 在 182–197 终止该 job，199–214 覆盖 timeout/close/cleanup。这里只证明源码设置，实际 OS 生效与完整矩阵未知。

- Executor actually reads and validates source/entry/runtime, not just the declaration schema.
- The native callee sets OS process and capability controls before resume.
- Caller does not accept a model-supplied host executable/environment; model script arguments follow validated entry.
- Result save reauthorizes and checks exact current sources; passed cannot be inferred from exit zero after stop.
- CLIENT01 full local access is a user requirement and is outside the selected cloud-limited tool.

## Unknown 与收口

- **U1 Current authorization and source revocation：unknown。** TaskBusinessAuthority.authorize is injected; its upstream implementation and source revocation-to-AbortSignal producer were not read within 8 files. Calls before execution and before saving are observed, their full current-permission semantics are not established.
- **U2 Unknown execution replay / same-call replay：unknown。** The outer access.replay implementation was not read. task-tool-reuse.ts inserts a receipt only after effect returns, so an execution completed before receipt persistence is not a committed reusable receipt; whether recovery can execute it again is unresolved. No execution failure was induced or replayed.
- **U3 Private source and persisted output authority：unknown。** Private exportCloudSources, SQL task_asset_version_sources_available and storage saveAsset implementations were not read. Their call sites do not independently prove full private/source/RLS enforcement.
- **U4 All host OS / native execution matrix：unknown。** Windows host source is inspected only statically. No host binary, runtime installation, OS ACL/loopback exemptions, capability effectiveness, cancellation races, process cleanup, Linux branch, native dialog or cross-OS matrix was executed/verified.
- **U5 Pinned Codex readiness and professional/external evidence：unknown。** User states original pinnedCodex is not ready; no fake replacement or model/tool execution used. Full professional, external-account, media, connector, team, export, async and in-flight revocation acceptance retained.

读取指定 protocol 路径失败且定向文件名匹配未命中仅记录为定位限制；不视为权限门缺失。现有 caller 直接引入 executor 中的 schema，已按真实引用继续。没有把未读、名称、搜索无匹配或超时当作 absence。

已向 lead 发送证据和限额收口；本轮无 candidate，因此没有要求产品修复、测试或扩大资格图。

## 8 个源码/规格文件覆盖

| 文件 | 实际已读行 |
| --- | --- |
| [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>) | 100–119；170–185 |
| [03-client-execution-amendment.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md>) | 1–98 |
| [task-business-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts>) | 1–319；865–888；930–994；1835–1862；1915–2019（分段） |
| [cloud-program-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-tools.ts>) | 1–258 |
| [code-workspace.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/code-workspace.ts>) | 1–164 |
| [cloud-program-executor.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-executor.ts>) | 1–545 |
| [cloud-program-host.cs](<D:/dev/copypaste/企业agent/workmate/backend/src/cloud-program-host.cs>) | 1–222 |
| [task-tool-reuse.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-tool-reuse.ts>) | 1–105 |

Administrative authority binding、技能和 AGENTS 指引不计入产品源码/规格 8 文件预算。读取失败的文件没有计入已读文件。

## 原始 REQ-057 整 row（原文保留）

```json
    {
      "id": "REQ-057",
      "title": "执行安全边界",
      "priority": "P0",
      "origin": "existing_requirement",
      "optional": false,
      "mandatory": true,
      "confirmed_scope": true,
      "scope_identity": "confirmed_mandatory",
      "scope_decision": "confirmed_requirement",
      "spec": "执行边界：不可信网页/文件不能扩大权限；工具、路径、网络及进程能力在执行器端校验。",
      "spec_line": 179,
      "mapping": {
        "original_group_ids": [
          "20"
        ],
        "suggested_group_ids": [],
        "view_group_ids": [
          "20"
        ],
        "status": "original",
        "note": "沿用205原有组映射。"
      },
      "owner": "安全QA＋各领域维护者",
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
        "implemented": "RBAC/RLS/来源撤销已有；连接器/媒体/团队/导出/在途撤权负向矩阵待完整验证",
        "remaining": "连接器、导出、异步任务、媒体、团队及在途撤权的所有承诺路径负向组合\n角色/动作/字段/导出/异步/旧设备令牌/离线重连完整矩阵及实际区域流向核验\n真实外部账户、媒体服务等就绪后补齐同一矩阵，不用受控fixture宣称真实外部安全已验收",
        "close_criteria": [
          "每条承诺路径有跨企业/项目/私人/字段负向证据与当前范围重验",
          "在途撤权及离线重连不能继续旧授权业务动作；审计、错误码与跨端可见状态一致"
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
        "B09"
      ],
      "decision_open_item_ids": [],
      "historical": {
        "historical_167_assessment": "partial_verified",
        "historical_167_acceptance": "open",
        "implemented_scope_at_167": "原生执行器、路径/网络/工具限制及不可信来源守卫",
        "historical_remaining_scope": "所有网络/进程/文件/网页路径的完整攻击与撤权矩阵。",
        "current_194_overlay": "本轮未独立重做此项完整验收；保留原范围及后续证据，不把开放状态当作新发现缺陷。",
        "current_group_references": [
          "20"
        ],
        "full_acceptance_reclassified_this_round": false,
        "round195_overlay": [
          {
            "group": "20",
            "status": "保留194开放范围",
            "update": "本轮不以已有代码替代真实外部接入、专业或生产验收。"
          }
        ],
        "round196_overlay": [
          {
            "group": "20",
            "status": "新增读写边界回归通过，全业务矩阵开放",
            "update": "对任务/文件/来源/历史版本重新授权，项目只读、私有任务、并发头版本、回放权限及原生撤权有对应回归。"
          }
        ],
        "round198_overlay": [
          {
            "group": "20",
            "update": "新目录每次核对当前项目权限、私有RLS和源撤销；游标绑定用户／会话／范围／筛选；旧账户导航状态失效。完整跨业务隐私矩阵仍开放。",
            "full_acceptance_closed": false
          }
        ],
        "round199_overlay": [
          {
            "group": "20",
            "update": "草稿预览每次核对项目／原版本／最新头／共享固定素材及来源；私人源只有明确发布后可被工程选择。发布只复制已验证类型，不转移私人任务会话绑定。完整业务隐私矩阵保留。",
            "full_acceptance_closed": false
          }
        ],
        "round200_overlay": [
          {
            "group": "20",
            "update": "素材列表只查当前项目／当前环境共用有效版本；详情按精确SHA重新查权，私人分析必须明确发布且只复制可验证分类，不转移私人执行绑定。完整后台权限／内容矩阵保留。",
            "full_acceptance_closed": false
          }
        ],
        "round201_overlay": [
          {
            "group": "20",
            "update": "素材选择与预览重新核对当前项目权限、固定版本、私人范围、环境、来源可用性与SHA；完整渗透矩阵不扩称。",
            "full_acceptance_closed": false
          }
        ],
        "round202_overlay": [
          {
            "group": "20",
            "update": "复核及导出重核当前项目／来源／私人权限与固定摘要；原生保存核验当前会话代次。完整安全矩阵不扩称。",
            "full_acceptance_closed": false
          }
        ],
        "round203_overlay": [
          {
            "group": "20",
            "update": "来源版本与角色输入不授予权限；当前共享范围及服务端权限保持，真实跨范围输入重挂载验证通过；完整安全／多企业矩阵仍开放。",
            "full_acceptance_closed": false
          }
        ],
        "round204_overlay": [
          {
            "group": "20",
            "update": "当前来源／身份／fence／撤权围栏保留，云端与Desktop分开管理存活期限；未增加权限绕过。",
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
              "group": "20",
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
              "group": "20",
              "status": "新增读写边界回归通过，全业务矩阵开放",
              "update": "对任务/文件/来源/历史版本重新授权，项目只读、私有任务、并发头版本、回放权限及原生撤权有对应回归。"
            }
          ]
        },
        {
          "round": 198,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "20",
              "update": "新目录每次核对当前项目权限、私有RLS和源撤销；游标绑定用户／会话／范围／筛选；旧账户导航状态失效。完整跨业务隐私矩阵仍开放。",
              "full_acceptance_closed": false
            }
          ]
        },
        {
          "round": 199,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "20",
              "update": "草稿预览每次核对项目／原版本／最新头／共享固定素材及来源；私人源只有明确发布后可被工程选择。发布只复制已验证类型，不转移私人任务会话绑定。完整业务隐私矩阵保留。",
              "full_acceptance_closed": false
            }
          ]
        },
        {
          "round": 200,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "20",
              "update": "素材列表只查当前项目／当前环境共用有效版本；详情按精确SHA重新查权，私人分析必须明确发布且只复制可验证分类，不转移私人执行绑定。完整后台权限／内容矩阵保留。",
              "full_acceptance_closed": false
            }
          ]
        },
        {
          "round": 201,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "20",
              "update": "素材选择与预览重新核对当前项目权限、固定版本、私人范围、环境、来源可用性与SHA；完整渗透矩阵不扩称。",
              "full_acceptance_closed": false
            }
          ]
        },
        {
          "round": 202,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "20",
              "update": "复核及导出重核当前项目／来源／私人权限与固定摘要；原生保存核验当前会话代次。完整安全矩阵不扩称。",
              "full_acceptance_closed": false
            }
          ]
        },
        {
          "round": 203,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "20",
              "update": "来源版本与角色输入不授予权限；当前共享范围及服务端权限保持，真实跨范围输入重挂载验证通过；完整安全／多企业矩阵仍开放。",
              "full_acceptance_closed": false
            }
          ]
        },
        {
          "round": 204,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "20",
              "update": "当前来源／身份／fence／撤权围栏保留，云端与Desktop分开管理存活期限；未增加权限绕过。",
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
              6607,
              6687
            ]
          ],
          "revision": "5bfcc568b1313484ce51182bd81229eed4376d30",
          "claim": "205原需求身份、原文历史、映射及逐轮updates（历史不改写）",
          "evidence_scope": "repository_record_not_reexecuted",
          "github_branch": "main",
          "github_urls": [
            "https://github.com/copypasteltd/workmate/blob/5bfcc568b1313484ce51182bd81229eed4376d30/docs/quality/integrated-round-205/requirements-overlay.json#L6607-L6687"
          ],
          "repository_relative": "docs/quality/integrated-round-205/requirements-overlay.json"
        },
        {
          "branch": "main",
          "path": "docs/requirements/01-srs.md",
          "line_ranges": [
            [
              179,
              179
            ]
          ],
          "revision": "5bfcc568b1313484ce51182bd81229eed4376d30",
          "claim": "原始需求与完成条件；来源身份另见SRS第113行",
          "evidence_scope": "specification_not_acceptance",
          "github_branch": "main",
          "github_urls": [
            "https://github.com/copypasteltd/workmate/blob/5bfcc568b1313484ce51182bd81229eed4376d30/docs/requirements/01-srs.md#L179"
          ],
          "repository_relative": "docs/requirements/01-srs.md"
        }
      ],
      "group_evidence_ids": [
        "20"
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
