# In the terminal

Type `seed` and one window opens for the whole raise. It lists what needs you first, and shows a picture of whatever you choose. Nothing leaves your computer until you sign in.

```
  seed●vc                                       Tidewaiter  Version 2 live, 3 readers

  › n  Next           ● 2 waiting for you     │  1. Answer a question from an investor
    p  Your page        Every part written    │     seed questions
    t  Terms            $750k at $12.5m       │
    e  Loose ends     ● 2 open                │  2. Tom told us something different from you
    u  Questions      ● 1 waiting             │     seed ends
    i  Investors      ● 1 would like to talk  │
    a  Assistants       Codex, Cursor         │

  Q leaves   Up and down move   Enter opens, or press a letter
```

The first time, it asks four questions and saves a `seed.yaml`. After that, everything is one key away: move the arrows and press Enter, or press the letter. Escape goes back, and saves nothing.

You need [Node](https://nodejs.org) 20 or later. Try it without installing anything:

```
npx seed.vc
```

Or install it, and type `seed` from then on:

```
npm install -g seed.vc
```

Without installing, put `npx seed.vc` in place of `seed` in any command on this page.

## Beside your assistant

Leave the window open while your assistant works in the same folder. When it changes `seed.yaml`, you see what it changed in plain words, and the picture moves with it.

`seed assistant` adds seed.vc to the assistants you use here. It finds Claude Code, Codex, Cursor, Gemini CLI and VS Code, lets you tick the ones you want, and shows which files change before it writes them.

## The parts on their own

| Command | What it does |
| --- | --- |
| `seed` | Starts, or carries on with the `seed.yaml` in this folder |
| `seed next` | Says what to do next, and the command for each thing |
| `seed terms` | Moves the raise and the price with the arrow keys, or takes a figure that you type, such as `12.5m`. Shift takes bigger steps |
| `seed ends` | Lists who might own part of the company, and what is not settled. `seed ends add` adds somebody |
| `seed page` | Draws the whole company, the way an investor reads it |
| `seed write` | Goes through the parts that are still empty. `seed write team "..."` writes one |
| `seed assistant` | Adds seed.vc to your assistants in this folder |

Without an account, the list of people is kept in `loose-ends.json` in the same folder. It names people, so do not commit it or share it.

## For scripts and assistants

These never ask a question, so a script or an assistant can run them. Every command reads `seed.yaml` unless you name another file. Use `-` to read from standard input. Add `--json` for output that software can read.

| Command | What it does |
| --- | --- |
| `seed init` | Writes a starting file. `--template us`, `uk`, `other` or `priced`, `--name "Company"` |
| `seed validate` | Checks the file. Every problem has a line number and a fix |
| `seed preview` | Shows who owns what |
| `seed diff before.yaml after.yaml` | Compares two versions in plain English |
| `seed import captable.zip --to seed.yaml` | Fills in earlier SAFEs and loan notes from a cap table export in the Open Cap Table Format. Says what it left out, and why |
| `seed where DE` | Says who publishes the usual agreement and the rules in a country, with links. [The list](https://seed.vc/docs/where) |
| `seed link` | Prints a link that opens the file in the calculator |
| `seed verify receipt.json --key KEY` | Checks a signed [receipt](../spec/0.1/receipts.md) |
| `seed next --json` | What to do next, as data, with a command or an address for each step |
| `seed assistant --for cursor,codex` | Adds seed.vc without asking. `--print` only says what would change. `--account` adds your company on seed.vc too |
| `seed mcp` | Runs the local [agent server](../docs/agents.md) |

## With an account

These talk to seed.vc. Everything else works offline and sends nothing.

| Command | What it does |
| --- | --- |
| `seed login` | Opens your browser. You choose the company, and what this terminal may do. `seed logout` ends it |
| `seed ends push` | Moves the list on this computer to seed.vc. Nobody on it is told |
| `seed pull` | Gets your draft from seed.vc |
| `seed push --note "Why"` | Sends your file, asks to publish it, and prints the address where you approve it |
| `seed questions` | Lists what investors asked, and lets you answer. For scripts: `seed questions answer ID "..."`, with `--only` to show it only to the person who asked. [Questions](https://seed.vc/docs/questions) |
| `seed investors` | Shows who opened your page, and where each investor says they are |
| `seed after` | Shows what is left to do [after the round](https://seed.vc/docs/after) |
| `seed status` | Shows what is published, what was read from a source and what is waiting |

The terminal can prepare, and never publish, invite or approve. Those open in your browser, for you to read first. The sign-in is kept in your own settings folder, where only you can read it.

Software without a person can use a key instead. Make one under **Team and assistants** in your venture, at the **Prepare** grade, and put it in `SEEDVC_KEY`. If someone else changed the draft, nothing is sent until you have seen it. A small file called `.seedvc.json` remembers which draft you have.

## Look ahead to the next round

If this round sells shares now, use `seed init --template priced`. To see a later round on top of the one in your file:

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
