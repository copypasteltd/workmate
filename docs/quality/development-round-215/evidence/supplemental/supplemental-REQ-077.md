# REQ-077 supplemental — FINAL

结论：**partial / unknown，新增 candidate 0，确认缺陷 0**。这是7个实际规格/源码文件内的一条静态图像业务链；正向链不记为candidate，不作global coverage或客户专业验收通过声明。

[01-srs.md:199](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L199>)：

> 设计师与 Image 2：预置 Codex、设计 Skill 和独立 Image 2 图片能力，经内部服务器真实生成/编辑并分层排版，交付图片及可恢复工程；内部 alias/协议实测，不静默替换用户指定模型或返回提示词充当出图。

已先读取 [authority-bindings.json:587](<D:/dev/copypaste/企业agent/analysis/development-216/authority-bindings.json#L587>) 的完整REQ-077 row（587–880）。以下owner、acceptance、current.remaining、current.close_criteria逐值原样保留：

```json
{
  "owner": "设计业务负责人＋客户",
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
    "remaining": "按真实客户brief完成成套设计、品牌一致性、至少一次真实修改及可恢复源工程的客户签收。\n明确‘全部生产格式/全部专业输入’的承诺清单后进行跨机器恢复、字体、Office编辑器与导出质量验收；不能从宽泛remaining倒推出某一格式必然缺实现。",
    "close_criteria": [
      "真实configured_services任务绑定固定角色/Skills/runtime及不可变交付hash；客户接受成套文件与修改，工程在约定目标机器可恢复重导出，按角色验收记录签收。"
    ]
  }
}
```

DEC-01、B05、固定Codex pin真实核验及客户专业qualification继续open。没有更改任何模型、配置或产品源码。

## 边界和用时

实际规格/源码7/7，含authority、SRS与初次runtime定位grep；达到cap后只复读已计入文件，不新增图节点。三个指定技能已加载，技能指导文件不算产品规格/源码。只写本报告与 [supplemental-REQ-077.json](<D:/dev/copypaste/企业agent/analysis/development-216/supplemental-REQ-077.json>)。

开始采样 2026-12-02T12:18:50.000Z；FINAL 2026-12-02T12:24:37.574Z；实际采样经过348秒。原要求至少360秒：未达到。父代理最新要求“已达7cap请本stepactual双reportFINAL收口，不再复读等待”；按该指令立即收口，不声称满足原6分钟。

| 实际文件 | 核查范围 |
| --- | --- |
| [authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-216/authority-bindings.json>) | 587–880 |
| [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>) | 190–207 |
| [task-business-tools.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts>) | 1–260、1308–1471、1820–1978、1979–2423 |
| [internal-ai-gateway.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts>) | 1–220、280–665 |
| [runtime.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts>) | 1–350、456–550、680–718 |
| [capability-bindings.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-bindings.ts>) | 1–512 |
| [storage.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/storage.ts>) | 1–320、330–467 |

## 一条实际链

1. 实际注册 image2_generate/image2_edit，role.tool_ids控制，ask/plan过滤写工具；运行时要求当前accepted turn和未取消信号。

   证据：[task-business-tools.ts:1468](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L1468>)（1468–1471、1830–1830、1899–1899、1929–1977）；[runtime.ts:479](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L479>)（479–496）。

2. taskCapabilities读取任务冻结runtime/capability IDs；校验Codex/stdio/禁fallback、版本、定义hash、mode、gateway fingerprint以及image operations/limits，未按今日默认替换任务。

   证据：[capability-bindings.ts:113](<D:/dev/copypaste/企业agent/workmate/backend/src/capability-bindings.ts#L113>)（113–198、285–340、380–403、425–472）；[task-business-tools.ts:2024](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L2024>)（2024–2047）。

3. 编辑选择workflow批准版本，歧义需显式version；源查询限定tenant/project/active/retention/private/source availability，MIME/10MB与实际bytes/hash检查，input hash含固定源version/hash。

   证据：[task-business-tools.ts:2057](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L2057>)（2057–2179）。

4. accepted工具操作持久化、重用succeeded并确认资产仍可用；accepted/reconciling禁止replay；出站使用冻结alias、capabilityVersionId、attempt/fencing及任务signal。

   证据：[task-business-tools.ts:2180](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L2180>)（2180–2310）。

5. 网关限定endpoint/operation、精确model与图像字段、multipart源MIME/大小、请求与响应上限；scope/idempotency headers及budget permit先于fetch。resolver/handoff实现位于cut edge。

   证据：[internal-ai-gateway.ts:106](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L106>)（106–152、170–184、308–389、490–579）。

6. 要求单个inline canonical base64结果，调用PNG normalizer后以实际Buffer保存；返回资产version含size/hash/metadata，保留上游原图与标准化输出关联。

   证据：[task-business-tools.ts:2311](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L2311>)（2311–2389）；[storage.ts:45](<D:/dev/copypaste/企业agent/workmate/backend/src/storage.ts#L45>)（45–61、310–317、337–467）。

7. dispatch前取消为cancelled，fetch后abort/流取消/中断为unknown；业务catch将已发出/不明结果置reconciling，禁止自动再次生成。

   证据：[internal-ai-gateway.ts:513](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L513>)（513–558、560–664）；[task-business-tools.ts:2390](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L2390>)（2390–2418、2220–2241）。

## 反证与candidate纪律

- 检查假设“图片工具可能只输出prompt或静默选今日默认model”：要求单个inline b64、canonical bytes再saveAsset；model来自taskCapabilities，网关body.model必须等于冻结request.model。 因此不列candidate。证据：[task-business-tools.ts:2024](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L2024>)；[internal-ai-gateway.ts:170](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L170>)。

- 检查假设“取消或响应中断可能被当零费用安全重试”：fetchInvoked边界保留unknown，business operation reconciling且阻止自动replay；真实收费结算callee仍unknown。 因此不列candidate。证据：[internal-ai-gateway.ts:523](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L523>)；[task-business-tools.ts:2390](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L2390>)。

没有形成需要上报的exact legal sequence/callee/反证齐备缺陷，candidates为空。不能从未读callee推断absence或安全漏洞。

## 达cap的unknown边

- **U077-1 — normalizeGeneratedImagePNG(bytes)**：7文件cap已达，未读normalizer实现；不能把调用名等同PNG格式、尺寸与解码安全已验证。 调用点：[task-business-tools.ts:2321](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L2321>)。

- **U077-2 — TaskBusinessAuthority.authorize/inference -> AIRequestPermit.dispatch/finish**：只核实调用与字段传递；实际budget/revocation/fencing和final settlement的callee不在7文件内。 调用点：[task-business-tools.ts:225](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L225>)。

- **U077-3 — MODEL_CONNECTION_RESOLVER / modelConnectionFetch**：网关把task/capability/model/operation传入resolver；resolver及connection网络约束实现未读，不能声称所有内部gateway来源已全验。 调用点：[internal-ai-gateway.ts:308](<D:/dev/copypaste/企业agent/workmate/backend/src/internal-ai-gateway.ts#L308>)。

- **U077-4 — taskPrivateAssetScopeSQL / task_asset_version_sources_available / DB constraints / assertStorageCapacity**：调用点与显式SQL条件已读；辅助函数、迁移/RLS/容量callee未扩读，因此跨任务来源撤销与数据库级不变性不作全局保证。 调用点：[task-business-tools.ts:2108](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L2108>)。

- **U077-5 — 分层设计渲染、可恢复工程与客户acceptance**：同一业务文件design_render保存结构化document JSON及派生rendered资产（1335–1439）可见；poster schema/renderProjectPoster/恢复与目标机字体等callee未读/未运行。raw image不等于完整专业设计acceptance。 调用点：[task-business-tools.ts:1318](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L1318>)。

- **U077-6 — 精确安装Codex pin/绑定设计Skill及内部Image 2 alias/协议的真实运行**：可见版本相等检查与Skill内容/工具指纹、内部provider/no retry配置，但本轮禁止process/AI/network/runtime，因此不证明实际安装pin、真实alias服务能力或客户qualification通过。 调用点：[runtime.ts:92](<D:/dev/copypaste/企业agent/workmate/backend/src/runtime.ts#L92>)。

同一 [task-business-tools.ts:1335](<D:/dev/copypaste/企业agent/workmate/backend/src/task-business-tools.ts#L1335>) 可见 design_render 把document保存为editable JSON并关联rendered资产，但本轮不扩读/运行poster schema、渲染/恢复、字体与客户端流程。原始图像产出不能关闭真实brief、成套设计、品牌、修改、恢复和客户签收条件。

## 验证范围

仅使用文件读取、限定路径发现/内容定位与两份报告写入。未运行tests、build、app、DB、API、process、network、browser或虚拟化；未运行AI；未改产品tests/QA或产品代码。历史运行记录只保留其authority身份，不当作本轮执行。

最终保留：REQ-077整体partial，7文件cap导致相关callee为unknown；owner/current.remaining/close_criteria/acceptance不变，DEC-01与客户专业验收继续open。
