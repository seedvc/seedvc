# Receipts

A receipt is a signed record that a source gave a figure at a time. Anyone can check one with free tools, without an account.

```json
{
  "v": 1,
  "subject": "fernhill-labs",
  "metric": "revenue.monthly",
  "value": 6240,
  "currency": "USD",
  "source": "stripe",
  "method": "read-only key",
  "read_at": "2026-12-14T09:12:00Z",
  "key": "2026-12",
  "signature": "..."
}
```

## What it proves

That this source gave this value at this time, and that nobody has changed the record since.

## What it does not prove

That the business is good, or that the money came from real customers. A founder can pay their own company. A receipt is a reading, not a recommendation.

## How signing works

1. Take every field except `signature`.
2. Write them as JSON with the fields in alphabetical order, no spaces, and whole numbers only.
3. Sign those bytes with Ed25519, and store the result as base64.

## Check one

```
seed verify receipt.json --key PUBLIC_KEY
```

The key is the signer's raw 32-byte Ed25519 public key in base64. If one digit has changed, the check fails.

seed.vc does not issue receipts yet. The format is published first so that others can read it, and issue their own.
