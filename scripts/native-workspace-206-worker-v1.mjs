/** Internal 206 build worker. Does not launch apps, services, npm or installers. */
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { mkdir, readdir, readFile, writeFile, copyFile, realpath, stat, lstat } from "node:fs/promises";
import { createHash, createPublicKey } from "node:crypto";
import { Workspace206Error, isWithinWorkspace, canonicalWorkspaceRoot, assertWritableWithin, resolveExistingWithin, minimalSystemEnvironment } from "./workspace-layout-206-v1.mjs";

const executeFile = promisify(execFile);
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
function fail(code, message, details) { throw new Workspace206Error(code, message, details); }
function envValue(env, key) { const found = Object.keys(env).find((name) => name.toLowerCase() === key.toLowerCase()); return found ? env[found] : undefined; }

export function validateNodeVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match || Number(match[1]) < 22 || (Number(match[1]) === 22 && Number(match[2]) < 14)) fail("NODE_VERSION_UNSUPPORTED", "Native validation requires Node >=22.14.0");
  return version;
}

/** Inventory all public bytes; sparse tracked files and symlinks are failures. */
export async function publicAssetInventory(repository, relative, { git = "git", allowGenerated = false } = {}) {
  const root = await realpath(repository);
  const directory = path.join(root, relative);
  const runtimeAsset = (file) => relative !== "assets" || /^(?:brand-mark\.png|icon(?:-[0-9]+)?\.(?:png|ico)|native-host\.cmd|browser-shell\.(?:html|css|js)|licenses\/.+)$/.test(file);
  let tracked;
  try {
    const result = await executeFile(git, ["-c", "core.fsmonitor=false", "--no-optional-locks", "-C", root, "ls-files", "-z", "--", relative], { env: { ...minimalSystemEnvironment(), GIT_TERMINAL_PROMPT: "0", GIT_CONFIG_NOSYSTEM: "1", ...Object.fromEntries(["TMP", "TEMP", "TMPDIR", "HOME", "USERPROFILE"].map((name) => [name, process.env[name] ?? root])) }, windowsHide: true, timeout: 15000, maxBuffer: 16 * 1024 * 1024, encoding: "utf8" });
    tracked = result.stdout.split("\0").filter(Boolean).filter((file) => runtimeAsset(file.slice(relative.length + 1)));
  } catch { fail("ASSET_INVENTORY_GIT_FAILED", "Cannot enumerate the tracked public/static resource set"); }
  for (const file of tracked) {
    try { if (!(await lstat(path.join(root, file))).isFile()) throw new Error(); }
    catch { fail("TRACKED_ASSET_MISSING", "A tracked runtime asset is missing, sparse or not a regular file", { file }); }
  }
  let exists = true;
  try { if (!(await lstat(directory)).isDirectory()) fail("INVALID_ASSET_DIRECTORY", "Static resources must be a real directory"); }
  catch (error) { if (error.code === "ENOENT") exists = false; else throw error; }
  if (!exists) {
    if (tracked.length) fail("TRACKED_ASSET_MISSING", "Tracked runtime resource directory is missing");
    return [];
  }
  const files = [];
  async function walk(current) {
    for (const entry of (await readdir(current, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
      const target = path.join(current, entry.name);
      const assetName = path.relative(directory, target).replaceAll(path.sep, "/");
      if (relative === "assets" && !runtimeAsset(assetName) && !(entry.isDirectory() && assetName === "licenses")) continue;
      if (entry.isSymbolicLink()) fail("ASSET_SYMLINK", "Runtime assets may not contain symlinks", { file: path.relative(root, target) });
      const resolved = await realpath(target);
      if (!isWithinWorkspace(directory, resolved)) fail("OUTSIDE_ASSET_DIRECTORY", "Runtime asset escaped its source directory");
      if (entry.isDirectory()) await walk(target);
      else if (entry.isFile()) {
        if (files.length >= 100000) fail("ASSET_LIMIT", "Runtime asset inventory exceeds 100000 files");
        const bytes = await readFile(target);
        files.push({ path: path.relative(directory, target).replaceAll(path.sep, "/"), bytes: bytes.length, sha256: digest(bytes) });
      } else fail("INVALID_ASSET_TYPE", "Runtime assets must be regular files or directories");
    }
  }
  await walk(directory);
  // Validate literal HTML/CSS resource links too, including untracked local assets.
  const known = new Set(files.map((file) => file.path));
  for (const file of files.filter((entry) => /\.(?:css|html)$/i.test(entry.path))) {
    const text = await readFile(path.join(directory, file.path), "utf8");
    const references = [...text.matchAll(/(?:\b(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^\s"')]+)["']?\s*\))/g)].map((match) => match[1] ?? match[2]);
    for (const reference of references) {
      if (/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(reference)) continue;
      const clean = reference.split(/[?#]/, 1)[0];
      if (!clean || clean.includes("$" + "{")) continue;
      const relativePath = path.posix.normalize(clean.startsWith("/") ? clean.slice(1) : path.posix.join(path.posix.dirname(file.path), clean));
      // Bundled extension scripts are output files, not public source assets.
      if (allowGenerated && relative === "public" && ["panel.js", "background.js"].includes(relativePath)) continue;
      if (relative === "assets" && relativePath.startsWith("../renderer-dist/")) {
        await resolveExistingWithin(root, "renderer/public/" + relativePath.slice("../renderer-dist/".length), { label: "Desktop shell renderer resource" });
        continue;
      }
      if (!known.has(relativePath)) fail("PUBLIC_RESOURCE_MISSING", "A literal static resource reference has no local file", { source: relative + "/" + file.path, reference });
    }
  }
  return files;
}

async function copyInventory(repository, sourceRelative, destination, files) {
  for (const file of files) {
    const target = path.join(destination, file.path);
    await mkdir(path.dirname(target), { recursive: true });
    await copyFile(path.join(repository, sourceRelative, file.path), target);
    if (digest(await readFile(target)) !== file.sha256) fail("ASSET_COPY_MISMATCH", "Copied runtime resource bytes changed");
  }
}
async function recordAssets(output, files, source) {
  await writeFile(path.join(output, "native-source-assets-206.json"), JSON.stringify({ schema: "workmate-native-assets-206/v1", source, files, runtimeAcceptance: false }, null, 2) + "\n", { flag: "wx" });
}
async function importDependency(repository, name) {
  const require = createRequire(path.join(repository, "package.json"));
  const file = await realpath(require.resolve(name));
  if (!isWithinWorkspace(repository, file)) fail("OUTSIDE_REPOSITORY", "Build dependency resolved outside its own component", { name });
  return import(pathToFileURL(file).href);
}

async function viteBuild(component, repository, output) {
  if (!["web", "admin", "desktop"].includes(component)) fail("INVALID_COMPONENT", "Only web/admin/desktop use the isolated Vite build");
  const source = component === "desktop" ? "renderer/public" : "public";
  const files = await publicAssetInventory(repository, source, { git: process.env.COPYPASTE_NATIVE_WORKSPACE_206_GIT ?? "git" });
  const vite = await importDependency(repository, "vite");
  const plugin = await importDependency(repository, "@vitejs/plugin-react");
  await vite.build({
    configFile: false, envFile: false, mode: "production", logLevel: "info",
    root: component === "desktop" ? path.join(repository, "renderer") : repository,
    base: component === "desktop" ? "./" : "/", plugins: [plugin.default()],
    cacheDir: path.join(process.env.COPYPASTE_NATIVE_WORKSPACE_206_RUN, "cache", "vite", component),
    build: { outDir: output, emptyOutDir: false, copyPublicDir: true },
  });
  for (const file of files) if (digest(await readFile(path.join(output, file.path))) !== file.sha256) fail("PUBLIC_RESOURCE_COPY_MISMATCH", "Source build omitted or changed a public resource", { file: file.path });
  await recordAssets(output, files, source);
}
async function backendAssets(repository, output) {
  const files = [["src/cloud-api-bootstrap.cjs", "src/cloud-api-bootstrap.cjs"], ["src/cloud-sqlite-bootstrap.cjs", "src/cloud-sqlite-bootstrap.cjs"], ...["LICENSE.txt", "protocol-tone-v1.wav", "protocol-tone-v1.mp3"].map((name) => ["assets/audio/" + name, "assets/audio/" + name])];
  for (const [source, target] of files) {
    await mkdir(path.dirname(path.join(output, target)), { recursive: true });
    await copyFile(path.join(repository, source), path.join(output, target));
  }
}
async function desktopHosts(repository, output) {
  const assets = await publicAssetInventory(repository, "assets", { git: process.env.COPYPASTE_NATIVE_WORKSPACE_206_GIT ?? "git" });
  await copyInventory(repository, "assets", path.join(output, "assets"), assets);
  const { build } = await importDependency(repository, "esbuild");
  await build({ entryPoints: [path.join(repository, "src/native-host.ts")], outfile: path.join(output, "dist/native-host.cjs"), bundle: true, platform: "node", format: "cjs", target: "node22", sourcemap: true });
  if (process.platform !== "win32") fail("NATIVE_BUILD_PLATFORM", "Windows native host compilation cannot be silently skipped");
  const compiler = path.join(envValue(process.env, "SystemRoot") ?? "C:\\Windows", "Microsoft.NET/Framework64/v4.0.30319/csc.exe");
  for (const [source, directory, name] of [["src/local-program-host.cs", "native-program-host", "local-program-host.exe"], ["src/update-installer-host.cs", "update-installer-host", "update-installer-host.exe"]]) {
    const target = path.join(output, directory);
    await mkdir(target, { recursive: true });
    await executeFile(compiler, ["/nologo", "/target:exe", "/platform:x64", "/optimize+", "/out:" + path.join(target, name), path.join(repository, source)], { env: process.env, windowsHide: true, timeout: 30000 });
    await writeFile(path.join(target, "manifest.json"), JSON.stringify({ schema: "workmate-native-host-source-206/v1", sourceSha256: digest(await readFile(path.join(repository, source))), binarySha256: digest(await readFile(path.join(target, name))), executed: false }, null, 2) + "\n", { flag: "wx" });
  }
  await recordAssets(output, assets, "assets");
}
export function validatePublicOrigin(value) {
  const url = new URL(value);
  if (url.username || url.password || url.pathname !== "/" || url.search || url.hash || (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))) fail("INVALID_PUBLIC_ORIGIN", "Origin declarations must be HTTPS or loopback HTTP without credentials or paths");
  return url.origin;
}
async function extensionBuild(repository, output) {
  const publicFiles = await publicAssetInventory(repository, "public", { git: process.env.COPYPASTE_NATIVE_WORKSPACE_206_GIT ?? "git", allowGenerated: true });
  const directory = path.join(output, "dist");
  await mkdir(directory, { recursive: true });
  await copyInventory(repository, "public", directory, publicFiles);
  const deployment = JSON.parse(await readFile(path.join(repository, "deployment.json"), "utf8"));
  const api = validatePublicOrigin(deployment.api), web = validatePublicOrigin(deployment.web);
  const key = (await readFile(path.join(repository, "manifest-key.txt"), "utf8")).trim();
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(key) || key.length > 8192) fail("INVALID_EXTENSION_KEY", "Existing extension public key must be canonical bounded base64");
  const bytes = Buffer.from(key, "base64");
  if (bytes.toString("base64") !== key || createPublicKey({ key: bytes, format: "der", type: "spki" }).asymmetricKeyType !== "rsa") fail("INVALID_EXTENSION_KEY", "Existing extension identity must be an RSA SPKI public key; no new identity is generated");
  const { build } = await importDependency(repository, "esbuild");
  await build({ absWorkingDir: repository, entryPoints: { background: "src/background.ts", panel: "src/panel.ts" }, outdir: directory, bundle: true, format: "iife", target: "chrome120", sourcemap: true, define: { __COPYPASTE_API_ORIGIN__: JSON.stringify(api), __COPYPASTE_WEB_ORIGIN__: JSON.stringify(web) } });
  const version = JSON.parse(await readFile(path.join(repository, "package.json"), "utf8")).version;
  const manifest = { manifest_version: 3, name: "CopyPaste · Enterprise Workspace", version, description: "Bring projects, specialist work and explicitly selected local materials into CopyPaste.", key, minimum_chrome_version: "120", permissions: ["storage", "identity", "sidePanel", "activeTab", "scripting", "downloads"], optional_permissions: ["nativeMessaging"], host_permissions: [api + "/*"], background: { service_worker: "background.js" }, side_panel: { default_path: "sidepanel.html" }, action: { default_title: "Open CopyPaste side panel · 開啟工作側欄" }, icons: { 16: "icon-16.png", 48: "icon-48.png", 128: "icon-128.png" }, content_security_policy: { extension_pages: "script-src 'self'; object-src 'none'; base-uri 'none'" } };
  for (const file of [manifest.background.service_worker, manifest.side_panel.default_path, ...Object.values(manifest.icons)]) if (!(await stat(path.join(directory, file))).isFile()) fail("EXTENSION_RESOURCE_MISSING", "Extension manifest points to a missing resource", { file });
  await writeFile(path.join(directory, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", { flag: "wx" });
  const id = digest(bytes).slice(0, 32).split("").map((character) => String.fromCharCode("a".charCodeAt(0) + parseInt(character, 16))).join("");
  await writeFile(path.join(output, "extension-id.txt"), id + "\n", { flag: "wx" });
  await recordAssets(output, publicFiles, "public");
}

export async function runWorker(argv) {
  const [action, ...args] = argv;
  if (action === "node-version") {
    if (args.length) fail("INVALID_WORKER_ARGUMENT", "node-version accepts no arguments");
    console.log(JSON.stringify({ node: validateNodeVersion(process.versions.node), executable: process.execPath }));
    return;
  }
  if (!["vite-build", "backend-assets", "desktop-hosts", "extension-build"].includes(action)) fail("INVALID_WORKER_ACTION", "Unknown controlled worker action");
  const expected = action === "vite-build" ? 4 : 3;
  if (args.length !== expected || process.env.COPYPASTE_NATIVE_WORKSPACE_206 !== "1") fail("WORKER_ENTRY_ONLY", "Build worker must be invoked through the explicit 206 execute entry");
  const component = action === "vite-build" ? args[0] : null;
  const [repoInput, outputInput, rootInput] = action === "vite-build" ? args.slice(1) : args;
  const root = await canonicalWorkspaceRoot(rootInput);
  const repository = await realpath(repoInput);
  const run = await realpath(process.env.COPYPASTE_NATIVE_WORKSPACE_206_RUN ?? "");
  if (!isWithinWorkspace(root, repository) || !isWithinWorkspace(root, run) || !isWithinWorkspace(path.join(run, "artifacts"), outputInput)) fail("UNSAFE_WORKER_PATH", "Repository and isolated output paths must remain inside this root/run");
  const output = await assertWritableWithin(root, path.relative(root, outputInput).replaceAll(path.sep, "/"));
  await mkdir(output, { recursive: true });
  // Re-read the repository identity before importing any trusted build dependency.
  await resolveExistingWithin(root, path.relative(root, path.join(repository, "package.json")).replaceAll(path.sep, "/"));
  if (action === "vite-build") await viteBuild(component, repository, output);
  else if (action === "backend-assets") await backendAssets(repository, output);
  else if (action === "desktop-hosts") await desktopHosts(repository, output);
  else await extensionBuild(repository, output);
  console.log(JSON.stringify({ action, output, status: "source-built", productionAcceptance: false, runtimeExecuted: false }));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { await runWorker(process.argv.slice(2)); }
  catch (error) { console.error(JSON.stringify({ status: "failed", code: error.code ?? "SOURCE_BUILD_FAILED", message: error.message, details: error.details ?? {} })); process.exitCode = 1; }
}
