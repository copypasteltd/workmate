# 208 mandatory inventory — bounded close

## 结论

**confirmed new = 0；qualified candidate = 1；absent = 0。** 未找到可负责提交的3–5条强缺口，不为配额造发现。本轮只读源码，独占写此台账与[mandatory-inventory.json](<D:/dev/copypaste/企业agent/analysis/development-208/mandatory-inventory.json>)。未执行测试/API/服务/生产/模型/虚拟化/推送，未改产品/测试/文档或Codex pin。lead要求本步收口，候选由lead独立反证。

继承[remaining-work.md:1–79](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-207/remaining-work.md#L1-L79>)与206 scope102/32/89mandatory，不改owner/remaining/close_criteria；REQ059 optional、REQ061–072 unconfirmed、REQ079 mandatory、REQ095原十二条件有界accepted保留。fullopen、未配置、未签收不是absent。NATIVE03由208主实施负责，本agent未审当前实施，不重复当新发现。

## 最强候选 M208-MEM-01（qualified，未确认）

**同tenant的memory.create replay scope漏project路由身份，可能向P2调用返回P1对象。**

- 精确要求：REQ002项目服务端权限、REQ006记忆作用域、REQ100缓存不是授权，见[01-srs.md:124–128](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L124-L128>)及[01-srs.md:222–222](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L222-L222>)。
- 已读链：[persistent-work.ts:1556–1564](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1556-L1564>) body无project；[persistent-work.ts:1612–1638](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1612-L1638>)先查当前P2权限，但replay action只有tenant、input只有body；[access.ts:99–137](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L99-L137>)同actor/action/key与同body直接返回缓存；[persistent-work.ts:1640–1671](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts#L1640-L1671>)原effect的project与正文在缓存中。
- 纸面功能序列：同actor有P1/P2 manage，P1用K+B建project memory，再P2用K+B，返回P1 identity/content而不是P2对象或明确scope conflict。未读UI key producer，未运行，是否产品契约缺陷待反证。
- **纠正早报隐私序列：**“失P1仍manage P2”未建立。[access.ts:44–78](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts#L44-L78>) owner/admin可管理同tenant所有普通项目；非owner/admin的manage被拒。没有读到limited project admin路径，不能声称越权。archive/erasure变体未读不主张。
- 反证重点：当前route权限先于replay；RLS保护原memory/private行；显式delete调用eraseReplayContent；是否UI key必须跨project不复用，是否完整撤权链清旧cache，须lead读真实生产者和middleware/DB/lifecycle再定。这里只搜过request_replays迁移名与读access/CRUD，不宣称closure完整。
- 最小范围：若证实，project纳入replay scope/input，返回旧cache前验证原对象当前权限；保留tombstone不重做删除项，不放宽RLS/manage。
- 最小未执行测试：同P同key只一插入；跨P同K+B不能返回错误P身份；换body冲突；delete后410且不重建；**仅在真实可达撤权序列成立后**补撤权后cache不泄正文。

## 已读切片的 explicit-not-found，不是全需求无缺口

- **M208-BOUND-01 / private_memory_RLS：explicit_not_found_in_read_slice** — No proven ordinary private-memory SELECT leakage: current projectAccess sets actor context and forced private RLS plus memory_parent/conversation owner constrain rows. Does not establish whole-memory safety.
- **M208-BOUND-02 / capability_revocation：explicit_not_found_in_read_slice** — resolve(usable=true) rejects revoked bindings, locks capability versions; worker claim/heartbeat/context/finalization call taskCapabilities. Per-dispatch SQL authority not fully read; no global immediate-revocation proof.
- **M208-BOUND-03 / recovery_idempotence：explicit_not_found_in_read_slice** — recoverQueuedClaims only queued and honors outbox/job; controlUnclaimedTask requires original reserved hold, measured checkpoint and original authorization/budget. claimCapacity and finalization tail not fully read; no entire multiworker proof.
- **M208-BOUND-04 / admin_authority_fees：explicit_not_found_in_read_slice** — Billing reads scope accounts/ledger and audit; task resume uses original actor/auth version and rechecks source. Async admin job/control callers and fee write/approval chain were not read; cannot claim no gap.
- **M208-BOUND-05 / native_plan_cloud_parallel：not_assessed** — No complete mandatory native schedule/cloud parallel chain read. REQ066/067/071 are unconfirmed suggestions; their priorities do not make them mandatory.

## 覆盖与未读

- 89mandatory中13项仅有局部qualified source切片，1项只读spec；75项源码not_assessed。**完整需求通过数=0，完整32组通过数=0。**
- 局部qualification：REQ-001, REQ-002, REQ-006, REQ-008, REQ-009, REQ-044, REQ-045, REQ-046, REQ-049, REQ-079, REQ-092, REQ-094, REQ-100；spec-only：REQ-034。
- mandatory源码未评：REQ-003, REQ-004, REQ-005, REQ-007, REQ-010, REQ-011, REQ-012, REQ-013, REQ-014, REQ-015, REQ-016, REQ-017, REQ-018, REQ-019, REQ-020, REQ-021, REQ-022, REQ-023, REQ-024, REQ-025, REQ-026, REQ-027, REQ-028, REQ-029, REQ-030, REQ-031, REQ-032, REQ-033, REQ-035, REQ-036, REQ-037, REQ-038, REQ-039, REQ-040, REQ-041, REQ-042, REQ-043, REQ-047, REQ-048, REQ-050, REQ-051, REQ-052, REQ-053, REQ-054, REQ-055, REQ-056, REQ-057, REQ-058, REQ-060, REQ-073, REQ-074, REQ-075, REQ-076, REQ-077, REQ-078, REQ-080, REQ-081, REQ-082, REQ-083, REQ-084, REQ-085, REQ-086, REQ-087, REQ-088, REQ-089, REQ-090, REQ-091, REQ-093, REQ-095, REQ-096, REQ-097, REQ-098, REQ-099, REQ-101, REQ-102。
- 32组逐组均not_assessed_as_whole_group；精确原组标题/责任人/remaining/收口标准只继承206，不凭主题重组改写。下面是本轮便于续读的分析分组，不替代原32组：

- **私有/分层记忆、资料与删除**：REQ-006, REQ-013, REQ-014, REQ-049, REQ-090, REQ-091, REQ-097
- **能力/身份/撤权与安全边界**：REQ-001, REQ-002, REQ-003, REQ-004, REQ-010, REQ-037, REQ-038, REQ-041, REQ-042, REQ-043, REQ-044, REQ-045, REQ-050, REQ-057, REQ-058, REQ-075, REQ-079, REQ-083, REQ-085, REQ-094, REQ-096, REQ-099, REQ-100
- **任务、云并发、原生计划及恢复幂等**：REQ-005, REQ-007, REQ-008, REQ-009, REQ-011, REQ-032, REQ-033, REQ-034, REQ-040, REQ-052, REQ-053, REQ-054, REQ-060
- **角色、媒体、专业产物与交付**：REQ-012, REQ-015, REQ-016, REQ-017, REQ-018, REQ-019, REQ-020, REQ-021, REQ-022, REQ-073, REQ-074, REQ-076, REQ-077, REQ-078, REQ-080
- **营销/连接器与可复核分析**：REQ-023, REQ-024, REQ-025, REQ-026, REQ-027, REQ-028, REQ-029, REQ-030, REQ-031
- **客户端、品牌、可访问性及质量**：REQ-035, REQ-036, REQ-039, REQ-051, REQ-055, REQ-056, REQ-081, REQ-082, REQ-098
- **后台权限、费用、权益及运营**：REQ-046, REQ-047, REQ-048, REQ-084, REQ-086, REQ-087, REQ-088, REQ-089, REQ-092, REQ-093, REQ-095, REQ-101, REQ-102

## 实际读取来源

- [persistent-work.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts>) — 1–95, 365–399, 1550–1782；applicable memory query; owner check; input/CRUD/scope gates
- [access.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts>) — 1–157；tenant/project authority, keyed replay, content tombstones
- [005-persistent-work.sql](<D:/dev/copypaste/企业agent/workmate/backend/migrations/005-persistent-work.sql>) — 40–100；memory constraints, forced tenant/private RLS, version parent policy
- [006-private-context-guards.sql](<D:/dev/copypaste/企业agent/workmate/backend/migrations/006-private-context-guards.sql>) — 1–19；conversation owner visibility and private asset guards
- [capability-bindings.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-bindings.ts>) — 1–260, 360–512；frozen binding resolve/revocation/default usable true; current default not silently substituted
- [task-control.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-control.ts>) — 1–249；cloud pause/resume original identity/hold/budget/skills/capability/source checks; desktop explicitly rejected
- [task-recovery.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-recovery.ts>) — 1–109；queued only, existing outbox/job takes precedence, bounded retries; no running/uncertain reexecution
- [worker.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/worker.ts>) — 480–671, 680–949；claim, heartbeat, runtime/start and partial finalization; finish tail/SQL/claimCapacity not fully read
- [admin-billing.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-billing.ts>) — 1–239；scoped account/ledger reads, audit and current self authority
- [admin-execution-policy.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/admin-execution-policy.ts>) — 1–22；current highest-admin direct context still sensitive-authorized
- [internal-ai-gateway.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts>) — 650–957；scoped gateway endpoint and response validation; internalAIRequest authorize implementation not fully read
- [task-service.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-service.ts>) — 180–269；partial task role/availability/plan creation
- [task-business-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts>) — 1990–2056；Image capability admission excerpt only

## 方法限制

原skill多代理逐REQ完整工作流因子代理深度/用户窄scope未执行，未冒称完成。scope大JSON分页重组尝试失败，不将该尝试当完整parse验证；身份清单按已知102/89规则继承。未读项不标无缺口。早期全根扫描超时不作为不存在证据。
