import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { parse as readYaml } from 'yaml';
import * as core from '../dist/core/index.js';
import {
  Fraction, canonicalise, diff, fingerprint, fromLink, moneyShort, parse, preview, runCheck, signReceipt, starter, toLink, today, validate, verifyReceipt,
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
test('an earlier agreement converts at its own terms, whatever they are', () => {
  const next = { valuation: 4_000_000, raise: 1_000_000 };
  const with_ = (o, n) => share(preview({ ...us, outstanding: [o] }, n), 'earlier');
  const cap = { amount: 500_000, valuation_cap: 5_000_000, valuation_basis: 'post-money' };
  assert.equal(with_({ ...cap, discount: 20 }, next), '12.50'); // 500k / (5m x 0.8), and not the 10.00 it would be without the discount
  assert.equal(with_(cap, next), '10.00');
  assert.equal(with_({ amount: 500_000, discount: 20 }, next), '12.50');
  assert.equal(with_({ amount: 500_000 }, next), '10.00');
  // 1/11 of what is left once the new investors have their 10%.
  assert.equal(with_({ ...cap, valuation_basis: 'pre-money' }), '8.18');
  // What an investor gets does not depend on whether their agreement is in this round or an earlier one.
  const pre = { valuation_cap: 5_000_000, valuation_basis: 'pre-money', discount: 15 };
  const uk0 = { ...uk, outstanding: undefined };
  const inRound = preview({ ...uk0, round: { ...uk.round, target: 400_000, terms: { ...pre, longstop_months: 6 } } }, next);
  const carried = preview({ ...uk0, round: { ...uk.round, target: 1, terms: { valuation_cap: 1e12, valuation_basis: 'post-money', longstop_months: 6 } }, outstanding: [{ amount: 400_000, ...pre }] }, next);
  assert.equal(share(inRound, 'new'), share(carried, 'earlier'));
});
test('what cannot be worked out is said, and never dropped', () => {
  const p = preview({ ...us, outstanding: [{ amount: 50_000 }, { amount: 30_000, discount: 20 }, { amount: 20_000, valuation_cap: 2_000_000, valuation_basis: 'post-money', mfn: true, interest: 4.5 }] });
  assert.equal(p.uncounted.length, 3);
  assert.match(p.notes[0], /^Not counted: \$80,000 signed earlier with no cap/);
  assert.match(p.uncounted[1], /\$20,000 .*best terms/);
  assert.match(p.uncounted[2], /Interest on \$20,000/);
  assert.match(core.drawPage({ ...us, outstanding: [{ amount: 50_000 }] }), /Not counted: \$50,000/);
  const loan = edit(uk, { 'round.template': 'local-agreement', 'round.terms.interest': 8 });
  assert.match(preview(loan).notes[0], /8% interest a year is not counted/);
  assert.match(preview(loan).headline, /8% interest a year/);
  const open = edit(uk, { 'round.terms': { longstop_months: 6 } });
  assert.equal(preview(open).holders, null);
  assert.ok(preview(open, { valuation: 4_000_000, raise: 1_000_000 }).holders, 'with a next round, an agreement with no cap has a price');
  assert.equal(core.priced({ valuation_cap: 3_000_000, valuation_basis: 'pre-money', discount: 20, interest: 8, mfn: true }, 'GBP'), 'at a £3 million pre-money cap, with a 20% discount, 8% interest a year and the best later terms');
  assert.equal(core.priced({}, 'GBP'), 'with no cap');
});
const deal = { ...us, round: { template: 'priced-round', currency: 'USD', target: 2_000_000, terms: { pre_money_valuation: 8_000_000, new_pool: 10 } }, outstanding: undefined };
test('a priced round sells the money over the whole, and the pool comes out of the founders', () => {
  const p = preview(deal);
  assert.deepEqual([share(p, 'new'), share(p, 'pool'), share(p, 'existing'), p.cheque.share.percent()], ['20.00', '10.00', '70.00', '0.10']);
  assert.equal(p.headline, 'Raising $2,000,000 in a priced round, at a $8 million pre-money valuation, with a new 10% option pool');
  assert.match(p.notes.at(-1), /every share, every option and the new option pool\. Check that your term sheet/);
  assert.equal(share(preview(edit(deal, { 'round.terms.new_pool': null })), 'existing'), '80.00');
  assert.equal(preview(edit(deal, { 'round.terms.new_pool': 90 })).holders, null);
});
test('a priced round turns everything signed earlier into shares, also what had no cap', () => {
  const with_ = (...outstanding) => preview({ ...deal, outstanding });
  // The cap is better than the price: a tenth of the 70% left for everyone who was there first.
  assert.equal(share(with_({ amount: 500_000, valuation_cap: 5_000_000, valuation_basis: 'post-money' }), 'earlier'), '7.00');
  // No cap, and a discount: 500k / (10m x 0.8). It has a price now, so nothing is left out.
  const open = with_({ amount: 500_000, discount: 20 });
  assert.equal(share(open, 'earlier'), '6.25');
  assert.deepEqual(open.uncounted, []);
  assert.equal(today({ ...deal, outstanding: [{ amount: 500_000, discount: 20 }] }), null, 'before the round it had no price, so there is no picture that hides it');
  assert.equal(share(with_({ amount: 500_000, valuation_cap: 20_000_000, valuation_basis: 'post-money' }), 'earlier'), '5.00', 'a cap above the price does nothing');
  assert.match(with_({ amount: 500_000, mfn: true, interest: 5 }).uncounted.join(' '), /could take the best terms you gave later.*Interest on \$500,000/);
  assert.equal(with_({ amount: 9_000_000 }).holders, null, 'what was signed earlier cannot take more than there is');
});
test('a round after a priced one takes the same part from everybody', () => {
  const p = preview({ ...deal, outstanding: [{ amount: 500_000, valuation_cap: 5_000_000, valuation_basis: 'post-money' }] }, { valuation: 20_000_000, raise: 5_000_000, pool: 5 });
  assert.deepEqual(['new', 'earlier', 'next', 'pool', 'existing'].map((w) => share(p, w)), ['15.00', '5.25', '20.00', '12.50', '47.25']);
  assert.equal(p.holders.reduce((s, h) => s.add(h.share), Fraction.zero).cmp(Fraction.one), 0);
});
test('a priced round is compared, drawn and written like any other', () => {
  const d = diff(deal, edit(deal, { 'round.terms.pre_money_valuation': 10_000_000, 'round.terms.new_pool': 7.5 }));
  assert.deepEqual(d.changes.map((c) => c.sentence), ['Pre-money valuation up from $8 million to $10 million.', 'New option pool down from 10% to 7.5%.']);
  assert.match(core.drawPage(deal), /new shares now, at a set price[\s\S]*nothing signed earlier/);
  assert.equal(core.matchTerms(deal, { pre_money_valuation: 8_000_000, new_pool: 10 }).same, true);
  const post = core.matchTerms(deal, { pre_money_valuation: 6_000_000, new_pool: 10 });
  assert.deepEqual(post.share, { page: '20%', written: '25%' }, 'somebody took the value after the money');
  assert.deepEqual(core.matchTerms(deal, { valuation_cap: 8_000_000, valuation_basis: 'pre-money' }).rows.filter((r) => !r.same).map((r) => r.what), ['Pre-money valuation', 'New option pool', 'Valuation cap', 'Cap counts this round\u2019s money']);
});
test('after a priced round the list follows the country', () => {
  const kinds = (country) => core.duties({ ...deal, venture: { ...deal.venture, country } }, core.daysOf([{ signed_on: '2026-02-03' }])).map((d) => [d.kind, d.due]);
  assert.deepEqual(kinds('US'), [['signed', undefined], ['shares', undefined], ['formd', '2026-02-18']]);
  assert.deepEqual(kinds('GB').map(([k]) => k), ['signed', 'shares', 'register', 'relief', 'certificates']);
  assert.deepEqual(kinds('DE').map(([k]) => k), ['signed', 'shares', 'filings']);
  assert.ok(!core.duties({ ...deal, venture: { ...deal.venture, country: 'GB' } }, core.daysOf([{ signed_on: '2026-02-03' }])).some((d) => /advance subscription/i.test(d.why)));
});
test('a filing day is counted from the first signature, and the SEC moves it off weekends and holidays', () => {
  const formd = (...signed) => core.duties(us, core.daysOf(signed.map((signed_on) => ({ signed_on })))).find((d) => d.kind === 'formd');
  assert.equal(formd('2026-02-03', '2026-01-05').due, '2026-01-20', 'from the first one, whatever the order');
  assert.equal(formd('2026-01-09').due, '2026-01-26', 'a Saturday moves to Monday');
  assert.equal(formd('2026-01-04').due, '2026-01-20', 'a Monday that is a holiday moves to Tuesday');
  assert.equal(formd('2026-06-18').due, '2026-07-06', 'a Friday kept for a holiday, then a weekend');
  const gap = formd('2026-01-05', null);
  assert.equal(gap.due, undefined, 'the missing day could be the first, so no day is given');
  assert.match(gap.why, /do not have that day for every investor/);
  assert.deepEqual(core.usHolidays(2027).sort(), ['2027-01-01', '2027-01-18', '2027-02-15', '2027-05-31', '2027-06-18', '2027-07-05', '2027-09-06', '2027-10-11', '2027-11-11', '2027-11-25', '2027-12-24']);
});
test('each UK agreement has its own last day, from the day it was signed', () => {
  const shares = core.duties(uk, core.daysOf([{ signed_on: '2026-02-12', longstop_months: 6 }, { signed_on: '2026-01-05', longstop_months: 6 }])).find((d) => d.kind === 'shares');
  assert.equal(shares.due, '2026-07-05');
  assert.match(shares.why, /5th July 2026 and the last on 12th August 2026/);
  assert.equal(core.duties(uk, core.daysOf([{ signed_on: '2026-08-31', longstop_months: 6 }])).find((d) => d.kind === 'shares').due, '2027-02-28');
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
    if (i % 3) f.outstanding = Array.from({ length: rnd(1, 5) }, () => ({ amount: rnd(1, 4e5), ...(rnd(0, 4) ? { valuation_cap: rnd(1e6, 2e7), valuation_basis: rnd(0, 2) ? 'post-money' : 'pre-money' } : {}), ...(rnd(0, 2) ? { discount: rnd(1, 50) } : {}) }));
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
test('a company called "R&D *Labs" is not a YAML shortcut', () => good(text('us').replace('Tidewaiter, Inc.', '"R&D *Labs"')));
test('field names from Object do not slip through', () => {
  assert.equal(validate(JSON.parse('{"__proto__":{},"seed":"0.1"}')).file, undefined);
  assert.equal(runCheck('constructor.name >= 1', {}), 'unknown');
});
test('starters are valid', () => { good(starter('us-post-money-safe')); good(starter('uk-advance-subscription', 'O\'Neil "Q" & Co: Ltd')); assert.equal(good(starter('priced-round')).venture.country, 'US'); assert.equal(good(starter('priced-round', 'Kaze KK', 'JP')).round.terms.pre_money_valuation, 800_000_000); });

test('compare: cap up from 4 to 5 million', () => {
  const d = diff(edit(us, { 'round.terms.valuation_cap': 4_000_000 }), us);
  assert.equal(d.changes[0].sentence, 'Valuation cap up from $4 million to $5 million.');
  assert.ok(d.effects.includes('New investors hold 10% instead of 12.5%.'));
});
test('compare: earlier agreements are counted in words', () => {
  const more = { ...us, outstanding: [...(us.outstanding ?? []), { amount: 100_000, valuation_cap: 3_000_000, valuation_basis: 'post-money' }] };
  assert.equal(diff(us, more).changes[0].sentence, '1 earlier agreement added.');
  assert.equal(diff(more, us).changes[0].sentence, '1 earlier agreement removed.');
});
test('compare: effects follow the next round when there is one', () => {
  const next = { valuation: 8_000_000, raise: 2_000_000, pool: 10 };
  const after = preview(edit(us, { 'round.target': 400_000 }), next).holders.find((h) => h.who === 'new').share.short();
  assert.ok(diff(us, edit(us, { 'round.target': 400_000 }), next).effects[0].includes(`${after}%`));
});
test('one misspelt field gives one problem', () => {
  const r = parse(starter('us-post-money-safe').replace('valuation_cap', 'valuation_kap'));
  assert.equal(r.ok, false);
  assert.equal(r.problems.length, 1);
});
test('compare: no change', () => assert.deepEqual(diff(us, us), { changes: [], effects: [] }));
test('money in words', () => {
  assert.deepEqual([moneyShort(5_500_000, 'USD'), moneyShort(1_234_567, 'GBP'), moneyShort(250_000, 'SGD')], ['$5.5 million', '\u00a31,234,567', 'S$250,000']);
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
  const r = await signReceipt({ v: 1, subject: 'tidewaiter', metric: 'revenue.monthly', value: 6240, currency: 'USD', source: 'stripe', method: 'read-only key', read_at: '2027-01-12T09:12:00Z', key: 'test' }, pair.privateKey);
  assert.equal(await verifyReceipt(r, pub), true);
  assert.equal(await verifyReceipt({ ...r, value: 62400 }, pub), false);
  assert.equal(await verifyReceipt(r, 'nonsense'), false);
});
test('fingerprints ignore field order and nothing else', async () => {
  assert.equal(canonicalise({ b: 1, a: [true, null, 'x'] }), '{"a":[true,null,"x"],"b":1}');
  assert.equal(await fingerprint({ a: 1, b: 2 }), await fingerprint({ b: 2, a: 1 }));
  assert.notEqual(await fingerprint({ a: 1 }), await fingerprint({ a: 2 }));
  assert.equal(await fingerprint({ interest: 4.5 }), await fingerprint(JSON.parse('{"interest":4.50}')));
  await assert.rejects(fingerprint({ a: 1.23456 }), /whole numbers/);
  assert.throws(() => canonicalise({ value: 1.5 }), /whole numbers/, 'nothing that is signed holds a decimal');
});

test('every template is a valid file that nobody has to correct', () => {
  const dir = new URL('../examples/templates/', import.meta.url);
  const names = readdirSync(dir);
  assert.equal(names.length, 11);
  for (const n of names) { const r = parse(readFileSync(new URL(n, dir), 'utf8')); assert.ok(r.ok, `${n}: ${JSON.stringify(r.problems)}`); }
});

test('a share reads the way a person would write it', () => {
  assert.equal(new Fraction(1n, 10n).short(), '10');
  assert.equal(new Fraction(1n, 8n).short(), '12.5');
  assert.equal(new Fraction(1n, 3n).short(), '33.33');
  assert.equal(new Fraction(1n).short(), '100');
});
test('today is the company before this round', () => {
  const h = today(us);
  assert.deepEqual(h.map((x) => [x.who, x.share.percent()]), [['earlier', '5.00'], ['existing', '95.00']]);
  assert.equal(today({ ...us, outstanding: [{ amount: 4_000_000, valuation_cap: 3_000_000, valuation_basis: 'post-money' }] }), null);
});

// ---- cap tables in the open format ----
const safe = (id, amount, cap, over = {}, how = {}) => ({ object_type: 'TX_CONVERTIBLE_ISSUANCE', id, security_id: id, custom_id: id, date: '2025-03-01', stakeholder_id: 's', security_law_exemptions: [], convertible_type: 'SAFE', seniority: 1, investment_amount: { amount, currency: 'USD' }, conversion_triggers: [{ trigger_id: 't', type: 'AUTOMATIC_ON_CONDITION', trigger_condition: 'x', conversion_right: { type: 'CONVERTIBLE_CONVERSION_RIGHT', conversion_mechanism: { type: 'SAFE_CONVERSION', conversion_mfn: false, conversion_timing: 'POST_MONEY', ...(cap ? { conversion_valuation_cap: { amount: cap, currency: 'USD' } } : {}), ...how } } }], ...over });
const ocf = (items) => [{ name: 'Manifest.ocf.json', text: JSON.stringify({ file_type: 'OCF_MANIFEST_FILE', issuer: { legal_name: 'Tidewaiter, Inc.' } }) }, { name: 'Transactions.ocf.json', text: JSON.stringify({ file_type: 'OCF_TRANSACTIONS_FILE', items }) }];
test('a cap table export gives the SAFEs that still stand, and says why the others are left out', () => {
  const r = core.readCapTable(ocf([
    safe('SAFE-1', '150000.00', '3000000'), safe('SAFE-2', '50000', '4000000'),
    safe('SAFE-3', '10000', '3000000'), { object_type: 'TX_CONVERTIBLE_CONVERSION', id: 'c', security_id: 'SAFE-3', date: '2025-06-01' },
    safe('SAFE-4', '10000', undefined), safe('SAFE-5', '10000', '3000000', {}, { conversion_timing: 'PRE_MONEY' }), safe('SAFE-9', '10000', '3000000', {}, { conversion_timing: undefined }), safe('SAFE-10', '10000', '3000000', {}, { conversion_discount: '0.125' }), safe('SAFE-6', '10000.50', '3000000'),
    safe('NOTE-1', '10000', '3000000', { convertible_type: 'NOTE' }), safe('NOTE-2', '20000', undefined, { convertible_type: 'NOTE' }, { type: 'CONVERTIBLE_NOTE_CONVERSION', conversion_timing: undefined, conversion_discount: '0.2', interest_rates: [{ rate: '0.055', accrual_start_date: '2026-01-01' }] }), safe('SAFE-7', '10000', '3000000', {}, { conversion_discount: '0.2', conversion_mfn: true }), safe('SAFE-8', '1', '2', { investment_amount: { amount: '1', currency: 'GBP' } }),
  ]), 'USD');
  assert.deepEqual(r.agreements, [{ amount: 150000, valuation_cap: 3000000, valuation_basis: 'post-money' }, { amount: 50000, valuation_cap: 4000000, valuation_basis: 'post-money' },
    { amount: 10000 }, { amount: 10000, valuation_cap: 3000000, valuation_basis: 'pre-money' }, { amount: 20000, discount: 20, interest: 5.5 }, { amount: 10000, valuation_cap: 3000000, valuation_basis: 'post-money', discount: 20, mfn: true }]);
  assert.equal(r.company, 'Tidewaiter, Inc.');
  assert.deepEqual(r.skipped.map((x) => x.name), ['SAFE-3', 'SAFE-9', 'SAFE-10', 'SAFE-6', 'NOTE-1', 'SAFE-8']);
  assert.ok(r.skipped.every((x) => x.why.endsWith('.')));
  assert.match(core.capTableWords(r), /^6 earlier agreements read from the cap table of Tidewaiter, Inc\. 6 left out/);
  assert.throws(() => core.readCapTable([{ name: 'a.json', text: '{"hello":1}' }], 'USD'), /Open Cap Table Format/);
});
test('a zipped cap table is unpacked without any help, and a bad one is refused', async () => {
  const { deflateRawSync } = await import('node:zlib');
  const pack = (files, method = 8) => {
    const [body, index] = [[], []];
    let at = 0;
    for (const { name, text } of files) {
      const n = Buffer.from(name); const raw = Buffer.from(text); const d = method ? deflateRawSync(raw) : raw;
      const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(method, 8); h.writeUInt32LE(d.length, 18); h.writeUInt32LE(raw.length, 22); h.writeUInt16LE(n.length, 26);
      const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(method, 10); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(raw.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(at, 42);
      body.push(h, n, d); index.push(c, n); at += 30 + n.length + d.length;
    }
    const dir = Buffer.concat(index); const e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(dir.length, 12); e.writeUInt32LE(at, 16);
    return new Uint8Array(Buffer.concat([...body, dir, e]));
  };
  for (const m of [0, 8]) assert.equal(core.readCapTable(await core.unzip(pack(ocf([safe('SAFE-1', '150000', '3000000')]), m)), 'USD').agreements.length, 1);
  assert.equal((await core.unzip(pack([{ name: 'readme.txt', text: 'x' }]))).length, 0, 'only json is unpacked');
  await assert.rejects(core.unzip(new Uint8Array([1, 2, 3])), /not a zip/);
  await assert.rejects(core.unzip(pack([{ name: 'big.json', text: ' '.repeat(21_000_000) }])), /larger than 20 MB/);
});

test('goals keep the first day that was said, and nothing disappears', () => {
  const g = (goals) => ({ ...us, goals });
  const v = [
    { number: 1, file: g([{ id: 'a', goal: 'Sign a pilot', by: '2027-01-31' }, { id: 'b', goal: 'Hire two people', by: '2027-02-28' }, { id: 'c', goal: 'Open in Leeds', by: '2027-03-31' }]) },
    { number: 2, file: g([{ id: 'a', goal: 'Sign a paid pilot', by: '2027-03-31' }, { id: 'b', goal: 'Hire two people', by: '2027-02-28' }]) },
    { number: 3, file: g([{ id: 'a', goal: 'Sign a paid pilot', by: '2027-03-31', result: 'met', on: '2027-02-10' }, { id: 'b', goal: 'Hire two people', by: '2027-02-28' }]) },
  ];
  const kept = Object.fromEntries(core.goalsKept(v, '2027-03-02').map((k) => [k.id, k]));
  assert.deepEqual([kept.a.state, kept.a.first, kept.a.was, kept.a.days], ['met', '2027-01-31', 'Sign a pilot', 10], 'late against the first day, however early it is against the new one');
  assert.equal(kept.b.state, 'late');
  assert.deepEqual([kept.c.state, kept.c.since], ['gone', 1]);
  const said = (x, y) => diff(x.file, y.file).changes.find((c) => c.path === 'goals').sentence;
  assert.match(said(v[0], v[1]), /now says “Sign a paid pilot”.*moved from 31st January 2027 to 31st March 2027.*“Open in Leeds” was taken out/);
  assert.match(said(v[1], v[2]), /“Sign a paid pilot” was met on 10th February 2027/);
  assert.equal(diff(v[1].file, v[1].file).changes.length, 0);
});

// ---- loose ends ----
const said = (o) => { const r = core.readSays(o); assert.ok(r.ok, r.wrong); return r.says; };
test('two answers about one person are compared line by line, and nothing is guessed', () => {
  const ours = said({ has: 'options', size: '2 %', written: 'no', made: 'yes', over: 'yes' });
  const theirs = said({ has: 'options', size: '3%', written: 'no', made: 'yes', over: 'yes' });
  assert.deepEqual(core.compare(ours, theirs, 'USD').filter((r) => !r.same), [{ what: 'How much', ours: '2%', theirs: '3%', same: false }]);
  assert.deepEqual(core.looseEnds(ours, theirs, 'USD'), ['different', 'paper']);
  assert.deepEqual(core.looseEnds(ours, ours, 'USD'), ['paper'], 'agreeing does not sign it');
  assert.deepEqual(core.looseEnds(said({ has: 'nothing', made: 'yes', over: 'yes' }), undefined, 'USD'), []);
  assert.ok(core.compare(said({ has: 'shares', size: '2.50%', written: 'yes' }), said({ has: 'shares', size: '2.5%', written: 'yes' }), 'USD').every((r) => r.same), '2.50% and 2.5% are the same');
  const none = core.compare(said({ has: 'shares', written: 'yes' }), said({ has: 'shares', size: '1%', written: 'yes' }), 'USD').find((r) => r.what === 'How much');
  assert.equal(none.ours, 'Not given', 'a gap is never zero');
});
test('an answer that could be read in two ways is refused, with what to change', () => {
  for (const [o, why] of [[{ has: 'lots' }, /Choose one/], [{ has: 'shares', size: 'a few', written: 'yes' }, /percentage/], [{ has: 'shares', size: '1,50%', written: 'yes' }, /percentage/], [{ has: 'shares', size: '120%', written: 'yes' }, /percentage/], [{ has: 'money', amount: '25.5k', written: 'yes' }, /whole number/], [{ has: 'nothing', made: 'yes' }, /signed over/], [{ has: 'options' }, /in writing/]]) assert.match(core.readSays(o).wrong, why);
  const half = core.readSays({ has: 'shares', size: '1%', made: 'yes' }, true);
  assert.deepEqual(core.looseEnds(half.says, undefined, 'USD'), ['unsigned', 'assigned'], 'not sure is never turned into no');
  assert.deepEqual(core.looseEnds(said({ has: 'unsure' }), undefined, 'USD'), ['what']);
  assert.deepEqual(said({ has: 'nothing', size: '5%', cap: '100' }), { has: 'nothing' }, 'what no longer applies is dropped');
});
test('a promise to an earlier investor is remembered, and measured against the round that is open', () => {
  const dana = said({ has: 'money', amount: '250,000', cap: '5,000,000', written: 'yes', rights: 'terms,invest' });
  const at = (cap) => core.promises(dana, undefined, { cap, currency: 'USD' }).map((p) => p.words).join(' ');
  assert.match(at(4_000_000), /Your cap is now \$4,000,000, and theirs is \$5,000,000/);
  assert.match(at(12_000_000), /Check before you offer/);
  assert.match(at(12_000_000), /Offer it to them before you close/);
});

test('the list of publishers says who, links to them, and is the one in the docs', () => {
  const page = readFileSync(new URL('../docs/where.md', import.meta.url), 'utf8');
  for (const c of core.COUNTRIES) {
    assert.match(c.code, /^[A-Z]{2}$/);
    assert.ok(page.includes(`## ${c.name}\n`));
    for (const p of c.list) {
      assert.match(p.url, /^https:\/\//);
      assert.ok(page.includes(`| ${core.JOBS[p.job]} | [${p.by}](${p.url})`), `${c.name}: ${p.by}`);
      assert.ok(page.includes(p.what) && (!p.ask || page.includes(p.ask)), `${c.name}: the words for ${p.by}`);
    }
  }
  assert.equal((page.match(/^\| .*\]\(https/gm) ?? []).length, core.COUNTRIES.reduce((n, c) => n + c.list.length, 0));
  assert.match(core.whereWords(core.countryOf('jp')), /Coral Capital[\s\S]*What to file afterwards: we have not read a source yet/);
  assert.equal(core.countryOf('XX'), undefined);
  const local = core.duties(edit(uk, { 'venture.country': 'NL', 'round.template': 'local-agreement' }), { turns: [] }).find((d) => d.kind === 'filings');
  assert.match(local.source, /kvk\.nl/);
  assert.equal(local.due, undefined, 'we point to the page and give no day');
});

test('a company in yen or won gets figures that make sense there', () => {
  assert.deepEqual([core.scaleOf('USD'), core.scaleOf('BRL'), core.scaleOf('JPY'), core.scaleOf('XXX')], [1, 5, 100, 1]);
  assert.deepEqual([core.chequeOf('USD'), core.chequeOf('BRL'), core.chequeOf('INR'), core.chequeOf('KRW')], [10_000, 10_000, 1_000_000, 10_000_000]);
  const won = parse(core.starter('local-agreement', 'Koto', 'KR')).file;
  assert.deepEqual([won.round.currency, won.round.target, won.round.terms.valuation_cap], ['KRW', 500_000_000, 5_000_000_000]);
  const p = preview(won);
  assert.equal(p.cheque.amount, 10_000_000);
  assert.equal(p.cheque.share.percent(3), p.tenThousand.mul(new Fraction(1000)).percent(3));
  assert.match(core.drawPage(won), /₩10,000,000 buys 0\.182%/);
  // The old ladder stopped at 90 million, so arrow keys and sliders had nowhere to go.
  assert.ok(core.amounts(1_000_000_000, 50_000_000_000).length > 15);
  assert.equal(core.moneyShort(5_000_000_000, 'KRW'), '₩5 billion');
  assert.equal(core.money(500_000, 'THB'), '500,000 THB');
});

test('a guess about the next round that is far too low is not blamed on the terms', () => {
  assert.match(preview(us, { valuation: 100_000, raise: 1_000_000 }).notes[0], /With that next round.*Raise the next round’s valuation/);
});

test('an amount in another currency is not called up or down', () => {
  const yen = structuredClone(us);
  Object.assign(yen.round, { currency: 'JPY', target: us.round.target * 100 });
  const said = core.diff(us, yen).changes.map((c) => c.sentence).join(' ');
  assert.match(said, /Currency changed from USD to JPY/);
  assert.match(said, /Target changed from \$/);
  assert.ok(!/ (up|down) from/.test(said), said);
});
