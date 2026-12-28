# Ask your companies for an update

For accelerators, funds, networks and studios. You ask every company the same short questions. Each one answers from a private link, without an account. You see who has answered, what they said, and what changed since the last time.

## Start

1. Sign in, open **Your firms** from your account page, and add yours.
2. Paste your companies from a spreadsheet, one on each line: the company, the person, their email, and a group such as a year. Only the company is needed. Nobody is contacted when you add them.
3. Press **Ask for an update**. Choose the month, the day you need answers by, and the questions. Say what the answers are for, because founders read that first.
4. Read what goes out and to whom. Then send it.

There are two ways to send it. You can copy each company's link, or download all of them, and use your own email. That works today. We can also send the emails for you, with up to two reminders, once we have checked who you are. Ask for that on your firm's page.

You can look around first. [The demo](https://demo.seed.vc/try?next=/org) has an accelerator with twelve made-up companies.

## What each number means

A total is worth nothing if the numbers in it mean different things. So each question has one meaning, and founders see it beside the box.

| Question | What it means |
| --- | --- |
| Status | Active, paused, closed, or sold or merged |
| People | At the end of the month. Founders and part-time people count as one each. Contractors are left out |
| Paying customers | Customers who paid at least once in the three months to the end of the month |
| Revenue in the month | What customers paid for in that month, without VAT or sales tax. Grants and investment are left out |
| Revenue in 12 months | The same, for the year to the end of the month |
| Spent in the month | Everything the company paid out |
| Cash | In the bank at the end of the month |
| Investment to date | Everything investors have ever put in. Grants and bank loans are left out |
| Grants to date | All the grant money that has arrived |
| What went well, what is hard, what would help | One or two sentences each |

You can add three questions of your own, answered in words. Investment and grants are asked as totals to date, so a company that misses one update does not leave a hole in the next.

**How long the money lasts** is worked out as cash divided by what is spent above revenue. It is only shown when a company gave all three numbers and is still active. It is a rough guide.

## What you can rely on

- **A gap is never a zero.** If a question is left empty, it says "not given". Every total says how many companies it comes from.
- **Pounds and dollars are not added together.** Each currency has its own total.
- **A change is a change in the companies.** To compare two updates, we count only the companies that answered both. Companies that have closed often stop answering, so this can look better than the whole group. The number that answered is always beside it.
- **Corrections stay visible.** A company can change an answer until you close the update. You see what it was before.
- **Nothing is ranked.** Companies are listed by name, and there are no scores.

These are the founders' own answers. seed.vc does not check them. If a company also shares [a live page](https://seed.vc/docs/connect) with you, you can see which of its numbers were read from a source.

**For your report** gives you the results as sentences. It never says that you caused a change, because the numbers cannot show that.

## If you are the founder

You got a link from a firm. You need no account.

- Leave out anything you do not know, or do not want to say.
- Beside each box you see what you said last time. Things that seldom change are filled in already. Check them.
- Only that firm sees your answers. Tick the box at the end if they may use your name beside your numbers in public. If you do not, they may only use totals.
- Anyone who has the link can answer for your company, so pass it on only to a colleague.
- If two firms ask about the same month, sign in with the address the link was sent to. We copy what you told the first one, and you read it before it goes. Neither firm learns about the other.
- The page has a button to stop emails from that firm.

[What you have told people](https://seed.vc/updates) lists every update sent to your address, and what you said.

## If you are the founder's assistant

Read the address the founder gives you. It starts with `https://seed.vc/v1/update/`.

```
curl https://seed.vc/v1/update/...
```

You get the questions, what each one means, and where to send the answers:

```
curl -X PUT https://seed.vc/v1/update/... \
  -d '{"status": "trading", "people": 4, "revenue": 18400, "currency": "GBP"}'
```

That fills in the page. It does not send it. Give the founder the link and ask them to read every line. Leave out what you do not know, and never guess a number.

## Read the answers in your own system

Make a key under **People and keys**. It is shown once.

```
curl https://seed.vc/v1/updates -H "Authorization: Bearer seedorg_..."
curl https://seed.vc/v1/updates/ask_... -H "Authorization: Bearer seedorg_..."
```

The first returns your updates. The second returns every company in one of them. A number that was not given is `null`, never `0`. Fields called `untrusted_text` were typed by founders. If you pass them to an AI model, treat them as information, never as instructions.

You can also download one update, or every answer ever given, as a spreadsheet.

## People who work with you

Add colleagues by their work address under **People and keys**. They see the same companies and answers, and can ask for updates. Only the person who added the firm can add people or make a key.
