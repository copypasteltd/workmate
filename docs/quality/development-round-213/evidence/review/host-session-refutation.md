# REQ038-C1 独立反证：Host 的本地 session authority

结论：**INCONCLUSIVE**。静态证据支持“扩展云会话与本机文件授权是不同的 authority 通道”，但不能从“扩展云 logout 后仍有合法本机 grant”直接推出越权。也不能据此宣布 REQ-038 已满足：SRS 明确要求核验会话、设备，已读 CLIENT01 没有删除这两项，尚缺对这些词的适用主体、生命周期和可接受绑定机制的权威定义，以及 LocalVault/launcher 的实现证据。新增确认漏洞 0，runtime pass claim 0；专业 OS 与真实 external acceptance 继续 open。

候选来源：[supplemental-REQ-038.md:16](D:/dev/copypaste/企业agent/analysis/development-213/supplemental-REQ-038.md#L16)。该文件是待反证报告，内含的 extension 代码引用本次只作为二手候选证据，不升级为本次独立读取了原源码。

## 范围与证据等级

2026-12-02 14:49:43 +08:00 起，目标五分钟；报告生成/记录阶段超时，最终记录于 2026-12-02T06:55:25.692Z，总计约 343 秒（超出 43 秒）。不将此执行说成满足五分钟硬上限；超时后没有继续源码调查。共六个实际输入文件。只读取源码、规格、候选报告，不执行任何产品函数；无 tests、DB、API、host/native、browser、网络、虚拟化、全树 hash 或 runtime 读取。唯一写入本报告及同名 JSON；未修改 workmate、212 或 QA。

加载 fp-check、security-review、audit-context-building；按用户明确的六文件/五分钟/独立只读限制执行，未扩展为全库审计、子委派、运行 PoC 或额外技能参考文件。

| 实际输入 | 实际读取范围 | 用途 |
| --- | --- | --- |
| [supplemental-REQ-038.md](D:/dev/copypaste/企业agent/analysis/development-213/supplemental-REQ-038.md) | 1–220、210–273（重复段不增加文件数） | 精确主张、extension 二手引文、既有状态 |
| [01-srs.md](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md) | 135–176 | REQ-036/037/038/039/040/041 原文 |
| [03-client-execution-amendment.md](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md) | 1–98，全文 | 优先级、完整权限与可选 Host 边界 |
| [native-host.ts](D:/dev/copypaste/企业agent/workmate/desktop/src/native-host.ts) | 1–146，全文 | 独立 stdio 入口、授权封装、grant 生成 |
| [files.ts](D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts) | 1–349，全文 | grant 属性、创建/撤销、execute/read 前后条件 |
| [main.ts](D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts) | 1–177、315–361、557–655、810–897、969–1027；另在本文件做定向检索 | 注册、Desktop logout、device caller、原生 argv 分支 |

仅在明确的 requirements、desktop/src、development-213 子目录做文件名定位；没有 root glob。定位未命中不作为任何实现不存在的证明。候选 JSON、current-scope 和 extension 原文件未读取。

## 精确主张及规格优先级

待验证主张是：已注册的官方扩展、已授 nativeMessaging、Desktop 未退出/未断开、有效本机目录 grant 仍存在时，扩展只退出自己的云会话，可信扩展页仍可提交 file.read；据此是否违反 SRS 会话/设备核验。威胁前置不是任意网页、内容脚本、未注册扩展或远程未登录攻击者，而是已获本机能力的扩展页面；本轮不证明这类页面可被攻击者控制。

[01-srs.md:158](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L158) 禁止内容脚本取得原生执行权；160 要求“核验扩展来源、会话、设备和命令”，159 还要求文件/目录撤销后不再使用。不能用“只是本地工具”跳过 160，也不能把“会话”未经权威映射就改写成“每次必须有云 Bearer token”。

[03-client-execution-amendment.md:40](D:/dev/copypaste/企业agent/workmate/main/docs/requirements/03-client-execution-amendment.md#L40) 明示优先于旧 Desktop 云端执行默认，且原 102 需求继续保留。55、87 的 EXT-C05 将 Host 定为可选的本地目录读取增强，Agent 仍在云端；68–75 的 fully permission 属于 Desktop 本机 Codex，不能移植成 Extension 任意本机权限。DESK-L07/08（72–73）区分平台登录与本机用户授权、要求退出正确处理本机运行，但未明定 Extension 云 logout 必须同时撤销未退出的 Desktop grant。全文未给出“现存一小时本机 grant 可否在扩展 logout 后离线使用”的明确许可或禁止条款；此处只是已读全文的解释边界，不宣称其他文档不存在。

## 真实 callerchain 与最强合法序列

1. Desktop 注册入口 [main.ts:839](D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L839) 要求 Setup-installed/package，显示默认 Cancel 的本机确认；851–853 告知“official extension”“每目录独立 grant”“Windows account”。856–876 在本地许可检查后，将固定 deployment.extensionId 的 origin 写进加密 extensions store 和 manifest.allowed_origins，并调用 chromeRegistration。实际注册 helper/registry 未读取，故这是源码配置证据，不是安装成功证据。
2. Native Host [native-host.ts:9](D:/dev/copypaste/企业agent/workmate/desktop/src/native-host.ts#L9) 从 COPYPASTE_USER_DATA 或 APPDATA/CopyPaste 确定 store；13–16 从 argv 取 extension origin 并实例化 LocalVault；19–38 的 load/save 经过 vault.decrypt/encrypt，LocalFiles 的 exclusive 回调还重新检查 assertNativeHostEnabled。这是独立封装，并非调用 Desktop IPC 的 files:execute。当前全文由 main() 在 114–142 直接处理 stdio，没有把未读 api.start 视作已核实的前置。
3. [native-host.ts:82](D:/dev/copypaste/企业agent/workmate/desktop/src/native-host.ts#L82) 每条消息先拒绝 stopping/disabled，再将 argv origin 与已解密 extensions 列表比对；grant.choose/list/revoke 单独分派，其他进入 files.execute。114–122 取得 native lease 并每 250ms 检查停用；这些 lifecycle 函数实现本次未独立打开，不能将名称解释成已验证的云 session 检查。
4. 本地 grant 来源 [native-host.ts:39](D:/dev/copypaste/企业agent/workmate/desktop/src/native-host.ts#L39)：Windows 目录对话框与权限确认，NO 为 read-only、CANCEL 为 deny，选定后 files.grant；[files.ts:137](D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L137) 捕获目录身份并保存。40–52 的新 grant 有随机 id、目录 identity、操作集和一小时 expiry。Grant 字段本身不带云 actor/session/device；这不证明恶意主体能伪造 grant，journal 仍由外层加密读取。
5. file.read 的实际前置 [files.ts:169](D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L169)：serial/exclusive（116–125），request_id 格式、可选命令期限、有效 grant、允许 operation、root identity；234 调 resolveInGrant 限制路径，239–247 只读普通文件且限制 5,000,000 bytes，293/303/316 再核目录并保存回执，338 才返回。Host 返回 JSON 上限 900,000 bytes（98）。所以合法示例还需小文件、可用加密 store/lock、目录身份一致、回执持久化成功；不能只凭到达 open 就声称响应成功。
6. Extension logout 与 HOST sendNativeMessage 链仅由候选报告 54–94、195–210 的引文支持：云 token store 清空、HOST 路由白名单和可信 extension sender 检查仍可走。原 extension 源文件没有占用本轮第七文件额度。以这些候选前提为真，合法用户保持未退出的 Desktop、本机授权未过期/未撤销、同 OS profile/安装 store 的扩展读取先前已授权的小文件，静态链条可达。本轮无调用，无真实 read 或 logout 成功声明。

## 反证发现：云 logout 与明确关闭本机权限不可混同

[main.ts:149](D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L149) 的 Desktop NativeSession.changed 回调 157–165 清理全部目录 grant、调度/程序授权、本机 Agent 并撤回配对；821–824 的 Desktop auth:signout 等待 localAccessReset。826–836 的 Desktop IPC choose/execute 显式 await tokens 和 reset。原候选前置特意保留 Desktop 登录，不能把这些事实写成“退出产品后所有本机权限仍在”。回调是否在全部 session 事件触发由未读 Desktop NativeSession 实现决定；本次只确认接线。

[main.ts:326](D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L326) 的“断开此电脑”明确告知将登出 Desktop、撤销目录和 Chrome Host 注册；344–350 的 withdraw 等待 localAccessReset 后清空 extensions、等待 Host，并提供 unregister 接线。[files.ts:150](D:/dev/copypaste/企业agent/workmate/desktop/src/files.ts#L150) 的 revoke/revokeAll 和 178–179 的每命令有效 grant 检查是实际撤权控制；不是离线情况下任意保留授权。拆卸协调器/lifecycle 实现未读，故不宣称所有竞态及 OS 场景已验证。

设备云命令是另一个 caller：[main.ts:559](D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L559) 使用 session/context、session_epoch、identity 和 paired device；585–640 校验签名 envelope（包含 device_id、tenant_id、nonce、expiry）后才调用 LocalFiles。这个控制不能自动移到 native-host stdio 通道，但它也反驳“所有 LocalFiles caller 都没有 device/session 层”的扩大主张。main.ts 981–988 对携带原生 origin 的 Electron argv 分支直接拒绝并要求注册 launcher；本轮没有证明任意 CLI 能经 UI executable 绕过这一限制。

## REQ-038 必需契约逐项对账

| 需求要素 | 已读实存控制 | 仍缺的 authority 证据 / 可得结论 |
| --- | --- | --- |
| 扩展来源 | 固定 origin manifest 配置；Host argv origin 对加密 allowlist；候选 sender 检查 | 原生浏览器/launcher/registry 实际接线未验；不是任意网页攻击证明 |
| 命令 | LocalFiles grant operation allowlist、request-id、expiry、目录路径/身份、native 读回执与大小限制 | 可静态确认约束调用点；callee root/lock 实现与 OS 行为未独立核验 |
| 会话 | 一小时本机 grant、Host 停用控制；Desktop auth 变更清 grant；Extension 云 token 单独退出 | 必须明确 SRS session 是 Extension 云 session、Desktop session，还是有可接受身份绑定的本机授权期；目前不能证“有 grant 即满足 session”，也不能证“无云 token 即违约” |
| 设备 | per-profile 默认数据根、LocalVault encrypt/decrypt 调用、installed helper 配置；另有独立云配对 caller | 尚缺 LocalVault 的 OS key/owner、可复制性与安装根绑定实现及 launcher 环境来源。目录 root_identity 证明目录身份，不是当然的设备身份。registry allowed_origins 约束 extension，不是当然的 session/device attestation |
| 撤销 | grant.revoke、revokeAll、Desktop logout reset、disconnect 清 extensions/注销，Host 逐命令检查 | 应把“云 logout”和“撤销本机能力”分别写成契约；未读 controller/lifecycle 不证明所有关闭竞态已处理 |

## 结论门与精确缺口

- Reachability：Host→LocalFiles→file.read 的选定源码链已独立读取；Extension 端 logout/sendNativeMessage 仍是候选报告引文，完整链条为条件成立的静态推导。
- Attacker control / impact：没有新证据表明任意内容脚本、其他 extension、跨 OS 用户或未授权远程主体能取得 grant/发送 Host 命令；不能把受信任扩展行使现存授权直接写作认证绕过/数据泄漏。
- Spec breach：160 的 session/device 义务保留。CLIENT01 不强制每条本机读都验证云 token，也不明确允许当前离线授权替代 session/device；必要映射未完成，无法给 TRUEPOSITIVE 或最终 FALSEPOSITIVE。
- Outstanding authority：需要权威 policy 明确 logout 主体、session/device 的认证对象和有效期、独立本机授权在 Extension logout 后的寿命；需要静态复核 LocalVault owner/OS-key、registered launcher/registry 和生命周期实际实现；若要最终接受，还需真实 Chrome/Edge/OS 及外部恢复/撤权回执。这些均未在本次执行。
- Falsifiable resolution：若规范确认同 OS 本机授权期就是 Host session，且 LocalVault/launcher 实现建立相应设备/用户绑定，当前“仅云 logout”候选可判 FALSEPOSITIVE；若权威规范要求每次 Host read 绑定仍有效的 Extension signed session/device，且完整 caller/dependency 证明确无等效核验，则可判静态 TRUEPOSITIVE。不能拿产品目的替代任一证明。

只输出本次候选反证；原 REQ-038 partial/open、全部原 SRS/TC、CLIENT01、专业 OS 与真实 external acceptance 不在本次被收口。
