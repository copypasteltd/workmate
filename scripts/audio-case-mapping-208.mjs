import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const oldImport = 'await import(new URL("../../copypaste-desktop/src/local-agent.ts", import.meta.url).href)';
const newImport = 'await (await import("./audio-layout-helper-208.js")).importLocalAgent208()';
const digest = text => createHash('sha256').update(text).digest('hex');
export async function audioCaseMapping208(original, current) {
  const old = original.replaceAll('\r\n', '\n'), revised = current.replaceAll('\r\n', '\n');
  assert.equal(old.split(oldImport).length, 2, 'Exactly one legacy harness import required');
  assert.equal(revised.split(newImport).length, 2, 'Exactly one controlled harness import required');
  assert.equal(revised, old.replace(oldImport, newImport), 'Only the one native harness import may change; every other character and assertion must remain');
  const parse = text => {
    // Whole-source equality above is the authority; this bounded declaration
    // parser only supplies stable per-case names, line locations and digests.
    const declarations = [...text.matchAll(/^test\(("(?:\\.|[^"\\])*"),/gm)];
    return declarations.map((match, index) => {
      const body = text.slice(match.index, declarations[index + 1]?.index ?? text.length);
      const assertions = [...body.matchAll(/\bassert\.[A-Za-z]+\s*\(/g)].map(row => row[0]);
      return { name: JSON.parse(match[1]), body, assertions, line: text.slice(0, match.index).split('\n').length };
    });
  };
  const left = parse(old), right = parse(revised);
  assert.equal(left.length, 33, 'All 33 original cases, including native audio, must remain');
  assert.equal(right.length, 33); assert.equal(new Set(left.map(row => row.name)).size, 33);
  const mapping = left.map((row, index) => {
    const next = right[index]; assert.equal(next.name, row.name); assert.deepEqual(next.assertions, row.assertions);
    const normalized = next.body.replace(newImport, oldImport); assert.equal(normalized, row.body);
    return { ordinal: index + 1, name: row.name, original_line: row.line, current_line: next.line, assertions: row.assertions.length, original_sha256: digest(row.body), normalized_current_sha256: digest(normalized) };
  });
  return { cases: 33, assertions: mapping.reduce((n, row) => n + row.assertions, 0), normalization: 'CRLF to LF and exactly one harness import; no skipped/native-mock cases', original_sha256: digest(old), normalized_current_sha256: digest(revised.replace(newImport, oldImport)), mapping };
}
export async function verifyAudioMapping208() {
  return audioCaseMapping208(await readFile(new URL('../tests/audio-production.test.ts', import.meta.url), 'utf8'), await readFile(new URL('../tests/audio-production-208-v1.test.ts', import.meta.url), 'utf8'));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  assert.equal(process.argv.length, 2, 'No mapping arguments accepted'); console.log(JSON.stringify(await verifyAudioMapping208(), null, 2));
}
