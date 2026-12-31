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

const SIGNED = { kind: 'signed', title: 'Every investor has a signed copy', why: 'The agreement itself, signed by both sides.' } as const;
export function duties(file: SeedFile, /** The day the first money arrived. */ first: string, marked: Marked = {}): Duty[] {
  const { template, terms } = file.round;
  const shares = marked.shares?.state === 'done' ? marked.shares.on : undefined;
  const list: Omit<Duty, 'state' | 'on'>[] = template === 'uk-advance-subscription' ? [
    SIGNED,
    { kind: 'shares', title: 'Shares issued', why: `An advance subscription turns into shares at the next round, or on the last day in the agreement.${terms.longstop_months ? ` Yours gives ${terms.longstop_months} months.` : ''}`, ...(terms.longstop_months ? { due: monthsAfter(first, terms.longstop_months) } : {}) },
    { kind: 'register', title: 'Companies House told about the shares', why: 'Form SH01, within one month of issuing them.', ...(shares ? { due: monthsAfter(shares, 1) } : {}), source: 'https://www.gov.uk/government/publications/life-of-a-company-event-driven-filings/life-of-a-company-part-2-event-driven-filings' },
    { kind: 'relief', title: 'Tax relief form sent to HMRC', why: 'Only if you offered SEIS or EIS. SEIS1 can go once the company has traded for four months, or spent 70% of the money.', waits: 'HMRC', source: 'https://www.gov.uk/guidance/venture-capital-schemes-apply-to-use-the-seed-enterprise-investment-scheme' },
    { kind: 'certificates', title: 'Tax certificates sent to investors', why: 'Investors need form SEIS3 or EIS3 before they can claim. HMRC sends them to the company first.', source: 'https://www.gov.uk/guidance/venture-capital-schemes-tax-relief-for-investors' },
  ] : template === 'us-post-money-safe' ? [
    SIGNED,
    { kind: 'formd', title: 'Form D filed with the SEC', why: 'If you rely on Regulation D, within 15 days of the first sale. That is the day the first investor was committed, which can be before the money arrived. Ask your lawyer about notices to states.', due: daysAfter(first, 15), source: 'https://www.sec.gov/resources-small-businesses/exempt-offerings/filing-form-d-notice' },
  ] : [
    SIGNED,
    { kind: 'filings', title: 'Filed where the company is registered', why: 'Ask your lawyer or notary what has to be filed, and by when.' },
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
