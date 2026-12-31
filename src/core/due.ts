import { dayWords } from './format.js';
import { pointerFor } from './places.js';
import type { SeedFile } from './types.js';

/**
 * What has to happen after a round closes. The founder says what is done, and the investors see the same list.
 * A day is only ever worked out from a day that the founder gave, by a rule on an official page. Everything else has no day.
 */
export type DutyKind = 'signed' | 'shares' | 'register' | 'relief' | 'certificates' | 'formd' | 'filings';
export type DutyState = 'open' | 'sent' | 'done' | 'none';
export interface Duty { kind: DutyKind; title: string; why: string; /** The last day for it, as year, month, day. */ due?: string | undefined; source?: string | undefined; state: DutyState; on?: string | undefined; /** Whether it can be sent and then wait for somebody else. */ waits?: string | undefined }
export type Marked = Partial<Record<DutyKind, { state: Exclude<DutyState, 'open'>; on?: string | undefined }>>;

/** A month later on the same day, or the last day of that month. */
export function monthsAfter(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0));
  return new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), Math.min(d, last.getUTCDate()))).toISOString().slice(0, 10);
}
export const daysAfter = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

const isoDay = (y: number, month: number, day: number): string => new Date(Date.UTC(y, month - 1, day)).toISOString().slice(0, 10);
const weekday = (day: string): number => new Date(`${day}T00:00:00Z`).getUTCDay();
/** The nth Monday, Thursday and so on of a month. The last one is n = -1. */
const nth = (y: number, month: number, wanted: number, n: number): string => {
  if (n < 0) { const last = isoDay(y, month + 1, 0); return daysAfter(last, -((weekday(last) - wanted + 7) % 7)); }
  return isoDay(y, month, 1 + ((wanted - weekday(isoDay(y, month, 1)) + 7) % 7) + 7 * (n - 1));
};
/** Days when the SEC is closed for a federal holiday. One that falls on a Sunday is kept on the Monday, and one on a Saturday on the Friday. New Year is not moved back into December, because a day that is too early does no harm and one that is too late does. */
export function usHolidays(y: number): string[] {
  const kept = (day: string): string => (weekday(day) === 0 ? daysAfter(day, 1) : weekday(day) === 6 ? daysAfter(day, -1) : day);
  return [
    ...[isoDay(y, 1, 1), isoDay(y, 6, 19), isoDay(y, 7, 4), isoDay(y, 11, 11), isoDay(y, 12, 25)].map(kept),
    nth(y, 1, 1, 3), nth(y, 2, 1, 3), nth(y, 5, 1, -1), nth(y, 9, 1, 1), nth(y, 10, 1, 2), nth(y, 11, 4, 4),
  ];
}
/** The SEC moves a last day that falls on a weekend or a holiday to the next working day. No other rule here does that, so nothing else uses it. */
export function secDay(day: string): string {
  let d = day;
  while (weekday(d) % 6 === 0 || usHolidays(Number(d.slice(0, 4))).includes(d)) d = daysAfter(d, 1);
  return d;
}

/** The days a founder gave, one for each investor. Rules count from different ones, so they are never mixed. */
export interface Days {
  /** When the first investor was bound to invest. Missing if we do not have the day for every investor, because the missing one could be the first. */
  first?: string | undefined;
  /** The last day in each agreement, counted from the day that one was signed. */
  turns: string[];
}
/** The days that matter, from what was written down about each investor. */
export function daysOf(list: { signed_on: string | null; longstop_months?: number | undefined }[]): Days {
  const signed = list.flatMap((x) => (x.signed_on ? [x.signed_on] : [])).sort();
  return {
    ...(signed.length && signed.length === list.length ? { first: signed[0] } : {}),
    turns: list.flatMap((x) => (x.signed_on && x.longstop_months ? [monthsAfter(x.signed_on, x.longstop_months)] : [])).sort(),
  };
}

const SIGNED = { kind: 'signed', title: 'Every investor has a signed copy', why: 'The agreement itself, signed by both sides.' } as const;
export function duties(file: SeedFile, days: Days, marked: Marked = {}): Duty[] {
  const { template, terms } = file.round;
  const shares = marked.shares?.state === 'done' ? marked.shares.on : undefined;
  const there = pointerFor(file.venture.country, 'filing');
  const [turn, last] = [days.turns[0], days.turns.at(-1)];
  // New shares are the same thing to file wherever the money came from, so a priced round follows the country and not the agreement.
  const now = template === 'priced-round';
  const rules = now ? ({ GB: 'uk-advance-subscription', US: 'us-post-money-safe' } as Record<string, string>)[file.venture.country] ?? 'local-agreement' : template;
  const ISSUED = { kind: 'shares', title: 'Shares issued', why: 'Every investor has their new shares, and so has everybody whose earlier agreement turned into shares in this round.' } as const;
  const list: Omit<Duty, 'state' | 'on'>[] = rules === 'uk-advance-subscription' ? [
    SIGNED,
    now ? ISSUED : { kind: 'shares', title: 'Shares issued', why: `An advance subscription turns into shares at the next round, or on the last day in the agreement.${terms.longstop_months ? ` Yours gives ${terms.longstop_months} months from the day it was signed.` : ''}${turn && last !== turn ? ` The first agreement gets there on ${dayWords(turn)} and the last on ${dayWords(last!)}.` : ''}`, ...(turn ? { due: turn } : {}), source: 'https://www.gov.uk/hmrc-internal-manuals/venture-capital-schemes-manual/vcm33025' },
    { kind: 'register', title: 'Companies House told about the shares', why: 'Form SH01, within one month of issuing them. If you issue shares on more than one day, each day has its own month.', ...(shares ? { due: monthsAfter(shares, 1) } : {}), source: 'https://www.gov.uk/government/publications/life-of-a-company-event-driven-filings/life-of-a-company-part-2-event-driven-filings' },
    { kind: 'relief', title: 'Tax relief form sent to HMRC', why: 'Only if you offered SEIS or EIS. SEIS1 can go once the company has traded for four months, or spent 70% of the money.', waits: 'HMRC', source: 'https://www.gov.uk/guidance/venture-capital-schemes-apply-to-use-the-seed-enterprise-investment-scheme' },
    { kind: 'certificates', title: 'Tax certificates sent to investors', why: 'Investors need form SEIS3 or EIS3 before they can claim. HMRC sends them to the company first.', source: 'https://www.gov.uk/guidance/venture-capital-schemes-tax-relief-for-investors' },
  ] : rules === 'us-post-money-safe' ? [
    SIGNED,
    ...(now ? [ISSUED] : []),
    { kind: 'formd', title: 'Form D filed with the SEC', why: `If you rely on Regulation D, within 15 days of the first sale. That is the day the first investor was bound to invest, even if the money arrived later.${days.first ? '' : ' We do not have that day for every investor, so count it yourself.'} Ask your lawyer about notices to states.`, ...(days.first ? { due: secDay(daysAfter(days.first, 15)) } : {}), source: 'https://www.sec.gov/resources-small-businesses/exempt-offerings/filing-form-d-notice' },
  ] : [
    SIGNED,
    ...(now ? [ISSUED] : []),
    { kind: 'filings', title: 'Filed where the company is registered', why: `Ask your lawyer or notary what has to be filed, and by when.${there ? ` ${there.by} has a page on it: ${there.what[0]!.toLowerCase()}${there.what.slice(1)}.` : ''}`, ...(there ? { source: there.url } : {}) },
  ];
  return list.map((d) => ({ ...d, state: marked[d.kind]?.state ?? 'open', on: marked[d.kind]?.on }));
}
/** The ones that still need somebody, soonest first. */
export const stillDue = (list: Duty[]): Duty[] => list.filter((d) => d.state === 'open').sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'));

/** Where an investor says they are. Nothing here is an order, a promise or an amount. */
export const STANDS = {
  reading: { investor: 'Still reading', founder: 'Still reading' },
  talk: { investor: 'I would like to talk', founder: 'Would like to talk' },
  later: { investor: 'Not now. Keep me posted', founder: 'Not now, and wants to follow' },
  no: { investor: 'This is not for me', founder: 'Not for them' },
} as const;
export type Stand = keyof typeof STANDS;
