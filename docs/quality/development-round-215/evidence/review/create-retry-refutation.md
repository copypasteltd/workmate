创建重试候选反证报告 — FINAL

结论：**UNCONFIRMED / PARTIAL_UNKNOWN**。本次未确认一个新的 REQ-076 重复创建缺陷，也未证明所有恢复路径安全。候选的 ref 生命周期变化成立；将“关闭后重开并提交同一正文”直接等同于“重试原操作”证据不足。7 个实际规格/源码文件额度已用完，边界外保留 unknown。

审查模式：独立、只读静态反证，使用 fp-check、spec-to-code-compliance、security-review；不运行测试、应用、数据库、API、进程、网络、浏览器或虚拟化。仅创建本 Markdown 及配套 JSON 报告；8 分钟窗口内收口。

权威与可判定范围

[01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md:198>) 的 REQ-076 要求“重复操作不重复创建”。[authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-216/authority-bindings.json:297>) 将其保留为 confirmed mandatory，原有及完整验收仍 open，且本轮 runtime_reverified 为 false（321–343）。357 行记载历史“共享目录、搜索筛选、无费用预检和幂等实例化”；529–565 行链接历史原文与 SRS，不是本轮执行回执。本次保持任务给定的“unknown 请求用同键恢复”基准，不以其推出“所有关闭重开/刷新都必须恢复旧键”。该条未定义具体弹窗生命周期或跨刷新持久化契约。SRS 67/79 行的同正文/同键恢复位于 Desktop 会话及方案试运行描述，不能未论证即扩大为角色创建流程的持久化义务。

实际回答

| 核查项 | 已读到的事实 | 对候选的作用 |
| --- | --- | --- |
| POST failure 是否为 unknown/requires-check | [client-failure.ts](<D:/dev/copypaste/企业agent/workmate/web/src/client-failure.ts:7>) 的实际代码是 CLIENT_RESULT_UNCONFIRMED；文案“申請可能已收到。請先查收結果，再決定是否重試。”；42–46 行区分只读与写入，57–78 行仅自动重试无正文读请求。没有字面 UNKNOWN 或 requires_check 字段。 | 反驳“把 POST 错当确定失败并自动重放”。此为语义等价的待核对状态。 |
| API 是否保留请求键 | [api.ts](<D:/dev/copypaste/企业agent/workmate/web/src/api.ts:137>) 在 188–203 行向 native bridge 转发 supplied key，异常交 connectionFailure；204–229 行 HTTP 也保留 supplied key 并经 clientFetch/clientJson。 | 同键未在 API 层被随机替换。 |
| 同弹窗内重试 | [role-templates.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx:449>) 的 body 相等时复用 slot.current.key；catch 仅在 TEMPLATE_PREREQUISITES_REQUIRED 清 replay，ClientFailure 不命中；lock 防并发点击。 | 原弹窗、正文及上下文未改变的重试沿用 K1。预检到期先再预检，本身不清 instances replay。 |
| 关闭重开 | [role-templates.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx:372>) 条件挂载 TemplateSetup，onClose 设置 selected=null；404–408 行 replay/checkReplay 为组件 ref。重新挂载 refs/check 重置，重新预检及创建会生成 K2。 | 生命周期事实成立。Modal 的 X/Escape/遮罩等具体关闭入口未读，不能虚构 exact UI 操作。 |
| 是否明确“重试原创建” | [role-templates.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx:563>) 表单按 fresh 决定 preflight/instances，648 行标签为“建立此專家 / Create this specialist”；卡片点击只设置 selected（293）。 | 没有证据把第二次通用 Create 定义成恢复前次操作；也没有读到新建/恢复二选一。用户原意不可从同 body 推定。 |
| recovery/list/existing agent | 弹窗把 error 交 ErrorNotice（598），成功才 nav('/app/specialists')（473）；该组件没有主动读取已创建专家或按原键定位的分支。[persistent-work.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts:836>) 已有鉴权后的项目 agents 列表端点，返回版本 body。 | 不能声称全局没有恢复列表。实际 specialists 页面、通用 ErrorNotice 与 Modal 被 7 文件 cap 截断，unknown。 |
| 后端幂等 | [agent-templates.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts:647>) 在 project access 与 db.tx 内调用 replay(actor,'template.instantiate:'+id,key,input)，之后才 createSpecialist；[access.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts:99>) 按 actor/action/key 事务锁及查询，已有键核对 hash 并回放，变正文冲突，已撤结果也不重跑。 | 同键保护可见；不同键属于不同 replay identity。 |
| 不同键创建结果 | [persistent-work.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts:193>) 再鉴权、锁项目、检查 200 个限额，随后 INSERT agents 和 agent_versions。 | K2 在所有前提满足时可进入创建 effect；DB schema/tx 实现未读，不能无条件宣称实机一定新建。按 body 一律去重会合并合法独立实例，不是本次可推导修复。 |

候选的条件链（静态推演，未执行）

1. 用户点击角色卡片，预检 ready，点击“建立此专家”，输入 B、键 K1；该 exact 创建入口可在源中定位。
2. 假设服务端事务已提交 A 与 K1 回放结果，而回包丢失或 JSON 不可读；客户端抛 CLIENT_RESULT_UNCONFIRMED，原 ref 仍为 K1。这一网络故障时间点未执行。
3. 保持同一组件、输入和 session/project context 再提交时仍使用 K1，后端回放 A，不创建第二个。
4. 若触发 onClose、重选该模板，组件重挂载；须重新预检，再点击通用 Create，得到 K2。
5. K2 在 actor/action/key 查询中与 K1 不同，具备当前权限/依赖且项目未达限额时可以进入创建 effect。要把 B2 判成“重复操作”还须证明第 4 步是恢复操作 K1，而不是独立新实例。当前源码与规格未闭合这一步。

反证与判定

- “写请求会自动重试”“同一未改动弹窗每次都换键”均被实际源码反驳。
- “没有任何已有专家读取能力”被 backend agents GET 反驳；具体 UI 能否从未知结果准确找到 A 仍 unknown。
- “所有 close/reopen 同正文都违反 REQ-076”“缺 session/local storage 就违反强制刷新持久化契约”均不能由本次所读规格成立。缺少明确 durability 条文不能证明其他未读契约不存在。
- 原候选保留为 conditional robustness/usability risk。未证明可利用的权限越界、泄露或执行能力；不得提升成 confirmed security vulnerability。确认数：0 TRUE POSITIVE；整体候选 0 项被彻底证伪，1 项 partial/unknown。

验证门：静态数据流完整覆盖本次候选已读边；exact retry-original-intent reachability 未证；真实安全影响未证；只有条件 pseudotrace、无运行 PoC；算术漏洞不适用；可见保护含鉴权、projectAccess、同键锁、项目创建锁及限额。fp-check 的“所有门通过才报真阳性”未满足，直接任务要求在 cap 留 unknown，因此不强行输出二元假阳性。spec-to-code 的单需求隔离在本 delegated context 完成；嵌套代理深度耗尽，未进行该 skill 的完整 fan-out/脚本运行。安全检查仅限本候选，不扩成全项目审计。

fp-check 反误报清单应用：上游/条件链已追至 schema→project access→replay→create；防御逻辑被保留；可达性与外部输入仅证普通授权用户创建；没有证攻击者绕过；内部 replay 是服务端记录；未声称算术/TOCTOU/并发漏洞，锁与前置限额可见；不同 key、相同 body 不等于相同意图；真实影响保持条件，主幂等控制不因 ref 易失自动失效；各未读边明确列出，没有按危险模式定罪。

覆盖与截断

实际规格/源码共 7 个：

| 文件 | 本次读取/定位的相关范围 |
| --- | --- |
| [role-templates.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/role-templates.tsx:114>) | 114–121、168–240、289–294、372–488、563–663，及其他界面上下文 |
| [api.ts](<D:/dev/copypaste/企业agent/workmate/web/src/api.ts:137>) | 137–257 及导入/类型上下文 |
| [client-failure.ts](<D:/dev/copypaste/企业agent/workmate/web/src/client-failure.ts:1>) | 1–78，全文件 |
| [agent-templates.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts:24>) | 24–43、578–737 |
| [access.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/access.ts:89>) | 89–138 |
| [persistent-work.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/persistent-work.ts:167>) | 167–231、836–873 |
| [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md:198>) | 113–119、183–206；对单文件检索恢复/重复/同键/未知/刷新，读取命中语句的上下文限制见 JSON |

额外读取原 authority binding，不计产品源码/规格；skill 文件仅为方法说明。早期全树发现超时，若干推定路径不存在，后来按父任务纠正的精确路径直接读取；这些失败没有用于 absence 结论。

未核查边：通用 ErrorNotice/Modal；实际 specialists 页及导航外壳；DB tx/migrations/ID 默认值/额外约束与 replay 保留策略；authority 引用的历史 unknown 回执；端到端丢回包行为；用户实际重开后的原意图。均因 cap/只读约束保留 unknown，不是 absence。没有检查其他 roots。

后续确认所需：找到一个源码或权威交互契约明确命名“重试/恢复上次未确认创建”的 exact user action，并证明它在 remount 后对应 K1 而实际发送 K2；或明确要求跨该生命周期保留原操作身份的强制契约。先核对已创建实例，不以全 body dedupe 合并合法新实例。
