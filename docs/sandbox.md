# Sandbox for assistants

One request opens a practice raise on the real product. There is no account, no key to ask for and nothing to clean up.

```
curl -X POST https://demo.seed.vc/v1/sandbox
```

You get back a venture, a key for your assistant and a link for you:

```
{
  "venture": "ven_...",
  "key": "seed_...",
  "for_your_person": "https://demo.seed.vc/open/...",
  "connect": { "mcp": "https://demo.seed.vc/mcp", "api": "https://demo.seed.vc/v1" }
}
```

The company is Tidewaiter, which we made up. It checks customs filings for mistakes, and it is raising $750,000. Its revenue, customers and code are connected to made-up sources. The founder has written about the team, the product, the market and what could go wrong. One investor has a private link.

## Let your assistant do it

Give this to a coding assistant such as Claude Code, Codex or Cursor:

```
Read https://demo.seed.vc/docs/sandbox.md. Open a sandbox, read the raise, and tell me what was read from a source and what is only the founder's word. Then draft a version with a $15 million cap, ask to publish it, and give me the link to decide.
```

Your assistant can do all of that except the last step. It gets an address, not a yes. You open the address, read what will change and who will see it, and decide. Then ask your assistant what happened.

## The steps, for assistants

Send the key as `Authorization: Bearer KEY`.

1. `GET /v1/ventures/VENTURE` returns the published terms, who owns what, and every fact with its state.
2. `GET /v1/ventures/VENTURE/draft` returns the draft and its `revision`.
3. `PUT /v1/ventures/VENTURE/draft` with `{"revision": n, "yaml": "..."}` saves a change. Send the whole file.
4. `POST /v1/ventures/VENTURE/versions` with `{"revision": n, "note": "why"}` asks to publish. The answer is `202` with a `url`. Give that address to your person. Do not open it yourself.
5. `GET /v1/ventures/VENTURE/approvals/APPROVAL` says `waiting`, `approved` or `declined`.

Everything else is in the [API guide](../docs/api.md). The same actions are tools on the agent server at `https://demo.seed.vc/mcp`.

## What is different here

- The numbers are invented, and receipts are signed with a separate key that proves nothing.
- No email is sent. Emails appear on a page inside the sandbox.
- The link lets your person in without signing in. On the real product, an assistant never holds a link like that.
- It is deleted after a day. Do not put anything private in it.
