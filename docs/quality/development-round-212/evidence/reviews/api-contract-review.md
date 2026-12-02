# R212 selected API/native 合同有界复核

生成时间：2026-12-02T05:39:58.237Z。本次为只读合同诊断；仅写本报告及同名 JSON，未运行 tests、DB、API、Codex、虚拟化工具，未改产品、tests、QA host 或 pin。加载 security-review、audit-context-building；遵循本次明确的有界任务，不扩展完整 audit。实际内容证据为以下 5 个文件，运行堆栈未读取。

## 结论与条件

当前 selected 包含真实 native Codex 合同，不能整体称为“不需要业务 AI 的纯 API/渲染测试”。在 **isolated.env 最终仍采用 QA host 指定的不存在 CODEX_BIN，且请求被判定为 cloud** 的条件下，template preflight 会调用 CodexRuntimeAdapter.version()；若执行失败并进入该 catch，返回 state=unavailable，无法满足 fixture 的 ready 断言。DEMO_MODE=true、WORKER_ENABLED=false 与 qualification_state=unverified 均不绕过这个预检。

因此这里存在可由源码证明的**运行前提冲突**；不能把这些失败本身解释成 product font regression。与此同时，本报告没有当前 Node full stack、实际 preflight JSON，也未读 isolatedTestEnvironment 或 desktopSessionFamily 的内部实现，故不宣称当前全部失败已被这个条件链归因，更不宣称全 scope 所有测试都无法执行。

尾部两个用例直接 new CodexRuntimeAdapter 并要求 task succeeded、实际公司工具回执和文件 hash，保留了真实 native 合同。QA 明确无业务 AI 执行能力的合同下，无法诚实满足其完整 native success 合同。源码实际读到的 version() 只校验版本输出字符串；**不能据此声称它校验 company binary SHA**。company pin 00c0f1e… 与 upstream 同版本 f7ab… mismatch 是委托方已知前情，本次未重新读取/验证二进制，也未执行或替换任何 pin；同版本不构成 company pin 身份证明。

## 实际文件证据

1. [editable-design-tools.test.ts](D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools.test.ts#L95)：95–164 的 fixture 创建 tenant/project、导入数据、选择角色模板，POST preflights 后在 130 明确断言 state=ready，131 断言 qualification_state=unverified，然后才创建 instance 与 conversation。fixture 的 synthetic 名称不消除实际 preflight 依赖。
2. 同一 [测试 before](D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools.test.ts#L240)：240–251 从 isolated.env 构造配置，只显式设 test/demo/worker/mailbox；这里没有版本方法替身。246–277 的 remainder 是关闭/清理和真实 vector/slides 工具调用，不是 Codex ready 绕过。
3. 同一 [尾部 native 合同](D:/dev/copypaste/企业agent/workmate/backend/tests/editable-design-tools.test.ts#L882)：882 的 roles=[brand-visual,presentation] 动态注册 **两个**用例。883–926 直接实例化真实 adapter，先 fixture、再 Worker.run；896 要求 succeeded，903–925 要求 vector_render/slides_render、delivered、brand-vector.svg/presentation.pptx 下载与 hash 一致。如果先在 fixture 失败，则实际 native worker 尚未被证明已运行。
4. [agent-templates.ts](D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L311)：assessTemplate 的默认位置为 cloud（319）；还检查模板/catalog、runtime enabled/pinned_version、role、plan、capabilities、tools、skills 等（329–423）。[cloud 预检分支](D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L436) 在 438–445 调 version，失败记录依赖并 unavailable；452–456 只有 missing 为空才 ready。data_mode 在 463 才根据 DEMO_MODE 分类。[请求位置选择](D:/dev/copypaste/企业agent/workmate/backend/src/agent-templates.ts#L593) 依 desktopSessionFamily 结果选 desktop/cloud，624 传入 assessTemplate；本报告保留该运行条件，未假定其内部结果。
5. [runtime.ts](D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L92)：94–106 的 version 使用 CODEX_BIN --version，超时 10s，字符串必须等于 CODEX_VERSION。该段无 SHA 验证。[真实 start 路径](D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L183) 在 187 再 version，190–191 还要求 AI 配置/验证。上述事实只说明必要前提，不认证 company 扩展 ABI 或当前失败栈。
6. [prepare-native-fixture-212-v2.mjs](D:/dev/copypaste/企业agent/analysis/development-212/qa-host/prepare-native-fixture-212-v2.mjs#L659)：selectedScope 要求绝对且根内 CODEX_BIN、无 COPYPASTE_LOCAL_CODEX_BIN，并 await absent（660–661）；687 明确重设 CODEX_BIN 为 run/NO_BUSINESS_AI_EXECUTABLE。该文件 269 还拒绝 --codex-bin。内嵌 [GUARD](D:/dev/copypaste/企业agent/analysis/development-212/qa-host/prepare-native-fixture-212-v2.mjs#L377) 只放行 loopback 网络，390–393 包装 spawn/spawnSync/execFile/execFileSync/exec/execSync 并拒绝 codex/claude/gemini 及虚拟化名称；[702–703](D:/dev/copypaste/企业agent/analysis/development-212/qa-host/prepare-native-fixture-212-v2.mjs#L702) 写 guard 并通过 NODE_OPTIONS 加载。不存在的占位路径本身不必匹配 codex 正则；不要预判实际错误必为 guard rejection，亦可能在版本子进程入口失败。
7. [editable-projects-143-v6.test.ts](D:/dev/copypaste/企业agent/workmate/backend/tests/editable-projects-143-v6.test.ts#L209)：209–232 的 restored-chart 工作用例仍走模板 preflight/instances，再用覆写 start 的 Runtime 直接调公司工具并返回 Synthetic model 文本。它与上面的两个未覆写 adapter 的 native 用例不同；不应因为父类名相同就归类为真实 Codex inference。窄 grep 还读到该文件 22 的 test/demo 配置。其余测试未作完整审计，不将本文件整体宣称必须 native AI。

## Current/successor 与证据边界

只在已确认的实际 test directory 对 *editable-design-tools* 做了一次精确 glob，返回 workmate/backend/tests/editable-design-tools.test.ts；当前读到的这个文件仍含上述 native 合同。初次误指 root/tests 的 glob 报目录不可读/不存在，不能证明 successor absence；本报告也不将本次正确目录的单次匹配提升为跨目录/历史/其它命名 successor 不存在。

agent-adoption-source.ts 的猜测精确路径读取失败，保留 unknown，未继续搜索，也未把该路径错误当作符号不存在。实际本次 assessTemplate 段没有 model catalog 调用；未读 catalog 实现，相关前置失败仍 unknown。

## 对当前运行的合格解释方式

- 由负责 r212qa 的主代理保存 Node 实际动态 case 记录、preflight JSON 和完整 stack，再按失败位置区分 setup/fixture、ready assertion、instance admission、worker/native、render/font。当前报告不收集或重跑该唯一 job。
- 对保留全部 assertions 的当前 selected，记录为 mixed API/tool/native scope，并列出真实 company Codex 与模型配置前提；无 AI QA fixture 不具备 native-success qualification。不要 skip/drop 尾部用例，不改 ready 预期，不伪造 adapter/kernel，不降低或替换 company pin。
- 后续如另行授权建立可满足 ready 的 API fixture，先证明请求位置与真实 runtime admission，保留 ready、unverified、工具回执、文件 hash 等断言。当前仅对既有运行作 conditional classification；不藉调整产品或测试绕过前提。
- 原始 actual case count 必须来自 Node 动态运行输出，本次 raw_actual_count=null；不以 ^test 静态声明数（例如 16）充当原始 case 数。两角色循环明确产生两个 native case，并不推导全 selected 总数。

未验证项：当前完整 stack、preflight 实际 JSON、isolated env 的最终配置、desktop family 实际结果、模型 catalog 前置链、company binary SHA 身份及更广 successor 覆盖。本报告不是完整审计或回归验收。
