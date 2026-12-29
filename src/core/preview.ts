import { Fraction } from './fraction.js';
import { money, moneyShort } from './format.js';
import type { SeedFile } from './types.js';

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
  headline: string;
  notes: string[];
}

const ASSUMPTION = 'Assumes everyone converts at the cap, before the next round\u2019s money and any new option pool.';

/** Works out who owns what. With a next round, it converts every agreement at the better of its cap and its discount. */
export function preview(file: SeedFile, next?: NextRound): Preview {
  const { round } = file;
  const t = round.terms;
  const headline = describe(file);
  const notes: string[] = [];
  const target = new Fraction(round.target);
  const none = (note: string): Preview => ({ holders: null, tenThousand: null, headline, notes: [note] });

  if (t.mfn) return none('This SAFE takes the best terms you give a later investor, so its share cannot be worked out yet.');
  if (!t.valuation_cap && !t.discount) return none('There is no price yet, so its share cannot be worked out.');
  if (!t.valuation_cap && !next) return none('A discount alone does not set a price. Add a next round to see what it would buy.');

  // Everything below is a share of the company after conversion.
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

  const atRoundPrice = (amount: Fraction, discount = 0): Fraction =>
    roundPrice ? amount.div(roundPrice.mul(new Fraction(100 - discount, 100))) : Fraction.zero;

  let earlier = Fraction.zero;
  for (const o of file.outstanding ?? []) {
    const amount = new Fraction(o.amount);
    earlier = earlier.add(amount.div(new Fraction(o.valuation_cap)).mul(before).max(atRoundPrice(amount)));
  }

  let fresh = atRoundPrice(target, t.discount);
  if (t.valuation_cap) {
    const ratio = target.div(new Fraction(t.valuation_cap));
    const atCap = t.valuation_basis === 'post-money'
      ? ratio.mul(before)
      // A pre-money cap prices the shares that exist before the convertible money, so earlier agreements come off first.
      : before.sub(earlier).mul(ratio).div(Fraction.one.add(ratio));
    if (roundPrice && fresh.cmp(atCap) > 0) notes.push(t.discount ? 'At this valuation the discount beats the cap, so new investors convert at the discount.' : 'At this valuation the cap does nothing, so new investors convert at the next round\u2019s price.');
    fresh = fresh.max(atCap);
  }

  const existing = before.sub(earlier).sub(fresh);
  if (existing.cmp(Fraction.zero) <= 0) return none('These terms sell the whole company or more. Raise the cap or lower the target.');

  const holders: Holder[] = [{ who: 'new', label: 'New investors', share: fresh }];
  if (earlier.cmp(Fraction.zero) > 0) holders.push({ who: 'earlier', label: 'Earlier investors', share: earlier });
  if (next) {
    holders.push({ who: 'next', label: 'Next round investors', share: nextShare });
    if (pool.cmp(Fraction.zero) > 0) holders.push({ who: 'pool', label: 'New option pool', share: pool });
  }
  holders.push({ who: 'existing', label: 'You and existing holders', share: existing });

  if (round.template === 'local-agreement') notes.push('Interest is not counted. If your agreement has any, investors get a little more.');
  if (existing.cmp(new Fraction(1, 2)) < 0) notes.push('You and existing holders would own less than half.');
  notes.push(next ? `Assumes the next round raises ${money(next.raise, round.currency)} at ${moneyShort(next.valuation, round.currency)} before the money.` : ASSUMPTION);
  return { holders, tenThousand: fresh.mul(new Fraction(10_000)).div(target), headline, notes };
}

/** Who owns what before this round's money: the existing holders, and the earlier agreements as if they had converted at their caps. */
export function today(file: SeedFile): Holder[] | null {
  const earlier = (file.outstanding ?? []).reduce((sum, o) => sum.add(new Fraction(o.amount).div(new Fraction(o.valuation_cap))), Fraction.zero);
  const existing = Fraction.one.sub(earlier);
  if (existing.cmp(Fraction.zero) <= 0) return null;
  return [...(earlier.cmp(Fraction.zero) > 0 ? [{ who: 'earlier' as const, label: 'Earlier investors', share: earlier }] : []), { who: 'existing', label: 'You and existing holders', share: existing }];
}

/** "Raising $500,000 at a $5 million post-money cap" */
export function describe(file: SeedFile): string {
  const { round } = file;
  const t = round.terms;
  const parts: string[] = [];
  if (t.valuation_cap) parts.push(`at a ${moneyShort(t.valuation_cap, round.currency)} ${t.valuation_basis} cap`);
  if (t.discount) parts.push(`with a ${t.discount}% discount`);
  if (t.mfn) parts.push('on the best terms given to a later investor');
  return `Raising ${money(round.target, round.currency)} ${parts.join(' ')}`.trim();
}
