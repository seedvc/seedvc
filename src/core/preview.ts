import { Fraction } from './fraction.js';
import { chequeOf, money, moneyShort } from './format.js';
import type { Basis, Earlier, SeedFile } from './types.js';

export interface Holder {
  who: 'new' | 'earlier' | 'existing' | 'next' | 'pool';
  label: string;
  share: Fraction;
}

export interface NextRound {
  /** Valuation before the next round's money goes in. */
  valuation: number;
  raise: number;
  /** New unissued option pool, as a percentage of the company after the round. */
  pool?: number;
}

export interface Preview {
  /** null when the terms do not fix a price yet, with the reason in `notes`. */
  holders: Holder[] | null;
  /** What a 10,000 cheque ends up as. */
  tenThousand: Fraction | null;
  /** What a cheque that makes sense in this currency buys, such as $10,000 or ¥1,000,000. Show this one to people. */
  cheque: { amount: number; share: Fraction } | null;
  headline: string;
  /** What the picture leaves out comes first, because it matters most. */
  notes: string[];
  /** What was signed and is not in these shares, in words. Whoever shows the shares has to show this too. */
  uncounted: string[];
}

const ASSUMPTION = 'Assumes everyone converts at the cap, before the next round\u2019s money and any new option pool.';

/** Money that turns into shares, and the price at which it does. */
interface Turns { amount: Fraction; cap?: Fraction | undefined; basis?: Basis | undefined; discount: number }
/**
 * The share each agreement gets, and what is left for the people who hold shares today.
 * Each one takes the better of its cap and its discount. A post-money cap counts every agreement, so it is a share of the whole.
 * A pre-money cap counts only the shares that exist today, so it depends on what is left for them, and they are worked out together.
 */
function convert(list: Turns[], before: Fraction, atRoundPrice: (amount: Fraction, discount: number) => Fraction): { shares: Fraction[]; existing: Fraction } {
  const shares = list.map((x) => {
    const floor = atRoundPrice(x.amount, x.discount);
    return x.cap && x.basis === 'post-money' ? x.amount.div(x.cap).mul(before).max(floor) : floor;
  });
  let capped = list.map((x, i) => ({ i, ratio: x.cap && x.basis === 'pre-money' ? x.amount.div(x.cap) : Fraction.zero })).filter((x) => x.ratio.cmp(Fraction.zero) > 0);
  const sum = (l: Fraction[]): Fraction => l.reduce((a, b) => a.add(b), Fraction.zero);
  for (;;) {
    const fixed = sum(shares.filter((_, i) => !capped.some((x) => x.i === i)));
    const existing = before.sub(fixed).div(Fraction.one.add(sum(capped.map((x) => x.ratio))));
    // Whoever does better at the round's price leaves the cap. That can only make the rest smaller, so nobody comes back.
    const stay = capped.filter((x) => existing.mul(x.ratio).cmp(shares[x.i]!) >= 0);
    if (stay.length === capped.length) {
      for (const x of capped) shares[x.i] = existing.mul(x.ratio);
      return { shares, existing };
    }
    capped = stay;
  }
}
const turns = (t: { valuation_cap?: number; valuation_basis?: Basis; discount?: number }, amount: number): Turns => ({ amount: new Fraction(amount), cap: t.valuation_cap ? new Fraction(t.valuation_cap) : undefined, basis: t.valuation_basis, discount: t.discount ?? 0 });

/** What sets the price, in words: "at a £3 million pre-money cap, with a 20% discount". */
export function priced(t: Omit<Earlier, 'amount' | 'mfn'> & { mfn?: boolean }, currency: string): string {
  const and = [...(t.discount ? [`a ${t.discount}% discount`] : []), ...(t.interest ? [`${t.interest}% interest a year`] : []), ...(t.mfn ? ['the best later terms'] : [])];
  return `${t.valuation_cap ? `at a ${moneyShort(t.valuation_cap, currency)} ${t.valuation_basis} cap` : 'with no cap'}${and.length ? `${t.valuation_cap ? ', with' : ', and'} ${and.length > 1 ? `${and.slice(0, -1).join(', ')} and ${and.at(-1)}` : and[0]}` : ''}`;
}
/** What was signed before and these shares cannot show. It is said every time, so that nobody reads a picture as the whole story. */
function leftOut(file: SeedFile, priced: boolean): string[] {
  const { currency } = file.round;
  const list = file.outstanding ?? [];
  const total = (l: Earlier[]): string => money(l.reduce((n, o) => n + o.amount, 0), currency);
  const none = priced ? [] : list.filter((o) => !o.valuation_cap);
  const best = list.filter((o) => o.mfn && !none.includes(o));
  const loans = list.filter((o) => o.interest && !none.includes(o));
  const { interest } = file.round.terms;
  return [
    ...(interest ? [`The ${interest}% interest a year is not counted. If it turns into shares too, new investors get more.`] : []),
    ...(none.length ? [`Not counted: ${total(none)} signed earlier with no cap. It has no price until the next round, and then it takes a share from everybody else.`] : []),
    ...(best.length ? [`${total(best)} signed earlier gets the best terms you give later, so its share can still grow.`] : []),
    ...(loans.length ? [`Interest on ${total(loans)} signed earlier is not counted. If it turns into shares too, those investors get more.`] : []),
  ];
}

/** Works out who owns what. With a next round, it converts every agreement at the better of its cap and its discount. */
export function preview(file: SeedFile, next?: NextRound): Preview {
  const { round } = file;
  const t = round.terms;
  const headline = describe(file);
  const uncounted = leftOut(file, !!next);
  const none = (note: string): Preview => ({ holders: null, tenThousand: null, cheque: null, headline, notes: [note, ...uncounted], uncounted });

  if (t.mfn && !t.valuation_cap && !t.discount) return none('This agreement takes the best terms you give a later investor, so its share cannot be worked out yet.');
  if (!t.valuation_cap && !next) return none(t.discount ? 'A discount alone does not set a price. Add a next round to see what it would buy.' : 'There is no price yet, so its share cannot be worked out. Add a next round to see what it would buy.');

  // Everything below is a share of the company after conversion.
  const target = new Fraction(round.target);
  let nextShare = Fraction.zero;
  let pool = Fraction.zero;
  let roundPrice: Fraction | null = null; // value of the whole company at the next round's price
  if (next) {
    roundPrice = new Fraction(next.valuation).add(new Fraction(next.raise));
    nextShare = new Fraction(next.raise).div(roundPrice);
    pool = Fraction.decimal(next.pool ?? 0).div(new Fraction(100));
  }
  const before = Fraction.one.sub(nextShare).sub(pool); // what is left for everyone who was there first
  if (before.cmp(Fraction.zero) <= 0) return none('The next round and its option pool take the whole company. Lower one of them.');
  const atRoundPrice = (amount: Fraction, discount: number): Fraction =>
    roundPrice ? amount.div(roundPrice.mul(new Fraction(100 - discount, 100))) : Fraction.zero;

  const { shares, existing } = convert([...(file.outstanding ?? []).map((o) => turns(o, o.amount)), turns(t, round.target)], before, atRoundPrice);
  if (existing.cmp(Fraction.zero) <= 0) {
    // The terms may be fine, and the guess about the next round far too low for them. Say which one it is.
    return none(next && t.valuation_cap && preview(file).holders ? 'With that next round, the money raised so far would take the whole company. Raise the next round\u2019s valuation.' : 'These terms sell the whole company or more. Raise the cap or lower the target.');
  }
  const fresh = shares.at(-1)!;
  const earlier = shares.slice(0, -1).reduce((a, b) => a.add(b), Fraction.zero);

  const notes = [...uncounted];
  if (!t.interest && round.template === 'local-agreement') notes.push('Interest is not counted. If the agreement has any and it turns into shares too, new investors get more.');
  if (t.mfn) notes.push('New investors also get the best terms you give later, so their share can still grow.');
  if (roundPrice && t.valuation_cap && fresh.cmp(atRoundPrice(target, t.discount ?? 0)) === 0) notes.push(t.discount ? 'At this valuation the discount beats the cap, so new investors convert at the discount.' : 'At this valuation the cap does nothing, so new investors convert at the next round\u2019s price.');

  const holders: Holder[] = [{ who: 'new', label: 'New investors', share: fresh }];
  if (earlier.cmp(Fraction.zero) > 0) holders.push({ who: 'earlier', label: 'Earlier investors', share: earlier });
  if (next) {
    holders.push({ who: 'next', label: 'Next round investors', share: nextShare });
    if (pool.cmp(Fraction.zero) > 0) holders.push({ who: 'pool', label: 'New option pool', share: pool });
  }
  holders.push({ who: 'existing', label: 'You and existing holders', share: existing });

  if (existing.cmp(new Fraction(1, 2)) < 0) notes.push('You and existing holders would own less than half.');
  notes.push(next ? `Assumes the next round raises ${money(next.raise, round.currency)} at ${moneyShort(next.valuation, round.currency)} before the money.` : ASSUMPTION);
  const buys = (n: number): Fraction => fresh.mul(new Fraction(n)).div(target);
  const amount = chequeOf(round.currency);
  return { holders, tenThousand: buys(10_000), cheque: { amount, share: buys(amount) }, headline, notes, uncounted };
}

/** Who owns what before this round's money: the existing holders, and the earlier agreements that have a cap, as if they had converted at it. */
export function today(file: SeedFile): Holder[] | null {
  const { shares, existing } = convert((file.outstanding ?? []).map((o) => turns(o, o.amount)), Fraction.one, () => Fraction.zero);
  if (existing.cmp(Fraction.zero) <= 0) return null;
  const earlier = shares.reduce((a, b) => a.add(b), Fraction.zero);
  return [...(earlier.cmp(Fraction.zero) > 0 ? [{ who: 'earlier' as const, label: 'Earlier investors', share: earlier }] : []), { who: 'existing', label: 'You and existing holders', share: existing }];
}

/** "Raising $500,000 at a $5 million post-money cap" */
export function describe(file: SeedFile): string {
  const { round } = file;
  const t = round.terms;
  const parts: string[] = [];
  if (t.valuation_cap) parts.push(`at a ${moneyShort(t.valuation_cap, round.currency)} ${t.valuation_basis} cap`);
  if (t.discount) parts.push(`with a ${t.discount}% discount`);
  if (t.interest) parts.push(`${t.discount ? 'and' : 'with'} ${t.interest}% interest a year`);
  if (t.mfn) parts.push(`${t.valuation_cap || t.discount ? 'and' : 'on'} the best terms given to a later investor`);
  return `Raising ${money(round.target, round.currency)} ${parts.join(' ')}`.trim();
}
