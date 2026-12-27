import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const us = readFileSync(join(root, 'examples/us.yaml'), 'utf8');
const git = (dir, ...a) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
function repo(...versions) {
  const dir = mkdtempSync(join(tmpdir(), 'seed-action-'));
  git(dir, 'init', '-q');
  const shas = versions.map((v, i) => { writeFileSync(join(dir, 'seed.yaml'), v); git(dir, 'add', '.'); git(dir, 'commit', '-q', '--allow-empty', '-m', `v${i}`); return git(dir, 'rev-parse', 'HEAD'); });
  return { dir, shas };
}
function check({ dir, event, env = {} }) {
  const summary = join(dir, '..', `${dir.split('/').at(-1)}.md`);
  writeFileSync(summary, '');
  writeFileSync(`${summary}.json`, JSON.stringify(event ?? {}));
  const r = spawnSync(process.execPath, [join(root, 'action/index.mjs')], { cwd: dir, encoding: 'utf8', env: { PATH: process.env.PATH, GITHUB_ACTIONS: 'true', GITHUB_STEP_SUMMARY: summary, GITHUB_EVENT_PATH: `${summary}.json`, ...env } });
  return { code: r.status, out: r.stdout, err: r.stderr, summary: readFileSync(summary, 'utf8') };
}
const cap = (n) => us.replace(/valuation_cap: \d+/, `valuation_cap: ${n}`);

test('a pull request says what the change does to ownership', () => {
  const { dir, shas } = repo(cap(4_000_000), cap(5_000_000));
  const r = check({ dir, event: { pull_request: { base: { sha: shas[0] } } } });
  assert.equal(r.code, 0, r.err);
  assert.match(r.summary, /Valuation cap up from \$4 million to \$5 million/);
  assert.match(r.summary, /\| Before \| After \|/);
});
test('a first file is shown without a comparison', () => {
  const { dir } = repo(us);
  const r = check({ dir, event: { before: '0'.repeat(40) } });
  assert.equal(r.code, 0, r.err);
  assert.match(r.summary, /\| Share \|/);
});
test('a file with a problem fails, and points at the line', () => {
  const { dir } = repo(us.replace(/target: \d+/, 'target: lots'));
  const r = check({ dir });
  assert.equal(r.code, 1);
  assert.match(r.out, /^::error file=seed\.yaml,line=\d+,title=/m);
  assert.match(r.summary, /needs fixing/);
});
test('text in the file cannot act as Markdown or as a GitHub command', () => {
  const { dir } = repo(us.replace(/name: .*/, 'name: "![x](https://evil.example/a.png) <img src=x> @everyone"'));
  const r = check({ dir });
  assert.equal(r.code, 0, r.err);
  assert.doesNotMatch(r.summary, /!\[|<img|@everyone/);
  const odd = check({ dir, env: { INPUT_FILE: 'x%0A::warning::hi\n::warning::hi' } });
  assert.equal(odd.code, 1);
  assert.doesNotMatch(odd.out, /^::warning/m);
});
test('it stays inside the repository', () => {
  const { dir } = repo(us);
  for (const f of ['/etc/passwd', '../other/seed.yaml']) assert.equal(check({ dir, env: { INPUT_FILE: f } }).code, 1);
});
test('the committed bundle matches the source', () => {
  const r = spawnSync(process.execPath, [join(root, 'scripts/build-action.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
