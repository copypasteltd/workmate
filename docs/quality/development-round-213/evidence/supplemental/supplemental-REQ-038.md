# REQ-038 supplemental — FINAL

结论：有界静态审阅产出 **1 个待 lead 独立反证候选、0 个新增确认缺陷**。当前有界补充状态为 **partial / candidate pending_refutation**；原完整验收保持 open，**不是 all accepted**。本地 grant 的 Windows 账户／目录身份约束与云 session/device 是否属于本要求的必需校验分开判断，交 lead 后续独立反证队列。

权威为 [SRS160](../../workmate/main/docs/requirements/01-srs.md#L160) 及 [current-scope](../../workmate/main/docs/quality/development-round-206/verified-audio/current-scope.json) 的 requirements.find(r => r.id === "REQ-038")。只审本ID，不改 REQ-102/032/089 owner/remaining/close criteria 和 REQ-095 原十二条件 accepted。

## 原状态原样保留

Owner：Extension/Host负责人＋QA

Remaining：Chrome/Edge/OS/worker休眠、Host安装/协议兼容、目录撤权/文件变化冲突/断线恢复矩阵。
商店发行/ZIP摩擦为发行及范围决策；扩展大文件入口合同见NATIVE-DEV-02。

Close criteria：支持浏览器/Host安装升级/撤权重启/文件变化恢复有回执；商店/大文件范围明示，picker降级不冒充Host分块。

## 调用链与最强候选 REQ038-C1

panel.ts native/localCommand 1515-1535 → background.ts HOST 279-294 → host 218-226 → native-host.ts message 82-101 → files.execute 169-184 → file.read 239-246。来源、nativeMessaging权限、命令白名单、有效目录grant、可选命令期限、request/digest、root identity及暂停/移除栅栏均有实存控制。

候选：SRS要求会话/设备核验；扩展退出云会话后，HOST路由在本次完整读取的dispatch中不读取getTokens/session_epoch/device_id，仍沿本地grant通道执行。

1. Preconditions: official installed extension registered for native host, nativeMessaging granted, Desktop host enabled, valid explicit folder grant persists. Desktop itself is not signed out/disconnected.

2. Extension LOGOUT runs NativeSession.signOut: extension tokens removed and refresh token revoked (E6); changed callback in background.ts79 is empty apart from storage notification.

3. A trusted extension page sends HOST file.read with existing grant_id, safe relative path and a fresh valid request_id (panel.ts1515-1535 supplies such fields).

4. background HOST executes operation whitelist then host(message); host checks browser permission and forwards message without getTokens/session_epoch/device_id (E2).

5. native-host message validates enablement and registered origin, then files.execute; LocalFiles checks active grant/operation/root but no cloud session/device field in FileCommand (E3,E4).

6. A small permitted file can reach read/hash result path. This is static reachability only; no invocation or runtime success claimed.

独立反证已发lead：核实当前policy的“会话/设备”是否指Windows账户/本地grant寿命，或是否存在未读的全局调用栅栏。**尚未确认漏洞或验收不合格。** 注册告知本来就说Windows账户与独立目录授权；原生来源、grant、撤权/停用等控制不能忽略。此候选不建立内容脚本/任意网页访问能力。

## 文件传输边界

Native host rejects response JSON above 900000 bytes with picker guidance; LocalFiles read caps at 5000000 bytes and returns SHA256. PrivateChatUploads is a separate authenticated selected-file path with UUID scope, 5MiB limit, canonical base64, manifest/part/final SHA256+ownership checks.

Authenticated cloud request path uses getTokens/Bearer (background.ts147-152); it is separate from HOST route. No native-host bound-transfer token identified in this pass. 对handshake、allowedcommands、boundauthority/schema/token专用命名的有界检索未命中，不能升级成仓库不存在。900KB/picker是显式边界；不能把授权附件分块通道等同Host传输，也不能从unknown推断全部大文件缺失。外部Chrome/Edge/OS安装、兼容和恢复矩阵保持unknown/open。

## 实际证据（8 snippets）

### E1 权威需求

[01-srs.md](../../workmate/main/docs/requirements/01-srs.md#L160)

```text
160: | REQ-038 | P1 | 原生桥接：扩展可连接已安装 host，核验扩展来源、会话、设备和命令；大文件通过授权传输通道处理。 |
```

### E2 HOST caller：来源检查、命令白名单、nativeMessaging权限；无该路由会话读取

[background.ts](../../workmate/extension/src/background.ts#L218)

```text
218: async function host(message: unknown) {
219:   if (
220:     !(await chrome.permissions.contains({ permissions: ["nativeMessaging"] }))
221:   )
222:     throw new Error("Allow Native Messaging from the folder button first");
223:   return chrome.runtime.sendNativeMessage(
224:     settings.nativeHost,
225:     message as object,
226:   );
...
244: chrome.runtime.onMessage.addListener((message, sender, respond) => {
245:   if (
246:     sender.id !== chrome.runtime.id ||
247:     !sender.url?.startsWith(`chrome-extension://${chrome.runtime.id}/`)
248:   )
249:     return false;
250:   (async () => {
251:     if (!message || typeof message.type !== "string")
252:       throw new Error("Invalid message");
253:     if (message.type === "LOGIN") return login();
254:     if (message.type === "LOGOUT") return nativeSession.signOut();
...
279:     if (message.type === "HOST") {
280:       if (
281:         ![
282:           "grant.choose",
283:           "grant.list",
284:           "grant.revoke",
285:           "file.list",
286:           "file.read",
287:           "file.write",
288:         ].includes(message.payload?.operation)
289:       )
290:         throw new Error("Native operation not allowed");
291:       return host({
292:         ...message.payload,
293:         request_id: message.payload.request_id ?? crypto.randomUUID(),
294:       });
```

### E3 Host callee：停用栅栏、注册来源、grant/文件dispatch与900KB响应上限

[native-host.ts](../../workmate/desktop/src/native-host.ts#L82)

```text
82: async function message(body: Buffer) {
83:   let response: unknown;
84:   try {
85:     if (stopping) throw new Error("DESKTOP_DISCONNECTED");
86:     await assertNativeHostEnabled(root);
87:     if (!origin || !(await load<string[]>("extensions", [])).includes(origin))
88:       throw new Error("Unregistered extension origin");
89:     const m = JSON.parse(body.toString("utf8"));
90:     let data: unknown;
91:     if (m.operation === "grant.choose") data = await choose();
92:     else if (m.operation === "grant.list") data = await files.grants();
93:     else if (m.operation === "grant.revoke") {
94:       await files.revoke(m.grant_id);
95:       data = { revoked: true };
96:     } else data = await files.execute(m);
97:     response = { ok: true, data };
98:     if (Buffer.byteLength(JSON.stringify(response)) > 900000)
99:       throw new Error(
100:         "Native result exceeds 900 KB. Use the file picker for larger files.",
101:       );
```

### E4 FileCommand边界：有效grant/operation、request及过期检查，读取上限与SHA256

[files.ts](../../workmate/desktop/src/files.ts#L24)

```text
24: export interface FileCommand {
25:   operation: "file.list" | "file.read" | "file.write";
26:   grant_id: string;
27:   path: string;
28:   content?: string;
29:   request_id: string;
30:   expires_at?: string;
...
169:   async execute(command: FileCommand) {
170:     return this.serial(async () => {
171:       if (!/^[\w-]{16,100}$/.test(command.request_id)) throw new Error("Invalid request identifier");
172:       const checkExpiry = () => {
173:         if (command.expires_at && (!Number.isFinite(Date.parse(command.expires_at)) || Date.parse(command.expires_at) <= Date.now()))
174:           throw new Error("Command expired");
175:       };
176:       checkExpiry();
177:       let j = await this.load();
178:       const g = j.grants.find(g => g.id === command.grant_id && Date.parse(g.expires_at) > Date.now());
179:       if (!g || !g.operations.includes(command.operation)) throw new Error("Folder permission expired, revoked or denied");
180:       const d = digest(command);
181:       const uncertainDigest = this.uncertainWrites.get(command.request_id);
182:       if (uncertainDigest !== undefined) throw new Error(uncertainDigest === d ? fileWriteUnknownMessage
183:         : "Folder write outcome unknown; request identifier reused with different input");
184:       await assertRootIdentity(g.root, g.root_identity);
...
239:         } else if (command.operation === "file.read") {
240:           const f = await open(target, constants.O_RDONLY | constants.O_NOFOLLOW);
241:           try {
242:             const stat = await f.stat();
243:             if (!stat.isFile() || stat.size > 5_000_000) throw new Error("Choose a regular file smaller than 5 MB");
244:             const bytes = await f.readFile();
245:             result = { name: path.basename(target), base64: bytes.toString("base64"), bytes: bytes.length,
246:               sha256: createHash("sha256").update(bytes).digest("hex") };
```

### E5 安装后注册来源与Windows账户/目录授权告知

[main.ts](../../workmate/desktop/src/main.ts#L844)

```text
844:     const consent = await dialog.showMessageBox({
845:       type: "question",
846:       buttons: ["Connect Chrome", "Cancel"],
847:       defaultId: 1,
848:       cancelId: 1,
849:       title: "CopyPaste · Chrome",
850:       message:
851:         "Allow the official CopyPaste Chrome extension to request your explicitly selected folders?",
852:       detail:
853:         "Each folder still requires a separate local grant. This registers the native helper for your Windows account.",
854:     });
855:     if (consent.response !== 0) return { registered: false };
856:     return exclusive(userDir, async () => {
857:     await assertLocalEnabled(userDir);
858:     const origins = [`chrome-extension://${deployment.extensionId}/`];
859:     await mkdir(userDir, { recursive: true });
860:     await save("extensions", origins);
...
865:         {
866:           name: "hk.copypaste.agent",
867:           description: "CopyPaste explicitly authorized local files",
868:           path: path.join(process.resourcesPath, "native-host.cmd"),
869:           type: "stdio",
870:           allowed_origins: origins,
```

### E6 扩展退出仅移除该会话store并撤销refresh token

[native-session.ts](../../workmate/extension/src/native-session.ts#L214)

```text
214:   async signOut(): Promise<{ remote_revoked: boolean }> {
215:     ++this.revision;
216:     const removed = await this.exclusive(async () => {
217:       const current = await this.store.read();
218:       await this.store.write(null);
219:       return current;
220:     });
221:     // Local sign-out completes before any network work; late login/refresh is fenced.
222:     this.store.changed();
223:     return { remote_revoked: await this.revoke(removed) };
```

### E7 私有附件独立传输：scope/schema、size/hash、part及completion归属

[chat-upload.ts](../../workmate/extension/src/chat-upload.ts#L27)

```text
27:     if (![scope?.actor, scope?.tenant, scope?.project, task?.id ?? conversationId].every(id => typeof id === "string" && uuid.test(id)))
28:       throw new Error("Invalid private upload scope");
29:     if (!file || typeof file.name !== "string" || !file.name || file.name.length > 180 || /[\x00-\x1f\\/]/.test(file.name)
30:       || typeof file.type !== "string" || file.type.length > 120 || typeof file.base64 !== "string"
31:       || !file.base64.length || file.base64.length > 7_000_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(file.base64))
32:       throw new Error("Choose a non-empty file up to 5 MiB / 請選擇不超過 5 MiB 的非空檔案");
33:     const raw = atob(file.base64), bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
34:     if (!bytes.length || bytes.length > 5 * 1024 * 1024 || encoded(bytes) !== file.base64) throw new Error("Invalid selected file bytes");
35:     const digest = await sha(bytes), type = file.type || "application/octet-stream";
36:     const identity = await sha(new TextEncoder().encode(JSON.stringify([scope.actor, scope.tenant, scope.project, task ? "task:"+task.id : conversationId, file.name, type, digest, bytes.length])));
...
59:       const current = await this.io.request(scope, path);
60:       if (task && current?.source_task_id !== task.id) throw new Error("Task upload scope changed");
61:       if (current?.upload_id !== receipt.uploadId || current.size_bytes !== bytes.length || current.sha256 !== digest
62:         || !Number.isInteger(current.part_size_bytes) || current.part_size_bytes < 1 || current.part_size_bytes > 4 * 1024 * 1024
63:         || !["pending", "completed"].includes(current.state) || !Array.isArray(current.parts)) throw new Error("Private upload manifest could not be verified");
64:       const parts = new Map<number, any>(), count = Math.ceil(bytes.length / current.part_size_bytes);
65:       for (const part of current.parts) {
66:         if (!Number.isInteger(part.part_index) || part.part_index < 0 || part.part_index >= count || parts.has(part.part_index)) throw new Error("Invalid retained upload parts");
67:         parts.set(part.part_index, part);
68:       }
69:       for (let index = 0; index < count; index++) {
70:         const chunk = bytes.subarray(index * current.part_size_bytes, (index + 1) * current.part_size_bytes), hash = await sha(chunk), old = parts.get(index);
71:         if (old && (old.sha256 !== hash || old.size_bytes !== chunk.length)) throw new Error("Retained upload bytes do not match this selected file");
72:         if (current.state === "pending" && !old) await this.io.request(scope, path + "/parts/" + index, "POST", { sha256: hash, base64: encoded(chunk) }, receipt.createKey);
73:         if (current.state === "completed" && !old) throw new Error("Completed upload is missing verified parts");
74:       }
75:       // Completion rechecks current ownership, source state and conversation on the server.
76:       const asset = await this.io.request(scope, path + "/complete", "POST", { sha256: digest, size_bytes: bytes.length }, receipt.createKey);
77:       if (!uuid.test(asset?.id) || !uuid.test(asset?.version?.id) || asset.private_owner !== (task && !task.private ? null : scope.actor)
78:         || asset.tenant_id !== scope.tenant || asset.project_id !== scope.project
79:         || (task ? asset.version.metadata?.input_task_id !== task.id : asset.version.metadata?.conversation_id !== conversationId)
80:         || asset.version.sha256 !== digest || Number(asset.version.bytes) !== bytes.length) throw new Error("Private file ownership was not confirmed / 未能確認檔案的私人會話歸屬");
```

### E8 Host暂停/移除栅栏；这是实存边界，不能忽略

[native-host-lifecycle.ts](../../workmate/desktop/src/native-host-lifecycle.ts#L9)

```text
9: export async function nativeHostDisabled(root: string) {
10:   if (await removalMarked(root)) return true;
11:   try {
12:     await lstat(path.join(root, pauseFile));
13:     return true;
14:   } catch (error: any) {
15:     if (error.code === "ENOENT") return false;
16:     throw error;
17:   }
18: }
19: export async function assertNativeHostEnabled(root: string) {
20:   if (await nativeHostDisabled(root)) throw new Error("DESKTOP_DISCONNECTED");
```

## 执行限制与覆盖

只读源码；仅写本md/json。未运行tests、DB、API、host/browser进程、网络或虚拟化；产品/tests/catalog/QA未改。212 sourcecode hashing由root sole job负责，本worker未运行。没有真实host握手、安装矩阵、token撤销或传输运行证据；不声称完整符合。独立反证在文件收口时仍待lead完成。
