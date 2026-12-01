import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile, realpath, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const defaults = { workspaceRoot: fileURLToPath(new URL('../../../', import.meta.url)), backendRoot: fileURLToPath(new URL('../', import.meta.url)) };
function optionsOnly(options, keys) {
  assert.ok(options && typeof options === 'object' && !Array.isArray(options), 'Expected named options');
  for (const key of Reflect.ownKeys(options)) assert.ok(typeof key === 'string' && keys.includes(key), 'Unknown option: ' + String(key));
}
function same(a, b) { return path.relative(a, b) === ''; }
function inside(root, target) {
  const relative = path.relative(root, target);
  assert.ok(relative && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative), 'Path escapes controlled workspace');
}
async function exactFile(root, relative) {
  const expected = path.join(root, relative), actual = await realpath(expected);
  inside(root, actual); assert.ok(same(expected, actual), 'Symlinked harness, pin or binary is not admitted');
  assert.ok((await stat(actual)).isFile(), 'Expected a regular file'); return actual;
}
function gitRoot(directory) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^GIT_/i.test(key)));
  return execFileSync('git', ['-C', directory, 'rev-parse', '--show-toplevel'], { env, encoding: 'utf8', windowsHide: true, timeout: 10000 }).trim();
}
export async function resolveTestWorkspace208(options = {}) {
  optionsOnly(options, ['workspaceRoot', 'backendRoot']);
  const requested = { ...defaults, ...options };
  assert.ok(typeof requested.workspaceRoot === 'string' && path.isAbsolute(requested.workspaceRoot), 'workspaceRoot must be absolute');
  assert.ok(typeof requested.backendRoot === 'string' && path.isAbsolute(requested.backendRoot), 'backendRoot must be absolute');
  const root = await realpath(requested.workspaceRoot);
  assert.ok(same(path.resolve(requested.backendRoot), path.join(path.resolve(requested.workspaceRoot), 'workmate/backend')), 'Unknown workspace layout; only root/workmate/backend + desktop is admitted');
  const backend = await realpath(requested.backendRoot), desktop = await realpath(path.join(root, 'workmate/desktop'));
  for (const [directory, name, packageName] of [[backend, 'backend', '@copypaste/platform'], [desktop, 'desktop', '@copypaste/desktop']]) {
    inside(root, directory); assert.ok(same(directory, path.join(root, 'workmate', name)), 'Repository symlink escapes its explicit sibling slot');
    assert.ok(same(await realpath(gitRoot(directory)), directory), 'Expected an independent Git repository');
    const pkg = JSON.parse(await readFile(await exactFile(directory, 'package.json'), 'utf8'));
    assert.equal(pkg.name, packageName, 'Unexpected sibling repository identity');
  }
  const harness = await exactFile(desktop, 'src/local-agent.ts');
  const contract = await exactFile(desktop, 'contracts/local-codex-runtime.json');
  return Object.freeze({ root, backend, desktop, harness, contract });
}
export async function verifyNativeCodex208(options = {}) {
  optionsOnly(options, ['workspaceRoot', 'backendRoot', 'binary']);
  const layout = await resolveTestWorkspace208(Object.fromEntries(Object.entries(options).filter(([key]) => key !== 'binary')));
  const pin = JSON.parse(await readFile(layout.contract, 'utf8'));
  assert.equal(pin.kernel, 'codex');
  assert.equal(pin.runtime_version, '0.163.0-alpha.11', 'Company exact runtime version remains locked');
  assert.equal(pin.windows_x64_sha256, '00c0f1e4099246fddcd67ec620ca8ed50827c7d70e113b7224f7a2933cf2d67c', 'Company SHA remains locked; upstream SRI does not replace it');
  const supplied = options.binary === undefined ? process.env.COPYPASTE_LOCAL_CODEX_TEST_BIN : options.binary;
  assert.ok(supplied === undefined || (typeof supplied === 'string' && path.isAbsolute(supplied) && !/[\r\n\0]/.test(supplied)), 'COPYPASTE_LOCAL_CODEX_TEST_BIN must be an absolute path without arguments');
  const expected = supplied ?? path.join(layout.desktop, '.data/runtime/windows-x64/codex.exe');
  inside(layout.root, path.resolve(expected));
  const binary = await realpath(expected); inside(layout.root, binary);
  assert.ok(same(path.resolve(expected), binary), 'Binary symlinks are not admitted'); assert.ok((await stat(binary)).isFile());
  assert.equal(createHash('sha256').update(await readFile(binary)).digest('hex'), pin.windows_x64_sha256, 'Prepare the actual company-locked native Codex before integration tests (official SRI alone is insufficient)');
  // Hash is checked BEFORE executing anything. No mock/fake executable or fallback.
  const version = execFileSync(binary, ['--version'], { encoding: 'utf8', windowsHide: true, timeout: 10000 }).trim().replace(/^codex-cli\s+/, '');
  assert.equal(version, pin.runtime_version, 'Exact native Codex version required');
  return Object.freeze({ ...layout, binary, version });
}
export async function importLocalAgent208() {
  const { harness } = await verifyNativeCodex208();
  return import(pathToFileURL(harness).href);
}
