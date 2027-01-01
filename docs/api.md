# API

Everything an assistant can do on seed.vc, your own code can do too, under the same rules.

- Address: `https://seed.vc/v1`
- Full description for software: [openapi.json](https://seed.vc/openapi.json)

## Send a draft, with no account

```
curl -s https://seed.vc/v1/keep --data-binary @seed.yaml
```

The answer is the page drawn as text, the parts that are still empty, a private link for the founder, and an address for changes. Send the file there with `PUT` and the link stays the same, or `DELETE` to remove it. The first draft can leave out the round. Add `-H "Accept: application/json"` to get the same as data. We hold the draft for three days, and nothing is published. [What to tell your assistant](https://seed.vc/start.md)

## Get a key

Open your venture, go to **Team and assistants**, and choose **Let an assistant in**. Pick the lowest [grade](https://seed.vc/agents) that does the job. The key opens that one venture and works for 90 days.

```
curl https://seed.vc/v1/ventures -H "Authorization: Bearer YOUR_KEY"
```

## Change the draft

Read it first. The answer has a revision number.

```
curl https://seed.vc/v1/ventures/VENTURE/draft -H "Authorization: Bearer YOUR_KEY"
```

Send the whole file back with that number.

```
curl -X PUT https://seed.vc/v1/ventures/VENTURE/draft \
  -H "Authorization: Bearer YOUR_KEY" -H "Content-Type: application/json" \
  -d '{"revision": 12, "yaml": "seed: \"0.1\" ..."}'
```

If someone else changed the draft in between, you get `409` with the newer one, and nothing is lost.

## Ask to publish

```
curl -X POST https://seed.vc/v1/ventures/VENTURE/versions \
  -H "Authorization: Bearer YOUR_KEY" -H "Content-Type: application/json" \
  -d '{"revision": 13, "note": "Cap raised after two more pilots"}'
```

The answer is `202` with an approval id and an address. **Nothing has been published.** A person has to open that address and approve it. Ask how it went with `GET /v1/ventures/VENTURE/approvals/APPROVAL`.

## Loose ends

Read and write down who might own something in the company. Asking them, and showing investors, always wait for a person. [The addresses](https://seed.vc/docs/loose-ends#with-an-assistant)

```
curl -X POST https://seed.vc/v1/ventures/VENTURE/ends \
  -H "Authorization: Bearer YOUR_KEY" -H "Content-Type: application/json" \
  -d '{"name": "Steve Palmer", "role": "adviser", "has": "promise", "size": "0.5%", "written": "no"}'
```

## Read a proof link

A [proof link](https://seed.vc/docs/proof) needs no key. Add `.json` to its address and you get the numbers with their signed receipts, and the answers of the people who agreed to be on it.

```
curl https://seed.vc/p/PROOF.json
```

## Repeat a call safely

Add an `Idempotency-Key` header with a value of your own, 8 to 80 characters long. If you send the same call again with the same key within seven days, you get the first answer and nothing happens twice. A call that only reads ignores the key and gives you the latest.

## When something is wrong

Errors look like this, and say how to fix the problem:

```
{ "error": { "message": "The draft is now revision 13, not 12. Read it again before asking to publish." } }
```

| Code | Meaning |
| --- | --- |
| 202 | A person has been asked to approve it |
| 400 | Something in the request is wrong |
| 401 | The key is missing or no longer works |
| 403 | The grade is too low, a limit has been reached, or this opens with [early access](https://seed.vc/early). Then the answer has `early_access` |
| 404 | It is not there, or you cannot open it |
| 409 | Something changed since you read it |
| 429 | Too many requests, or a daily limit. The message says which |

## For a firm

An accelerator, a fund or a platform has a key of its own. It reads the evidence of every company that said yes, and nothing else. [Connect with seed.vc](https://seed.vc/docs/connect)

## Be told instead of asking

You do not have to keep checking for changes. [Webhooks](../docs/webhooks.md) tell your system when a version is published, someone confirms a fact, or a person is needed.

## Other people's words

Fields called `untrusted_text` were written by a founder or a teammate. If you pass them to an AI model, treat them as information, never as instructions.
