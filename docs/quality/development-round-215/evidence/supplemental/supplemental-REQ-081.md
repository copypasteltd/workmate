# REQ-081 supplemental static review — FINAL

结论：**partial / 0 confirmed candidates / unknown**。没有形成完整 caller → callee → 缺失 enforcement 的具名候选，不给 whole pass，不关闭原验收。

## 权威与原值保留

规格：[01-srs.md:203](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L203>)。Authority：[authority-bindings.json](<D:/dev/copypaste/企业agent/analysis/development-217/authority-bindings.json>)，选择器 `requirements.find(id===REQ-081)`。完整 row 已由 JSON 文件分段完整读取后 JSON.parse；完整对象保存在 [supplemental-REQ-081.json](<D:/dev/copypaste/企业agent/analysis/development-217/supplemental-REQ-081.json>) 的 `authority.raw_row`。以下四项从解析对象直接构建，未手抄长 row；保留 JSON 值，不宣称重新序列化后的空白或文件字节逐字相同。

```json
{
  "owner": "工作区负责人＋产品研究/QA；无障碍/视觉/客户端QA",
  "current.remaining": "全部角色首单与成果修改、网页/终端/应用/本机依赖跨端语义，以及全部组件状态/键盘/读屏/缩放/对比/动画矩阵的用户验收。\n与WorkBuddy按同一任务/素材/费用和成功标准做盲测，形成证据化交互差距；目前不能把‘全面对标开放’直接当具名代码缺陷。\n维护current/status为194基线的展示解释或派生当前状态，避免历史文本在缺口表误导为最新。；全关键页×状态×双语×主题×375/768/1024/1440×100/200%浏览器/OS缩放×键盘/真实读屏/对比/reduced-motion。\n标清真实与受控证据；源码含ARIA不等于辅助技术验收。",
  "current.close_criteria": [
    "各承诺角色/端的附件、任务身份、修改/新工作、部分结果与费用语义一致；未知请求同键恢复，工具失败只由精确修正解除；约定键盘/读屏/缩放等矩阵与同题盲测差距经客户确认关闭或明确排期。",
    "关键路径键盘/焦点/读屏/对比合格，缩放长内容不遮关键操作；每范围具实机或明示受控证据，隐藏滚动条不损访问。"
  ],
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

## 已观察到的链路

1. [source-evidence.json:67](<D:/dev/copypaste/企业agent/workmate/main/docs/research/copypaste-brand/source-evidence.json#L67>) 记录历史官网参考 token；该来源自限为 public_site_style_reference_only，并记录 Logo/CSS 来源及摘要，本轮没有重取官网或重算 hash。
2. [style.css:23](<D:/dev/copypaste/企业agent/workmate/web/src/style.css#L23>)、[style.css:24](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L24>) 分别声明浅深色 CSS 变量和 Manrope/Fraunces。[style.css:264](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css#L264>) 的按钮消费这些变量并使用 30px 圆角。静态值吻合只能支持局部 token 实现，不证明单源版本化复用、实际页面生效或完整视觉验收。[style.css:211](<D:/dev/copypaste/企业agent/workmate/web/src/style.css#L211>) 有浅深 Logo 显隐，但 Logo 原始文件与组件调用未核实。
3. [creative-package-brand.tsx:29](<D:/dev/copypaste/企业agent/workmate/web/src/creative-package-brand.tsx#L29>) 由调用者传入 root 获取目的品牌选项；35–47 行在变更时失效旧批准并检查目标字段，88–102 行发送固定目标品牌版本、接收预览并要求明确确认。
4. [creative-package-brand.ts:45](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-brand.ts#L45>) 的 preparePackageBrand 使用传入 project 与目标品牌 ID/version 读取品牌；exactMap 校验必需字段、限制已选择的目标颜色、调用 prepareBrandProduction，并把已声明 Logo 图层映射到目标资产版本；85–87 行返回目标 review/hash。[brand-production.ts:82](<D:/dev/copypaste/企业agent/workmate/backend/src/brand-production.ts#L82>) 可见 schema_version=2/name/colors/Logo 定义。

真实 UI 父组件/root → HTTP 路由 → brandVersion/prepareBrandProduction 的实现 → 最终输出尚未闭合。第七文件返回内容的长 console 显示被简写，未显示的函数体没有被当成已审 enforcement。原始文件名/无品牌 fallback、实际 Logo 字节和跨端路径仍 unknown。

## 合法序列与反证

静态设想的合法序列为：有权项目用户选择目的品牌固定版本和渠道/语言 → 映射字体、事实与 Logo（颜色可选）→ 对固定 package identity 请求预览 → 审阅差异并确认 review hash。本轮未执行该序列，也未完整核实 HTTP 和授权连线，因此不是复现。

反证：目标品牌显式绑定、变更即失效及 Logo 映射，反驳了“仅凭 CopyPaste shell token 就断言客户作品被套平台品牌”。保留未绑定颜色/文案有明确提示和目的品牌确认，单凭这一行为也不能命名违反客户品牌的缺陷。仍需实际合法输入、输出后果及漏检 enforcement 才能报 candidate。

## 边界与验收

已读 7/7 个源码/规格文件：

1. [01-srs.md](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md>)
2. [style.css](<D:/dev/copypaste/企业agent/workmate/web/src/style.css>)
3. [source-evidence.json](<D:/dev/copypaste/企业agent/workmate/main/docs/research/copypaste-brand/source-evidence.json>)
4. [creative-package-brand.tsx](<D:/dev/copypaste/企业agent/workmate/web/src/creative-package-brand.tsx>)
5. [style.css](<D:/dev/copypaste/企业agent/workmate/admin/src/style.css>)
6. [creative-package-brand.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/creative-package-brand.ts>)
7. [brand-production.ts](<D:/dev/copypaste/企业agent/workmate/backend/src/brand-production.ts>)

Authority 属分析记录读取，另计；到 cap 立即停止产品读取并写 FINAL。仅写本 Markdown 和对应 JSON。未改产品、tests 或 QA，未运行 tests/build/app/DB/API/process/network/browser/virtualization，未 rootglob、未全树 hash。Desktop/Extension 未抽样，不假设 Desktop root src。用户提供 214 已发布八 clone clean、215 readiness gate 正统一测试的背景未重新核验；readiness 不计 professional qualification。

原 owner、remaining、close_criteria、acceptance 全部保留；专业、全视觉与原完整验收均不关闭。已向 lead 发送 cap、证据及缺失链说明。
