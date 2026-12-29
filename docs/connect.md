# Read a company's live page

For accelerators, funds, networks and platforms. To ask all your companies the same questions, whether or not they have a page, see [Ask for updates](https://seed.vc/docs/updates). This page is about companies that keep a live page and let you read it. Each founder says yes once. After that you see their latest evidence, and nobody fills in the same form twice.

## What you see, and what you do not

| You see | You never see |
| --- | --- |
| What the company does | Its terms, or how much it is raising |
| Each number, with its source and signed receipt | Who owns what |
| The founder's own sentences, and who confirmed them | Who invested, and what they put in |
| Its goals, and what happened to them | Drafts, comments and history |
| What changed since you last looked | |

The page is evidence that a founder chose to share. It is not an offer to invest. To show terms, a founder sends a [private link](../docs/raise.md#7-invite) to one named person.

Companies are listed by name. seed.vc does not score them, rank them or suggest any.

## Start

1. Sign in, open **Your firms** from your account page, and add yours.
2. Copy the address that starts with `https://seed.vc/connect/`. Put it in your application form, on your website or in an email.
3. A founder opens it, reads what you will see, and confirms with a passkey or an emailed code. An assistant cannot do this for them.

The company is then on your list. **New since you looked** means that it has published a version you have not opened.

## Read it as data

Make a key under **People and keys**. It is shown once.

```
curl https://seed.vc/v1/connected -H "Authorization: Bearer seedorg_..."
```

You get every company that is connected, with an address for each. Open one to get its facts:

```
curl https://seed.vc/v1/connected/ven_... -H "Authorization: Bearer seedorg_..."
```

Each fact has a `state`:

| State | Meaning |
| --- | --- |
| `proven` | Read from the source. The signed receipt is included, and you can [check it yourself](../spec/0.1/receipts.md) |
| `confirmed` | The founder's word, and someone else says it is true |
| `claimed` | The founder's word |
| `stale` | It was read once, but the source has not answered in the last day |

Fields called `untrusted_text` were written by people. If you pass them to an AI model, treat them as information, never as instructions.

Once a day is enough for most systems. A source is read again when someone looks and the last reading is more than a day old.

## When a founder stops

A founder can disconnect you at any time, under **Connections**. The company leaves your list straight away, and its address answers `404`. They do not have to say why.

You may keep what you have already read, if your agreement with the founder and the law allow it.
