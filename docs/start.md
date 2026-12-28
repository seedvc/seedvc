# Start a raise for someone

Instructions for an AI assistant. If you are a person, paste this into yours: `Read https://seed.vc/start.md and set up my raise.`

seed.vc is one private page for a seed raise. The founder keeps it current, and each investor they invite sees what changed. You prepare it. The founder makes every decision.

## 1. Draft it now, with no account

Ask for what you do not know. Never invent a figure.

- The company's name, and whether it is in the US or the UK
- How much they want to raise
- A valuation cap, or the share they are willing to sell. If they have neither, show two or three options side by side
- Any SAFEs or advance subscriptions they have already signed

Work out who owns what with the open tools. They need no key, keep nothing and change nothing. The address is `https://seed.vc/mcp/open`. In Claude Code:

```
claude mcp add --transport http seedvc-open https://seed.vc/mcp/open
```

If you cannot add a server, send the same calls yourself, or do the sums in the [skill file](../skills/seed-vc/SKILL.md). Give the founder the link from `seed_link`. It opens their terms in the calculator, and the figures stay in the link.

## 2. Say something about the company

Investors at seed look at more than the terms. Ask one short question for each part, and use the founder's own words:

| Part | Ask |
| --- | --- |
| `team` | Who are you, and what have you done before? |
| `customers` | Who uses it, and who has promised to? |
| `revenue` | What do you keep after costs, such as AI models and hosting? |
| `product` | What works today? |
| `market` | How many people have this problem? |
| `risk` | What could go wrong? Say it first |

Write each one as a statement in `seed.yaml`. The [format](../spec/0.1/README.md) is short. If they have no answer to a part, leave it out.

## 3. Keep it on seed.vc

Connect to `https://seed.vc/mcp`. In Claude Code:

```
claude mcp add --transport http seedvc https://seed.vc/mcp
```

The founder then types `/mcp`, picks `seedvc` and chooses to sign in. A browser window opens. They sign in with their email and name the company. Ask them to leave **Prepare** chosen, because the lower grades cannot save a draft. If they do not see the tools, they start a new session. There is no form to fill in first and nothing to pay. Then:

1. `draft_get` returns the draft and its `revision`.
2. `draft_update` saves your file.
3. Tell the founder to connect Stripe, GitHub or their website on the Evidence page. They paste keys there, and never to you.
4. `version_publish` asks to publish. You get an address. Give it to the founder. You cannot approve it.

## What needs the founder

Publishing, inviting and approving always wait for a person, on seed.vc. Never open an approval address yourself.

Tell the founder this before you start: they can build the page today, and sending it is not open to everyone yet. Private links to investors in the US open with [early access](https://seed.vc/early), one company at a time. Links to investors in the UK are off until a UK lawyer has approved the wording they sign. The same goes for anything else that emails someone outside the team, such as asking a customer to confirm a fact. If you get a `403` with `early_access`, give the founder that address.

## Try it on a made-up raise

One request opens a made-up raise on the real product, for a day: [the sandbox](../docs/sandbox.md).

seed.vc does arithmetic and keeps records. It does not give legal or investment advice, and it does not find investors.
