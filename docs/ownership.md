# How ownership is worked out

This page explains the words and the arithmetic. It is not legal or investment advice.

## The words

**SAFE.** An agreement where an investor pays now and gets shares later, usually when you next sell shares at a set price. It is the standard early agreement for US companies. Y Combinator publishes [the official forms](https://www.ycombinator.com/documents).

**Advance subscription.** The common UK version. The investor pays now for shares that arrive later. HMRC expects them within six months if the investor wants SEIS or EIS tax relief.

**Valuation cap.** The highest company value the investor's money will convert at. A lower cap means the investor gets more.

**Post-money.** The cap already includes the money raised on these agreements. $500,000 at a $5 million post-money cap is 10%, because 500,000 is a tenth of 5,000,000.

**Pre-money.** The cap is before the new money. £250,000 at a £5 million pre-money cap is 4.76%, because the whole is £5.25 million.

**Discount.** A percentage off the next round's price. A discount alone does not set a price today.

**Option pool.** Shares set aside for future staff. A new pool in the next round reduces everyone who was there before it.

## Before the next round

- With a post-money cap, new investors get the target divided by the cap.
- With a pre-money cap, they get the target divided by the cap plus the target. Any earlier agreements come off first.
- Earlier agreements are worked out in the same way, each by its own cap. When several have a pre-money cap, they are worked out together, because each one changes what is left for the others.
- An earlier agreement with no cap has no price yet. It is not in the shares, and we say so beside them.
- You and existing holders keep the rest.

This assumes everyone converts at the cap.

## After the next round

A priced round sets a real price per share, and every agreement converts at whichever gives the investor more:

- the cap, or
- the round's price, less any discount.

New round investors get what they put in, divided by the valuation plus the raise. The new option pool comes out of everyone who was there before the round.

## Start from your cap table

Many cap table tools can export the [Open Cap Table Format](https://opencaptablecoalition.com), a shared standard. Open that `.zip` or `.json` file in the [calculator](https://seed.vc/preview), or use `seed import`, and your earlier SAFEs and loan notes are filled in as they were signed: the cap, the discount, interest and any right to the best later terms.

The ones that were cancelled, converted or transferred are left out. So is a cap that does not say if it is before or after the money. You are told about each one.

## What it leaves out

- Interest. A file can hold it, and we say that it is not counted. The agreement decides if it is paid or turns into shares
- Agreements with a lowest price as well as a cap
- What somebody with the best later terms could still ask for
- Side letters and rights to join later rounds
- Rounds with more than one price
- Tax

If any of those apply, use this as a first look and ask your lawyer for the real numbers.

## How we know the sums are right

Shares are held as exact fractions, never rounded until they are shown. The result was compared with a separate share-by-share simulation on 864 sets of made-up terms, with every mix of agreements above, and the two agreed on every one.
