# REQ-036 静态补充审查 · FINAL

结论：**partial；0 个确认缺陷、1 个待独立反证 candidate；不等于 all accepted。** 本次只提供仓库静态补充，不关闭原完整验收。

## 权威与保留边界

[SRS 第158行](../../workmate/main/docs/requirements/01-srs.md#L158)：扩展网页协作：点击扩展图标打开浏览器原生侧栏，默认右侧、全局保留，参照新版 MetaMask 的出现方式；不以 popup 或新标签代替。用户可发送当前选择或页面上下文，权限按站点请求；内容脚本不获取模型密钥或原生执行权。

[当前范围](../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json) 仅提取 `requirements.find(r => r.id === "REQ-036")`。Owner：Extension/Host负责人＋QA。原 remaining：Chrome/Edge/OS/worker休眠、Host安装/协议兼容、目录撤权/文件变化冲突/断线恢复矩阵。
商店发行/ZIP摩擦为发行及范围决策；扩展大文件入口合同见NATIVE-DEV-02。

原 close criteria：支持浏览器/Host安装升级/撤权重启/文件变化恢复有回执；商店/大文件范围明示，picker降级不冒充Host分块。 原 bounded/full acceptance 都为 open，原义完整保留；B06、DEC-03不关闭。原102/32/89 owner/remaining/close criteria与REQ095原十二条件accepted不改动。专业、外部、OS安装矩阵维持unknown/open，不能据静态未验证推absent。

## 静态结果

- Manifest producer声明原生全局 `side_panel.default_path`，action无popup；worker顶层、install、startup重配 `openPanelOnActionClick`，支持toolbar→原生侧栏。已有显式OPEN_WEB业务跳转不作为toolbar替代证据。
- 右侧默认位置和跨页保留依赖Chrome行为与用户偏好；本次不启动浏览器，保持runtime unknown，不能据未显式设置位置判absent。只检查manifest生产代码，未构建、未读取已安装产物。
- 实际Current page caller：`chat-panel.ts:65-70 → panel.ts:67,131-134 → background.ts:244-249,278 → capturePage:196-216`。capture返回后由chat附加File；本结论不把附件动作等同自动执行云端任务，也不推断附件未上传。SRS允许selection或page context，因此未实现独立selection不能单独判违约。
- 注入函数只读DOM，manifest object未声明持久content_scripts；worker在API/HOST分支前拒绝网页sender URL，session storage限制TRUSTED_CONTEXTS。Native Messaging还需独立可选权限，HOST只接受列举的文件/授权操作；这支持内容脚本无原生执行权的有界结论，不是全代码无漏洞或密钥扫描结论。

## 最强candidate与反证请求

**REQ-036-C1，unverified，非确认缺陷。** SRS158要求按站点请求权限。保持全局侧栏从已toolbar授权的A切换至不同origin、无预先授权的B，点击Current page；CAPTURE调用链直接对当前tab执行脚本，无current-origin contains/request或重取toolbar授权分支。预期Chrome拒绝未授权脚本，属于页面上下文可用性candidate，绝不宣称权限绕过。该结果为静态推断，未运行。

反证：activeTab原本就是用户调用产生的站点临时授权；在B再次点击toolbar可能满足规格；侧栏手势是否也获取activeTab未验证。不能仅因无optional_host_permissions就认定不符合。spec/caller/callee/bounded sequence及反证点已发送lead独立复核（message `45af22b4-63bf-4abd-9e7d-3fbaab98d23c`），当前不计入确认缺陷。lead初步分诊要求保留partial candidate，并指出activeTab失效后无法注入属于fail-safe，不是越权；toolbar手势授予activeTab可能已经满足按站点请求，缺界面说明是否构成偏差仍需独立反证。按lead要求停止扩读，保持产品源代码不变。

## 实际证据（共7处snippet，0处test assertion）

### E1 · [build.mjs:55](../../workmate/extension/scripts/build.mjs#L55)

```ts
const manifest = {
  manifest_version: 3,
  name: "CopyPaste · Enterprise Workspace",
  version: JSON.parse(await readFile("package.json", "utf8")).version,
  description:
    "Bring projects, specialist work and explicitly selected local materials into CopyPaste.",
  key,
  minimum_chrome_version: "120",
  permissions: ["storage", "identity", "sidePanel", "activeTab", "scripting", "downloads"],
  optional_permissions: ["nativeMessaging"],
  host_permissions: [api.origin + "/*"],
  background: { service_worker: "background.js" },
  side_panel: { default_path: "sidepanel.html" },
  action: { default_title: "Open CopyPaste side panel · 開啟工作側欄" },
  icons: { 16: "icon-16.png", 48: "icon-48.png", 128: "icon-128.png" },
  content_security_policy: {
    extension_pages: "script-src 'self'; object-src 'none'; base-uri 'none'",
  },
};
```

### E2 · [background.ts:228](../../workmate/extension/src/background.ts#L228)

```ts
// Reapply on every service-worker start as well as install/browser startup.
// The action opens Chrome's global native panel; it never opens a popup or tab.
async function configureBrowserSurface() {
  await Promise.all([
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }),
    chrome.storage.session.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" }),
  ]);
}
const restoreBrowserSurface = () => {
  void configureBrowserSurface().catch(() => {
    console.error("CopyPaste browser surface initialization failed");
  });
};
restoreBrowserSurface();
chrome.runtime.onInstalled.addListener(restoreBrowserSurface);
chrome.runtime.onStartup.addListener(restoreBrowserSurface);
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (
    sender.id !== chrome.runtime.id ||
    !sender.url?.startsWith(`chrome-extension://${chrome.runtime.id}/`)
  )
    return false;
```

### E3 · [panel.ts:131](../../workmate/extension/src/panel.ts#L131)

```ts
async function send(type: string, body: Record<string, unknown> = {}) {
  const revision = workspaceRevision;
  let r;
  try { r = await chrome.runtime.sendMessage({ type, ...body }); }
```

### E4 · [chat-panel.ts:65](../../workmate/extension/src/chat-panel.ts#L65)

```ts
    el("chat-capture").addEventListener("click", () => void this.run(async () => {
      const scope = this.state.scope, c = this.state.conversation?.id;
      const page = await this.capture();
      if (scope !== this.state.scope || c !== this.state.conversation?.id) return;
      await this.state.attach(new File([page.title + "\n" + page.url + "\n\n" + page.text], "webpage.txt", { type: "text/plain" }));
    }));
```

### E5 · [background.ts:196](../../workmate/extension/src/background.ts#L196)

```ts
async function capturePage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !/^https?:/.test(tab.url ?? ""))
    throw new Error("Open a regular web page to capture");
  const result = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const copy = document.body.cloneNode(true) as HTMLElement;
      copy
        .querySelectorAll(
          'script,style,noscript,form,input,textarea,select,[contenteditable],iframe,[hidden],[aria-hidden="true"]',
        )
        .forEach((n) => n.remove());
      return {
        title: document.title,
        url: location.href,
        text: (copy.textContent ?? "").replace(/\s+/g, " ").slice(0, 50000),
      };
    },
  });
  return result[0]?.result;
```

### E6 · [background.ts:218](../../workmate/extension/src/background.ts#L218)

```ts
async function host(message: unknown) {
  if (
    !(await chrome.permissions.contains({ permissions: ["nativeMessaging"] }))
  )
    throw new Error("Allow Native Messaging from the folder button first");
  return chrome.runtime.sendNativeMessage(
    settings.nativeHost,
    message as object,
  );
```

### E7 · [background.ts:276](../../workmate/extension/src/background.ts#L276)

```ts
    if (message.type === "UPLOAD") return upload(message.path, message.file);
    if (message.type === "CHAT_UPLOAD") return privateUploads.upload(message.scope, message.conversationId, message.file);
    if (message.type === "CAPTURE") return capturePage();
    if (message.type === "HOST") {
      if (
        ![
          "grant.choose",
          "grant.list",
          "grant.revoke",
          "file.list",
          "file.read",
          "file.write",
        ].includes(message.payload?.operation)
      )
        throw new Error("Native operation not allowed");
      return host({
        ...message.payload,
        request_id: message.payload.request_id ?? crypto.randomUUID(),
      });
```

## 执行与收口

仅进行文件读取、限定目录文字检索、向lead提交审查结论、写本REQ两份补充文件。没有运行tests/DB/API/host/browser进程/网络/虚拟化/push；没有改产品、tests、catalog、QA。未读写212；212 sourcecode前置hashing由root sole job持有，本子任务未代做。已有测试断言没有运行也未借用为通过证据。完整Chrome/Edge/OS/worker休眠、Host安装、撤权、断线恢复与文件矩阵仍开放。
