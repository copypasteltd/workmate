#!/usr/bin/env node
/**
 * PREPARED ONLY: do not execute before the implementation batch is frozen.
 * Native Windows QA host. No VM, shell, .env loading, existing DB or junction.
 *
 * node analysis/development-206/prepare-native-fixture.mjs
 *   --root D:/dev/copypaste/企业agent --tests-file analysis/development-206/tests.json
 *   --python C:/.../python.exe --git C:/.../git.exe --expect-branch backend
 * Defaults to a read-only plan. Add --execute only after the lead freezes code.
 * JSON is an array of exact "tests/name.test.ts" strings; a plain newline list
 * is also accepted. Globs, duplicates, traversal and missing files are rejected.
 * --timeout-ms is a TOTAL budget (180000..900000; default 900000), including a
 * reserved 120 seconds for owned test termination and graceful DB shutdown.
 * --codex-bin is optional, root-confined and must be an explicit LOCAL fixture.
 * No selected test is skipped/replaced/retried; nonzero, skip, missing summary,
 * uncertain ownership or incomplete shutdown can never produce passed.
 *
 * PostgreSQL uses a new UUID pgdata only. initdb follows the installed package's
 * verified --pwfile=<file> protocol, NOT an assumed --pwfile=- stdin protocol.
 * The temporary password file is wx/mode600, finally unlinked, and never logged.
 * Windows mode600 is not a POSIX ACL: directories/files additionally receive a
 * protected current-user-only DACL using absolute system icacls.exe; failure is
 * blocked. Log bytes are otherwise raw, except credentials are always redacted.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID, randomBytes, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawn, fork } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { StringDecoder } from 'node:string_decoder';
import { lstat, realpath, mkdir, open, readFile, unlink } from 'node:fs/promises';

const SELF = fileURLToPath(import.meta.url);
const UUID = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const TEST = /^tests\/[a-z0-9-]+\.test\.ts$/;
const PIN = '18.4.0-beta.17';
const same = (a, b) => path.resolve(a).toLowerCase() === path.resolve(b).toLowerCase();
const inside = (root, value) => { const r = path.relative(root, value); return r === '' || (!r.startsWith('..' + path.sep) && r !== '..' && !path.isAbsolute(r)); };
function fail(code) { throw new Error(code); }
function codeOf(error) {
  const first = String(error?.message ?? '').split('\n')[0];
  if (/^[A-Z][A-Z0-9_:-]{0,140}$/.test(first)) return first;
  if (/^[A-Z][A-Z0-9_]{1,80}$/.test(error?.code ?? '')) return error.code;
  return 'NATIVE_QA_ERROR_WITH_SAFE_DIAGNOSTIC';
}
function safeError(error) {
  const secrets = [process.env.MASTER_KEY];
  for (const key of ['OWNER_DATABASE_URL', 'DATABASE_URL', 'CONTROL_DATABASE_URL', 'QUEUE_DATABASE_URL']) { try { secrets.push(new URL(process.env[key]).password); } catch {} }
  const clean = value => {
    let text = String(value ?? '');
    for (const secret of secrets.filter(Boolean)) text = text.split(secret).join('[REDACTED]');
    return text.replace(/(postgres(?:ql)?:\/\/[^:\s]+:)[^@\s]+@/gi, '$1[REDACTED]@').replace(/\b[a-f0-9]{64}\b/gi, '[REDACTED]').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').slice(0, 4096);
  };
  return { name: clean(error?.name), code: clean(error?.code), message: clean(error?.message), stack: clean(error?.stack), ...(error?.safeDiagnostic ? { helper: error.safeDiagnostic } : {}) };
}
function cleanOS() {
  const env = {};
  // Intentionally do not inherit PATH, NODE_OPTIONS, PG*, DB URLs, proxy, AI,
  // SMTP, SSO, npm config, cloud keys, HOME, Git config or user credentials.
  for (const name of ['SystemRoot', 'WINDIR', 'COMSPEC', 'SystemDrive', 'NUMBER_OF_PROCESSORS', 'PROCESSOR_ARCHITECTURE', 'OS', 'USERNAME', 'USERDOMAIN']) {
    const key = Object.keys(process.env).find(k => k.toLowerCase() === name.toLowerCase());
    if (key && typeof process.env[key] === 'string') env[name] = process.env[key];
  }
  env.PYTHONDONTWRITEBYTECODE = '1'; env.PYTHONNOUSERSITE = '1';
  env.GIT_CONFIG_NOSYSTEM = '1'; env.GIT_CONFIG_GLOBAL = 'NUL'; env.GIT_OPTIONAL_LOCKS = '0';
  env.LC_ALL = 'C'; env.LANG = 'C';
  return env;
}
async function checked(root, target, kind, missing = false) {
  assert.ok(inside(root, target), 'PATH_OUTSIDE_ROOT');
  let current = root;
  for (const part of path.relative(root, target).split(path.sep).filter(Boolean)) {
    current = path.join(current, part);
    let s;
    try { s = await lstat(current); } catch (e) { if (missing && e.code === 'ENOENT') return target; throw e; }
    assert.ok(!s.isSymbolicLink(), 'LINK_OR_JUNCTION_REJECTED');
    assert.ok(inside(root, await realpath(current)), 'REALPATH_OUTSIDE_ROOT');
  }
  const stat = await lstat(target);
  if (kind === 'directory') assert.ok(stat.isDirectory(), 'DIRECTORY_REQUIRED');
  if (kind === 'file') assert.ok(stat.isFile(), 'FILE_REQUIRED');
  return target;
}
async function absent(root, target) {
  await checked(root, path.dirname(target), 'directory');
  try { await lstat(target); fail('UUID_PATH_ALREADY_EXISTS'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
}
async function freshFile(file, value, root) {
  await checked(root, path.dirname(file), 'directory');
  const h = await open(file, 'wx', 0o600);
  try { await h.writeFile(value); await h.sync(); } finally { await h.close(); }
}
function observe(child) {
  const state = { child, exited: false, closed: false, code: null, signal: null, error: null };
  // Process exit is completion. A descendant may inherit stdout/stderr and keep
  // Node's close event pending even after pg_ctl itself has exited successfully.
  state.drained = new Promise(resolve => child.once('close', (code, signal) => { Object.assign(state, { closed: true, code: state.code ?? code, signal: state.signal ?? signal }); resolve(state); }));
  state.done = new Promise(resolve => {
    child.once('error', e => { state.error = e.code || 'CHILD_ERROR'; if (!child.pid) { state.exited = true; resolve(state); } });
    child.once('exit', (code, signal) => { Object.assign(state, { exited: true, code, signal }); resolve(state); });
  });
  return state;
}
async function drainBounded(state, ms = 2000) {
  try { await bound(state.drained, ms, 'INHERITED_PIPE_DRAIN_LIMIT'); }
  catch { state.child.stdout?.destroy(); state.child.stderr?.destroy(); }
}
async function bound(promise, ms, reason) {
  let t;
  try { return await Promise.race([promise, new Promise((_, reject) => { t = setTimeout(() => reject(new Error(reason)), Math.max(1, ms)); })]); }
  finally { clearTimeout(t); }
}
async function capture(exe, args, options = {}, input = '') {
  const child = spawn(exe, args, { ...options, shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
  const state = observe(child), chunks = [], errors = [];
  let timedOut = false;
  let size = 0;
  for (const [stream, list] of [[child.stdout, chunks], [child.stderr, errors]]) stream.on('data', b => { size += b.length; if (size <= 1024 * 1024) list.push(b); });
  child.stdin.on('error', () => {}); child.stdin.end(input);
  const timer = setTimeout(() => { if (!state.closed) { timedOut = true; child.kill(); } }, options.timeoutMs || 15000);
  try {
    await state.done;
    await drainBounded(state);
    if (timedOut) fail('READ_ONLY_HELPER_TIMEOUT');
    if (state.error || state.code !== 0 || size > 1024 * 1024) {
      const detail = Buffer.concat(chunks).toString('utf8');
      if (detail.includes('8DOT3_ALIAS_BLOCKED')) fail('NO_ASCII_8DOT3_ALIAS_BLOCKED');
      const error = new Error('READ_ONLY_HELPER_FAILED');
      // Only fixed read-only helpers use capture; never include argv, stdin or env.
      const safeText = value => value.replace(/(postgres(?:ql)?:\/\/[^:\s]+:)[^@\s]+@/gi, '$1[REDACTED]@').replace(/\b[a-f0-9]{64}\b/gi, '[REDACTED]').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').slice(0, 4096);
      let helperError;
      try { const parsed = JSON.parse(detail); if (typeof parsed.error === 'string') helperError = safeText(parsed.error); } catch {}
      error.safeDiagnostic = { tool: path.basename(exe), exit_code: state.code, spawn_error: state.error, stderr: safeText(Buffer.concat(errors).toString('utf8')), ...(helperError ? { helper_error: helperError } : {}) };
      throw error;
    }
    return Buffer.concat(chunks).toString('utf8');
  } finally { clearTimeout(timer); }
}
async function helper(ctx, request) {
  const text = await capture(ctx.python, ['-I', '-B', ctx.helper], { cwd: ctx.root, env: ctx.os, timeoutMs: 15000 }, JSON.stringify(request));
  const value = JSON.parse(text);
  assert.ok(!value.error, 'WINDOWS_HELPER_REFUSED');
  return value;
}
async function identity(ctx, pid, parent, image) {
  const value = (await helper(ctx, { action: 'inspect', pids: [pid] })).processes[0];
  assert.equal(value.state, 'running', 'CHILD_IDENTITY_UNKNOWN');
  if (parent !== undefined) assert.equal(value.parent_pid, parent, 'CHILD_PARENT_MISMATCH');
  if (image) assert.ok(same(await realpath(value.image), await realpath(image)), 'CHILD_IMAGE_MISMATCH');
  return value;
}
async function requireGone(ctx, owners) {
  if (!owners.length) return;
  const rows = (await helper(ctx, { action: 'inspect', pids: owners.map(x => x.pid) })).processes;
  for (let i = 0; i < rows.length; i++) {
    // A reused PID with another CreationTime proves the owned process is gone;
    // it is never signalled or treated as ours.
    assert.ok(rows[i].state === 'gone' || rows[i].created !== owners[i].created, 'OWNED_PROCESS_STILL_ALIVE');
  }
}
async function protect(ctx, file) {
  // No secret appears in argv. icacls acts only on this fresh UUID directory.
  const user = ctx.os.USERDOMAIN ? ctx.os.USERDOMAIN + '\\' + ctx.os.USERNAME : ctx.os.USERNAME;
  assert.ok(user && !/[\r\n]/.test(user), 'WINDOWS_ACL_IDENTITY_UNKNOWN');
  await capture(ctx.icacls, [file, '/inheritance:r', '/grant:r', user + ':(OI)(CI)F'], { cwd: ctx.root, env: ctx.os });
}
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === '--execute' || key === '--help') { assert.ok(!out[key], 'DUPLICATE_ARGUMENT'); out[key] = true; continue; }
    assert.ok(['--root', '--tests-file', '--python', '--git', '--expect-branch', '--timeout-ms', '--codex-bin', '--resume-owned-run', '--resume-attempt', '--ffmpeg-bin', '--ffprobe-bin', '--ffmpeg-sha256', '--ffprobe-sha256', '--targeted-tests-file'].includes(key), 'UNKNOWN_ARGUMENT');
    assert.ok(!out[key] && argv[i + 1] && !argv[i + 1].startsWith('--'), 'MISSING_OR_DUPLICATE_ARGUMENT'); out[key] = argv[++i];
  }
  return out;
}
async function preflight(a) {
  assert.equal(process.platform, 'win32', 'NATIVE_WINDOWS_REQUIRED');
  assert.equal(process.arch, 'x64', 'NATIVE_WINDOWS_X64_REQUIRED');
  assert.ok(a['--root'] && path.isAbsolute(a['--root']), 'EXPLICIT_ABSOLUTE_ROOT_REQUIRED');
  const root = await realpath(a['--root']);
  assert.ok(same(await realpath(SELF), await realpath(path.join(root, 'analysis/development-206/prepare-native-fixture.mjs'))), 'SCRIPT_ROOT_MISMATCH');
  const backend = await checked(root, path.join(root, 'workmate/backend'), 'directory');
  const hp = await checked(root, path.join(root, 'analysis/development-206/native-fixture-paths.py'), 'file');
  for (const name of ['--python', '--git']) assert.ok(a[name] && path.isAbsolute(a[name]) && (await lstat(a[name])).isFile(), 'ABSOLUTE_TRUSTED_TOOL_REQUIRED');
  const ctx = { root, backend, helper: hp, python: await realpath(a['--python']), git: await realpath(a['--git']), os: cleanOS() };
  ctx.icacls = path.join(ctx.os.SystemRoot || ctx.os.WINDIR || '', 'System32/icacls.exe');
  assert.ok(path.isAbsolute(ctx.icacls) && (await lstat(ctx.icacls)).isFile(), 'WINDOWS_ACL_TOOL_REQUIRED');
  ctx.branch = (await capture(ctx.git, ['-C', backend, 'symbolic-ref', '--quiet', '--short', 'HEAD'], { cwd: root, env: ctx.os })).trim();
  assert.equal(ctx.branch, a['--expect-branch'] || 'backend', 'BACKEND_BRANCH_MISMATCH');
  const gitTop = (await capture(ctx.git, ['-C', backend, 'rev-parse', '--show-toplevel'], { cwd: root, env: ctx.os })).trim();
  assert.ok(same(await realpath(gitTop), backend), 'BACKEND_REAL_GIT_ROOT_MISMATCH');
  const gitDir = (await capture(ctx.git, ['-C', backend, 'rev-parse', '--absolute-git-dir'], { cwd: root, env: ctx.os })).trim();
  await checked(root, await realpath(gitDir), 'directory');
  assert.ok(a['--tests-file'], 'EXPLICIT_TESTS_FILE_REQUIRED');
  const listFile = path.resolve(root, a['--tests-file']);
  await checked(root, listFile, 'file');
  const text = await readFile(listFile, 'utf8');
  assert.ok(Buffer.byteLength(text) < 1024 * 1024, 'TESTS_FILE_TOO_LARGE');
  const files = text.trimStart().startsWith('[') ? JSON.parse(text) : text.split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  assert.ok(Array.isArray(files) && files.length > 0 && files.length <= 1500, 'NONEMPTY_TEST_LIST_REQUIRED');
  assert.equal(new Set(files).size, files.length, 'DUPLICATE_TEST_REJECTED');
  ctx.files = files;
  ctx.sourceHashes = {};
  for (const file of files) { assert.ok(typeof file === 'string' && TEST.test(file), 'EXACT_BACKEND_TEST_PATH_REQUIRED'); await checked(root, path.join(backend, file), 'file'); }
  for (const file of ['tests/native-test-environment.ts', 'scripts/db-local.ts', 'scripts/run-tests-owned-v2.mjs', 'scripts/reclaim-test-fixtures-v2.ts', 'scripts/test-fixture-ownership.ts', 'package.json']) {
    const full = await checked(root, path.join(backend, file), 'file');
    ctx.sourceHashes[file] = createHash('sha256').update(await readFile(full)).digest('hex');
  }
  const required = ['node_modules/tsx/dist/loader.mjs', 'node_modules/pg/lib/index.js', 'node_modules/@embedded-postgres/windows-x64/package.json'];
  for (const file of required) await checked(root, path.join(backend, file), 'file');
  assert.equal(JSON.parse(await readFile(path.join(backend, required[2]), 'utf8')).version, PIN, 'POSTGRES_BINARY_VERSION_MISMATCH');
  ctx.binaries = {};
  for (const bin of ['initdb', 'postgres', 'pg_ctl']) ctx.binaries[bin] = await checked(root, path.join(backend, 'node_modules/@embedded-postgres/windows-x64/native/bin/' + bin + '.exe'), 'file');
  for (const dir of ['.data', '.data/native-qa', '.data/test-runs', '.data/test-fixture-reclamation']) await checked(root, path.join(backend, dir), 'directory', true);
  await checked(root, path.join(root, '.tmp'), 'directory', true);
  if (a['--codex-bin']) ctx.codex = await checked(root, path.resolve(root, a['--codex-bin']), 'file');
  ctx.mediaTools = [];
  const mediaFlags = ['--ffmpeg-bin', '--ffprobe-bin', '--ffmpeg-sha256', '--ffprobe-sha256'];
  if (mediaFlags.some(key => a[key] !== undefined)) {
    assert.ok(mediaFlags.every(key => a[key]), 'EXPLICIT_MEDIA_PAIR_AND_HASHES_REQUIRED');
    for (const name of ['ffmpeg', 'ffprobe']) {
      const input = a['--' + name + '-bin'], expected = a['--' + name + '-sha256'];
      assert.ok(path.isAbsolute(input) && path.extname(input).toLowerCase() === '.exe', 'ABSOLUTE_MEDIA_EXE_REQUIRED');
      assert.match(expected, /^[a-f0-9]{64}$/);
      const executable = await checked(root, input, 'file');
      const sha256 = createHash('sha256').update(await readFile(executable)).digest('hex');
      assert.equal(sha256, expected, 'MEDIA_EXECUTABLE_SHA256_MISMATCH');
      const version = await capture(executable, ['-version'], { cwd: root, env: { ...ctx.os, TEMP: path.join(root, '.tmp'), TMP: path.join(root, '.tmp'), TMPDIR: path.join(root, '.tmp') } });
      assert.ok(version.startsWith(name + ' version '), 'MEDIA_TOOL_VERSION_IDENTITY_MISMATCH');
      assert.equal(createHash('sha256').update(await readFile(executable)).digest('hex'), sha256, 'MEDIA_EXECUTABLE_CHANGED_DURING_VERSION');
      ctx.mediaTools.push({ tool: name, executable, sha256, expected_sha256: expected, version: version.trim(), version_exit_code: 0 });
    }
  }
  ctx.selectedFiles = ctx.files;
  if (a['--targeted-tests-file']) {
    assert.ok(a['--resume-owned-run'] && a['--resume-attempt'] && !ctx.codex && ctx.mediaTools.length === 2, 'TARGETED_AUDIO_RESUME_ONLY');
    const manifest = await checked(root, path.resolve(root, a['--targeted-tests-file']), 'file');
    const body = await readFile(manifest, 'utf8');
    const files = JSON.parse(body);
    assert.deepEqual(files, ['tests/audio-tool-admission-206-v1.test.ts'], 'EXPLICIT_TARGETED_AUDIO_NINE_ONLY');
    assert.ok(files.every(file => ctx.files.includes(file)), 'TARGETED_FILES_OUTSIDE_ORIGINAL_SCOPE');
    ctx.selectedFiles = files;
    ctx.selectedScope = { kind: 'explicit_targeted_audio9', full_suite: false, expected_tests: 9, manifest,
      manifest_sha256: createHash('sha256').update(body).digest('hex'), original_tests: ctx.files, selected_files: files,
      selected_source_sha256: Object.fromEntries(await Promise.all(files.map(async file => [file, createHash('sha256').update(await readFile(path.join(backend, file))).digest('hex')]))) };
  }
  const names = [root, backend, SELF, ctx.helper, process.execPath, ctx.python, ctx.git, ctx.icacls, ...Object.values(ctx.binaries), ...(ctx.codex ? [ctx.codex] : [])];
  const aliases = (await helper(ctx, { action: 'short', paths: names })).paths;
  ctx.short = new Map(aliases.map(x => [x.path.toLowerCase(), x.short]));
  ctx.alias = value => { const alias = ctx.short.get(value.toLowerCase()); assert.ok(alias && path.isAbsolute(alias) && /^[\x20-\x7e]+$/.test(alias), 'NO_ASCII_8DOT3_ALIAS_BLOCKED'); return alias; };
  for (const row of aliases) assert.ok(same(await realpath(row.path), await realpath(row.short)), 'SHORT_ALIAS_IDENTITY_MISMATCH');
  ctx.timeout = a['--timeout-ms'] ? Number(a['--timeout-ms']) : 900000;
  assert.ok(Number.isSafeInteger(ctx.timeout) && ctx.timeout >= 180000 && ctx.timeout <= 900000, 'TOTAL_TIMEOUT_OUT_OF_BOUNDS');
  return ctx;
}
function redactor(secrets) {
  let pending = '';
  const max = Math.max(1, ...secrets.map(x => x.length));
  return (text, final = false) => {
    pending += text;
    const end = final ? pending.length : Math.max(0, pending.length - max + 1);
    let i = 0, out = '';
    while (i < end) {
      const secret = secrets.find(value => value && pending.startsWith(value, i));
      if (secret) { out += '[REDACTED]'; i += secret.length; } else out += pending[i++];
    }
    pending = pending.slice(i); return out;
  };
}
async function logStream(ctx, stream, name, secrets, onLine) {
  const target = path.join(ctx.run, name), fd = await open(target, 'wx', 0o600);
  const decode = new StringDecoder('utf8'), redact = redactor(secrets);
  let line = '';
  try {
    for await (const chunk of stream) {
      const safe = redact(decode.write(chunk)); await fd.write(safe);
      if (onLine) { line += safe; let n; while ((n = line.indexOf('\n')) !== -1) { onLine(line.slice(0, n).replace(/\r$/, '')); line = line.slice(n + 1); } if (line.length > 1024 * 1024) line = line.slice(-65536); }
    }
    const tail = redact(decode.end(), true); await fd.write(tail);
    if (onLine) for (const finalLine of (line + tail).split(/\r?\n/)) if (finalLine) onLine(finalLine);
    await fd.sync();
  } finally { await fd.close(); }
}
async function reservePort() {
  const server = createServer(); server.listen({ host: '127.0.0.1', port: 0, exclusive: true }); await once(server, 'listening');
  return { port: server.address().port, release: () => new Promise((resolve, reject) => server.close(e => e ? reject(e) : resolve())) };
}
function fixtureEnv(ctx, port, runId) {
  const env = { ...ctx.os };
  const tmp = path.join(ctx.tmp, 'temp');
  Object.assign(env, {
    PATH: [path.dirname(ctx.alias(process.execPath)), path.dirname(ctx.alias(ctx.binaries.postgres)), path.join(path.dirname(ctx.alias(ctx.binaries.postgres)), '../lib'), path.join(ctx.os.SystemRoot, 'System32'), path.join(ctx.os.SystemRoot, 'Microsoft.NET/Framework64/v4.0.30319')].join(path.delimiter),
    TEMP: tmp, TMP: tmp, TMPDIR: tmp, HOME: path.join(ctx.tmp, 'home'), USERPROFILE: path.join(ctx.tmp, 'home'),
    APPDATA: path.join(ctx.tmp, 'appdata'), LOCALAPPDATA: path.join(ctx.tmp, 'localappdata'),
    XDG_CACHE_HOME: path.join(ctx.tmp, 'cache'), npm_config_cache: path.join(ctx.tmp, 'npm-cache'),
    NODE_COMPILE_CACHE: path.join(ctx.tmp, 'node-cache'), TSX_TMPDIR: tmp, TSX_DISABLE_CACHE: '1',
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD: '1', NODE_ENV: 'test', HOST: '127.0.0.1',
    DATA_DIR: path.join(ctx.run, 'application-data'), WORKER_ENABLED: 'false', DEMO_MODE: 'true', DEV_MAILBOX: 'true',
    SSO_ALLOWED_ORIGINS: '', SSO_ALLOW_LOCALHOST: 'false', AI_ALLOWED_HOSTS: '', AI_VERIFIED: 'false', AI_IMAGE_VERIFIED: 'false',
    AI_SPEECH_VERIFIED: 'false', AI_TRANSCRIPTION_VERIFIED: 'false', AI_VIDEO_VERIFIED: 'false', AI_INPUT_COUNT_VERIFIED: 'false',
    CODEX_BIN: path.join(ctx.run, 'NO_BUSINESS_AI_EXECUTABLE'), CODEX_HOME: path.join(ctx.tmp, 'codex-home'),
    COPYPASTE_NATIVE_DATABASE_DIR: '.data/native-qa/' + runId,
    COPYPASTE_NATIVE_DATABASE_START_ONLY: 'true', COPYPASTE_TEST_RECLAMATION_ID: runId,
    PGHOST: '127.0.0.1', PGPORT: String(port), PGSSLMODE: 'disable', PGCONNECT_TIMEOUT: '5',
    MASTER_KEY: randomBytes(32).toString('hex'),
  });
  for (const [key, role] of [['OWNER_DATABASE_URL', 'cp_owner'], ['DATABASE_URL', 'cp_app'], ['CONTROL_DATABASE_URL', 'cp_control'], ['QUEUE_DATABASE_URL', 'cp_queue']]) {
    env[key] = 'postgresql://' + role + ':' + randomBytes(32).toString('hex') + '@127.0.0.1:' + port + '/copypaste';
  }
  for (const tool of ctx.mediaTools) env[tool.tool === 'ffmpeg' ? 'FFMPEG_BIN' : 'FFPROBE_BIN'] = tool.executable;
  if (ctx.codex) env.COPYPASTE_LOCAL_CODEX_BIN = ctx.alias(ctx.codex);
  return env;
}
// The guard is inherited through NODE_OPTIONS by runner/test descendants. It is
// a regression safety belt, not a sandbox for malicious code. Only literal
// loopback network destinations are permitted; .env/remote/provider state is not
// inherited, and business-AI executables are absent from the sanitized PATH.
const GUARD = String.raw`
'use strict';
const net=require('node:net'),tls=require('node:tls'),dns=require('node:dns'),cp=require('node:child_process');
const {syncBuiltinESMExports}=require('node:module');
const {promisify}=require('node:util');
const ok=h=>typeof h==='string'&&['127.0.0.1','localhost','::1','[::1]'].includes(h.toLowerCase());
const reject=()=>{throw new Error('NATIVE_QA_EXTERNAL_CONNECTION_BLOCKED')};
function hostOf(args){let a=args[0];if(Array.isArray(a))return hostOf(a);if(a&&typeof a==='object'){if(a.path)return null;return a.host||a.hostname||'localhost'}if(typeof a==='number')return typeof args[1]==='string'?args[1]:'localhost';return null;}
for(const proto of [net.Socket.prototype]){const fn=proto.connect;proto.connect=function(...args){const h=hostOf(args);if(h&&!ok(h))reject();return fn.apply(this,args)}}
const connect=tls.connect;tls.connect=function(...args){const h=hostOf(args);if(h&&!ok(h))reject();return connect.apply(this,args)};
const lookup=dns.lookup;dns.lookup=function(h,...args){if(!ok(h))reject();return lookup.call(this,h,...args)};
const resolve=dns.promises.lookup;dns.promises.lookup=async function(h,...args){if(!ok(h))reject();return resolve.call(this,h,...args)};
if(globalThis.fetch){const fetch=globalThis.fetch;globalThis.fetch=function(input,...args){const u=new URL(typeof input==='string'||input instanceof URL?input:input.url);if(!ok(u.hostname))reject();return fetch.call(this,input,...args)}}
const blocked=/(^|[\\/\s])(docker|podman|wsl|wslhost|vagrant|virsh|qemu[^\\/\s]*|codex|claude|gemini)(\.exe|\.cmd|\.bat)?($|[\s])/i;
const checkCommand=command=>{if(blocked.test(String(command)))throw new Error('NATIVE_QA_VIRTUALIZATION_OR_BUSINESS_AI_BLOCKED')};
for(const name of ['spawn','spawnSync','execFile','execFileSync','exec','execSync']){const fn=cp[name];const wrapped=function(command,...args){checkCommand(command);return fn.call(this,command,...args)};if(typeof fn[promisify.custom]==='function')Object.defineProperty(wrapped,promisify.custom,{value:function(command,...args){checkCommand(command);return fn[promisify.custom].call(this,command,...args)}});cp[name]=wrapped;}
syncBuiltinESMExports();
`;

async function runResume(ctx, args) {
  const id = args['--resume-owned-run']; assert.match(id, UUID);
  const attempt = args['--resume-attempt'];
  if (attempt !== undefined) assert.match(attempt, /^[a-z0-9][a-z0-9-]{0,47}$/);
  const prefix = attempt ? 'resume-' + attempt + '-' : 'resume-';
  ctx.run = path.join(ctx.backend, '.data/native-qa', id); ctx.tmp = path.join(ctx.root, '.tmp/native-qa', id);
  await checked(ctx.root, ctx.run, 'directory'); await checked(ctx.root, ctx.tmp, 'directory');
  const old = JSON.parse(await readFile(await checked(ctx.root, path.join(ctx.run, 'result.json'), 'file'), 'utf8'));
  const ownerRecord = JSON.parse(await readFile(await checked(ctx.root, path.join(ctx.run, 'ownership.json'), 'file'), 'utf8'));
  const stopped = JSON.parse(await readFile(await checked(ctx.root, path.join(ctx.run, 'manual-stop-readback.json'), 'file'), 'utf8'));
  assert.ok(old.run_id === id && ownerRecord.run_id === id && same(ownerRecord.root, ctx.root), 'RESUME_ORIGIN_MISMATCH');
  assert.equal(old.selected_tests, 'not_started', 'RESUME_TEST_EFFECTS_ALREADY_STARTED');
  assert.deepEqual(old.tests, ctx.files, 'RESUME_SELECTED_TESTS_MISMATCH');
  assert.ok(stopped.status === 'confirmed' && stopped.pg_ctl_exit === 0 && stopped.postmaster_pid === 'absent', 'RESUME_CLEANSTOP_REQUIRED');
  const oldPids = [ownerRecord.host_pid, old.db_child_pid, ...old.native_tools.map(x => x.identity.pid)];
  const dead = (await helper(ctx, { action: 'inspect', pids: oldPids })).processes;
  assert.ok(dead.every(x => x.state === 'gone'), 'RESUME_ORIGINAL_PARENT_MUST_BE_GONE');
  const data = await checked(ctx.root, path.join(ctx.run, 'pgdata'), 'directory');
  assert.equal((await readFile(path.join(data, 'PG_VERSION'), 'utf8')).trim(), '18', 'RESUME_PG_VERSION_MISMATCH');
  await absent(ctx.root, path.join(data, 'postmaster.pid'));
  if (attempt) {
    const previous = JSON.parse(await readFile(await checked(ctx.root, path.join(ctx.run, 'resume-result.json'), 'file'), 'utf8'));
    const cleanup = JSON.parse(await readFile(await checked(ctx.root, path.join(ctx.run, 'resume-cleanup-authority.json'), 'file'), 'utf8'));
    assert.ok(previous.run_id === id && previous.selected_tests === 'not_started' && previous.db_shutdown === 'confirmed' && cleanup.status === 'confirmed', 'RESUME_PREVIOUS_ATTEMPT_NOT_CLEAN');
    await requireGone(ctx, [previous.postgres_identity]);
  }
  await absent(ctx.root, path.join(ctx.run, prefix + 'result.json'));
  if (ctx.selectedScope) {
    const prior = JSON.parse(await readFile(await checked(ctx.root, path.join(ctx.run, 'resume-connect30-v2-result.json'), 'file'), 'utf8'));
    const clean = JSON.parse(await readFile(await checked(ctx.root, path.join(ctx.run, 'resume-connect30-v2-cleanup-readback.json'), 'file'), 'utf8'));
    assert.ok(prior.run_id === id && prior.db_shutdown === 'confirmed' && prior.fixture_cleanup === 'passed' && clean.status === 'confirmed' && clean.pg_ctl_stop_exit === 0 && clean.postmaster_pid === 'absent', 'TARGETED_PREVIOUS_CLEANSTOP_REQUIRED');
    await requireGone(ctx, clean.original_identities);
    if (attempt === 'audio206-promisify-fixed') {
      const media = JSON.parse(await readFile(await checked(ctx.root, path.join(ctx.run, 'resume-audio206-media-ready-result.json'), 'file'), 'utf8'));
      const ownership = JSON.parse(await readFile(await checked(ctx.root, path.join(ctx.run, 'resume-audio206-media-ready-postgres-ownership.json'), 'file'), 'utf8'));
      assert.ok(media.run_id === id && media.db_shutdown === 'confirmed' && media.fixture_cleanup === 'passed', 'TARGETED_MEDIA_ATTEMPT_CLEANSTOP_REQUIRED');
      await requireGone(ctx, [ownership.identity, ownership.launcher]);
    }
  } else await absent(ctx.root, path.join(ctx.backend, '.data/test-fixture-reclamation', id));
  const envFile = await checked(ctx.root, path.join(ctx.run, 'fixture.env'), 'file');
  const env = Object.fromEntries((await readFile(envFile, 'utf8')).trim().split(/\r?\n/).map(line => { const at = line.indexOf('='); assert.ok(at > 0, 'RESUME_ENV_FORMAT'); return [line.slice(0, at), JSON.parse(line.slice(at + 1))]; }));
  assert.ok(env.NODE_ENV === 'test' && env.COPYPASTE_TEST_RECLAMATION_ID === id && env.COPYPASTE_NATIVE_DATABASE_DIR === '.data/native-qa/' + id, 'RESUME_ENV_ORIGIN_MISMATCH');
  assert.match(env.MASTER_KEY, /^[a-f0-9]{64}$/);
  env.PGCONNECT_TIMEOUT = '30';
  for (const tool of ctx.mediaTools) env[tool.tool === 'ffmpeg' ? 'FFMPEG_BIN' : 'FFPROBE_BIN'] = tool.executable;
  if (ctx.selectedScope) {
    assert.ok(path.isAbsolute(env.CODEX_BIN) && inside(ctx.root, env.CODEX_BIN) && !env.COPYPASTE_LOCAL_CODEX_BIN, 'TARGETED_BUSINESS_AI_MUST_REMAIN_ABSENT');
    await absent(ctx.root, env.CODEX_BIN);
  }
  for (const name of Object.keys(env)) assert.ok(!/^(?:SMTP_URL|SSO_CALLBACK_ORIGIN|AI_BASE_URL|AI_API_KEY|OPENAI_|ANTHROPIC_|HTTP_PROXY|HTTPS_PROXY)/i.test(name), 'RESUME_EXTERNAL_ENV_REJECTED');
  const urls = ['OWNER_DATABASE_URL', 'DATABASE_URL', 'CONTROL_DATABASE_URL', 'QUEUE_DATABASE_URL'].map(k => new URL(env[k]));
  for (let i = 0; i < urls.length; i++) { const u = urls[i]; assert.ok(u.protocol === 'postgresql:' && u.hostname === '127.0.0.1' && Number(u.port) === old.port && u.pathname === '/copypaste' && u.username === ['cp_owner','cp_app','cp_control','cp_queue'][i], 'RESUME_URL_REJECTED'); assert.match(u.password, /^[a-f0-9]{64}$/); }
  for (const name of ['TEMP', 'TMP', 'TMPDIR', 'HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'XDG_CACHE_HOME', 'npm_config_cache', 'NODE_COMPILE_CACHE', 'CODEX_HOME', 'DATA_DIR']) await checked(ctx.root, env[name], 'directory');
  const aliases = (await helper(ctx, { action: 'short', paths: [ctx.run, ctx.tmp, data] })).paths;
  for (const row of aliases) ctx.short.set(row.path.toLowerCase(), row.short);
  if (!args['--execute']) { console.log(JSON.stringify({ status: 'plan', executed: false, resume_owned_run: id, resume_attempt: attempt ?? 'original', report: path.join(ctx.run, prefix + 'result.json'), connection_timeout_ms: 30000, query_timeout_ms: 60000, original_tests: ctx.files, selected_scope: ctx.selectedScope ?? null, media_tools: ctx.mediaTools, authority: 'original parents gone; confirmed owned cleanstop; protected local fixture env validated', note: 'Only explicit --execute restarts this owned PGDATA; never initdb' }, null, 2)); return; }
  await freshFile(path.join(ctx.run, prefix + 'lock.json'), JSON.stringify({ pid: process.pid, at: new Date().toISOString(), run_id: id }), ctx.root);
  const began = performance.now(), deadline = began + Math.min(ctx.timeout, 600000);
  const remaining = () => Math.max(1, deadline - performance.now());
  const secrets = [env.MASTER_KEY, ...urls.map(u => u.password)];
  const redactAll = value => { const redact = redactor(secrets); return redact(String(value), true); };
  ctx.os = { ...ctx.os, TEMP: env.TEMP, TMP: env.TMP, TMPDIR: env.TMPDIR, HOME: env.HOME, USERPROFILE: env.USERPROFILE, APPDATA: env.APPDATA, LOCALAPPDATA: env.LOCALAPPDATA };
  const cleanupId = ctx.selectedScope ? randomUUID() : id;
  await absent(ctx.root, path.join(ctx.backend, '.data/test-fixture-reclamation', cleanupId));
  env.COPYPASTE_TEST_RECLAMATION_ID = cleanupId;
  const guard = path.join(ctx.run, prefix + 'local-only-guard.cjs');
  await freshFile(guard, GUARD, ctx.root);
  env.NODE_OPTIONS = '--require=' + JSON.stringify(path.join(ctx.alias(ctx.run), path.basename(guard)));
  if (ctx.selectedScope) await freshFile(path.join(ctx.run, prefix + 'selected-scope.json'), JSON.stringify(ctx.selectedScope, null, 2) + '\n', ctx.root);
  const result = { selected_scope: ctx.selectedScope ?? null, media_tools: ctx.mediaTools, fixture_cleanup_id: cleanupId, original_tests: ctx.files, status: 'unknown', run_id: id, attempt: attempt ?? 'original', connection_timeout_ms: 30000, query_timeout_ms: 60000, resumed_at: new Date().toISOString(), original_result_preserved: true, tests: ctx.selectedFiles, selected_tests: 'not_started', db_shutdown: 'unknown', fixture_cleanup: 'unknown', raw_summary: [] };
  let pgOwner, pgStamp, launcher, runner, runnerOwner, interrupted = false, startAttempted = false;
  const signal = () => { interrupted = true; }; process.on('SIGINT', signal); process.on('SIGTERM', signal);
  const logs = [], known = new Map();
  async function command(commandArgs, label, timeout) {
    const child = spawn(ctx.alias(ctx.binaries.pg_ctl), commandArgs, { cwd: ctx.alias(ctx.backend), env, shell: false, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    const state = observe(child), out = [], err = [];
    child.stdout.on('data', b => out.push(b)); child.stderr.on('data', b => err.push(b));
    let own;
    try { own = await identity(ctx, child.pid, process.pid, ctx.binaries.pg_ctl); }
    catch (error) { await bound(state.done, 1000, 'RESUME_CTL_IDENTITY_UNKNOWN'); }
    if (own) await freshFile(path.join(ctx.run, prefix + label + '-identity.json'), JSON.stringify(own), ctx.root);
    if (label === 'start') launcher = own;
    try { await bound(state.done, timeout, 'RESUME_CTL_TIMEOUT'); }
    catch (error) { if (own && !state.exited) { const killed = await helper(ctx, { action: 'terminate-tree', owner: own }); await freshFile(path.join(ctx.run, prefix + label + '-termination.json'), JSON.stringify(killed), ctx.root); } throw error; }
    finally {
      await drainBounded(state);
      await freshFile(path.join(ctx.run, prefix + label + '.stdout.log'), redactAll(Buffer.concat(out).toString('utf8')), ctx.root);
      await freshFile(path.join(ctx.run, prefix + label + '.stderr.log'), redactAll(Buffer.concat(err).toString('utf8')), ctx.root);
    }
    assert.ok(state.code === 0 && !state.error, 'RESUME_PG_CTL_FAILED');
    return state;
  }
  async function adopt(startAt) {
    pgStamp = await readFile(path.join(data, 'postmaster.pid'), 'utf8');
    const fields = pgStamp.split(/\r?\n/), pid = Number(fields[0]);
    assert.ok(Number.isSafeInteger(pid) && pid > 0 && Number(fields[3]) === old.port && fields[5] === '127.0.0.1' && fields[7]?.trim() === 'ready', 'RESUME_STAMP_NOT_READY');
    assert.ok(same(await realpath(fields[1]), data), 'RESUME_STAMP_DATA_MISMATCH');
    assert.ok(Number(fields[2]) * 1000 >= startAt - 2000 && Number(fields[2]) * 1000 <= Date.now() + 2000, 'RESUME_STAMP_START_WINDOW');
    assert.ok(launcher?.parent_pid === process.pid, 'RESUME_LAUNCHER_AUTHORITY_REQUIRED');
    pgOwner = await identity(ctx, pid, undefined, ctx.binaries.postgres);
    assert.ok(BigInt(pgOwner.created) >= BigInt(launcher.created), 'RESUME_PROCESS_CREATION_WINDOW');
    known.set(pgOwner.pid, pgOwner);
    const ancestry = await helper(ctx, { action: 'ancestry', pid, ancestor: launcher });
    await freshFile(path.join(ctx.run, prefix + 'postgres-ownership.json'), JSON.stringify({ identity: pgOwner, launcher, ancestry, stamp: pgStamp, data, port: old.port }), ctx.root);
    result.postgres_identity = pgOwner;
  }
  const startAt = Date.now();
  try {
    await freshFile(path.join(ctx.run, prefix + 'server.log'), '', ctx.root);
    startAttempted = true;
    await command(['start','-D',ctx.alias(data),'-p',ctx.alias(ctx.binaries.postgres),'-l',path.join(ctx.alias(ctx.run),prefix + 'server.log'),'-o','-h 127.0.0.1 -p ' + old.port + ' -c log_statement=none -c log_min_error_statement=panic','-w','-t','60'], 'start', 75000);
    await adopt(startAt);
    const require = createRequire(path.join(ctx.backend, 'package.json')), { Client } = require('pg');
    const owner = new Client({ connectionString: new URL('/postgres', urls[0]).href, connectionTimeoutMillis:30000, query_timeout:60000 });
    result.phase = 'owner_connect';
    await owner.connect();
    result.phase = 'bootstrap_roles';
    try {
      const row = (await owner.query('SELECT current_user AS role, current_setting($1) AS data', ['data_directory'])).rows[0];
      assert.ok(row.role === 'cp_owner' && same(await realpath(row.data), data), 'RESUME_CONNECTED_CLUSTER_MISMATCH');
      const checkOwner = (await owner.query('SELECT rolsuper,rolcreatedb,rolcreaterole FROM pg_roles WHERE rolname=current_user')).rows[0];
      assert.ok(checkOwner.rolsuper && checkOwner.rolcreatedb && checkOwner.rolcreaterole, 'RESUME_OWNER_PRIVILEGES');
      for (let i = 1; i < urls.length; i++) {
        const u = urls[i], role = u.username;
        const exists = (await owner.query('SELECT rolcanlogin,rolsuper,rolcreatedb,rolcreaterole,rolinherit,rolbypassrls FROM pg_roles WHERE rolname=$1',[role])).rows[0];
        if (!exists) await owner.query("CREATE ROLE " + role + " LOGIN PASSWORD '" + u.password + "' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS");
        else assert.ok(exists.rolcanlogin && !exists.rolsuper && !exists.rolcreatedb && !exists.rolcreaterole && !exists.rolinherit && !exists.rolbypassrls, 'RESUME_EXISTING_ROLE_MISMATCH');
        const check = new Client({ connectionString: new URL('/postgres', u).href, connectionTimeoutMillis:30000, query_timeout:60000 }); await check.connect(); await check.end();
      }
      const db = (await owner.query("SELECT pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname='copypaste'")).rows[0];
      if (!db) await owner.query('CREATE DATABASE copypaste OWNER cp_owner'); else assert.equal(db.owner,'cp_owner','RESUME_DATABASE_OWNER_MISMATCH');
      await owner.query('GRANT CONNECT,CREATE ON DATABASE copypaste TO cp_queue');
    } finally { await owner.end(); }
    if (interrupted) fail('RESUME_INTERRUPTED');
    const child = spawn(ctx.alias(process.execPath), ['scripts/run-tests-owned-v2.mjs', ...ctx.selectedFiles], { cwd:ctx.alias(ctx.backend), env, windowsHide:true, shell:false, stdio:['ignore','pipe','pipe'] });
    runner=observe(child); result.selected_tests='running'; result.phase='selected_tests';
    logs.push(logStream(ctx,child.stdout,prefix + 'tests.stdout.log',secrets,line=>{ if (/^(?:# |ℹ )(?:tests |suites |pass |fail |cancelled |skipped |todo |duration_ms )/.test(line)) result.raw_summary.push(line); }),logStream(ctx,child.stderr,prefix + 'tests.stderr.log',secrets));
    runnerOwner=await identity(ctx,child.pid,process.pid,process.execPath);
    await bound(runner.done,Math.max(1,remaining()-120000),'RESUME_TEST_TIMEOUT');
    await drainBounded(runner,5000); await Promise.all(logs);
    result.test_exit_code=runner.code; result.selected_tests=runner.code===0&&!runner.error&&!interrupted?'passed':'failed';
    const cleanup=JSON.parse(await readFile(path.join(ctx.backend,'.data/test-fixture-reclamation',cleanupId,'result.json'),'utf8'));
    result.fixture_cleanup=cleanup.status==='passed'&&cleanup.workers_exited===true&&cleanup.actual_filesystem_checked===true?'passed':'failed';
  } catch(error) { result.error=codeOf(error); result.diagnostic=JSON.parse(redactAll(JSON.stringify(safeError(error)))); }
  finally {
    if(runner&&!runner.exited){try{assert.ok(runnerOwner,'RESUME_RUNNER_IDENTITY_REQUIRED');const killed=await helper(ctx,{action:'terminate-tree',owner:runnerOwner});await requireGone(ctx,killed.processes.filter(x=>x.state==='running'));result.selected_tests='failed';}catch(error){result.runner_shutdown='unknown';}}
    try {
      if(startAttempted&&!pgOwner) await adopt(startAt);
      if(pgOwner){
        const live=await identity(ctx,pgOwner.pid,pgOwner.parent_pid,ctx.binaries.postgres);assert.equal(live.created,pgOwner.created,'RESUME_STOP_IDENTITY_CHANGED');
        assert.equal(await readFile(path.join(data,'postmaster.pid'),'utf8'),pgStamp,'RESUME_STOP_STAMP_CHANGED');
        const tree=await helper(ctx,{action:'tree',owner:pgOwner});for(const row of tree.processes)if(row.state==='running')known.set(row.pid,row);
        const ancestry=await helper(ctx,{action:'ancestry',pid:pgOwner.pid,ancestor:launcher});for(const row of ancestry.chain)known.set(row.pid,row);
        await command(['stop','-D',ctx.alias(data),'-m','fast','-w','-t','75'],'stop',85000);
        await requireGone(ctx,[...known.values()]);await absent(ctx.root,path.join(data,'postmaster.pid'));result.db_shutdown='confirmed';
      } else result.db_shutdown='not_started_not_applicable';
    } catch(error){result.db_shutdown='unknown';result.shutdown_diagnostic=JSON.parse(redactAll(JSON.stringify(safeError(error))));}
    await Promise.allSettled(logs.map(p=>bound(p,5000,'RESUME_LOG_DRAIN_UNKNOWN'))).then(rows=>{if(rows.some(x=>x.status!=='fulfilled'))result.log_status='unknown';});
    const metric=name=>{const line=result.raw_summary.findLast(x=>new RegExp('^(?:# |ℹ )'+name+' [0-9]+$').test(x));return line?Number(line.split(' ').at(-1)):null;};
    const summaryOK=(ctx.selectedScope ? metric('tests')===ctx.selectedScope.expected_tests : metric('tests')>0)&&metric('pass')===metric('tests')&&metric('fail')===0&&metric('cancelled')===0&&metric('skipped')===0&&metric('todo')===0;
    result.status=result.selected_tests==='passed'&&result.fixture_cleanup==='passed'&&result.db_shutdown==='confirmed'&&summaryOK&&!result.error&&!result.log_status?'passed':result.db_shutdown==='unknown'||result.runner_shutdown==='unknown'||result.log_status==='unknown'?'unknown':'failed';
    result.elapsed_ms=Math.round(performance.now()-began);result.finished_at=new Date().toISOString();
    await freshFile(path.join(ctx.run,prefix + 'result.json'),JSON.stringify(result,null,2)+'\n',ctx.root);
    if(result.raw_summary.length)console.log(result.raw_summary.join('\n'));
    console.log(JSON.stringify({status:result.status,db_shutdown:result.db_shutdown,report:path.join(ctx.run,prefix + 'result.json')}));
    process.exitCode=result.status==='passed'?0:result.status==='unknown'?2:1;
    process.off('SIGINT',signal);process.off('SIGTERM',signal);
  }
}

async function runHost(a) {
  const ctx = await preflight(a);
  if (a['--resume-owned-run']) return runResume(ctx, a);
  const plan = { status: 'plan', executed: false, root: ctx.root, backend: ctx.backend, branch: ctx.branch, files: ctx.files,
    timeout_ms: ctx.timeout, binaries: Object.fromEntries(Object.entries(ctx.binaries).map(([k, v]) => [k, ctx.alias(v)])),
    media_tools: ctx.mediaTools, controls: ['new UUID only', 'four fresh role credentials and MASTER_KEY', 'loopback only', 'protected mode600 env', 'IPC shutdown + exact process identity', 'no selected-test skips'],
    note: 'No secrets, directory creation, port binding, DB or tests in plan. Await lead freeze before --execute.' };
  if (!a['--execute']) { console.log(JSON.stringify(plan, null, 2)); return; }
  const began = performance.now(), deadline = began + ctx.timeout, runId = randomUUID();
  assert.match(runId, UUID);
  for (const base of [path.join(ctx.backend, '.data'), path.join(ctx.backend, '.data/native-qa'), path.join(ctx.backend, '.data/test-runs'), path.join(ctx.backend, '.data/test-fixture-reclamation'), path.join(ctx.root, '.tmp'), path.join(ctx.root, '.tmp/native-qa')]) {
    await checked(ctx.root, base, 'directory', true); await mkdir(base, { recursive: true }); await checked(ctx.root, base, 'directory');
  }
  ctx.run = path.join(ctx.backend, '.data/native-qa', runId); ctx.tmp = path.join(ctx.root, '.tmp/native-qa', runId);
  const reclamation = path.join(ctx.backend, '.data/test-fixture-reclamation', runId);
  for (const dir of [ctx.run, ctx.tmp, reclamation]) await absent(ctx.root, dir);
  await mkdir(ctx.run, { mode: 0o700 }); await protect(ctx, ctx.run);
  await mkdir(ctx.tmp, { mode: 0o700 }); await protect(ctx, ctx.tmp);
  for (const dir of ['temp', 'home', 'appdata', 'localappdata', 'cache', 'npm-cache', 'node-cache', 'codex-home']) await mkdir(path.join(ctx.tmp, dir), { mode: 0o700 });
  await mkdir(path.join(ctx.run, 'application-data'), { mode: 0o700 });
  const reservation = await reservePort();
  await reservation.release(); // no live socket may escape a setup failure
  const env = fixtureEnv(ctx, reservation.port, runId);
  // Subsequent helper writes/caches, if any, also remain in this UUID .tmp.
  ctx.os = { ...ctx.os, TEMP: env.TEMP, TMP: env.TMP, TMPDIR: env.TMPDIR, HOME: env.HOME, USERPROFILE: env.USERPROFILE, APPDATA: env.APPDATA, LOCALAPPDATA: env.LOCALAPPDATA };
  const secrets = [env.MASTER_KEY, ...['OWNER_DATABASE_URL', 'DATABASE_URL', 'CONTROL_DATABASE_URL', 'QUEUE_DATABASE_URL'].map(k => new URL(env[k]).password)];
  const guard = path.join(ctx.run, 'local-only-guard.cjs'); await freshFile(guard, GUARD, ctx.root);
  // GetShortPathNameW resolves existing directories; future children only use
  // these already-validated aliases plus ASCII UUID/path components.
  const aliases = (await helper(ctx, { action: 'short', paths: [ctx.run, ctx.tmp, guard] })).paths;
  for (const row of aliases) ctx.short.set(row.path.toLowerCase(), row.short);
  const guardModule = path.join(path.dirname(ctx.alias(guard)), path.basename(guard));
  assert.ok(same(await realpath(guardModule), guard), 'GUARD_MODULE_PATH_MISMATCH');
  env.NODE_OPTIONS = '--require=' + JSON.stringify(guardModule);
  await freshFile(path.join(ctx.run, 'fixture.env'), Object.entries(env).map(([k, v]) => k + '=' + JSON.stringify(v)).join('\n') + '\n', ctx.root);
  const result = { status: 'unknown', run_id: runId, started_at: new Date().toISOString(), branch: ctx.branch, tests: ctx.files,
    port: reservation.port, source_sha256: ctx.sourceHashes, db_shutdown: 'unknown', selected_tests: 'not_started', fixture_cleanup: 'unknown', raw_summary: [] };
  await freshFile(path.join(ctx.run, 'ownership.json'), JSON.stringify({ run_id: runId, host_pid: process.pid, root: ctx.root, created_at: result.started_at }), ctx.root);
  let db, runner, runnerOwner, dbIdentity, ready = false, shutdown = false, interrupted = false, timer;
  const logs = [], seenPG = new Map(), summaries = [], stopSignal = () => { interrupted = true; shutdown = true; if (db?.child.connected) db.child.send({ action: 'shutdown', runId }); };
  process.on('SIGINT', stopSignal); process.on('SIGTERM', stopSignal);
  const remaining = () => Math.max(1, deadline - performance.now());
  try {
    // GetShortPathNameW uppercases .MJS; Node's ESM loader requires .mjs.
    // Keep the verified ASCII short DIRECTORY and original ASCII basename.
    // Native executables continue to use their exact validated short aliases.
    const childModule = path.join(path.dirname(ctx.alias(SELF)), path.basename(SELF));
    assert.ok(same(await realpath(childModule), await realpath(SELF)), 'CHILD_MODULE_PATH_MISMATCH');
    const child = fork(childModule, ['--native-child'], { execPath: ctx.alias(process.execPath), execArgv: [], cwd: ctx.alias(ctx.backend), env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
    db = observe(child);
    result.db_child_pid = child.pid;
    logs.push(logStream(ctx, child.stdout, 'db.stdout.log', secrets), logStream(ctx, child.stderr, 'db.stderr.log', secrets));
    let resolveReady, rejectReady;
    const readiness = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
    child.on('message', message => {
      if (message?.runId !== runId) return;
      if (message.event === 'postgres-owned') { dbIdentity = message.identity; result.postgres_identity = dbIdentity; result.postgres_launcher = message.launcher; result.postgres_ancestry = message.ancestry; seenPG.set(dbIdentity.pid, dbIdentity); }
      if (message.event === 'ready') { ready = true; resolveReady(); }
      if (message.event === 'child-entered') result.db_child_entered = true;
      if (message.event === 'native-tool-owned') { (result.native_tools ??= []).push({ tool: message.tool, identity: message.identity }); }
      if (message.event === 'postgres-spawn-attempt') result.postgres_spawn_attempted = true;
      if (message.event === 'stopped') { result.db_shutdown = message.status; for (const owner of message.processes || []) seenPG.set(owner.pid, owner); }
      if (message.event === 'failure') { result.db_child_error = /^[A-Z][A-Z0-9_:-]{0,140}$/.test(message.code || '') ? message.code : 'NATIVE_DB_CHILD_FAILED'; result.db_child_diagnostic = message.diagnostic; rejectReady(new Error(result.db_child_error)); }
    });
    db.done.then(() => { if (!ready) rejectReady(new Error('NATIVE_DB_EXITED_BEFORE_READY')); });
    child.send({ action: 'start', runId, root: ctx.root, backend: ctx.backend, run: ctx.run, shortRun: ctx.alias(ctx.run), tmp: ctx.tmp, python: ctx.python, helper: ctx.helper, icacls: ctx.icacls,
      binaries: Object.fromEntries(Object.entries(ctx.binaries).map(([k, v]) => [k, ctx.alias(v)])), port: reservation.port, deadlineMs: Math.min(240000, remaining() - 180000) });
    await bound(readiness, Math.min(330000, remaining() - 120000), 'NATIVE_DB_START_TIMEOUT');
    assert.ok(!shutdown && !db.closed && dbIdentity, 'NATIVE_DB_OWNERSHIP_UNCONFIRMED');
    assert.equal(result.postgres_launcher?.parent_pid, child.pid, 'NATIVE_DB_LAUNCHER_PARENT_MISMATCH');
    assert.ok(result.postgres_ancestry?.chain?.[0]?.pid === dbIdentity.pid && result.postgres_ancestry.ancestor.pid === result.postgres_launcher.pid && result.postgres_ancestry.ancestor.created === result.postgres_launcher.created, 'NATIVE_DB_ANCESTRY_UNCONFIRMED');
    const pgTree = await helper(ctx, { action: 'tree', owner: dbIdentity });
    for (const owner of pgTree.processes) if (owner.state === 'running') seenPG.set(owner.pid, owner);
    if (interrupted) fail('INTERRUPTED');
    const testChild = spawn(ctx.alias(process.execPath), ['scripts/run-tests-owned-v2.mjs', ...ctx.files], { cwd: ctx.alias(ctx.backend), env, windowsHide: true, shell: false, stdio: ['ignore', 'pipe', 'pipe'] });
    runner = observe(testChild); result.selected_tests = 'running';
    logs.push(logStream(ctx, testChild.stdout, 'tests.stdout.log', secrets, line => { if (/^(?:# |ℹ )(?:tests |suites |pass |fail |cancelled |skipped |todo |duration_ms )/.test(line)) summaries.push(line); }), logStream(ctx, testChild.stderr, 'tests.stderr.log', secrets));
    runnerOwner = await identity(ctx, testChild.pid, process.pid, process.execPath);
    timer = setTimeout(stopSignal, Math.max(1, remaining() - 120000));
    await bound(runner.done, Math.max(1, remaining() - 120000), 'SELECTED_TESTS_TIMEOUT');
    clearTimeout(timer);
    result.test_exit_code = runner.code; result.selected_tests = runner.code === 0 && !runner.error && !interrupted ? 'passed' : 'failed';
    const cleanReport = JSON.parse(await readFile(path.join(reclamation, 'result.json'), 'utf8'));
    result.fixture_cleanup = cleanReport.status === 'passed' && cleanReport.workers_exited === true && cleanReport.actual_filesystem_checked === true ? 'passed' : 'failed';
    if (db.closed || shutdown) fail('DATABASE_EXITED_OR_SHUTDOWN_DURING_TESTS');
  } catch (error) { result.error = codeOf(error); }
  finally {
    clearTimeout(timer);
    // Stop only our runner tree, bound to PID + creation time + parent + image.
    // If its identity cannot be established, preserve it and report unknown.
    if (runner && !runner.closed) {
      try { if (!runnerOwner) fail('RUNNER_IDENTITY_UNKNOWN'); const tree = await helper(ctx, { action: 'terminate-tree', owner: runnerOwner }); await bound(runner.done, Math.min(10000, remaining()), 'RUNNER_EXIT_UNCONFIRMED'); await requireGone(ctx, tree.processes.filter(x => x.state === 'running')); result.selected_tests = 'failed'; }
      catch (error) { result.runner_shutdown = 'unknown'; result.error = codeOf(error); }
    }
    try {
      if (dbIdentity) { const tree = await helper(ctx, { action: 'tree', owner: dbIdentity }); for (const owner of tree.processes) if (owner.state === 'running') seenPG.set(owner.pid, owner); }
      if (db && !db.closed) {
        shutdown = true;
        if (!db.child.connected) fail('DB_IPC_DISCONNECTED_SHUTDOWN_UNKNOWN');
        db.child.send({ action: 'shutdown', runId });
        await bound(db.done, Math.min(105000, remaining()), 'DB_CHILD_SHUTDOWN_TIMEOUT');
      }
      if (db) {
        await requireGone(ctx, [...seenPG.values()]);
        try {
          const marker = await readFile(path.join(ctx.run, 'pgdata/postmaster.pid'), 'utf8');
          const signedPid = Number(marker.split(/\r?\n/)[0]);
          if (!dbIdentity && !result.postgres_spawn_attempted && Number.isSafeInteger(signedPid) && signedPid < 0) {
            const bootstrap = (await helper(ctx, { action: 'inspect', pids: [-signedPid] })).processes[0];
            assert.equal(bootstrap.state, 'gone', 'BOOTSTRAP_PROCESS_STILL_PRESENT');
            assert.ok(db.closed, 'NATIVE_DB_CHILD_STILL_PRESENT');
            result.bootstrap_cleanup = 'confirmed_gone_stale_negative_pid_retained';
            result.bootstrap_pid = -signedPid;
            result.db_shutdown = 'not_started_not_applicable';
          } else fail('POSTMASTER_PID_REMAINS');
        } catch (e) { if (e.code !== 'ENOENT') throw e; }
        if (result.db_shutdown === 'not_started_not_applicable') {
          assert.ok(!dbIdentity && !result.postgres_spawn_attempted, 'SPAWN_STATE_CANNOT_BE_NOT_STARTED');
          try { await lstat(path.join(ctx.run, 'postgres-spawn-attempt.json')); fail('POSTGRES_SPAWN_MARKER_PRESENT'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
        } else if (result.db_shutdown === 'unknown' && db.closed && !dbIdentity && !result.db_child_entered) {
          // A loader failure proves the module body never ran. Absence alone
          // cannot establish that an unreported spawned process is gone.
          const stderr = await readFile(path.join(ctx.run, 'db.stderr.log'), 'utf8');
          assert.ok(stderr.includes('ERR_UNKNOWN_FILE_EXTENSION'), 'DB_CHILD_START_STATE_UNKNOWN');
          try { await lstat(path.join(ctx.run, 'pgdata')); fail('UNREPORTED_DATABASE_DATA_PRESENT'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
          try { await lstat(path.join(ctx.run, 'postgres-spawn-attempt.json')); fail('POSTGRES_SPAWN_MARKER_PRESENT'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
          result.db_shutdown = 'not_started_not_applicable';
        } else assert.ok(result.db_shutdown === 'confirmed' && db.code === 0, 'DB_SHUTDOWN_NOT_CONFIRMED');
      } else result.db_shutdown = 'not_started';
    } catch (error) { result.db_shutdown = 'unknown'; result.shutdown_error = codeOf(error); result.error ??= codeOf(error); }
    await Promise.allSettled(logs.map(p => bound(p, Math.min(5000, remaining()), 'LOG_CLOSE_UNKNOWN'))).then(rows => { if (rows.some(x => x.status !== 'fulfilled')) result.log_status = 'unknown'; });
    result.raw_summary = summaries;
    const metric = name => { const line = summaries.findLast(x => new RegExp('^(?:# |ℹ )' + name + ' [0-9]+$').test(x)); return line ? Number(line.split(' ').at(-1)) : null; };
    const summaryOK = metric('tests') > 0 && metric('fail') === 0 && metric('cancelled') === 0 && metric('skipped') === 0 && metric('todo') === 0 && metric('pass') === metric('tests');
    result.status = result.selected_tests === 'passed' && result.fixture_cleanup === 'passed' && result.db_shutdown === 'confirmed' && summaryOK && !result.error && !result.log_status && !interrupted ? 'passed' : result.db_shutdown === 'unknown' || result.runner_shutdown === 'unknown' || result.log_status === 'unknown' ? 'unknown' : 'failed';
    result.finished_at = new Date().toISOString(); result.elapsed_ms = Math.round(performance.now() - began);
    result.retention = 'UUID DB, generated data, env, logs and .tmp retained; no pre-existing data touched';
    await freshFile(path.join(ctx.run, 'result.json'), JSON.stringify(result, null, 2) + '\n', ctx.root);
    if (summaries.length) console.log(summaries.join('\n')); // exact summary lines; no synthetic test count
    console.log(JSON.stringify({ status: result.status, run_id: runId, report: path.join(ctx.run, 'result.json'), db_shutdown: result.db_shutdown }));
    process.exitCode = result.status === 'passed' ? 0 : result.status === 'unknown' ? 2 : 1;
    process.off('SIGINT', stopSignal); process.off('SIGTERM', stopSignal);
    // Lost IPC/child failure is UNKNOWN, never repaired by killing a name/PID.
    if (db && !db.closed) { db.child.unref(); db.child.stdout?.destroy(); db.child.stderr?.destroy(); if (db.child.connected) db.child.disconnect(); }
    if (runner && !runner.closed) { runner.child.unref(); runner.child.stdout?.destroy(); runner.child.stderr?.destroy(); }
  }
}

async function nativeChild() {
  assert.ok(process.connected && process.argv.length === 3 && process.env.NODE_ENV === 'test', 'INTERNAL_IPC_CHILD_ONLY');
  let requested = false, config, pgState, owned, stamp, stopping, activeTool, startOwner, spawnAttempted = false;
  const send = value => { if (process.connected) process.send({ ...value, runId: config?.runId }); };
  const requestStop = () => { requested = true; };
  process.on('message', value => { if (value?.action === 'shutdown' && (!config || value.runId === config.runId)) requestStop(); });
  process.on('disconnect', requestStop); process.on('SIGINT', requestStop); process.on('SIGTERM', requestStop);
  const first = await new Promise(resolve => { const handler = m => { if (m?.action === 'start') { process.off('message', handler); resolve(m); } }; process.on('message', handler); });
  config = first;
  send({ event: 'child-entered' });
  const ctx = { ...config, os: cleanOS() };
  for (const key of ['TEMP', 'TMP', 'TMPDIR', 'HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA']) ctx.os[key] = process.env[key];
  const data = path.join(config.run, 'pgdata');
  let passwordFile;
  async function tool(exe, args, ms) {
    // Match embedded-postgres initialise: real pipes (including open stdin).
    // Do not substitute the Windows NUL stdin handle for bootstrap children.
    const child = spawn(exe, args, { cwd: process.cwd(), env: process.env, shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'] });
    child.stdout.pipe(process.stdout); child.stderr.pipe(process.stderr);
    child.stdin.on('error', () => {});
    const state = observe(child); activeTool = state;
    let owner;
    const label = path.basename(exe).toLowerCase().replace(/[^a-z0-9.-]/g, '_');
    try { owner = await identity(ctx, child.pid, process.pid, exe);
      await freshFile(path.join(config.run, label + '-identity-' + randomUUID() + '.json'), JSON.stringify(owner), config.root);
      send({ event: 'native-tool-owned', tool: label, identity: owner });
      if (label === 'pg_ctl.exe' && args[0] === 'start') startOwner = owner;
    }
    catch (error) {
      // A very fast pg_ctl may already have exited before inspection. Its
      // observed exit is sufficient; a live unverified process is preserved.
      await bound(state.done, 1000, 'NATIVE_TOOL_IDENTITY_UNKNOWN');
    }
    try { await bound(state.done, ms, 'NATIVE_TOOL_TIMEOUT'); }
    catch (error) {
      if (!owner) fail('NATIVE_TOOL_IDENTITY_UNKNOWN');
      const termination = await helper(ctx, { action: 'terminate-tree', owner });
      await bound(state.done, 5000, 'NATIVE_TOOL_EXIT_UNKNOWN');
      await requireGone(ctx, termination.processes.filter(x => x.state === 'running'));
      await freshFile(path.join(config.run, label + '-timeout-cleanup-' + randomUUID() + '.json'), JSON.stringify({ owner, termination, owned_tree_gone: true }), config.root);
      throw error;
    }
    finally { child.stdin.destroy(); await drainBounded(state); activeTool = undefined; }
    assert.ok(state.code === 0 && !state.error, 'NATIVE_TOOL_FAILED');
    return { state, owner };
  }
  async function stop() {
    if (stopping) return stopping;
    stopping = (async () => {
      if (activeTool) await activeTool.done;
      if (!pgState) return;
      const processes = [];
      if (!pgState.closed) {
        assert.ok(owned && stamp, 'POSTGRES_OWNERSHIP_UNKNOWN');
        const live = await identity(ctx, owned.pid, owned.parent_pid, config.binaries.postgres);
        assert.equal(live.created, owned.created, 'POSTGRES_IDENTITY_CHANGED_PRESERVED');
        assert.equal(await readFile(path.join(data, 'postmaster.pid'), 'utf8'), stamp, 'POSTGRES_STAMP_CHANGED_PRESERVED');
        const tree = await helper(ctx, { action: 'tree', owner: owned });
        processes.push(...tree.processes.filter(x => x.state === 'running'));
        await tool(config.binaries.pg_ctl, ['stop', '-D', path.join(config.shortRun, 'pgdata'), '-m', 'fast', '-w', '-t', '75'], 85000);
        // pg_ctl is the owner launcher, not the long-lived postmaster child.
        // Its -w stop completed; inspect exact postmaster identities below.
      }
      await requireGone(ctx, [owned, ...processes].filter(Boolean));
      try { await lstat(path.join(data, 'postmaster.pid')); fail('POSTMASTER_PID_REMAINS'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
      send({ event: 'stopped', status: 'confirmed', processes });
    })();
    try { await stopping; process.exitCode = 0; }
    catch (error) { send({ event: 'stopped', status: 'unknown' }); process.exitCode = 2; }
    finally { if (process.connected) process.disconnect(); }
  }
  try {
    assert.match(config.runId, UUID);
    assert.ok(same(await realpath(config.root), await realpath(path.resolve(SELF, '../../..'))), 'CHILD_ROOT_MISMATCH');
    await checked(config.root, config.backend, 'directory'); await checked(config.root, config.run, 'directory'); await checked(config.root, config.tmp, 'directory');
    assert.ok(same(config.run, path.join(config.backend, '.data/native-qa', config.runId)), 'CHILD_UUID_DIRECTORY_MISMATCH');
    await absent(config.root, data);
    for (const [name, exe] of Object.entries(config.binaries)) {
      assert.ok(path.isAbsolute(exe) && /^[\x20-\x7e]+$/.test(exe), 'NATIVE_BINARY_ALIAS_REQUIRED');
      assert.ok(same(await realpath(exe), path.join(config.backend, 'node_modules/@embedded-postgres/windows-x64/native/bin', name + '.exe')), 'NATIVE_BINARY_IDENTITY_MISMATCH');
    }
    const owner = new URL(process.env.OWNER_DATABASE_URL);
    assert.equal(owner.hostname, '127.0.0.1'); assert.equal(Number(owner.port), config.port); assert.equal(owner.username, 'cp_owner'); assert.match(owner.password, /^[a-f0-9]{64}$/);
    if (requested) fail('SHUTDOWN_BEFORE_DATABASE_START');
    passwordFile = path.join(config.run, 'initdb-' + randomUUID() + '.password');
    await freshFile(passwordFile, owner.password + '\n', config.root);
    try { await tool(config.binaries.initdb, ['-D', path.join(config.shortRun, 'pgdata'), '--username=cp_owner', '--auth=scram-sha-256', '--locale=C', '--encoding=UTF8', '--pwfile=' + path.join(config.shortRun, path.basename(passwordFile))], Math.min(config.deadlineMs, 240000)); }
    finally { await checked(config.root, passwordFile, 'file'); await unlink(passwordFile); passwordFile = undefined; }
    if (requested) fail('SHUTDOWN_BEFORE_DATABASE_START');
    // Durable pre-spawn evidence prevents a lost IPC message from disguising
    // any spawn attempt as not_started_not_applicable.
    await freshFile(path.join(config.run, 'postgres-spawn-attempt.json'), JSON.stringify({ child_pid: process.pid, at: new Date().toISOString() }), config.root);
    send({ event: 'postgres-spawn-attempt' });
    // pg_ctl's native Windows startup uses PostgreSQL's restricted-token path.
    // A direct postgres spawn inherits the elevated host token and is refused.
    // Never register a service, change accounts, or bypass that PG safety check.
    const startAt = Date.now();
    spawnAttempted = true; pgState = { closed: false };
    const pgLog = path.join(config.run, 'postgres.server.log');
    await freshFile(pgLog, '', config.root);
    const options = '-h 127.0.0.1 -p ' + config.port + ' -c log_statement=none -c log_min_error_statement=panic';
    const start = await tool(config.binaries.pg_ctl, ['start', '-D', path.join(config.shortRun, 'pgdata'), '-p', config.binaries.postgres, '-l', path.join(config.shortRun, 'postgres.server.log'), '-o', options, '-w', '-t', '60'], 75000);
    const committedAt = Date.now();
    assert.ok(start.owner && start.owner.parent_pid === process.pid, 'PG_CTL_LAUNCHER_IDENTITY_REQUIRED');
    startOwner = start.owner;
    stamp = await readFile(path.join(data, 'postmaster.pid'), 'utf8');
    const fields = stamp.split(/\r?\n/), pid = Number(fields[0]);
    assert.ok(Number.isSafeInteger(pid) && pid > 0, 'POSTMASTER_POSITIVE_PID_REQUIRED');
    assert.ok(same(await realpath(fields[1]), await realpath(data)), 'POSTMASTER_DATA_MISMATCH');
    assert.equal(Number(fields[3]), config.port, 'POSTMASTER_PORT_MISMATCH');
    assert.ok(Number(fields[2]) * 1000 >= startAt - 2000 && Number(fields[2]) * 1000 <= committedAt + 2000, 'POSTMASTER_START_WINDOW_MISMATCH');
    owned = await identity(ctx, pid, undefined, config.binaries.postgres);
    assert.ok(BigInt(owned.created) >= BigInt(startOwner.created), 'POSTMASTER_CREATION_PRECEDES_LAUNCHER');
    let ancestry;
    try { ancestry = await helper(ctx, { action: 'ancestry', pid, ancestor: startOwner }); }
    catch (error) {
      // Windows pg_ctl starts a restricted intermediary cmd.exe, not a direct
      // Node child. If that short-lived ancestor is already gone, do not invent
      // parenthood: record the limited join and require the successful -w start,
      // fresh positive PID stamp, exact executable, port, UUID data and time window.
      ancestry = { chain: [owned], ancestor: startOwner, established: false, limitation: 'short_lived_windows_launcher_ancestor_unavailable', authority: 'successful_pg_ctl_wait_start_and_fresh_uuid_pid_stamp' };
    }
    await freshFile(path.join(config.run, 'postgres-ownership.json'), JSON.stringify({ identity: owned, launcher: startOwner, ancestry, start_at_ms: startAt, committed_at_ms: committedAt, data, port: config.port, stamp }), config.root);
    send({ event: 'postgres-owned', identity: owned, launcher: startOwner, ancestry });
    if (requested) { await stop(); return; }
    const require = createRequire(path.join(config.backend, 'package.json'));
    const { Client } = require('pg');
    const client = new Client({ connectionString: new URL('/postgres', owner).href, connectionTimeoutMillis: 5000, query_timeout: 10000 });
    await client.connect();
    try {
      const role = (await client.query('SELECT rolname,rolsuper,rolcreatedb,rolcreaterole FROM pg_roles WHERE rolname=current_user')).rows[0];
      assert.ok(role.rolname === 'cp_owner' && role.rolsuper && role.rolcreatedb && role.rolcreaterole, 'TEST_OWNER_ROLE_CREATION_PRIVILEGES_REQUIRED');
      for (const [key, name] of [['DATABASE_URL', 'cp_app'], ['CONTROL_DATABASE_URL', 'cp_control'], ['QUEUE_DATABASE_URL', 'cp_queue']]) {
        const u = new URL(process.env[key]);
        assert.equal(u.hostname, '127.0.0.1'); assert.equal(Number(u.port), config.port); assert.equal(u.username, name); assert.match(u.password, /^[a-f0-9]{64}$/);
        await client.query("CREATE ROLE " + name + " LOGIN PASSWORD '" + u.password + "' NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOBYPASSRLS");
      }
      await client.query('CREATE DATABASE copypaste OWNER cp_owner');
      await client.query('GRANT CONNECT,CREATE ON DATABASE copypaste TO cp_queue');
    } finally { await client.end(); }
    send({ event: 'ready' });
    await new Promise(resolve => { const handler = m => { if (m?.action === 'shutdown' && m.runId === config.runId) { process.off('message', handler); resolve(); } }; process.on('message', handler); process.once('disconnect', resolve); if (requested) resolve(); });
    await stop();
  } catch (error) {
    const diagnostic = safeError(error);
    try { await freshFile(path.join(config.run, 'native-child-error.json'), JSON.stringify(diagnostic, null, 2), config.root); } catch {}
    process.stderr.write('# native_fixture_error ' + JSON.stringify(diagnostic) + '\n');
    send({ event: 'failure', code: codeOf(error), diagnostic });
    // No raw error object/SQL/env may escape into stdout or stderr.
    if (passwordFile) { try { await checked(config.root, passwordFile, 'file'); await unlink(passwordFile); } catch {} }
    if (pgState) await stop(); else { send({ event: 'stopped', status: spawnAttempted || (activeTool && !activeTool.closed) ? 'unknown' : 'not_started_not_applicable', processes: [] }); process.exitCode = 1; if (process.connected) process.disconnect(); }
  }
}
if (process.argv[2] === '--native-child') await nativeChild();
else {
  let executionRequested = false;
  try {
    const args = parseArgs(process.argv.slice(2));
    executionRequested = args['--execute'] === true;
    if (args['--help']) console.log('Required: --root ABS --tests-file ROOT_LOCAL_JSON_OR_LIST --python ABS --git ABS; optional --expect-branch backend --timeout-ms 900000 --codex-bin ROOT_LOCAL_FIXTURE --execute. Default plan, no fixture/test execution.');
    else await runHost(args);
  } catch (error) { console.error(JSON.stringify({ status: executionRequested ? 'unknown' : 'blocked', executed: executionRequested, code: codeOf(error), ...(error.safeDiagnostic ? { diagnostic: error.safeDiagnostic } : {}) })); process.exitCode = 2; }
}
