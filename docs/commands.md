# Commands

Every command reads `seed.yaml` unless you name another file. Use `-` to read from standard input. Add `--json` for output that software can read.

| Command | What it does |
| --- | --- |
| `seed init` | Writes a starting file. `--template us` or `uk`, `--name "Company"` |
| `seed validate` | Checks the file. Every problem has a line number and a fix |
| `seed preview` | Shows who owns what |
| `seed diff before.yaml after.yaml` | Compares two versions in plain English |
| `seed link` | Prints a link that opens the file in the calculator |
| `seed verify receipt.json --key KEY` | Checks a signed [receipt](../spec/0.1/receipts.md) |
| `seed mcp` | Runs the local [agent server](../docs/agents.md) |

## With an account

These three talk to seed.vc. Everything else works offline and sends nothing.

| Command | What it does |
| --- | --- |
| `seed pull` | Gets your draft from seed.vc |
| `seed push --note "Why"` | Sends your file, asks to publish it, and prints the address where you approve it |
| `seed status` | Shows what is published, proven and waiting |

Make a key on your venture's Access page, at the **Prepare** grade, and put it in `SEEDVC_KEY`. If someone else changed the draft, nothing is sent until you have seen it. A small file called `.seedvc.json` remembers which draft you have.

## Without installing

Run any of them without installing by putting `npx seed.vc` in place of `seed`.

## Look ahead to a priced round

```
seed preview --next-valuation 8000000 --next-raise 2000000 --next-pool 10
```

The valuation is before the new money. The pool is new unissued options, as a percentage of the company after the round.

## Compare two versions

```
$ seed diff before.yaml after.yaml

  Valuation cap up from $4 million to $5 million.

  New investors hold 10.00% instead of 12.50%.
  You and existing holders keep 85.00% instead of 82.50%.
  $10,000 buys 0.200% instead of 0.250%.
```

## Exit codes

| Code | Meaning |
| --- | --- |
| 0 | It worked |
| 1 | The file or receipt has a problem |
| 2 | The command was not typed correctly, or a file could not be read |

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
