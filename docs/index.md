# Quickstart

seed.vc is free software for raising a first round. It helps founders show what is true, and helps investors check it and decide for themselves.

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

- [Start with your assistant](https://seed.vc/docs/start): one line to paste, and it draws your page in the chat
- [Keep a raise live](../docs/raise.md): the product, from the first sentence to the second version
- [Ask your companies for an update](https://seed.vc/docs/updates): for accelerators, funds, networks and studios
- [Read a company's live page](https://seed.vc/docs/connect): for the same firms, when a founder says yes
- [How ownership is worked out](../docs/ownership.md), with the words explained
- [How each number is measured](../docs/facts.md)
- [Proof links](https://seed.vc/docs/proof): what others can confirm about you, for a deck, a form or an email
- [All commands](../docs/commands.md)
- [Check every change on GitHub](../docs/github.md)
- [Use it with an AI assistant](../docs/agents.md)
- [Tell your own tools when something changes](../docs/webhooks.md)
- [The file format](../spec/0.1/README.md)
