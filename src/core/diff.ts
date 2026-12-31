import { dayWords, money, moneyShort } from './format.js';
import { preview, type NextRound } from './preview.js';
import type { Goal, SeedFile } from './types.js';
import { TEMPLATES } from './validate.js';

export interface Change { path: string; label: string; before: string; after: string; sentence: string }
export interface Diff { changes: Change[]; effects: string[] }

const LABELS: Record<string, string> = {
  'venture.name': 'Company name', 'venture.country': 'Country', 'venture.entity': 'Company type', 'venture.registration': 'Registration',
  'venture.website': 'Website', 'venture.summary': 'Summary', 'round.template': 'Agreement', 'round.currency': 'Currency',
  'round.target': 'Target', 'round.minimum_ticket': 'Smallest investment', 'round.terms.valuation_cap': 'Valuation cap',
  'round.terms.valuation_basis': 'Cap basis', 'round.terms.discount': 'Discount', 'round.terms.mfn': 'Best later terms',
  'round.terms.longstop_months': 'Longstop', 'round.terms.interest': 'Interest', 'cap_table.file': 'Cap table file',
  'round.terms.pre_money_valuation': 'Pre-money valuation', 'round.terms.new_pool': 'New option pool',
};
const MONEY = new Set(['round.target', 'round.minimum_ticket', 'round.terms.valuation_cap', 'round.terms.pre_money_valuation']);

/** Compares two versions in plain English, then says what the change does to ownership, now or after a next round. */
export function diff(a: SeedFile, b: SeedFile, next?: NextRound): Diff {
  const changes: Change[] = [];
  for (const [path, label] of Object.entries(LABELS)) {
    const x = read(a, path);
    const y = read(b, path);
    if (x === y) continue;
    const before = show(path, x, a);
    const after = show(path, y, b);
    // Five million dollars is not less than five hundred million yen, so a new currency has no up or down.
    const same = !MONEY.has(path) || a.round.currency === b.round.currency;
    const up = same && typeof x === 'number' && typeof y === 'number' ? (y > x ? ' up' : ' down') : '';
    const sentence = x === undefined ? `${label} added: ${after}.` : y === undefined ? `${label} removed. It was ${before}.` : `${label}${up || ' changed'} from ${before} to ${after}.`;
    changes.push({ path, label, before, after, sentence });
  }
  for (const [key, label] of [['outstanding', 'earlier agreement'], ['facts', 'fact'], ['checks', 'check']] as const) {
    const x = a[key] ?? [];
    const y = b[key] ?? [];
    if (JSON.stringify(x) === JSON.stringify(y)) continue;
    const n = y.length - x.length;
    const many = (k: number) => `${k} ${label}${k === 1 ? '' : 's'}`;
    const plural = label[0]!.toUpperCase() + label.slice(1) + 's';
    changes.push({ path: key, label: plural, before: String(x.length), after: String(y.length), sentence: n > 0 ? `${many(n)} added.` : n < 0 ? `${many(-n)} removed.` : `${plural} edited.` });
  }

  const goals = goalChanges(a.goals ?? [], b.goals ?? []);
  if (goals.length) changes.push({ path: 'goals', label: 'Goals', before: String(a.goals?.length ?? 0), after: String(b.goals?.length ?? 0), sentence: goals.join(' ') });

  const effects: string[] = [];
  const p = preview(a, next);
  const q = preview(b, next);
  if (p.holders && q.holders) {
    for (const [who, words] of [['new', 'New investors hold'], ['earlier', 'Earlier investors hold'], ['existing', 'You and existing holders keep']] as const) {
      const x = p.holders.find((h) => h.who === who)?.share;
      const y = q.holders.find((h) => h.who === who)?.share;
      if (x && y && x.percent() !== y.percent()) effects.push(`${words} ${y.short()}% instead of ${x.short()}%.`);
    }
    if (p.cheque && q.cheque && a.round.currency === b.round.currency && p.cheque.share.percent(3) !== q.cheque.share.percent(3)) {
      effects.push(`${money(q.cheque.amount, b.round.currency)} buys ${q.cheque.share.short(3)}% instead of ${p.cheque.share.short(3)}%.`);
    }
  }
  return { changes, effects };
}

/** Says what happened to each goal, because "1 goal edited" would hide the day that moved. */
function goalChanges(x: Goal[], y: Goal[]): string[] {
  const before = new Map(x.map((g) => [g.id, g]));
  const after = new Set(y.map((g) => g.id));
  const added = y.filter((g) => !before.has(g.id));
  const out = added.length > 3 ? [`${added.length} goals added.`] : added.map((g) => `New goal: ${bare(g.goal)}, by ${dayWords(g.by)}.`);
  for (const g of y) {
    const was = before.get(g.id);
    if (!was || JSON.stringify(was) === JSON.stringify(g)) continue;
    const name = `“${bare(g.goal)}”`;
    if (was.goal !== g.goal) out.push(`The goal “${bare(was.goal)}” now says ${name}.`);
    if (was.by !== g.by) out.push(`${name} moved from ${dayWords(was.by)} to ${dayWords(g.by)}.`);
    if (was.result !== g.result) out.push(g.result === 'met' ? `${name} was met on ${dayWords(g.on!)}.` : g.result ? `${name} was ${g.result}.` : `${name} is open again.`);
    else if (was.on !== g.on) out.push(`${name} now says it was met on ${dayWords(g.on!)}.`);
    else if (was.note !== g.note && was.goal === g.goal && was.by === g.by) out.push(`The note on ${name} changed.`);
  }
  for (const g of x) if (!after.has(g.id)) out.push(`The goal “${bare(g.goal)}” was taken out.`);
  return out;
}
const bare = (s: string): string => s.trim().replace(/\.$/, '');

function read(file: SeedFile, path: string): string | number | boolean | undefined {
  let v: unknown = file;
  for (const k of path.split('.')) v = (v as Record<string, unknown> | undefined)?.[k];
  return v as string | number | boolean | undefined;
}

function show(path: string, v: string | number | boolean | undefined, file: SeedFile): string {
  if (v === undefined) return 'not set';
  if (MONEY.has(path)) return moneyShort(v as number, file.round.currency);
  if (path === 'round.terms.discount' || path === 'round.terms.new_pool') return `${v}%`;
  if (path === 'round.terms.interest') return `${v}% a year`;
  if (path === 'round.terms.longstop_months') return `${v} months`;
  if (path === 'round.template') return TEMPLATES[v as keyof typeof TEMPLATES].name;
  return v === true ? 'yes' : String(v);
}
