# Proof links

A proof link shows a few numbers that seed.vc read from their source, and nothing else. Put it in a deck, an application form or an email. Whoever opens it needs no account, and they can give the same address to their assistant.

[See an example](https://seed.vc/sample-proof)

## Why not just write the number?

Because anyone can write one, and an assistant can write a very good one. The person who reads your deck has no way to tell, and their assistant has no way either. A proof link gives both of them something that you did not write and cannot change.

It also stays current. A deck keeps the number from the day you made it. The link shows the newest one.

## Make one

1. Open **Evidence** and connect a source, such as Stripe or GitHub.
2. Under **Proof links**, choose **Make a proof link**. Say where you will use it, and pick the numbers.
3. Read exactly what it will show, and confirm that it is you. An assistant can ask for a link, and cannot approve it.
4. Copy the address.

You can have ten at a time. Make one for each place you use it, because then you can switch off one without the others. You can see when each was last opened, and not who opened it.

## What it shows

| It can show | It never shows |
| --- | --- |
| Revenue for the last 30 days, and for the 30 before | Your raise, your terms or who owns what |
| Paying customers | Your investors, or that you have any |
| Weeks with new code, and code changes | Sentences you wrote |
| | Who confirmed something about you |

Two things go along without being asked. Revenue always comes with the share of your largest customer, because one without the other can mislead. And if you have connected your website or your company record, that is shown too, so that the reader knows whose numbers they are.

## Ask for one

You do not need an account to ask for a proof link, or to read one. Add a line like this to your application form, your update or your reply to a founder:

> If you have revenue, please include a seed.vc proof link. It is free, takes a few minutes, and shows us the numbers from the source: https://seed.vc/docs/proof

Do not turn a company down only because it has no link. Most companies this early have no revenue, and some use a payment service that seed.vc cannot read yet.

## Read one with software

The same address works for people and for software.

| Address | What you get |
| --- | --- |
| `https://seed.vc/p/...` | A page |
| `https://seed.vc/p/....txt` | Plain text, for an assistant |
| `https://seed.vc/p/....json` | The numbers as data, with a signed receipt for each |

```
{
  "untrusted_text": { "company": "Tidewaiter" },
  "website_the_company_controls": "tidewaiter.example",
  "facts": [
    {
      "metric": "revenue.monthly", "state": "proven",
      "statement": "$18,400 of revenue in the last 30 days",
      "value": 18400, "currency": "USD", "source": "Stripe",
      "read_at": "2026-12-14T09:12:00.000Z",
      "receipt": { "v": 1, "metric": "revenue.monthly", "value": 18400, "signature": "..." }
    }
  ]
}
```

Tidewaiter is made up, and the example is shortened.

- `proven` means the source gave this number at `read_at`. `stale` means the source has not answered in the last day, so the number is old.
- The company's name is what it calls itself. Check that `website_the_company_controls` is the company you know. If it is `null`, nothing here shows whose numbers they are.
- Read a link only at `https://seed.vc/p/`. A page at another address that looks like this one is not ours.
- If you were sent a copy and not a link, [check the signature](../spec/0.1/receipts.md).

Your own code can make one too. See `proof_create` in [openapi.json](https://seed.vc/openapi.json). A person still has to approve it.

## What it does not prove

That the business is good, or that the payments came from real customers. A founder can pay their own company, or connect the account of another one. [How a founder could fool this page](https://seed.vc/guides/fooling-this-page) lists what to look for, and [how each number is measured](../docs/facts.md) has the exact rules.
