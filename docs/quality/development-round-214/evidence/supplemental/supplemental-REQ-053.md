# REQ-053 静态补充核查 — FINAL

**结论：partial；新增已确认 codegap 0。** 本轮补充覆盖一条备份→归档校验→新目标隔离恢复链，不能静态关闭 REQ-053；完整验收增量为 0。

原 owner：DBA/SRE＋财务/隐私＋QA。原 acceptance、remaining、close_criteria 及完整绑定 row 原样保存在末尾及 JSON。原102/32/89、REQ061–072未定、optional059、REQ095原十二条件accepted均未更改。未读取其他需求作重判。

## 原条件

SRS175：可靠性：任务、元数据、对象与费用账本备份和恢复有演练；正常进程故障不丢已确认任务，灾难恢复按 NFR 的 RPO/RTO 验收。

NFR31：正常进程重启应保持已数据库提交确认任务与费用记录完整，队列可由 outbox 重建；灾难恢复 RPO≤15分钟/RTO≤4小时须实际演练。NFR51：备份滚动35天，恢复后重应用删除账本。恢复要求3、7、9：原目标保持；删除日志独立故障域；仅新建专用库/目录，默认禁止自动重放。

## 本轮读取边界

- [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L175>)：SRS 原条件；读取的实际源码/规格共7个（上限8）。
- [02-nonfunctional-and-service-levels.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/02-nonfunctional-and-service-levels.md#L27>)：正常重启与灾难恢复分离；RPO≤15分钟/RTO≤4小时须实演；读取的实际源码/规格共7个（上限8）。
- [08-native-backup-recovery.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/08-native-backup-recovery.md#L3>)：35天轮换、独立删除日志、新库新目录、无自动重放；读取的实际源码/规格共7个（上限8）。
- [114-native-backup-recovery.md](<D:/dev/copypaste/企业agent/workmate/main/docs/technical/114-native-backup-recovery.md#L9>)：原实现引用定向转入 backend；仅作为设计/历史文字，非本轮执行；读取的实际源码/规格共7个（上限8）。
- [native-recovery.ts](<D:/dev/copypaste/企业agent/workmate/backend/scripts/native-recovery.ts#L7>)：CLI 校验、backup/ledger/verify/restore 分派及 explicit ack；读取的实际源码/规格共7个（上限8）。
- [native-recovery.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/native-recovery.ts#L26>)：原生 PG 备份、独立账本导出、隔离恢复调用点和失败处理；读取的实际源码/规格共7个（上限8）。
- [native-recovery-archive.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/native-recovery-archive.ts#L10>)：严格 manifest/ledger schema、摘要/GCM验证、全条目 verify；读取的实际源码/规格共7个（上限8）。

只额外读取绑定和单个 current-scope 作为定位元数据。产品/tests/旧证据无修改，未执行 tests/build/DB/API/runtime/browser/network/Docker/WSL 或全树hash。

## 最强 caller → callee → enforcement 链

1. workmate/backend/scripts/native-recovery.ts:7-25：Whitelist/required arguments and operator env requirements precede createNativeBackup; verify is separately dispatched at27-28.
2. workmate/backend/src/native-recovery.ts:82-117：Separate keys/source scope26-31; exported repeatable-read MVCC snapshot90-94 is passed into native pg_dump108; same-snapshot object references95-106 stream into encryptEntry117.
3. workmate/backend/src/native-recovery-archive.ts:89-106：AES-256-GCM binds backup id/name/kind/locator as AAD; counted plaintext must match expected bytes/SHA at104; ciphertext SHA at106.
4. workmate/backend/src/native-recovery.ts:143-154：Manifest includes source/migrations/ledger/files; durable publish precedes verifyBackup150; verified receipt follows verification153.
5. workmate/backend/src/native-recovery-archive.ts:122-143：Strict manifest identity, one database entry, duplicate/locator and exact directory membership checks; verifyBackup iterates every entry.
6. workmate/backend/src/native-recovery-archive.ts:108-120：Each entry must match encrypted digest, GCM tag/AAD, decrypted byte count and plaintext SHA; errors throw.
7. workmate/backend/scripts/native-recovery.ts:31-34; workmate/backend/src/native-recovery.ts:211-240：restore requires acknowledge-isolation true, verifies backup and authenticated ledger/source/time, rejects existing target dir/db, creates dedicated db, revokes CONNECT and checks fence before native pg_restore --exit-on-error --single-transaction.
8. workmate/backend/src/native-recovery.ts:248-286,309-324：Replay newer deletion ledger before object materialization; tombstoned objects skipped284. Outcome incomplete/quarantined, gaps and native timing recorded; production_release false314; catch keeps target disconnected323.

## 负向及撤回链

- Unknown/duplicate/missing CLI argument; restore acknowledgement not exactly true → CLI9,17,32 → RECOVERY_ARGUMENT_INVALID / RECOVERY_ISOLATION_ACKNOWLEDGEMENT_REQUIRED before restore invocation
- Wrong entry digest, GCM authentication, byte count or extra archive entry → archive110-120,136-142; recovery216 → reject verification before CREATE DATABASE231
- Wrong source/master key, older/wrong ledger, reused target directory/database → recovery217-222,228 → reject before import, preserves existing target
- Service role still has CONNECT or later import/deletion failure → recovery227,232-235,320-324 → fails/quarantines; no drop/unfence in catch; new isolated target retained for diagnosis
- Object deleted since snapshot → recovery252-275,278-284 → caller applies ledger targets/tombstones before writing object; exact erasure service callees not audited

## dryrun / execute 与原库保全

已检查原生CLI具有独立 verify 分支27–28；restore 分支31–34要求明确 acknowledge-isolation=true。其白名单12–17不接受 --dryrun/--execute 字面参数。当前权威要求明确隔离确认而非该字面参数，故不据此制造codegap。delivery包装入口未读，dryrun/execute状态为unknown。恢复仅CREATE专用新库、新建目录，拒绝现有库/目录；pg_restore只指向新库，原库仅尝试追加恢复凭证317。失败323再次REVOKE新库CONNECT，不drop或unfence。

## 反证与开放项

- Quarantined recovery and production_release=false are required protections, not automatic-cutover defects (backup requirement9; implementation314).
- Ten-minute backup/one-minute ledger caller cadence190-206 is not proof of production RPO/RTO.
- A usable backup/dump or successful static verification is not an actual disaster drill or application rollback acceptance.
- No finding does not establish implemented/wholepass for REQ-053.

- unknown：Actual normal process crash/restart persistence, outbox and external unknown side-effect reconciliation
- unknown：Real production-scale drill: RPO≤15min/RTO≤4h end-to-end timing including service cutover
- unknown：Independent fault-domain/offsite storage and 35-day rotation operation; retention callee not read
- unknown：Delivery wrapper dryrun/execute entry and deploy cutover/backout scripts
- unknown：Storage.stream, Database startup quarantine enforcement, runMigrations, ErasureService/replayScopeErasure/fence callees, lib seal/unseal/hash were not independently audited; caller-only claims remain partial
- unknown：Full permission, financial facts, deletion and unknown external operation consistency after recovery/fallback
- unknown：Multi-node/gray rollout and old-client compatibility acceptance

## 搜索覆盖限制

初始root basename glob误触了不合适的搜索且超时，已停止；不能据此认定SRS不存在。delivery legacy glob空结果与OPS定向结果不同，后者列6个名称；没有把空结果当absence。脚本恢复名称列表66项仅返回25项，未穷尽，不扩图。最终路径由原规格实现引用及current-scope精确引用定位至backend。

## 原 remaining 与 close criteria（不变）

在获授权隔离环境用真实生产数据规模/对象/费用/权限与删除日志演练，量化故障时刻至快照/日志间隙、完整服务恢复时间、异地/独立故障域耐久与35天轮换。
205 fallback需实测业务兼容与切回后的权限/删除/费用/未知外部副作用一致性；备份清单可列、单次dump存在、历史195回退健康均不能替代当前schema166完整恢复/回退签收。
多节点/灰度及旧客户端兼容的生产发布矩阵仍开放；现有恢复刻意quarantined，不是自动上线缺陷，应由运维授权/核对后切换。没有证据确认需新增代码。

- 真实规模数据、独立删除账本及对象恢复可核验，RPO≤15分钟/RTO≤4小时有端到端计时；权限/删除/财务/未知外部操作核对通过、无自动重放，备份耐久轮换及正式切换/应用兼容回退/多节点策略签收。

## 完整原始 REQ-053 authority row（逐值保留）

```json
    {
      "id": "REQ-053",
      "title": "备份与灾难恢复",
      "priority": "P0",
      "origin": "existing_requirement",
      "optional": false,
      "mandatory": true,
      "confirmed_scope": true,
      "scope_identity": "confirmed_mandatory",
      "scope_decision": "confirmed_requirement",
      "spec": "可靠性：任务、元数据、对象与费用账本备份和恢复有演练；正常进程故障不丢已确认任务，灾难恢复按 NFR 的 RPO/RTO 验收。",
      "spec_line": 175,
      "mapping": {
        "original_group_ids": [
          "26"
        ],
        "suggested_group_ids": [],
        "view_group_ids": [
          "26"
        ],
        "status": "original",
        "note": "沿用205原有组映射。"
      },
      "owner": "DBA/SRE＋财务/隐私＋QA",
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
        "implemented": "备份/隔离恢复/删除重放已有；205完整恢复和回退演练标记false，RPO/RTO待实演",
        "remaining": "在获授权隔离环境用真实生产数据规模/对象/费用/权限与删除日志演练，量化故障时刻至快照/日志间隙、完整服务恢复时间、异地/独立故障域耐久与35天轮换。\n205 fallback需实测业务兼容与切回后的权限/删除/费用/未知外部副作用一致性；备份清单可列、单次dump存在、历史195回退健康均不能替代当前schema166完整恢复/回退签收。\n多节点/灰度及旧客户端兼容的生产发布矩阵仍开放；现有恢复刻意quarantined，不是自动上线缺陷，应由运维授权/核对后切换。没有证据确认需新增代码。",
        "close_criteria": [
          "真实规模数据、独立删除账本及对象恢复可核验，RPO≤15分钟/RTO≤4小时有端到端计时；权限/删除/财务/未知外部操作核对通过、无自动重放，备份耐久轮换及正式切换/应用兼容回退/多节点策略签收。"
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
        "implemented_scope_at_167": "实际原生备份、独立恢复、删除重放及恢复隔离专项",
        "historical_remaining_scope": "生产 RPO/RTO、异地耐久性、容量及正式切换恢复演练。",
        "current_194_overlay": "本轮未独立重做此项完整验收；保留原范围及后续证据，不把开放状态当作新发现缺陷。",
        "current_group_references": [
          "26"
        ],
        "full_acceptance_reclassified_this_round": false,
        "round195_overlay": [
          {
            "group": "26",
            "status": "发布回滚路径已演练，完整灾备开放",
            "update": "本次静态检查失败实际回滚到兼容 schema163 的旧代码并恢复健康；未据此宣称 RPO/RTO 或完整生产数据恢复达标。"
          }
        ],
        "round196_overlay": [
          {
            "group": "26",
            "status": "沿用195状态和开放范围",
            "update": "本次静态检查失败实际回滚到兼容 schema163 的旧代码并恢复健康；未据此宣称 RPO/RTO 或完整生产数据恢复达标。"
          }
        ],
        "round198_overlay": [],
        "round199_overlay": [
          {
            "group": "26",
            "update": "发布前检查活动任务0，原198-v2可回退且本轮无schema变更；不等于完整新轮生产灾备演练。",
            "full_acceptance_closed": false
          }
        ],
        "round200_overlay": [
          {
            "group": "26",
            "update": "保留200-v1及199-v1可回退、旧下载及候选校验；本轮无schema迁移，不声称新增完整生产灾备演练。",
            "full_acceptance_closed": false
          }
        ],
        "round201_overlay": [
          {
            "group": "26",
            "update": "沿用上一轮完整范围与开放边界，本轮未新增此组验收结论。",
            "full_acceptance_closed": false
          }
        ],
        "round202_overlay": [
          {
            "group": "26",
            "update": "保留上轮完整范围及开放边界；本轮没有此组的新增完整验收。",
            "full_acceptance_closed": false
          }
        ],
        "round203_overlay": [
          {
            "group": "26",
            "update": "保留上轮完整范围及已记录增量；本轮没有此组的新增完整验收。",
            "full_acceptance_closed": false
          }
        ],
        "round204_overlay": [
          {
            "group": "26",
            "update": "真实应用库备份及兼容前向schema的代码回退已准备；未冒充完整灾备演练或回退演练。",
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
              "group": "26",
              "status": "发布回滚路径已演练，完整灾备开放",
              "update": "本次静态检查失败实际回滚到兼容 schema163 的旧代码并恢复健康；未据此宣称 RPO/RTO 或完整生产数据恢复达标。"
            }
          ]
        },
        {
          "round": 196,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "26",
              "status": "沿用195状态和开放范围",
              "update": "本次静态检查失败实际回滚到兼容 schema163 的旧代码并恢复健康；未据此宣称 RPO/RTO 或完整生产数据恢复达标。"
            }
          ]
        },
        {
          "round": 198,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": []
        },
        {
          "round": 199,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "26",
              "update": "发布前检查活动任务0，原198-v2可回退且本轮无schema变更；不等于完整新轮生产灾备演练。",
              "full_acceptance_closed": false
            }
          ]
        },
        {
          "round": 200,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "26",
              "update": "保留200-v1及199-v1可回退、旧下载及候选校验；本轮无schema迁移，不声称新增完整生产灾备演练。",
              "full_acceptance_closed": false
            }
          ]
        },
        {
          "round": 201,
          "evidence_scope": "historical_repository_overlay_not_rerun",
          "data": [
            {
              "group": "26",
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
              "group": "26",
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
              "group": "26",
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
              "group": "26",
              "update": "真实应用库备份及兼容前向schema的代码回退已准备；未冒充完整灾备演练或回退演练。",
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
              6080,
              6154
            ]
          ],
          "revision": "5bfcc568b1313484ce51182bd81229eed4376d30",
          "claim": "205原需求身份、原文历史、映射及逐轮updates（历史不改写）",
          "evidence_scope": "repository_record_not_reexecuted",
          "github_branch": "main",
          "github_urls": [
            "https://github.com/copypasteltd/workmate/blob/5bfcc568b1313484ce51182bd81229eed4376d30/docs/quality/integrated-round-205/requirements-overlay.json#L6080-L6154"
          ],
          "repository_relative": "docs/quality/integrated-round-205/requirements-overlay.json"
        },
        {
          "branch": "main",
          "path": "docs/requirements/01-srs.md",
          "line_ranges": [
            [
              175,
              175
            ]
          ],
          "revision": "5bfcc568b1313484ce51182bd81229eed4376d30",
          "claim": "原始需求与完成条件；来源身份另见SRS第113行",
          "evidence_scope": "specification_not_acceptance",
          "github_branch": "main",
          "github_urls": [
            "https://github.com/copypasteltd/workmate/blob/5bfcc568b1313484ce51182bd81229eed4376d30/docs/requirements/01-srs.md#L175"
          ],
          "repository_relative": "docs/requirements/01-srs.md"
        }
      ],
      "group_evidence_ids": [
        "26"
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
