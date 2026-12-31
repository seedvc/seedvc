import { money } from './format.js';

/**
 * Loose ends: what a company believes about each person who might own, be owed or have built something, beside what that person says.
 * Nobody is scored and nothing passes or fails. A figure that was not given is "not given", and never zero.
 */
export const ROLES = {
  founder: 'Founder', employee: 'Works there', contractor: 'Contractor or agency', adviser: 'Adviser', investor: 'Earlier investor', left: 'Left the company', other: 'Someone else',
} as const;
export type EndRole = keyof typeof ROLES;
/** The same role where a sentence needs it: "An adviser says something different." */
export const A_ROLE: Record<EndRole, string> = { founder: 'a founder', employee: 'somebody who works there', contractor: 'a contractor', adviser: 'an adviser', investor: 'an earlier investor', left: 'somebody who left', other: 'somebody else' };
export const HAS = { shares: 'Shares', options: 'Options', promise: 'A promise, and nothing given yet', money: 'Money in, to turn into shares later', nothing: 'Nothing', unsure: 'Not sure' } as const;
export type Has = keyof typeof HAS;
export const SURE = { yes: 'Yes', no: 'No', unsure: 'Not sure' } as const;
export type Sure = keyof typeof SURE;
export const RIGHTS = { invest: 'To invest again in the next round', terms: 'The best terms given to anyone', news: 'Regular news', seat: 'A seat at board meetings' } as const;
export type Right = keyof typeof RIGHTS;

/** One side's answer. The company gives one about each person, and the person gives their own without seeing it. */
export interface Says {
  has: Has;
  /** "2%" or a number of shares or options. */
  size?: Size;
  /** For money in: how much, and the cap if there is one. */
  amount?: number; cap?: number;
  /** Is it in writing, and signed? */
  written?: Sure;
  /** Did they make something the company uses, and is it signed over to the company? */
  made?: boolean; over?: Sure;
  /** What the company owes them, such as unpaid fees or a loan. */
  owed?: number;
  rights?: Right[];
}
export type Size = { percent: string } | { count: number };
export const readSize = (typed: string): Size | undefined | 'unclear' => {
  const t = typed.trim().replace(/\s/g, '');
  if (!t) return undefined;
  const p = /^(\d{1,3})(?:\.(\d{1,4}))?(?:%|percent)$/i.exec(t);
  if (p) {
    const rest = (p[2] ?? '').replace(/0+$/, '');
    const whole = String(Number(p[1]));
    if (Number(whole) > 100 || (whole === '100' && rest) || (whole === '0' && !rest)) return 'unclear';
    return { percent: rest ? `${whole}.${rest}` : whole };
  }
  if (!/^(\d{1,3}(,\d{3})+|\d+)$/.test(t)) return 'unclear';
  const n = Number(t.replaceAll(',', ''));
  return n > 0 && n <= 1e12 ? { count: n } : 'unclear';
};
export const sizeWords = (s: Size | undefined): string => (!s ? 'Not given' : 'percent' in s ? `${s.percent}%` : s.count.toLocaleString('en-GB'));

export interface Side { what: string; ours: string; theirs: string; same: boolean }
/** Both answers, line by line. It only has a line for what one of them brought up. */
export function compare(ours: Says, theirs: Says, currency: string): Side[] {
  const cash = (n?: number): string => (n === undefined ? 'Not given' : money(n, currency));
  const row = (what: string, a: string, b: string): Side => ({ what, ours: a, theirs: b, same: a === b });
  const held = (s: Says): boolean => s.has === 'shares' || s.has === 'options' || s.has === 'promise';
  const something = (s: Says): boolean => s.has !== 'nothing' && s.has !== 'unsure';
  const rights = (s: Says): string => (s.rights?.length ? (Object.keys(RIGHTS) as Right[]).filter((r) => s.rights!.includes(r)).map((r) => RIGHTS[r]).join('. ') : 'Nothing more');
  return [
    row('What they have', HAS[ours.has], HAS[theirs.has]),
    ...(held(ours) || held(theirs) ? [row('How much', held(ours) ? sizeWords(ours.size) : 'Nothing', held(theirs) ? sizeWords(theirs.size) : 'Nothing')] : []),
    ...(ours.has === 'money' || theirs.has === 'money' ? [row('Money in', ours.has === 'money' ? cash(ours.amount) : 'None', theirs.has === 'money' ? cash(theirs.amount) : 'None'), ...(ours.cap || theirs.cap ? [row('Valuation cap', cash(ours.cap), cash(theirs.cap))] : [])] : []),
    ...(something(ours) || something(theirs) ? [row('Signed, in writing', something(ours) ? SURE[ours.written ?? 'unsure'] : 'Nothing to sign', something(theirs) ? SURE[theirs.written ?? 'unsure'] : 'Nothing to sign')] : []),
    ...(ours.made || theirs.made ? [row('Made something the company uses', ours.made ? 'Yes' : 'No', theirs.made ? 'Yes' : 'No'), row('Signed it over to the company', ours.made ? SURE[ours.over ?? 'unsure'] : 'Nothing made', theirs.made ? SURE[theirs.over ?? 'unsure'] : 'Nothing made')] : []),
    ...(ours.owed || theirs.owed ? [row('The company owes them', ours.owed ? cash(ours.owed) : 'Nothing', theirs.owed ? cash(theirs.owed) : 'Nothing')] : []),
    ...(ours.rights?.length || theirs.rights?.length ? [row('Also promised', rights(ours), rights(theirs))] : []),
  ];
}

export const LOOSE = {
  different: { team: 'The two answers are different', reader: 'says something different from the company' },
  what: { team: 'Nobody is sure what they have', reader: 'may have something, and it is not clear what' },
  promise: { team: 'Promised, and not given yet', reader: 'was promised something that has not been given yet' },
  size: { team: 'Nobody has said how much', reader: 'has something, and how much is not settled' },
  paper: { team: 'Not signed yet', reader: 'has something that is not signed yet' },
  unsigned: { team: 'Nobody is sure if it is signed', reader: 'has something, and it is not clear if it is signed' },
  work: { team: 'Made something the company uses, and has not signed it over', reader: 'made something the company uses, and has not signed it over' },
  assigned: { team: 'Made something the company uses, and nobody is sure if it is signed over', reader: 'made something the company uses, and it is not clear if it is signed over' },
  owed: { team: 'The company owes them money', reader: 'is owed money by the company' },
} as const;
export type Loose = keyof typeof LOOSE;
/** What is still open about one person. If either side says something is open, it is. */
export function looseEnds(ours: Says, theirs: Says | undefined, currency: string): Loose[] {
  const both = theirs ? [ours, theirs] : [ours];
  const any = (f: (s: Says) => boolean): boolean => both.some(f);
  const held = (s: Says): boolean => s.has === 'shares' || s.has === 'options' || s.has === 'money';
  // "Not sure" is its own loose end. It is never turned into "no", because nobody said that.
  const paper = any((s) => held(s) && s.written === 'no') ? ['paper' as const] : any((s) => held(s) && s.written !== 'yes') ? ['unsigned' as const] : [];
  const work = any((s) => !!s.made && s.over === 'no') ? ['work' as const] : any((s) => !!s.made && s.over !== 'yes') ? ['assigned' as const] : [];
  return [
    ...(theirs && compare(ours, theirs, currency).some((r) => !r.same) ? ['different' as const] : []),
    ...(any((s) => s.has === 'unsure') ? ['what' as const] : []),
    ...(any((s) => s.has === 'promise') ? ['promise' as const] : []),
    ...(any((s) => (s.has === 'shares' || s.has === 'options' || s.has === 'promise') && !s.size) ? ['size' as const] : []),
    // A promise is unsigned by nature, so saying both would count one thing twice.
    ...paper, ...work,
    ...(any((s) => !!s.owed) ? ['owed' as const] : []),
  ];
}
/** How far the question has got. */
export type Asked = 'new' | 'asked' | 'agrees' | 'different' | 'silent' | 'back';
export const ASKED: Record<Asked, string> = { new: 'Not asked yet', asked: 'Asked', agrees: 'Says the same', different: 'Says something different', silent: 'Did not answer', back: 'Took their answer back' };

export interface Promise_ { right: Right; words: string }
/** What somebody was promised beyond their share, and what it means for the round that is open now. */
export function promises(ours: Says, theirs: Says | undefined, round: { cap?: number | undefined; currency: string }): Promise_[] {
  const all = new Set([...(ours.rights ?? []), ...(theirs?.rights ?? [])]);
  const cap = theirs?.cap ?? ours.cap;
  return (Object.keys(RIGHTS) as Right[]).filter((r) => all.has(r)).map((right) => ({
    right,
    words: right === 'invest' ? 'Can invest again in the next round. Offer it to them before you close.'
      : right === 'terms' ? (cap && round.cap && round.cap < cap ? `Was promised the best terms you give anyone. Your cap is now ${money(round.cap, round.currency)}, and theirs is ${money(cap, round.currency)}, so they may be able to ask for yours.` : 'Was promised the best terms you give anyone. Check before you offer somebody else better ones.')
      : right === 'news' ? 'Expects regular news from you.' : 'Can sit in on board meetings. Tell them when one is planned.',
  }));
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
/** Turns what somebody typed, or an assistant sent, into one answer. It says what to change if something is not clear, and never guesses. For the company's side, a question left out about a signature means "not sure". The person who was asked has to say so. */
export function readSays(v: Record<string, unknown>, ownSide = false): { ok: true; says: Says } | { ok: false; wrong: string } {
  if (!isObject(v)) return { ok: false, wrong: 'Give one answer for each person.' };
  const s = (k: string): string => (v[k] === undefined || v[k] === null || typeof v[k] === 'object' ? '' : String(v[k]).trim());
  const wrong = (w: string): { ok: false; wrong: string } => ({ ok: false, wrong: w });
  const has = s('has') as Has;
  if (!Object.hasOwn(HAS, has)) return wrong('Choose one: shares, options, a promise, money in, nothing, or not sure.');
  const something = has !== 'nothing' && has !== 'unsure';
  const sure = (k: string): Sure | undefined => (Object.hasOwn(SURE, s(k)) ? (s(k) as Sure) : ownSide && !s(k) ? 'unsure' : undefined);
  const cash = (k: string): number | undefined | 'unclear' => {
    const t = s(k).replace(/[\s,$£€]/g, '');
    if (!t) return undefined;
    return /^\d+$/.test(t) && Number(t) <= 1e12 ? Number(t) || undefined : 'unclear';
  };
  const size = readSize(s('size'));
  const [amount, cap, owed] = [cash('amount'), cash('cap'), cash('owed')];
  if (size === 'unclear' && something && has !== 'money') return wrong('Write how much as a percentage, such as 2%, or as a number of shares, such as 20,000. Leave it empty if you do not know.');
  if (amount === 'unclear' || cap === 'unclear' || owed === 'unclear') return wrong('Write money as a whole number, such as 25,000. Leave it empty if you do not know.');
  const made = s('made') === 'yes' || v.made === true;
  if (made && !sure('over')) return wrong('Say if the work is signed over to the company. "Not sure" is an answer too.');
  if (something && !sure('written')) return wrong('Say if it is in writing and signed. "Not sure" is an answer too.');
  const sent = v.rights;
  const rights = (Object.keys(RIGHTS) as Right[]).filter((r) => (Array.isArray(sent) ? sent.includes(r) : s('rights').split(',').map((x) => x.trim()).includes(r)));
  const held = has === 'shares' || has === 'options' || has === 'promise';
  return { ok: true, says: {
    has, ...(held && size && size !== 'unclear' ? { size } : {}), ...(has === 'money' && amount ? { amount } : {}), ...(has === 'money' && cap ? { cap } : {}),
    ...(something ? { written: sure('written')! } : {}), ...(made ? { made: true, over: sure('over')! } : {}), ...(owed ? { owed } : {}), ...(rights.length ? { rights } : {}),
  } };
}
