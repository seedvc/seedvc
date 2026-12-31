# Webhooks

seed.vc can tell another system when something happens. Add one under **Connections** in your venture. An investor can add one on the page they were sent.

## What you can hear about

| Type | When |
| --- | --- |
| `version.published` | A new version is published |
| `approval.asked` | An assistant asked for something a person has to decide |
| `link.opened` | An investor opened the page for the first time |
| `question.asked` | An investor asked a question. The question itself is not sent |
| `fact.confirmed` | Someone confirmed a statement |
| `source.failing` | A source stopped answering |

Investors only hear about `version.published`.

## What arrives

A `POST` with a small JSON body. It says what happened and where to look. It never holds terms, numbers or an investor's name. To get the details, read the [API](../docs/api.md) with a key, where every rule about access applies.

```
{
  "type": "version.published",
  "timestamp": "2026-12-28T16:20:00.000Z",
  "data": {
    "text": "Version 3 is published.",
    "url": "https://seed.vc/app/ven_.../versions"
  }
}
```

Slack and Discord get the same words in the shape they expect, so you can paste their address as it is.

## Check that it came from us

We follow [Standard Webhooks](https://www.standardwebhooks.com), which has ready-made code for most languages. Three headers come with each message: `webhook-id`, `webhook-timestamp` and `webhook-signature`. The secret is on the Connections page.

In Node, without any library:

```
import { createHmac, timingSafeEqual } from 'node:crypto';

function fromSeedvc(secret, headers, body) {
  const key = Buffer.from(secret.replace('whsec_', ''), 'base64');
  const signed = `${headers['webhook-id']}.${headers['webhook-timestamp']}.${body}`;
  const mine = Buffer.from(createHmac('sha256', key).update(signed).digest('base64'));
  const theirs = Buffer.from(headers['webhook-signature'].split(',')[1]);
  const recent = Math.abs(Date.now() / 1000 - headers['webhook-timestamp']) < 300;
  return recent && mine.length === theirs.length && timingSafeEqual(mine, theirs);
}
```

Use the body exactly as it arrived, before anything reads it as JSON.

## When it does not arrive

- Answer within four seconds, with any status from 200 to 299. Do slow work afterwards.
- We send each message once. After five failures in a row we disconnect it, and Connections shows what went wrong.
- We do not follow redirects, and we do not send to private networks.
