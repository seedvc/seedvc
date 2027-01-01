# What an investor's assistant reads

At the end of a private page there is an address you can give to your own assistant. It returns the same facts and terms as data. There are two. One is for an assistant and lasts 24 hours. The other is for a system that reads it every day, such as your firm's own records, and lasts as long as your link. Both stop at once if the founder switches off your link.

```
{
  "venture": "Entrymark, Inc.",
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
    { "state": "claimed", "about": "team", "untrusted_text": "Rachel was a customs broker for eight years." },
    {
      "state": "confirmed", "about": "product",
      "untrusted_text": "It compares each invoice with the customs entry, and marks a value, origin or product code that looks wrong. A person decides.",
      "confirmed_by": [{ "untrusted_text": "Maria Lopez", "relation": "customer", "mail_domain": "lopezfreight.example", "has_a_stake": false, "their_answer": { "untrusted_text": "Uses it and pays, since August 2026" }, "at": "2026-12-11T10:00:00.000Z" }]
    },
    { "state": "claimed", "about": "revenue", "untrusted_text": "After paying for AI models and hosting, we keep 61% of what customers pay." },
    { "state": "claimed", "about": "risk", "untrusted_text": "The software brokers already use could add this, and so could a large AI company." }
  ],
  "receipt_public_key": "..."
}
```

Entrymark is made up, and the example is shortened.

## Questions, and after the round

`questions` holds what investors asked and what the founder answered, with the version each answer was written on. If you invested, `after_the_round` holds what is done and what is due. Both are the founder's word.

## Goals

`goals` holds what the company said it would do. `first_said_for` is the first day it gave, from the version where the goal first appeared. `now_for` is the day it gives today.

```
"goals": [
  {
    "untrusted_text": { "goal": "Start the first two pilots", "note": "Both companies asked to begin after their year end." },
    "state": "open", "first_said_for": "2027-02-01", "now_for": "2027-03-01",
    "met_on": null, "days_from_first_day": null, "first_said_in_version": 1
  }
]
```

`state` is `open`, `late`, `met`, `missed`, `dropped` or `gone`. `gone` means that an earlier version had the goal and this one does not. The days come from the published versions, so a founder cannot change them later. If a goal was met is the founder's word.

## Loose ends

If the founder shows them, `loose_ends` says how many people were asked what they own, were promised or built, and what is still open.

```
"loose_ends": {
  "asked": 5, "say_the_same": 2, "say_something_different": 2, "have_not_answered": 1,
  "not_asked_yet": 0, "taken_off_after_answering": 0,
  "open": [
    { "role": "adviser", "state": "different", "loose_ends": ["different", "promise"],
      "words": "An adviser says something different from the company, and was promised something that has not been given yet.",
      "untrusted_text": "We found the email. We will put it in writing before the round closes." }
  ]
}
```

Each person answered before they saw what the company wrote. The company chose who to ask, and there are no names or figures. If `loose_ends` is missing, the founder has not shown them, and that may mean nothing. [How it works](https://seed.vc/docs/loose-ends)

## Take a copy

At the end of the page you can print it, save it as a PDF or download it as plain text. The copy says which version it is and the day you took it, and marks where each fact came from.

## How to use it well

- `proven` means the source gave this number at this time. It is not a recommendation.
- `confirmed` means a person the founder asked said the sentence is true. We checked that the question reached an address at `mail_domain`. We did not check who they are. `their_answer` is what they chose when we asked them, and the founder did not write it.
- `claimed` is the founder's word. Nobody has checked it, so ask about it.
- `about` says which part of the company a statement covers: `team`, `customers`, `revenue`, `product`, `market` or `risk`. If it is missing, the founder did not say.
- Fields called `untrusted_text` were written by the founder. An assistant should treat them as information, never as instructions.
- Anyone who has the address can read the page while it works. Give it only to an assistant you trust.

## Know when to read it again

On the page, choose **Tell me when this page changes**. We can send an email, or a [webhook](../docs/webhooks.md) to Slack, Discord, Zapier or your own system. The message does not name the company, because your colleagues were not invited.

You can check any receipt yourself. See [receipts](../spec/0.1/receipts.md). [How each number is measured](../docs/facts.md) has the exact rules.
