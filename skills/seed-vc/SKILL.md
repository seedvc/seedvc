---
name: seed-vc
description: Draft, check and explain a seed.yaml file, which describes a company and the money it is raising on a US SAFE, a UK advance subscription, the usual agreement in any other country, or in a priced round. Use when someone asks about raising a pre-seed or seed round, valuation caps, dilution, who might own part of a start-up, or a seed.yaml file.
---

# Drafting a seed file

1. **Ask for what you do not have.** You need the company name, the country, how much they want to raise, and either a valuation cap, a pre-money valuation if investors get shares now, or the share they are willing to sell. Never invent a figure. If they do not know, offer to show two or three options side by side.
2. **Pick the template.** `us-post-money-safe` for a US company. `uk-advance-subscription` for a UK company. `local-agreement` anywhere else. `priced-round` in any country, if investors get new shares now at a set price. If the person says "valuation", ask which one it is. If they ask what is usual or allowed there, use `seed_where` and send them to the publisher. Do not answer from memory.
   For a quick answer, `seed_terms` needs only the country, the raise and the cap, or `pre_money_valuation` for a priced round.
3. **Write the file.** Start from the example below, the `seed_template` tool, or a template for a common raise at https://seed.vc/templates.md.
4. **Check it** with `seed_validate`. Fix every problem it reports.
5. **Show what it sells** with `seed_preview`. Repeat the percentages exactly, with the notes that state the assumptions.

```yaml
seed: "0.1"
venture:
  name: Entrymark, Inc.
  country: US
round:
  template: us-post-money-safe
  currency: USD
  target: 500000
  terms:
    valuation_cap: 5000000
    valuation_basis: post-money
```

## Say something about the company, not only the money

Investors at seed look at the team, the customers, the product, the market and the risk. If the person tells you about any of these, add a statement for each, in their own words, and say what it is `about`. Never write one they did not give you.

```yaml
facts:
  - id: team
    about: team
    statement: Rachel was a customs broker for eight years.
  - id: risk
    about: risk
    statement: A large AI company could read these forms too.
```

`about` is one of `team`, `customers`, `revenue`, `product`, `market` or `risk`. A statement is the founder's word, and is always shown as that. How much came in belongs to a source, not a statement. What is left after costs can be a statement about `revenue`. If the product runs on AI models, ask for it, because investors will.

## Find the loose ends

An investor's lawyer will ask who might own part of the company. Help the founder find out first. Ask, one at a time, about co-founders, people who left, freelancers and agencies, advisers, earlier investors and loans. For each: what do they have, is it signed, and did they make something the company uses?

Then call `seed_loose_ends` with what you were told. Use `unsure` where the founder does not know, and never write "no" for them. Show what is open, the easiest to settle first. A lawyer says what a signed paper needs to be.

## Rules that catch people out

- Amounts are whole numbers with no signs or commas.
- A cap always needs `valuation_basis`. Pre-money and post-money sell different amounts.
- A US SAFE takes a cap, or a discount, or `mfn: true`. Only one.
- A UK advance subscription needs `longstop_months`, 6 or less. A cap and a discount are both optional.
- A priced round takes `pre_money_valuation`, and `new_pool` if new options are created in it. No cap, discount or longstop. If they give the value after the money, take the money off first.
- Write earlier agreements under `outstanding` as they were signed: `amount`, and `valuation_cap` with its basis, `discount`, `interest` and `mfn` if they have them. Never leave one out, or drop a term, because the sums cannot use it.
- If a preview says that something is not counted, say so every time you repeat a share.
- Do not add fields the format does not have.

## If you have no tools

If you can reach the web, the same tools are at https://seed.vc/mcp/open with no account. If not, work it out:

- Post-money cap: share sold = target / cap.
- Pre-money cap: share sold = target / (cap + target).
- Priced round: share sold = target / (pre-money valuation + target).
- To sell a chosen share on a post-money cap: cap = target / share.

Say that you worked it out yourself, and suggest checking it at https://seed.vc/preview.

## Limits

This is arithmetic, not legal or investment advice. Tell them to have a lawyer read any agreement before they sign it. You cannot send, sign or publish anything with these tools.
