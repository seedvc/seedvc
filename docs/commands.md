# In the terminal

Type `seed` and it starts. It asks four questions, draws what your terms sell, and saves a `seed.yaml`. Nothing leaves your computer until you sign in.

```
  seed●vc                                    seed.yaml

  Raising $750,000 at a $12.5 million post-money cap

  ████████████████████████████████████████████████ ░░░

  █ You and existing holders      94%   was 92.5%
  ░ New investors                  6%   was 7.5%

    Raising        ‹     $750,000 ›
  › Valuation cap  ‹  $12,500,000 ›

  Left and right change it. S saves, Q leaves.
```

You need [Node](https://nodejs.org) 20 or later. Try it without installing anything:

```
npx seed.vc
```

Or install it, and type `seed` from then on:

```
npm install -g seed.vc
```

Without installing, put `npx seed.vc` in place of `seed` in any command on this page.

Once your terms are drawn, you can write the parts that are still empty, [find loose ends](https://seed.vc/docs/loose-ends), open the file in the calculator, or sign in and send it.

## The parts on their own

| Command | What it does |
| --- | --- |
| `seed` | Starts, or carries on with the `seed.yaml` in this folder |
| `seed terms` | Moves the raise and the cap with the arrow keys. Shift takes bigger steps |
| `seed ends` | Lists who might own part of the company, and what is not settled. `seed ends add` adds somebody |
| `seed page` | Draws the whole company, the way an investor reads it |

Without an account, the list of people is kept in `loose-ends.json` in the same folder. It names people, so do not commit it or share it.

## For scripts and assistants

These never ask a question, so a script or an assistant can run them. Every command reads `seed.yaml` unless you name another file. Use `-` to read from standard input. Add `--json` for output that software can read.

| Command | What it does |
| --- | --- |
| `seed init` | Writes a starting file. `--template us`, `uk` or `other`, `--name "Company"` |
| `seed validate` | Checks the file. Every problem has a line number and a fix |
| `seed preview` | Shows who owns what |
| `seed diff before.yaml after.yaml` | Compares two versions in plain English |
| `seed import captable.zip --to seed.yaml` | Fills in earlier SAFEs from a cap table export in the Open Cap Table Format. Says what it left out, and why |
| `seed link` | Prints a link that opens the file in the calculator |
| `seed verify receipt.json --key KEY` | Checks a signed [receipt](../spec/0.1/receipts.md) |
| `seed mcp` | Runs the local [agent server](../docs/agents.md) |

## With an account

These talk to seed.vc. Everything else works offline and sends nothing.

| Command | What it does |
| --- | --- |
| `seed login` | Opens your browser. You choose the company, and what this terminal may do. `seed logout` ends it |
| `seed ends push` | Moves the list on this computer to seed.vc. Nobody on it is told |
| `seed pull` | Gets your draft from seed.vc |
| `seed push --note "Why"` | Sends your file, asks to publish it, and prints the address where you approve it |
| `seed status` | Shows what is published, what was read from a source and what is waiting |

The terminal can prepare, and never publish, invite or approve. Those open in your browser, for you to read first. The sign-in is kept in your own settings folder, where only you can read it.

Software without a person can use a key instead. Make one under **Team and assistants** in your venture, at the **Prepare** grade, and put it in `SEEDVC_KEY`. If someone else changed the draft, nothing is sent until you have seen it. A small file called `.seedvc.json` remembers which draft you have.

## Look ahead to a priced round

```
seed preview --next-valuation 8000000 --next-raise 2000000 --next-pool 10
```

The valuation is before the new money. The pool is new unissued options, as a percentage of the company after the round.

## Compare two versions

```
$ seed diff before.yaml after.yaml

  Valuation cap up from $4 million to $5 million.

  New investors hold 10% instead of 12.5%.
  You and existing holders keep 85% instead of 82.5%.
  $10,000 buys 0.2% instead of 0.25%.
```

Colours are left out if `NO_COLOR` is set, or if the output goes to a file. Nothing is said by colour alone.

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | It worked |
| 1 | The file or receipt has a problem |
| 2 | The command was not typed correctly, or a file could not be read |
| 130 | You pressed Ctrl and C |

On GitHub, the [ready-made check](../docs/github.md) does this for you and explains each change.

## Use it in your own code

```
import { parse, preview } from 'seed.vc';

const result = parse(text);
if (result.ok) {
  for (const holder of preview(result.file).holders ?? []) {
    console.log(holder.label, holder.share.percent());
  }
}
```

Shares are exact fractions, so they always add up to one.
