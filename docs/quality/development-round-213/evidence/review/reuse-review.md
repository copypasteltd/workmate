# Development 213 — standalone reuse 安全审查

**结论：partialreview0，strong candidate = 0。不是通过/假绿。**

- 审查者：r213-reuse-review；开始 2026-12-02T07:51:19.000Z；完成 2026-12-02T07:58:38.782Z。
- 仅静态阅读 6 个产品文件；仅写本报告与 JSON。未改产品/tests/QA，未执行测试、DB、API、runtime、网络或浏览器操作。
- 已加载 security-review 与 audit-context-building。后者的继续分派受委派深度限制，采用先建上下文/假设表，再独立反证的顺序。
- route 正在由 lead 接线：明确不以“未接线”报 bug；route 行为未被本次确认。

## 1. 上下文与信任边界

复用对象是请求内的两次 selector 之间传递 PNG 的闭包，而非授权缓存。调用者负责真实认证、事务租户上下文、项目成员权限和当前 creative/version。selector 负责每次重新读取源文件/品牌/字体与 profile，之后才允许基于指纹重用 PNG。

[creative-package-operation.ts:22-38](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L22-L38>) 定义 actor/tenant/project/creative/version 全量 scope 的 canonical 比较；scope 是调用者提供的数据，**不自身证明授权**。[creative-package-editable.ts:134-148](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L134-L148>) 同时将真实 p.tenant_id/p.id/p.version、project、kind/name 纳入 identity，避免仅相信 scope 标签。

## 2. 逐项结果（限定代码层面）

| 检查 | 证据与结果 |
|---|---|
| 状态与私有 Buffer | [creative-package-operation.ts:28-53](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L28-L53>)：empty→building→ready→consumed；building/consumed/cleared 拒绝；异常清空；copy-in/copy-out 均 Buffer.from。无全局页缓存。 |
| clear / 重入 | [creative-package-operation.ts:34-51](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L34-L51>)：await 前置 building；await 后要求仍 building。clear 中途发生不会复活结果；第二个并发 take 不会一起生成。 |
| source 实际重验 | [creative-package-editable.ts:103-107](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L103-L107>) 在 take 前重新 load；[editable-project-source.ts:22-35](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-project-source.ts#L22-L35>) 查询 active/shared/retention/erased/source availability，读取实际字节并校验长度/hash，持有资产共享锁。SQL 函数及 RLS 内部未读，不能称完整跨租户授权证明。 |
| brand / profile | [creative-package-editable.ts:124-140](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L124-L140>) 重读字体/license 并核验 profile，再 describeBrand；[editable-project-source.ts:58-92](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-project-source.ts#L58-L92>) 再运行品牌准备与 Logo 规则；[brand-production.ts:188-215](<D:/dev/copypaste/企业agent/workmate/backend/src/brand-production.ts#L188-L215>) 检查 active 品牌与 brand_version_available；[brand-production.ts:318-397](<D:/dev/copypaste/企业agent/workmate/backend/src/brand-production.ts#L318-L397>) 重验 channel/locale/font rights；[business.ts:109-197](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts#L109-L197>) 重读 Logo 并检查尺寸/留白规则。 |
| fingerprint | [creative-package-editable.ts:134-140](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L134-L140>) 含 cleaned input、data_mode、profile、brand requirements、imported_evidence、文件元数据、actual source hash/metadata、完整 chart resources、image hash。[editable-design-render.ts:469-531](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-render.ts#L469-L531>) PNG 从 input/resources/字体产生；[editable-design-render.ts:261-287](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-render.ts#L261-L287>) 字体实际重读，静态 face 校验固定 digest；profile 同时含 license digest。限定追踪未证实遗漏会改变 preview 的依赖。 |
| 可撤回资源 | 重用分支发生在上述 live reads 之后，不见 take 提前跳过资源/品牌校验。撤回函数递归完整性、commit 后流期间的授权保持依赖未读 caller/DB 机制，不给绿。 |
| deadline / async | [creative-package-operation.ts:7-19](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L7-L19>) 合并 disconnect+180000ms timeout，并以 Date.now 补偿同步阻塞时 timer 延迟；rethrow 先 check。[creative-package-editable.ts:101-151](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L101-L151>) selector 在 load/render/take 前后检查；source 读前后也查 signal。原生渲染/brand/storage 的在途工作并未全接受 AbortSignal，故这里只证明 cooperative 检查，**不证明 180s 硬终止/及时释放资源**。 |

## 3. 独立反证

1. **假设首轮返回的 PNG 被修改后污染第二轮。** 反证：首轮写入私有 store 使用拷贝；首轮/复用返回都再次拷贝，复用前校验私有 hash。限定普通 Node Buffer 的调用路径不成立。见 [creative-package-operation.ts:35-50](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L35-L50>)。
2. **假设并发 take 或 clear-during-generate 复活旧数据。** 反证：building 在首个 await 之前同步设置；重入被拒；clear 改为 cleared，await 后 state 检查拒绝并清空。不成立。见 [creative-package-operation.ts:34-53](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L34-L53>)。
3. **假设 cache hit 直接绕过撤回/品牌/profile 重验。** 反证：take 位于 selector 的 live load、font/profile 和 describeBrand 之后；检查失败不会进入重用。所读调用路径不成立，数据库函数内部仍未知。见 [creative-package-editable.ts:101-148](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L101-L148>)。
4. **假设 actor 不在 fingerprint 因此跨人串用。** 反证：actor 在独立 expectedScope/current canonical 等式内；实际 p 身份另受 fingerprint 绑定。若 caller 从客户端伪造两次 scope 或跨请求共享对象则破坏 API 前提，但未见该实际路径；不能将 route 未完成当漏洞。见 [creative-package-operation.ts:22-34](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L22-L34>)。
5. **假设同步渲染阻塞定时器，因此超 180s 仍成功输出。** 反证：wall-clock check 在渲染/take 后检测，即便 timer 尚未执行；符合题设的 writer/stream 前后 check 应阻止后续输出。硬抢占未知，不将其升级为已证实漏洞。见 [creative-package-operation.ts:8-19](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts#L8-L19>)、[creative-package-editable.ts:141-151](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts#L141-L151>)。

## 4. caller 必须保留的条件（不是本次发现）

- 每个已认证请求创建独立 operation、timeout/disconnect Signal 与 reuse 闭包；认证 actor/tenant/project/creative/version 取自真实上下文/所选行，而非客户端标签。
- 第二次必须真实 selectProject；current p/version 与 membership 不删；canonical manifest 复验继续执行。
- selector/writer/stream 的 before/after check、catch→rethrow 以及最终 clear 由 lead 的 route 接线保持。
- 不缓存授权、源可用性结果或品牌 eligibility，不用第一次 manifest/资源结果替代第二次实时选择。

## 5. 覆盖限制

恰读 6 个产品文件：[creative-package-operation.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-operation.ts>)、[creative-package-editable.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-editable.ts>)、[editable-project-source.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-project-source.ts>)、[editable-design-render.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/editable-design-render.ts>)、[brand-production.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/brand-production.ts>)、[business.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/business.ts>)。部分大型依赖仅按特定调用路径/行范围查看。没有读取 route、DB/RLS/SQL availability 函数、storage、evidence 子 helper 或 font 元数据 loader 的实现；未做外部可达性/实际 exploit 证明。

准备计划的根递归 glob 超时，两处限定候选路径不存在，未成功读取 plan；实际现源码为准。本次五分钟报告目标因工具延迟及失败定位已超出，以上时间戳如实披露，不声称满足时限。

**最终：0 个达到 strong-candidate 门槛的发现；保留上述未知项，partialreview0，不能据此合并/发布绿灯。**
