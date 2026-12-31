# Loose ends

A loose end is something about your company that nobody has settled. An adviser thinks they were promised a share. A freelancer wrote the first version, and never signed it over. Somebody left, and nobody wrote down what they kept.

An investor's lawyer looks for these before money moves. It is better to find them yourself, while there is time. seed.vc asks everyone involved what they have, and shows you where the answers differ.

## 1. Write down who was involved

Open **Loose ends** and add everyone who might own something, be owed something or have built something. Your assistant can do this from what you tell it.

Think of:

- founders, and anyone who was nearly a founder
- people who work with you, and people who left
- agencies and freelancers who made something you use
- advisers, and anyone who made an introduction
- earlier investors, and family who lent you money

[What settles each one](https://seed.vc/guides/loose-ends) has the questions to ask yourself.

For each one, write what you believe they have, if it is signed, and if they made something the company uses. If you are not sure, say so. This part already shows you what is open, and nobody else is told.

## 2. Ask them

Choose who to ask, read the email, and confirm that it is you. Each person gets a private link. They need no account, and it takes about two minutes.

**They answer before they see what you wrote.** If they saw your answer first, it would be easy to press yes, and you would learn nothing.

You can ask five people in 24 hours. The email has your name on it, so add yours on your account page first. To ask more people, or if a name in the email looks like a web address, ask for [early access](https://seed.vc/early).

Before you ask, check what you wrote about them, because they will read it afterwards. If you are in a dispute with somebody, talk to a lawyer first.

## 3. See both answers

As soon as somebody answers, you each see the other's answer, line by line. Where they are the same, that is settled between the two of you. Where they differ, talk. Then one of you changes your answer:

- **What Tom says is right** changes yours to match
- **What the company says is right** is on their page, and changes theirs

Only they can write their own answer. You cannot, your assistant cannot, and our database does not let your team do it.

An answer is not a contract. If something was never signed, both of you agreeing is a good reason to get it signed now, and not a replacement for it.

## 4. Show investors how far you are

You can put this on the page your investors read. You do not have to be finished. It is better to say that something is open than to have it found.

They see:

- how many people were asked, how many say the same as you, and how many do not or have not answered
- what is open, by role: "An adviser was promised something that has not been given yet"
- one sentence from you about each, if you write one
- how many people you took off the list after they had answered

They never see a name, a figure or what somebody wrote. There is no score, and nothing says that a company has passed. It stays up to date by itself, and while it is showing, an assistant cannot change the list.

It is off until you approve it, and you can stop it at any time. Accelerators and funds that read your evidence do not see it.

## Promises to keep

Earlier investors are often promised something on top of their share, such as a chance to invest again, or the best terms you give anyone. These are easy to forget. Tick them when you add the person, and seed.vc reminds you when they matter:

- before you publish a cap that is lower than theirs, if you promised them the best terms
- before you close a round, if you promised them a chance to invest in it

## If you were asked

A founder gave us your email address so that we could ask you. Say what you believe, and "Not sure" where you are not. You do not have to answer.

You can change your answer, or take it back, with the same link. We then delete what you said. [What we keep](https://seed.vc/privacy#if-a-company-asks-what-you-have)

Your answer is not a contract, and it does not change what you own. If a lot depends on it, ask a lawyer of your own. We do not work for you or for the company.

## What this does not do

- It only finds what people tell you. If you leave somebody off the list, nobody else knows, and investors are told that the company chose who to ask.
- We check that the question reached the address you gave. We do not check who answered.
- It is not a register of shares, a legal review or advice.

## With an assistant

Paste this into an assistant that is [connected to your venture](../docs/agents.md):

```
Help me find the loose ends in my round on seed.vc. Ask me, one at a time, about founders, people who left, freelancers and agencies, advisers, earlier investors and loans. Add each one with what I tell you, and leave out what I do not know. Then show me what is open. Do not ask anybody yet.
```

Without an account, it can use the tool `seed_loose_ends` on the [open server](../docs/agents.md#open-server). It lists what is open from your side alone, or compares two answers if you have both. It stores nothing.

| Tool | Address | What it does |
| --- | --- | --- |
| `ends_list` | `GET /v1/ventures/VENTURE/ends` | Everyone on the list, both answers and what is open |
| `ends_add` | `POST /v1/ventures/VENTURE/ends` | Adds a person. Tells nobody |
| `ends_change` | `PUT /v1/ventures/VENTURE/ends/PERSON` | Changes what the company says |
| `ends_remove` | `DELETE /v1/ventures/VENTURE/ends/PERSON` | Takes a person off, and deletes both answers |
| `ends_ask` | `POST /v1/ventures/VENTURE/ends/ask` | Asks you to approve the email. Five people in 24 hours |
| `ends_show` | `POST /v1/ventures/VENTURE/ends/show` | Asks you to approve what investors see |

Saying that the other person is right is only for you, on seed.vc.

## Read next

[What an investor's lawyer will ask about who owns your company](https://seed.vc/guides/loose-ends), with words you can copy, and nothing to sign up for.
