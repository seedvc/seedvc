import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { parse as readYaml } from 'yaml';
import {
  Fraction, canonicalise, diff, fingerprint, fromLink, moneyShort, parse, preview, runCheck, signReceipt, starter, toLink, validate, verifyReceipt,
} from '../dist/core/index.js';

const text = (n) => readFileSync(new URL(`../examples/${n}.yaml`, import.meta.url), 'utf8');
const good = (t) => { const r = parse(t); assert.ok(r.ok, JSON.stringify(r.problems)); return r.file; };
const us = good(text('us'));
const uk = good(text('uk'));
const share = (p, who) => p.holders.find((h) => h.who === who)?.share.percent();
const edit = (file, patch) => {
  const f = structuredClone(file);
  for (const [path, v] of Object.entries(patch)) {
    const keys = path.split('.');
    const last = keys.pop();
    const o = keys.reduce((x, k) => x[k], f);
    if (v === null) delete o[last]; else o[last] = v;
  }
  return f;
};

test('conformance cases', async (t) => {
  const { cases } = JSON.parse(readFileSync(new URL('./conformance.json', import.meta.url), 'utf8'));
  for (const c of cases) {
    await t.test(c.name, () => {
      const r = validate(edit(readYaml(text(c.base)), c.patch));
      assert.equal(Boolean(r.file), c.valid, JSON.stringify(r.problems));
      if (c.path) assert.ok(r.problems.some((p) => p.path === c.path), `expected a problem at ${c.path}, got ${r.problems.map((p) => p.path)}`);
      for (const p of r.problems) assert.ok(p.message && p.fix, 'every problem says how to fix it');
    });
  }
});

test('the US example splits 10, 5 and 85', () => {
  const p = preview(us);
  assert.deepEqual([share(p, 'new'), share(p, 'earlier'), share(p, 'existing'), p.tenThousand.percent()], ['10.00', '5.00', '85.00', '0.20']);
  assert.equal(p.headline, 'Raising $500,000 at a $5 million post-money cap');
});
test('the UK example, pre-money, gives new investors 4.76', () => assert.equal(share(preview(uk), 'new'), '4.76'));
test('the same UK terms, post-money, give 5.00', () => assert.equal(share(preview(edit(uk, { 'round.terms.valuation_basis': 'post-money' })), 'new'), '5.00'));

test('next round: a SAFE converts at the cap when the price is higher', () => {
  // 10% of the 80% left after a next round that takes 20%.
  assert.equal(share(preview(us, { valuation: 8_000_000, raise: 2_000_000 }), 'new'), '8.00');
});
test('next round: a SAFE converts at the round price when the price is below the cap', () => {
  const p = preview(edit(us, { outstanding: null }), { valuation: 4_000_000, raise: 1_000_000 });
  assert.equal(share(p, 'new'), '10.00'); // 500k of a 5m company
  assert.ok(p.notes.some((n) => n.includes('the cap does nothing')));
});
test('next round: a discount-only SAFE is priced from the round', () => {
  const d = edit(us, { 'round.terms': { discount: 20 }, outstanding: null });
  assert.equal(preview(d).holders, null);
  assert.equal(share(preview(d, { valuation: 8_000_000, raise: 2_000_000 }), 'new'), '6.25'); // 500k / (10m x 0.8)
});
test('impossible terms are refused, not drawn', () => {
  assert.equal(preview(edit(us, { 'round.target': 5_000_000 })).holders, null);
  assert.equal(preview(us, { valuation: 1_000_000, raise: 9_000_000, pool: 10 }).holders, null);
});
test('shares always add up to exactly one', () => {
  let seed = 7;
  const rnd = (a, b) => { seed = (seed * 48271) % 2147483647; return a + (seed % (b - a)); };
  let drawn = 0;
  for (let i = 0; i < 2000; i++) {
    const f = edit(i % 2 ? us : uk, { 'round.target': rnd(1, 3e6), 'round.terms.valuation_cap': rnd(1e6, 3e7) });
    if (i % 3) f.outstanding = Array.from({ length: rnd(1, 5) }, () => ({ amount: rnd(1, 4e5), valuation_cap: rnd(1e6, 2e7), valuation_basis: 'post-money' }));
    const p = preview(f, i % 5 ? { valuation: rnd(1e6, 5e7), raise: rnd(1e5, 9e6), pool: rnd(0, 15) } : undefined);
    if (!p.holders) continue;
    drawn++;
    assert.equal(p.holders.reduce((s, h) => s.add(h.share), Fraction.zero).cmp(Fraction.one), 0);
  }
  assert.ok(drawn > 1000);
});

test('problems point at the right line', () => {
  const r = parse(text('us').replace('target: 500000', 'target: "$500,000"'));
  const p = r.problems[0];
  assert.equal(text('us').split('\n')[p.line - 1].trim(), 'target: 500000');
  assert.match(p.fix, /Write 500000/);
});
test('typing slips get a suggestion', () => {
  assert.match(parse(text('us').replace('valuation_cap:', 'valuation_cpa:')).problems.map((p) => p.fix).join(' '), /valuation_cap/);
});
test('unsafe or unreadable YAML is refused', () => {
  for (const bad of ['', 'a: [1', 'seed: "0.1"\nseed: "0.1"', 'x: &a 1\ny: *a', 'x: !!js/function "f"', '- 1', 'x: '.padEnd(70_000, 'y')]) {
    const r = parse(bad);
    assert.equal(r.ok, false, JSON.stringify(bad.slice(0, 20)));
    assert.ok(r.problems[0].fix);
  }
});
test('a company called "R&D *Labs" is not a YAML shortcut', () => good(text('us').replace('Fernhill Labs, Inc.', '"R&D *Labs"')));
test('field names from Object do not slip through', () => {
  assert.equal(validate(JSON.parse('{"__proto__":{},"seed":"0.1"}')).file, undefined);
  assert.equal(runCheck('constructor.name >= 1', {}), 'unknown');
});
test('starters are valid', () => { good(starter('us-post-money-safe')); good(starter('uk-advance-subscription', 'O\'Neil "Q" & Co: Ltd')); });

test('compare: cap up from 4 to 5 million', () => {
  const d = diff(edit(us, { 'round.terms.valuation_cap': 4_000_000 }), us);
  assert.equal(d.changes[0].sentence, 'Valuation cap up from $4 million to $5 million.');
  assert.ok(d.effects.includes('New investors hold 10.00% instead of 12.50%.'));
});
test('compare: earlier agreements are counted in words', () => {
  const more = { ...us, outstanding: [...(us.outstanding ?? []), { amount: 100_000, valuation_cap: 3_000_000, valuation_basis: 'post-money' }] };
  assert.equal(diff(us, more).changes[0].sentence, '1 earlier agreement added.');
  assert.equal(diff(more, us).changes[0].sentence, '1 earlier agreement removed.');
});
test('compare: effects follow the next round when there is one', () => {
  const next = { valuation: 8_000_000, raise: 2_000_000, pool: 10 };
  const after = preview(edit(us, { 'round.target': 400_000 }), next).holders.find((h) => h.who === 'new').share.percent();
  assert.ok(diff(us, edit(us, { 'round.target': 400_000 }), next).effects[0].includes(`${after}%`));
});
test('one misspelt field gives one problem', () => {
  const r = parse(starter('us-post-money-safe').replace('valuation_cap', 'valuation_kap'));
  assert.equal(r.ok, false);
  assert.equal(r.problems.length, 1);
});
test('compare: no change', () => assert.deepEqual(diff(us, us), { changes: [], effects: [] }));
test('money in words', () => {
  assert.deepEqual([moneyShort(5_500_000, 'USD'), moneyShort(1_234_567, 'GBP'), moneyShort(250_000, 'SGD')], ['$5.5 million', '\u00a31,234,567', '250,000 SGD']);
});

test('links survive a round trip and refuse nonsense', () => {
  const f = edit(us, { 'venture.name': 'Caf\u00e9 \u{1F331} Ltd' });
  assert.deepEqual(fromLink(toLink(f)), f);
  for (const bad of ['', '#v1.', '#v1.%%%', '#v1.e30', '#v2.e30', `#v1.${'A'.repeat(20_000)}`]) assert.equal(fromLink(bad), undefined);
});

test('checks compare and never run code', () => {
  const now = new Date('2027-01-02');
  const f = { 'revenue.monthly': { state: 'proven', value: 6240, expires: '2027-01-03' }, 'team.size': { state: 'claimed', value: 4 } };
  assert.equal(runCheck('revenue.monthly >= 5000', f, now), 'passing');
  assert.equal(runCheck('revenue.monthly >= 10000', f, now), 'waiting');
  assert.equal(runCheck('team.size >= 4', f, now), 'unknown');
  assert.equal(runCheck('revenue.monthly >= 5000', f, new Date('2027-02-01')), 'unknown');
  assert.throws(() => runCheck('process.exit()', f, now));
});
test('receipts: one changed digit fails', async () => {
  const pair = await crypto.subtle.generateKey('Ed25519', true, ['sign', 'verify']);
  const pub = Buffer.from(await crypto.subtle.exportKey('raw', pair.publicKey)).toString('base64');
  const r = await signReceipt({ v: 1, subject: 'fernhill-labs', metric: 'revenue.monthly', value: 6240, currency: 'USD', source: 'stripe', method: 'read-only key', read_at: '2027-01-12T09:12:00Z', key: 'test' }, pair.privateKey);
  assert.equal(await verifyReceipt(r, pub), true);
  assert.equal(await verifyReceipt({ ...r, value: 62400 }, pub), false);
  assert.equal(await verifyReceipt(r, 'nonsense'), false);
});
test('fingerprints ignore field order and nothing else', async () => {
  assert.equal(canonicalise({ b: 1, a: [true, null, 'x'] }), '{"a":[true,null,"x"],"b":1}');
  assert.equal(await fingerprint({ a: 1, b: 2 }), await fingerprint({ b: 2, a: 1 }));
  assert.notEqual(await fingerprint({ a: 1 }), await fingerprint({ a: 2 }));
  await assert.rejects(fingerprint({ a: 1.5 }));
});

test('every template is a valid file that nobody has to correct', () => {
  const dir = new URL('../examples/templates/', import.meta.url);
  const names = readdirSync(dir);
  assert.equal(names.length, 8);
  for (const n of names) { const r = parse(readFileSync(new URL(n, dir), 'utf8')); assert.ok(r.ok, `${n}: ${JSON.stringify(r.problems)}`); }
});
