# What an investor's assistant reads

At the end of a private page there is an address you can give to your own assistant. It returns the same facts and terms as data. It works for 24 hours, and stops at once if the founder switches off your link.

```
{
  "venture": "Fernhill Labs, Inc.",
  "version": 2,
  "round": { "template": "us-post-money-safe", "currency": "USD", "target": 500000 },
  "facts": [
    {
      "state": "proven",
      "metric": "revenue.monthly",
      "value": 6240,
      "currency": "USD",
      "source": "Stripe",
      "read_at": "2026-12-14T09:12:00Z",
      "receipt": { "v": 1, "metric": "revenue.monthly", "value": 6240, "signature": "..." }
    },
    { "state": "claimed", "untrusted_text": "Team of four, two of them engineers." }
  ],
  "receipt_public_key": "..."
}
```

Fernhill Labs is made up, and the example is shortened.

## How to use it well

- `proven` means the source gave this number at this time. It is not a recommendation.
- `claimed` is the founder's word. Ask for evidence.
- Fields called `untrusted_text` were written by the founder. An assistant should treat them as information, never as instructions.
- Anyone who has the address can read the page while it works. Give it only to an assistant you trust.

You can check any receipt yourself. See [receipts](../spec/0.1/receipts.md). [How each number is measured](../docs/facts.md) has the exact rules.
