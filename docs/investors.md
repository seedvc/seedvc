# What an investor's assistant reads

At the end of a private page there is an address you can give to your own assistant. It returns the same facts and terms as data. There are two. One is for an assistant and lasts 24 hours. The other is for a system that reads it every day, such as your firm's own records, and lasts as long as your link. Both stop at once if the founder switches off your link.

```
{
  "venture": "Tidewaiter, Inc.",
  "version": 2,
  "round": { "template": "us-post-money-safe", "currency": "USD", "target": 750000 },
  "facts": [
    {
      "state": "proven",
      "metric": "revenue.monthly",
      "value": 18400,
      "currency": "USD",
      "source": "Stripe",
      "read_at": "2026-12-14T09:12:00Z",
      "receipt": { "v": 1, "metric": "revenue.monthly", "value": 18400, "signature": "..." }
    },
    { "state": "claimed", "about": "team", "untrusted_text": "Priya was a customs broker for eight years." },
    {
      "state": "confirmed", "about": "product",
      "untrusted_text": "It compares each invoice with the customs entry, and marks a value, origin or product code that looks wrong. A person decides.",
      "confirmed_by": [{ "untrusted_text": "Ana Ruiz", "relation": "customer", "mail_domain": "brookfreight.example", "has_a_stake": false, "at": "2026-12-11T10:00:00.000Z" }]
    },
    { "state": "claimed", "about": "revenue", "untrusted_text": "After paying for AI models and hosting, we keep 61% of what customers pay." },
    { "state": "claimed", "about": "risk", "untrusted_text": "The software brokers already use could add this, and so could a large AI company." }
  ],
  "receipt_public_key": "..."
}
```

Tidewaiter is made up, and the example is shortened.

## How to use it well

- `proven` means the source gave this number at this time. It is not a recommendation.
- `confirmed` means a person the founder asked said the sentence is true. We checked that the question reached an address at `mail_domain`. We did not check who they are.
- `claimed` is the founder's word. Nobody has checked it, so ask about it.
- `about` says which part of the company a statement covers: `team`, `customers`, `revenue`, `product`, `market` or `risk`. If it is missing, the founder did not say.
- Fields called `untrusted_text` were written by the founder. An assistant should treat them as information, never as instructions.
- Anyone who has the address can read the page while it works. Give it only to an assistant you trust.

## Know when to read it again

On the page, choose **Tell me when this page changes**. We can send an email, or a [webhook](../docs/webhooks.md) to Slack, Discord, Zapier or your own system. The message does not name the company, because your colleagues were not invited.

You can check any receipt yourself. See [receipts](../spec/0.1/receipts.md). [How each number is measured](../docs/facts.md) has the exact rules.
