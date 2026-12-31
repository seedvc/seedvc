# seed.vc

The open file format behind [seed.vc](https://seed.vc), and the tools that read it. seed.vc is for a seed round where nobody has to ask twice, for a company in any country.

`seed.yaml` describes a company and the money it is raising: the target, the terms, what is already promised, and the facts behind it. A fact is either read from a source or stated by a person, and a statement can say if it is about the team, the customers, the product, the market or what could go wrong. These tools check the file, work out who owns what, and compare one version with another in plain English. They run on your computer, need no account and send nothing anywhere.

```
$ npx seed.vc

  Raising $750,000 at a $12.5 million post-money cap

  ████████████████████████████████████████████████ ░░░

  █ You and existing holders      94%   was 92.5%
  ░ New investors                  6%   was 7.5%

    Raising        ‹     $750,000 ›
  › Valuation cap  ‹  $12,500,000 ›

  Left and right change it, or type a figure. S saves, Q leaves.
```

The first time, it asks four questions and draws what your terms sell. After that it opens one window for the whole raise, with what needs you first. If your assistant changes the file, you see what it changed straight away. `seed assistant` adds these tools to Claude Code, Codex, Cursor, Gemini CLI and VS Code.

`seed ends` goes through who might own part of the company, and says what is not settled. Everything also works as a plain command with `--json`, so a script or an assistant can use it.

It covers a US post-money SAFE, a UK advance subscription, any other agreement that has a cap or a discount, and a priced round, in any currency. `seed where DE` names who publishes the usual agreement in a country, and links to them. We point to 13 countries, and we would like [the next one](docs/where.md#is-your-country-missing) from somebody who works there.

## Use it

| Where | How |
| --- | --- |
| Terminal | `npx seed.vc preview`. [All commands](docs/commands.md) |
| GitHub | A [check on every pull request](docs/github.md) that says what a change does to who owns what |
| Claude, ChatGPT and others | An [open agent server](docs/agents.md) with no account, or the same nine tools on your own computer. They only read and calculate |
| Your own code | `import { parse, preview, diff } from 'seed.vc'` |

## The sums

Ownership is worked out with whole-number fractions, never with decimals that round. A second program, written separately in Python, works out 864 cases another way and compares them. [How ownership works](docs/ownership.md)

This is arithmetic. It is not legal, tax or investment advice.

## The format

The [specification](spec/0.1/README.md) is short, and there is a [JSON Schema](spec/0.1/seed.schema.json). Version 0.1 can still change. Changes to it stay open for comment for 14 days.

## Working on it

```
npm install
npm run check
```

See [CONTRIBUTING.md](CONTRIBUTING.md). Report a security problem to hello@seed.vc, not in a public issue.

Made by [David Reynolds](https://github.com/reynolds-uk). Free to use under the Apache 2.0 licence.

The hosted product at [seed.vc](https://seed.vc) is free software for raising a first round. Each question is asked once, answered by whoever knows, and kept up to date for everyone who is allowed to see it. It is separate and is not in this repository.
