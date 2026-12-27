# Quickstart

A seed file is one text file, `seed.yaml`, that describes your company and the money you are raising. You can write it by hand, use the [calculator](https://seed.vc/preview), or ask your assistant to draft it.

## Try it in the browser

Open the [calculator](https://seed.vc/preview). Change the target or the cap and watch who owns what. Everything happens in your browser. Nothing you type is sent to us.

## Try it in the terminal

You need Node 20 or later. There is nothing to install and no account.

```
npx seed.vc init
npx seed.vc preview
```

The first command writes a `seed.yaml` with placeholder terms. The second shows what those terms sell.

```
  Your Company
  Raising $500,000 at a $5 million post-money cap

  New investors              10.00%
  You and existing holders   90.00%

  $10,000 buys 0.200%
```

## Next

- [How ownership is worked out](../docs/ownership.md), with the words explained
- [All commands](../docs/commands.md)
- [Check every change on GitHub](../docs/github.md)
- [Use it with an AI assistant](../docs/agents.md)
- [The file format](../spec/0.1/README.md)
