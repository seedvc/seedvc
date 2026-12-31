# The seed file

`seed.yaml` is an open format for describing a company and the money it is raising. It is one file that people can read, software can check and assistants can draft. The format and tools are open source under Apache 2.0, so your file works without us.

```yaml
seed: "0.1"
venture:
  name: Tidewaiter, Inc.
  country: US
  website: https://tidewaiter.example
  summary: Checks customs entries for mistakes before they are sent.
round:
  template: us-post-money-safe
  currency: USD
  target: 500000
  minimum_ticket: 1000
  terms:
    valuation_cap: 5000000
    valuation_basis: post-money
outstanding:
  - amount: 150000
    valuation_cap: 3000000
    valuation_basis: post-money
facts:
  - id: revenue
    metric: revenue.monthly
    from: stripe
  - id: team
    statement: Team of four, two of them engineers.
    about: team
checks:
  - id: revenue-10k
    when: revenue.monthly >= 10000
```

Tidewaiter is made up.

## Rules

- Amounts are plain whole numbers. No currency signs, commas or pennies.
- A cap must say whether it is `pre-money` or `post-money`.
- A field the format does not know is an error, so a typing slip is never ignored.
- The file is plain YAML. Tags, anchors and repeated fields are refused.

## venture

| Field | Needed | What it is |
| --- | --- | --- |
| `name` | Yes | The company's name |
| `country` | Yes | Two letters, such as `US` or `GB` |
| `entity` | | The type of company, such as `delaware-c-corp` |
| `registration` | | Its registration number |
| `website` | | Starts with `https://` |
| `summary` | | One line, up to 200 characters |

## round

| Field | Needed | What it is |
| --- | --- | --- |
| `template` | Yes | `us-post-money-safe`, `uk-advance-subscription`, `local-agreement` or `priced-round` |
| `currency` | Yes | Three letters, such as `USD` or `GBP` |
| `target` | Yes | How much you are raising |
| `minimum_ticket` | | The smallest investment you will take |
| `terms` | Yes | See below |

## terms

| Field | What it is |
| --- | --- |
| `valuation_cap` | The highest value the money converts at |
| `valuation_basis` | `pre-money` or `post-money`. Needed with a cap |
| `discount` | Percentage off the next round's price, 1 to 99 |
| `mfn` | `true` if the investor gets the best terms you give later |
| `longstop_months` | Months from signing to the last day in the agreement. In the UK that is when it turns into shares. Elsewhere the agreement says what happens |
| `interest` | Percentage for one year, such as `8` or `4.5`, for a loan. Four decimals at most |
| `pre_money_valuation` | Only for a priced round. What the whole company is worth before this round's money |
| `new_pool` | Only for a priced round. New options for staff created in it, as a percentage of the company after the round, such as `10` or `7.5`. Leave out options that were set aside before |

**A US post-money SAFE takes one of three:** a cap, a discount, or `mfn`. That matches the official forms.

**A UK advance subscription** takes a `longstop_months` of 6 or less. It can have a cap, a discount, both or neither. With neither, it turns into shares at the next round's price.

**A local agreement** is for every other country, and for any other kind, such as a convertible loan. It can use every field above, and all of them can wait until they are agreed. Interest is written down and never turned into a share, because agreements differ on what becomes of it. A tool that works out shares has to say that it is left out.

**A priced round** is for new shares that investors get now, at a set price. It works in any country. It needs a `pre_money_valuation`, can have a `new_pool`, and takes none of the other fields. If a term sheet gives the value after the money, take the money off first.

```yaml
round:
  template: priced-round
  currency: USD
  target: 2000000
  terms:
    pre_money_valuation: 8000000
    new_pool: 10
```

The new investors get the target divided by the valuation and the target together. Every agreement under `outstanding` turns into shares in this round. The valuation covers those shares and the new pool. A tool that shows shares has to say so, because some term sheets differ. What comes with the shares, such as who is paid first if the company is sold, is not in the format.

## outstanding

Earlier agreements that have not turned into shares yet. Write each one down as it was signed.

| Field | Needed | What it is |
| --- | --- | --- |
| `amount` | Yes | What the investor put in |
| `valuation_cap`, `valuation_basis`, `discount`, `mfn`, `interest` | | The same as under [terms](#terms). A cap needs its basis |

Nothing that was signed is left out because a tool cannot use it. A tool that shows shares has to say which of these agreements are not in them. With no cap, an agreement has no price until the next round.

Several pre-money caps are worked out together. Each one gets its amount divided by its cap, times what is left for the people who hold shares today.

## facts

Each fact has an `id` and is one of two kinds:

- **Read from a source.** It has a `metric`, such as `revenue.monthly`, and says where it comes `from`, such as `stripe`.
- **Stated by a person.** It has a `statement`. It can also say what it is `about`: `team`, `customers`, `revenue`, `product`, `market` or `risk`. Use `revenue` for what is left after costs, or for how you charge. Use `risk` for what could go wrong.

The two are never mixed. Someone reading the file can always tell what was read from a system and what is the founder's word. Format 0.1 records facts. It does not fetch them.

## goals

What the company said it would do, and what happened. Each goal has an `id`, a `goal` in words and a day it is due `by`.

| Field | What it is |
| --- | --- |
| `goal` | What you will do, in up to 160 characters |
| `by` | The day you said, such as `"2027-03-31"` |
| `result` | `met`, `missed` or `dropped`. Leave it out while the goal is open |
| `on` | The day it was met. Needed when the result is `met` |
| `note` | What happened, in your own words |

A result is the founder's word. A tool that keeps earlier versions should show the first day that was given beside any later one, and should say when a goal was taken out.

## checks

A check has an `id` and a `when`, which compares facts with whole numbers:

```
revenue.monthly >= 10000 and customers.paying >= 20
```

A check can use `>=`, `<=`, `==`, `>`, `<` and `and`. Nothing in it is ever run as code. If a fact is only stated, or is out of date, the answer is "unknown". It can never pass.

## cap_table

`file` points to a cap table in the [Open Cap Table Format](https://github.com/Open-Cap-Table-Coalition/Open-Cap-Format-OCF).

## For people building tools

- [JSON Schema](https://seed.vc/schema/0.1/seed.json) for the structure
- [Conformance cases](https://seed.vc/schema/0.1/conformance.json): files that should pass or fail, for testing your own reader

The schema cannot express five rules, so check them yourself: a day must exist in the calendar, a check may only use a metric that a fact in the file reads, ids must be unique within their list, interest and a new pool have four decimals at most, and YAML shortcuts are refused.

## Changes to the format

Format 0.1 can still gain fields. A file that is valid today stays valid and keeps its meaning. Anything that would break that gets a new version number, and is open for comment for 14 days first.

- **31st December 2026.** `priced-round` was added, with `pre_money_valuation` and `new_pool`.
- **31st December 2026.** `interest` was added, for loans. An earlier agreement can have a pre-money cap, a discount, `mfn`, `interest`, or only an amount. A UK advance subscription can have neither a cap nor a discount. `mfn` works for an agreement written elsewhere.
