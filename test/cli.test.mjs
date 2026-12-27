import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const main = fileURLToPath(new URL('../dist/cli/main.js', import.meta.url));
const example = (n) => fileURLToPath(new URL(`../examples/${n}.yaml`, import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'seed-'));
const seed = (args, input) => {
  const r = spawnSync(process.execPath, [main, ...args], { cwd: dir, encoding: 'utf8', input, env: { ...process.env, NO_COLOR: '1' } });
  return { code: r.status, out: r.stdout, err: r.stderr };
};

test('init, validate and preview work with no setup', () => {
  assert.equal(seed(['init', '--name', 'Acme, Inc.']).code, 0);
  assert.equal(seed(['validate']).out, 'Acme, Inc.: seed.yaml is valid.\n');
  assert.match(seed(['preview']).out, /New investors\s+10\.00%/);
});
test('init never overwrites a file', () => {
  const before = readFileSync(join(dir, 'seed.yaml'), 'utf8');
  assert.equal(seed(['init', '--template', 'uk']).code, 2);
  assert.equal(readFileSync(join(dir, 'seed.yaml'), 'utf8'), before);
});
test('every command also speaks JSON', () => {
  assert.equal(JSON.parse(seed(['preview', example('us'), '--json']).out).ownership[0].percent, '10.00');
  assert.equal(JSON.parse(seed(['validate', example('us'), '--json']).out).valid, true);
  assert.ok(JSON.parse(seed(['link', example('us'), '--json']).out).url.startsWith('https://seed.vc/preview#v1.'));
  assert.deepEqual(JSON.parse(seed(['diff', example('us'), example('us'), '--json']).out).changes, []);
  assert.equal(JSON.parse(seed(['validate', '-', '--json'], 'seed: 2').out).valid, false);
});
test('problems name the line and exit with 1', () => {
  writeFileSync(join(dir, 'bad.yaml'), readFileSync(example('us'), 'utf8').replace('target: 500000', 'target: 500,000'));
  const r = seed(['validate', 'bad.yaml']);
  assert.equal(r.code, 1);
  assert.match(r.err, /Line 11\. .*Write 500000/);
});
test('a next round can be added', () => {
  assert.match(seed(['preview', example('us'), '--next-valuation', '8000000', '--next-raise', '2000000', '--next-pool', '10']).out, /New option pool\s+10\.00%/);
  assert.equal(seed(['preview', example('us'), '--next-valuation', '8000000']).code, 2);
  assert.equal(seed(['preview', example('us'), '--next-valuation', '8m', '--next-raise', '1']).code, 2);
  assert.equal(seed(['preview', example('us'), '--next-valuation', '0', '--next-raise', '0']).code, 2);
});
test('mistakes in the command exit with 2 and say what to do', () => {
  for (const args of [['prevew'], ['preview', 'nope.yaml'], ['diff', 'x'], ['preview', '--wat'], ['verify', 'x'], ['init', 'z.yaml', '--template', 'fr']]) {
    const r = seed(args);
    assert.equal(r.code, 2, args.join(' '));
    assert.ok(r.err.length > 10);
  }
});
