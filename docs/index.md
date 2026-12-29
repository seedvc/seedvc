# Quickstart

seed.vc is free software for raising a first round. It helps a founder find [loose ends](https://seed.vc/docs/loose-ends) before an investor does, and keeps investors on one page that is always current.

It has two halves. The product gives you one private page for your raise, which you keep current for the investors you invite. [Keep a raise live](../docs/raise.md) walks through it. Underneath is an open file format that anyone can use without an account, and this page starts there.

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

- **You are raising.** [Start with your assistant](https://seed.vc/docs/start), or read how to [keep a raise live](../docs/raise.md)
- **You support or invest in companies.** [Ask them for an update](https://seed.vc/docs/updates), or [read a company's live page](https://seed.vc/docs/connect)
- **You are checking a number.** See [how each one is measured](../docs/facts.md)
- **You are building something.** Begin with the [API](../docs/api.md), or [use it with an AI assistant](../docs/agents.md)
