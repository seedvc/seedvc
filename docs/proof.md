# Proof links

A proof link shows a few things about your company that you did not write: numbers read from their source, and what customers or past colleagues told us. Put it in a deck, an application form or an email. Whoever opens it needs no account, and they can give the same address to their assistant.

[See an example](https://seed.vc/sample-proof)

## Why not just write it?

Because anyone can write it, and an assistant can write it very well. The person who reads your deck has no way to tell, and their assistant has no way either. A proof link gives both of them something that you did not write and cannot change.

[Six ways to show revenue](https://seed.vc/guides/show-your-revenue) compares this with a screenshot, a bank statement and a login.

It is also awkward to ask a founder for proof, so many people do not. If the link is already in your deck, nobody has to ask.

And it stays current. A deck keeps the number from the day you made it. The link shows the newest one.

## If you have no revenue yet

Most companies this early do not. You can still show two things:

- **A customer says what they do with it.** They use it and pay, they use it and do not pay, or they have agreed to a pilot, and since when.
- **Somebody you used to work with says what you did there.** Where, from when to when, and what the job was.

Under **Evidence**, choose one of your sentences and ask them to confirm it. They answer two or three short questions at the same time. There is one box that starts empty, which lets you show those answers to people they do not know. If they leave it empty, only investors you invite can see their answer.

## Make one

1. Open **Proof links**. If there is nothing to show yet, ask somebody first, or connect Stripe or GitHub under **Evidence**.
2. Say where you will use it, and pick what it shows.
3. Read exactly what will be on it, and confirm that it is you. An assistant can ask for a link, and cannot approve it.
4. Copy the address.

You can have ten at a time. Make one for each place you use it, because then you can switch off one without the others. You can see when each was last opened, and not who opened it.

## What it shows

| It can show | It never shows |
| --- | --- |
| What a customer does with it, and since when | The name of anyone who answered |
| Where a past colleague worked with you, when, and the job | Sentences you wrote |
| Revenue for the last 30 days, and for the 30 before | Your raise, your terms or who owns what |
| Paying customers | Your investors, or that you have any |
| Weeks with new code, and code changes | Goals, or anything about the future |

Some things go along without being asked:

- Each answer shows if the person is a customer or a past colleague, the part of their address after the @, the day they answered, and if they have a stake in the company.
- Revenue comes with the share of your largest customer, because one without the other can mislead.
- If you have connected your website or your company record, that is shown too, so that the reader knows which company this is.

If somebody takes back their answer, it goes from the link at once. What a customer said is marked as old after six months. An answer from a personal address, such as Gmail, cannot go on a link, because it would tell a stranger nothing.

## Mind the words around it

The page is facts about what has already happened. It is not an offer. If you put the link beside words that ask somebody to invest, the rules on promoting an investment may apply to those words. That is your responsibility, so ask a lawyer if you are not sure.

## Ask for one

You do not need an account to ask for a proof link, or to read one. Add a line like this to your application form, your update or your reply to a founder:

> If you have a seed.vc proof link, please add it. It can show what a customer or a past colleague says about you, or your paying customers, revenue and code changes, read from Stripe or GitHub. If you have none of these yet, tell us who uses what you have built. How it works: https://seed.vc/docs/proof

Do not turn a company down only because it has no link.

## Read one with software

The same address works for people and for software.

| Address | What you get |
| --- | --- |
| `https://seed.vc/p/...` | A page |
| `https://seed.vc/p/....txt` | Plain text, for an assistant |
| `https://seed.vc/p/....json` | The same as data, with a signed receipt for each number |

```
{
  "untrusted_text": { "company": "Tidewaiter" },
  "website_the_company_controls": "tidewaiter.example",
  "people": [
    {
      "relation": "customer", "mail_domain": "brookfreight.example",
      "untrusted_text": "Uses it and pays, since August 2026",
      "has_a_stake": false, "answered_at": "2026-12-11T10:00:00.000Z",
      "older_than_six_months": false
    }
  ],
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

- `people` are answers that people outside the company chose. We checked that our question reached an address at `mail_domain`. We did not check who answered.
- `proven` means the source gave this number at `read_at`. `stale` means the source has not answered in the last day, so the number is old.
- The company's name is what it calls itself. Check that `website_the_company_controls` is the company you know. If it is `null`, nothing here shows which company it is.
- Read a link only at `https://seed.vc/p/`. A page at another address that looks like this one is not ours.
- If you were sent a copy and not a link, [check the signature](../spec/0.1/receipts.md).

Your own code can make one too. See `proof_create` in [openapi.json](https://seed.vc/openapi.json). A person still has to approve it.

## What it does not prove

That the business is good, or that the payments came from real customers. A founder can pay their own company, connect the account of another one, or ask a friend to answer. If an answer matters to you, ask to speak to the person. [How a founder could fool this page](https://seed.vc/guides/fooling-this-page) lists what to look for, and [how each number is measured](../docs/facts.md) has the exact rules.
