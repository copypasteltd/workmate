import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const runner = fileURLToPath(new URL('../scripts/run-current-tests-owned-v18.mjs', import.meta.url));
test('208 v18 discovery retains historical audio and selects all 33-case replacement without launching native', () => {
  const result = spawnSync(process.execPath, [runner, '--list'], { cwd: root, windowsHide: true, encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr); const list = JSON.parse(result.stdout);
  assert.ok(list.current_test_files.includes('tests/audio-production-208-v1.test.ts'));
  assert.ok(list.current_test_files.includes('tests/test-workspace-layout-208-v1.test.ts'));
  assert.ok(list.current_test_files.includes('tests/current-test-discovery-208-v1.test.ts'));
  assert.ok(!list.current_test_files.includes('tests/audio-production.test.ts'));
  assert.ok(list.retained_historical.includes('audio-production.test.ts'));
  for (const name of ['analysis-role-tools.test.ts', 'cloud-workflows.test.ts', 'paid-task-inputs.test.ts']) assert.ok(list.current_test_files.includes('tests/' + name));
});
test('208 runner rejects unknown or additional CLI arguments without claiming a native pass', () => {
  for (const args of [['--unknown'], ['--list', 'extra'], ['--list', '--skip-native']]) {
    const result = spawnSync(process.execPath, [runner, ...args], { cwd: root, windowsHide: true, encoding: 'utf8' });
    assert.notEqual(result.status, 0); assert.equal(result.stdout, '');
  }
});
test('208 v18 keeps ownership cleanup, strict native helper and COPYPASTE override; package points at v18', async () => {
  const source = await readFile(runner, 'utf8');
  assert.ok(source.includes("'scripts/run-tests-owned-v2.mjs'")); assert.ok(source.includes('await verifyNativeCodex208()'));
  assert.ok(source.includes('COPYPASTE_LOCAL_CODEX_TEST_BIN: native.binary'));
  assert.ok(source.includes('await verifyAudioMapping208()'));
  assert.ok(!source.includes('../copypaste-desktop'));
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.scripts.test, 'node --env-file=.env scripts/run-current-tests-owned-v18.mjs');
});
