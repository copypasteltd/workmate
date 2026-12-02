# REQ-039 补充静态审查（213）

状态：FINAL。结论：**partial / 有界静态链路成立，完整验收继续开放**。合法偏差候选 0，确认偏差 0；这不是 all accepted，也不关闭任何安装或专业外部矩阵。

权威：[01-srs.md:161](<D:/dev/copypaste/企业agent/workmate/main/docs/requirements/01-srs.md#L161>)；[current-scope.json:13047](<D:/dev/copypaste/企业agent/workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json#L13047>)，仅选择 requirements.find(r => r.id === "REQ-039")。

> Desktop：主窗口无边框、无 Electron 默认边框及菜单，使用品牌自绘标题栏及窗口控制；支持原生安装、登录、工作台、退出、更新与卸载；不要求用户安装 Docker/WSL；系统支持范围有发布矩阵。

## 有界上下文和结果

主窗口 createWindow 将 windowAppearance 用于 BrowserWindow，明确关闭系统框及菜单；preload 运行在 contextIsolation/sandbox 且 nodeIntegration=false 的配置。真实标题栏由 [preload.cts:5](<D:/dev/copypaste/企业agent/workmate/desktop/src/preload.cts#L5>) 的 DOMContentLoaded 回调注入 document.body，React 只挂载 #root。标题栏内 CopyPaste 品牌、最小化、最大化/还原、关闭按钮有实际调用，更新和卸载按钮跳转既有页面。

有界序列：createWindow → attachWindowControls → preload DOM 标题栏 → 按钮 click → ipcRenderer.invoke(window:command, 固定 action) → living-window/webContents/mainFrame 守卫 → native action → window:state/preload update。主进程命令白名单处理 state/minimize/toggle-maximize/close；resize 同样先验证可信来源、坐标与边缘，最大化/全屏时拒绝 resize；窗口关闭清理 IPC handler/listener。

没有在此链上得到可升级的合法源码偏差。renderer/src 无标题栏关键字命中曾是最强缺失疑点，但实际 preload DOM 调用已直接反证；不能当作 candidate 或 absent。没有声称 Electron、构建包或安装行为已运行验证。

## 保留的原验收边界

- owner：产品＋Desktop/Runtime＋实机QA；客户端发布QA＋运维；无障碍/视觉/客户端QA
- original_bounded / full_scope：open / open；本轮不重执行也不撤销旧证据。
- remaining（原文）：冻结Codex Desktop对标版本、目标应用/动作清单，再验收冲突/撤权/离线重连/休眠恢复/OS与DPI。
统一native逐调用持久repair见NATIVE-DEV-01；不能凭获准程序启动宣称任意应用支持。；干净Windows首次安装/覆盖/卸载/回退、默认浏览器、DPI/安全软件/权限降级及旧客户端兼容。
默认直接出口、正常DNS故障转移与下载体验另行运维验收。；全关键页×状态×双语×主题×375/768/1024/1440×100/200%浏览器/OS缩放×键盘/真实读屏/对比/reduced-motion。
标清真实与受控证据；源码含ARIA不等于辅助技术验收。
- close criteria（原文）：
  - 批准的应用/动作/权限/异常矩阵具本机进程/实际文件/操作/撤权及费用回执，unknown不重放。
  - 固定包SHA的干净机矩阵通过；下载完整性、下载体验、OS安装升级分别签收；签名排除保留。
  - 关键路径键盘/焦点/读屏/对比合格，缩放长内容不遮关键操作；每范围具实机或明示受控证据，隐藏滚动条不损访问。
- B06、B10、DEC-02 保留开放。系统安装/更新/卸载、OS/DPI、安全软件、签名、读屏等专业实机矩阵为 unknown/open retained，不能推成 absent；文档明确 open 也不视为 fake-complete。
- 登录、退出、工作台完整生命周期和不依赖Docker/WSL的安装包，本轮未重新验收。已有UI/bridge名称不是通过证据。
- REQ-102/032/089 原 owner/remaining/close criteria 及 REQ-095 原十二条件 accepted 均不改动、不重新分类；未读取其内容作本项结论。

## 8 个 actual snippets（无测试执行）

### E1 — 无边框、无厚边框与自动隐藏菜单配置

[window-controls.ts:10](<D:/dev/copypaste/企业agent/workmate/desktop/src/window-controls.ts#L10>)，行 10–14。

```typescript
export const windowAppearance = Object.freeze({
  frame: false,
  thickFrame: false,
  autoHideMenuBar: true,
});
```

### E2 — 主窗口使用该配置、启用隔离preload、移除菜单并接线controls，阻止外部导航

[main.ts:658](<D:/dev/copypaste/企业agent/workmate/desktop/src/main.ts#L658>)，行 658–691。

```typescript
async function createWindow() {
  Menu.setApplicationMenu(null);
  window = new BrowserWindow({
    ...windowAppearance,
    width: 1440,
    height: 980,
    minWidth: 800,
    minHeight: 600,
    title: "CopyPaste",
    backgroundColor: "#F6F6F4",
    icon: path.join(import.meta.dirname, "../assets/icon-256.png"),
    webPreferences: {
      preload: path.join(import.meta.dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: false,
    },
  });
  window.removeMenu();
  window.setMenuBarVisibility(false);
  attachWindowControls(window);
  await window.webContents.session.protocol.handle(publicationMediaScheme, request => publicationMedia.handle(request));
  window.webContents.on("render-process-gone", () => publicationMedia.closeAll());
  window.webContents.on("destroyed", () => publicationMedia.closeAll());
  window.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith(config.web + "/") || url === "https://copypaste.hk/")
      void shell.openExternal(url);
    return { action: "deny" };
  });
  window.webContents.on("will-navigate", (e, url) => {
    const expected = new URL("../renderer-dist/index.html", import.meta.url);
    if (url.split("#")[0] !== expected.href) e.preventDefault();
  });
```

### E3 — 主window/mainFrame身份守卫及窗口命令白名单

[window-controls.ts:50](<D:/dev/copypaste/企业agent/workmate/desktop/src/window-controls.ts#L50>)，行 50–80。

```typescript
export function attachWindowControls(win: BrowserWindow) {
  const trusted = (e: IpcMainEvent | IpcMainInvokeEvent) =>
    !win.isDestroyed() &&
    e.sender === win.webContents &&
    e.senderFrame === win.webContents.mainFrame;
  const state = () => ({
    maximized: win.isMaximized(),
    minimized: win.isMinimized(),
    fullscreen: win.isFullScreen(),
  });
  let drag:
    | { edge: string; x: number; y: number; bounds: Rectangle }
    | undefined;
  const publish = () => {
    drag = undefined;
    if (!win.isDestroyed()) win.webContents.send("window:state", state());
  };
  const command = (e: IpcMainInvokeEvent, action: unknown) => {
    if (!trusted(e))
      throw new Error(
        "Window control is restricted to the main application frame",
      );
    if (action === "state") return state();
    if (action === "minimize") win.minimize();
    else if (action === "toggle-maximize") {
      if (win.isFullScreen()) win.setFullScreen(false);
      else if (win.isMaximized()) win.unmaximize();
      else win.maximize();
    } else if (action === "close") win.close();
    else throw new Error("Unknown window command");
    return { ok: true };
```

### E4 — IPC注册、状态事件及窗口关闭时清理

[window-controls.ts:130](<D:/dev/copypaste/企业agent/workmate/desktop/src/window-controls.ts#L130>)，行 130–145。

```typescript
  ipcMain.handle("window:command", command);
  ipcMain.on("window:resize", resize);
  win.on("maximize", publish);
  win.on("unmaximize", publish);
  win.on("minimize", publish);
  win.on("restore", publish);
  win.on("enter-full-screen", publish);
  win.on("leave-full-screen", publish);
  win.on("blur", () => {
    drag = undefined;
  });
  win.on("closed", () => {
    drag = undefined;
    ipcMain.removeHandler("window:command");
    ipcMain.removeListener("window:resize", resize);
  });
```

### E5 — 真实renderer DOM品牌标题栏与更新/卸载路由入口

[preload.cts:67](<D:/dev/copypaste/企业agent/workmate/desktop/src/preload.cts#L67>)，行 67–85。

```typescript
  const bar = document.createElement("header");
  bar.id = "copypaste-titlebar";
  const brand = document.createElement("span");
  brand.className = "window-brand";
  const logo = document.createElement("img");
  logo.src = new URL("./icon-32.png", location.href).href;
  logo.alt = "";
  brand.append(logo, "CopyPaste");
  const updates = document.createElement("button");
  updates.textContent = "↻";
  updates.setAttribute("aria-label", "應用程式更新 / Application updates");
  updates.style.cssText = "-webkit-app-region:no-drag;width:28px;height:28px;border-radius:8px;font-size:18px;margin-left:5px;";
  updates.addEventListener("click", () => { location.hash = "#/updates"; });
  brand.append(updates);
  const device = document.createElement("button");
  device.textContent = "⊘";
  device.setAttribute("aria-label", "此電腦與卸載 / This computer and uninstall");
  device.style.cssText = "-webkit-app-region:no-drag;width:28px;height:28px;border-radius:8px;font-size:18px;margin-left:5px;";
  device.addEventListener("click", () => { location.hash = "#/computer"; });
```

### E6 — 最小化、最大化/还原、关闭按钮真实调用window:command

[preload.cts:99](<D:/dev/copypaste/企业agent/workmate/desktop/src/preload.cts#L99>)，行 99–115。

```typescript
  for (const [action, d] of [
    ["minimize", "M1 6h10"],
    ["toggle-maximize", "M1.5 1.5h9v9h-9z"],
    ["close", "M1.5 1.5l9 9m0-9-9 9"],
  ]) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.windowAction = action;
    button.addEventListener("click", () => {
      void ipcRenderer.invoke("window:command", action).catch(() => {});
    });
    icon(button, d);
    buttons.set(action, button);
    actions.append(button);
  }
  bar.append(brand, actions);
  document.body.append(bar);
```

### E7 — 状态反馈驱动按钮图标及resize handle状态

[preload.cts:211](<D:/dev/copypaste/企业agent/workmate/desktop/src/preload.cts#L211>)，行 211–227。

```typescript
  const update = (
    _: unknown,
    value: { maximized: boolean; fullscreen: boolean },
  ) => {
    maximized = value.maximized || value.fullscreen;
    bar.dataset.maximized = String(maximized);
    for (const handle of handles) handle.hidden = maximized;
    icon(
      buttons.get("toggle-maximize")!,
      maximized ? "M3.5 1.5h7v7m-9-5h7v7h-7z" : "M1.5 1.5h9v9h-9z",
    );
    labels();
  };
  ipcRenderer.on("window:state", update);
  void ipcRenderer
    .invoke("window:command", "state")
    .then((s) => update(null, s));
```

### E8 — React渲染到root，独立preload标题栏不被React根替换

[main.tsx:2933](<D:/dev/copypaste/企业agent/workmate/desktop/renderer/src/main.tsx#L2933>)，行 2933–2937。

```typescript
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

## 独立反证与限制

已把 spec/caller/callee/bounded sequence 发给 lead，请其独立反证未接线或跨 frame 绕过假设；文件收口时尚未收到独立反证结果，不把本人反读当作独立确认。没有向 lead 报送一个已经被源码反证的假候选。

仅使用文件读取、定向 grep/glob、技能载入与两份授权报告写入。没有 tests/DB/API/host/browser/网络/虚拟化/push，未启动进程、未打包，未改产品/tests/catalog/QA。212 sourcecode hashing 留给 root sole job；本 agent 没有另起 hash job。根不是repo，没有 root glob 或假设 root/src。
