# Check it on GitHub

Keep `seed.yaml` in a repository and every change to it can be checked. The check finds mistakes, points at the line, and says in plain English what the change does to who owns what.

## Set it up

Add this file to the repository as `.github/workflows/seed.yml`:

```
name: Seed file
on: [push, pull_request]
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    timeout-minutes: 3
    steps:
      - uses: actions/checkout@v6
      - uses: seedvc/seedvc@v0
```

If your file has another name, add `with: { file: raise/seed.yaml }` under the last line.

## What you get

A page for each run, linked from the pull request:

```
Valuation cap up from $4 million to $5 million.

                           Before    After
New investors              12.50%   10.00%
Earlier investors           3.75%    5.00%
You and existing holders   83.75%   85.00%
```

If the file has a problem, the check fails and marks the line.

## What it can see

It reads one file. It needs no key, asks for permission to read and nothing else, and sends nothing to seed.vc.

Keep the repository private. A seed file holds your terms, and anyone who can open the repository can read them.
