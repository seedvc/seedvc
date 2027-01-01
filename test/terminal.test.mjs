import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough, Writable } from 'node:stream';
import { test } from 'node:test';
import { parse } from '../dist/core/index.js';
import { home } from '../dist/cli/app.js';
import { carryOut, plan } from '../dist/cli/assistants.js';
import { adjust, turn, withFact, written } from '../dist/cli/home.js';
import { stepsFor } from '../dist/cli/next.js';
import { Left, Screen } from '../dist/cli/keys.js';
import { clip, lookOf, owners, page, seen } from '../dist/cli/look.js';
import { preview, starter } from '../dist/core/index.js';

process.chdir(mkdtempSync(join(tmpdir(), 'seed-term-')));
Object.assign(process.env, { XDG_CONFIG_HOME: process.cwd(), SEEDVC_NO_BROWSER: '1' });
delete process.env.SEEDVC_KEY;
const plain = lookOf({ isTTY: true, columns: 80 }, { NO_COLOR: '1' });
const colour = lookOf({ isTTY: true, columns: 80 }, { COLORTERM: 'truecolor' });

/** A pretend person: waits for some words to appear, then types. */
function person(columns = 80, rows = 60) {
  const input = Object.assign(new PassThrough(), { setRawMode() { return this; }, isTTY: true });
  let all = ''; let read = 0;
  const output = Object.assign(new Writable({ write(b, _e, done) { all += b; done(); } }), { columns, rows, isTTY: true, cursorTo() {}, clearScreenDown() {} });
  return {
    screen: new Screen(plain, input, output), text: () => all.replace(/\x1b\][^\x07]*\x07|\x1b\[[\d;?]*[A-Za-z]/g, ''), raw: () => all, input,
    async type(after, keys) { for (let i = 0; i < 400; i++) { const at = all.slice(read).search(after); if (at >= 0) { read = all.length; await new Promise((r) => setTimeout(r, 15)); input.write(keys); return; } await new Promise((r) => setTimeout(r, 5)); } throw new Error(`never saw ${after} after: ${all.slice(-300)}`); },
  };
}
const [LEFT, RIGHT, UP] = ['\x1b[D', '\x1b[C', '\x1b[A'];

test('a first raise can be set up, moved with the arrows and saved, and loose ends found, without leaving the terminal', async () => {
  const p = person();
  const done = home(p.screen, 'seed.yaml');
  await p.type(/called\?/, 'Acme, Inc.\r');
  await p.type(/Where is it\?/, '1');
  await p.type(/want to raise/, '750k\r');
  await p.type(/valuation cap\?/, 'lots\r');
  await p.type(/Type an amount/, '\x1510m\r'); // What was typed stays, to be fixed. Ctrl and U clears it.
  await p.type(/S saves/, RIGHT);
  await p.type(/\$12,500,000/, UP);
  await p.type(/S saves/, LEFT);
  await p.type(/\$700,000/, 's');
  await p.type(/6 parts empty/, '');
  const f = parse(readFileSync('seed.yaml', 'utf8')).file;
  assert.deepEqual([f.venture.name, f.round.target, f.round.terms.valuation_cap], ['Acme, Inc.', 700_000, 12_500_000]);
  assert.match(readFileSync('seed.yaml', 'utf8'), /post-money # includes this round/, 'notes in the file stay');
  p.input.write('p');
  await p.type(/W writes the empty parts/, 'w');
  await p.type(/done before\?/, 'Rachel was a customs broker for eight years.\r');
  for (const q of [/promised to\?/, /after costs\?/, /works today\?/, /this problem\?/, /from working\?/]) await p.type(q, '\r');
  await p.type(/5 parts empty/, 'e');
  await p.type(/their name\?/, 'Steve Palmer\r');
  await p.type(/Who are they\?/, '4');
  await p.type(/What do they have\?/, '3');
  await p.type(/How much\?/, 'a bit\r');
  await p.type(/as a percentage/, '\x150.5%\r');
  await p.type(/in writing/, '2');
  await p.type(/Did they make/, '2');
  await p.type(/owe them money/, '\r');
  await p.type(/Done/, 'q');
  await p.type(/1 open/, 'q');
  await done;
  assert.match(p.text(), /1 loose end[\s\S]*Steve Palmer {2}Adviser[\s\S]*Promised, and not given yet/);
  assert.match(p.text(), /Rachel was a customs broker for eight years/);
  assert.match(p.text().slice(-400), /seed\.yaml is saved[\s\S]*Next: Write the 5 parts/, 'the last thing it says is what to do next');
  assert.ok(p.raw().includes('\x1b[?1049h') && p.raw().lastIndexOf('\x1b[?1049l') > p.raw().lastIndexOf('\x1b[?2026l'), 'the window is given back');
  assert.equal(JSON.parse(readFileSync('loose-ends.json', 'utf8'))[0].size, '0.5%');
  if (process.platform !== 'win32') assert.equal(statSync('loose-ends.json').mode & 0o077, 0, 'nobody else on the computer can read it');
  assert.ok(p.raw().endsWith('\x1b[?25h') || p.raw().lastIndexOf('\x1b[?25h') > p.raw().lastIndexOf('\x1b[?25l'), 'the cursor is given back');
});
test('leaving without saving changes nothing, and Ctrl and C always works', async () => {
  const before = readFileSync('seed.yaml', 'utf8');
  const p = person();
  const a = adjust(p.screen, 'seed.yaml');
  await p.type(/S saves/, RIGHT);
  await p.type(/S saves/, 'q');
  await a;
  assert.match(p.text(), /Not saved/);
  const b = adjust(p.screen, 'seed.yaml');
  await p.type(/S saves/, RIGHT);
  await p.type(/S saves/, '\x03');
  await assert.rejects(b, Left);
  const c = p.screen.ask('Name?', (t) => ({ ok: t }));
  await p.type(/Name\?/, '');
  p.input.end();
  await assert.rejects(c, Left);
  assert.equal(readFileSync('seed.yaml', 'utf8'), before);
});
test('the figures stop at both ends, and a cap is only there if the agreement has one', () => {
  let d = { file: parse(starter('us-post-money-safe', 'A')).file, row: 1 };
  for (let i = 0; i < 90; i++) d = turn(d, 'right');
  assert.equal(d.file.round.terms.valuation_cap, 50_000_000);
  for (let i = 0; i < 90; i++) d = turn(d, 'left', true);
  assert.equal(d.file.round.terms.valuation_cap, 1_000_000);
  const none = structuredClone(d.file); delete none.round.terms.valuation_cap;
  assert.equal(turn({ file: none, row: 0 }, 'down').row, 0);
  assert.equal(parse(written(starter('us-post-money-safe', 'A'), d.file)).ok, true);
});
test('the drawing fits the window, says the same without colour, and nothing typed can move the cursor', () => {
  const file = parse(withFact(withFact(starter('us-post-money-safe', 'Evil\\u001b[2J Co'), 'team', 'A \\ "quoted" line: with a colon'), 'team', 'Another. '.repeat(20).trim())).file;
  assert.deepEqual(file.facts.map((f) => f.id), ['team', 'team-2']);
  for (const l of [plain, colour]) for (const x of page(l, file)) assert.ok(seen(x) <= l.wide, x);
  assert.ok(!/\x1b/.test(page(plain, file).join('')), 'no codes at all without colour');
  assert.ok(!page(colour, file).join('').includes('\x1b[2J'));
  assert.equal(new Set(owners(plain, preview(file))[0].replace(/ /g, '')).size, 2, 'each holder has its own shade');
  assert.equal(page(colour, file).map((x) => x.replace(/\x1b\[[\d;]*m/g, '')).filter((x) => !/█/.test(x)).join(), page(plain, file).filter((x) => !/[█░]/.test(x)).join());
});
test('a figure can be typed, and Escape forgets it', async () => {
  const p = person();
  const a = adjust(p.screen, 'seed.yaml');
  await p.type(/type a figure/, '20m');
  await p.type(/Enter uses it/, '\x1b');
  await p.type(/type a figure/, '900');
  await p.type(/Enter uses it/, '\r');
  await p.type(/Type an amount/, '0k\r');
  await p.type(/type a figure/, 'q');
  await a;
  assert.match(p.text(), /Not saved/);
  assert.match(p.text(), /\$9,000,000|\$9 million|\$9,000k|\$9,?000,?000|cap/);
});
test('a change made by an assistant shows in the open window straight away', async () => {
  const p = person(130, 40);
  const done = home(p.screen, 'seed.yaml');
  await p.type(/Up and down move/, '');
  await new Promise((r) => setTimeout(r, 30));
  writeFileSync('seed.yaml', withFact(readFileSync('seed.yaml', 'utf8'), 'market', 'About 14,000 brokers work in the US.').replace(/target: \d+/, 'target: 800000'));
  await p.type(/Just changed[\s\S]*About 14,000 brokers/, 'q');
  await done;
  assert.match(p.text(), /Raising[^\n]*800,000|Raise[^\n]*800,000|\$800,000/);
});
test('it fits every size of window, and says the same in a small one', async () => {
  for (const [c, r] of [[48, 16], [80, 24], [130, 40], [200, 60]]) {
    const p = person(c, r);
    const done = home(p.screen, 'seed.yaml');
    for (const key of ['t', 'p']) { await p.type(/Up and down move/, key); await p.type(/Escape goes back|S saves/, '\x1b'); }
    await p.type(/Up and down move/, 'q');
    await done;
    for (const frame of p.raw().split('\x1b[?2026h\x1b[H').slice(1).map((x) => x.split('\x1b[J')[0])) {
      const lines = frame.split('\r\n');
      assert.ok(lines.length <= r, `${lines.length} lines in a window of ${r}`);
      for (const x of lines) assert.ok(seen(x.replace(/\x1b\[K/g, '')) <= c, x);
    }
  }
  assert.equal(seen('日本 e\u0301'), 6);
  assert.equal(clip('\x1b[1mabcdef\x1b[0m', 4).replace(/\x1b\[\d+m/g, ''), 'abc…');
});
test('an assistant is added next to what is there, and a file it cannot read is left alone', () => {
  mkdirSync('.cursor'); mkdirSync('.vscode');
  writeFileSync('.cursor/mcp.json', '{\n    "mcpServers": { "other": { "command": "x" } },\n    "keep": true\n}\n');
  writeFileSync('.vscode/mcp.json', '// my notes\n{ "servers": {} }');
  const c = plan('cursor', true);
  assert.deepEqual(c.adds, ['seed', 'seedvc']);
  assert.equal(JSON.parse(readFileSync('.cursor/mcp.json', 'utf8')).mcpServers.seed, undefined, 'a plan writes nothing');
  carryOut(c);
  const now = JSON.parse(readFileSync('.cursor/mcp.json', 'utf8'));
  assert.equal(now.keep, true); assert.equal(now.mcpServers.other.command, 'x'); assert.match(now.mcpServers.seedvc.url, /\/mcp$/);
  assert.match(readFileSync('.cursor/mcp.json', 'utf8'), /^ {4}"mcpServers"/m, 'it keeps the spacing of the file');
  assert.equal(plan('cursor', true).text, undefined, 'a second time changes nothing');
  const v = plan('vscode', false);
  assert.match(v.wrong, /left alone[\s\S]*"servers"[\s\S]*seed\.vc/); carryOut(v);
  assert.match(readFileSync('.vscode/mcp.json', 'utf8'), /my notes/);
  assert.match(plan('codex', true).run.join('\n'), /codex mcp add seed --[\s\S]*codex mcp add seedvc --url/);
});
test('the next step is one list, for the window and for a script', () => {
  assert.deepEqual(stepsFor('nothing.yaml').map((x) => x.id), ['start']);
  const s = stepsFor('seed.yaml');
  assert.deepEqual(s.map((x) => x.run), ['seed write', 'seed login']);
  writeFileSync('broken.yaml', 'seed: "0.1"\nventure: 4\n');
  assert.equal(stepsFor('broken.yaml')[0].run, 'seed validate broken.yaml');
});
test('a list that cannot be read is left alone', async () => {
  writeFileSync('loose-ends.json', '{oops');
  const p = person();
  const done = home(p.screen, 'seed.yaml');
  await assert.rejects(done, /cannot be read/);
  assert.ok(existsSync('loose-ends.json') && readFileSync('loose-ends.json', 'utf8') === '{oops');
});
test('the entries for the registry are the size it takes, and every version agrees', () => {
  const read = (f) => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
  const { version, mcpName } = read('package.json');
  for (const f of ['open', 'raise']) { const e = read(`registry/${f}.json`); assert.ok(e.description.length <= 100, `${f}: ${e.description.length}`); assert.equal(e.version, version); assert.match(e.name, /^io\.github\.seedvc\/[a-z]+$/); }
  assert.equal(mcpName, read('registry/open.json').name);
});

test('in a priced round the arrow keys move the valuation, and the rest of the file stays', () => {
  const text = starter('priced-round');
  const d = turn({ file: parse(text).file, row: 1 }, 'right');
  const next = written(text, d.file);
  assert.equal(parse(next).file.round.terms.pre_money_valuation, 9_000_000);
  assert.match(next, /the whole company, before this money/);
  assert.equal(parse(next).file.round.terms.new_pool, 10);
});
