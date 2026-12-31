import { money, moneyShort } from './format.js';
import { preview } from './preview.js';
import type { Basis, SeedFile } from './types.js';

/** What an agreement says, typed in by whoever has it in front of them. Leave out what it does not mention. */
export interface Written { valuation_cap?: number; valuation_basis?: Basis; discount?: number; mfn?: boolean; interest?: number; longstop_months?: number; pre_money_valuation?: number; new_pool?: number }
export interface Match {
  same: boolean;
  rows: { what: string; page: string; written: string; same: boolean }[];
  /** What new investors would own by each, if the two give a different answer. */
  share?: { page: string; written: string };
}
const BASIS: Record<Basis, string> = { 'post-money': 'Yes', 'pre-money': 'No' };

/** Puts a published version beside the agreement that was written from it. It compares figures, and has no view on the rest of the document. */
export function matchTerms(file: SeedFile, w: Written): Match {
  const t = file.round.terms;
  const cash = (n?: number): string => (n === undefined ? 'None' : moneyShort(n, file.round.currency));
  const row = (what: string, a: string, b: string): Match['rows'][0] => ({ what, page: a, written: b, same: a === b });
  const price = !!(t.pre_money_valuation || w.pre_money_valuation);
  const later = !t.pre_money_valuation || !!w.valuation_cap;
  const rows = [
    ...(price ? [{ ...row('Pre-money valuation', cash(t.pre_money_valuation), cash(w.pre_money_valuation)), same: t.pre_money_valuation === w.pre_money_valuation }, row('New option pool', t.new_pool ? `${t.new_pool}%` : 'None', w.new_pool ? `${w.new_pool}%` : 'None')] : []),
    // Two figures that round to the same words are still two figures.
    ...(later ? [{ ...row('Valuation cap', cash(t.valuation_cap), cash(w.valuation_cap)), same: t.valuation_cap === w.valuation_cap }] : []),
    ...(t.valuation_cap || w.valuation_cap ? [row('Cap counts this round\u2019s money', t.valuation_basis ? BASIS[t.valuation_basis] : 'Not said', w.valuation_basis ? BASIS[w.valuation_basis] : 'Not said')] : []),
    ...(later || w.discount ? [row('Discount', t.discount ? `${t.discount}%` : 'None', w.discount ? `${w.discount}%` : 'None')] : []),
    ...(t.interest || w.interest ? [row('Interest a year', t.interest ? `${t.interest}%` : 'None', w.interest ? `${w.interest}%` : 'None')] : []),
    ...(t.mfn || w.mfn ? [row('Best later terms', t.mfn ? 'Yes' : 'No', w.mfn ? 'Yes' : 'No')] : []),
    ...(t.longstop_months || w.longstop_months ? [row('Turns into shares within', t.longstop_months ? `${t.longstop_months} months` : 'Not said', w.longstop_months ? `${w.longstop_months} months` : 'Not said')] : []),
  ];
  const { valuation_cap, valuation_basis, discount, mfn, interest, longstop_months, pre_money_valuation, new_pool } = w;
  const other: SeedFile = { ...file, round: { ...file.round, terms: { ...(valuation_cap ? { valuation_cap } : {}), ...(valuation_basis ? { valuation_basis } : {}), ...(discount ? { discount } : {}), ...(mfn ? { mfn } : {}), ...(interest ? { interest } : {}), ...(longstop_months ? { longstop_months } : {}), ...(pre_money_valuation ? { pre_money_valuation } : {}), ...(new_pool ? { new_pool } : {}) } } };
  const sold = (f: SeedFile): string | undefined => (f.round.terms.valuation_cap && !f.round.terms.valuation_basis ? undefined : preview(f).holders?.find((h) => h.who === 'new')?.share.short());
  const [a, b] = [sold(file), sold(other)];
  return { same: rows.every((r) => r.same), rows, ...(a && b && a !== b ? { share: { page: `${a}%`, written: `${b}%` } } : {}) };
}
/** The same answer as text, for a chat or a terminal. */
export function matchWords(file: SeedFile, m: Match): string {
  const wrong = m.rows.filter((r) => !r.same);
  return [
    m.same ? 'These figures are the same as on the page.' : `${wrong.length === 1 ? 'One figure is' : `${wrong.length} figures are`} different.`,
    ...m.rows.map((r) => `${r.what}: ${r.page} on the page, ${r.written} in the agreement${r.same ? '' : '  <- different'}`),
    ...(m.share ? [`For ${money(file.round.target, file.round.currency)}, new investors would own ${m.share.page} by the page and ${m.share.written} by the agreement.`] : []),
    'This compares figures only. A lawyer says if the agreement is right.',
  ].join('\n');
}
