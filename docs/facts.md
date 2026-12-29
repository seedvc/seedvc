# How each number is measured

This page gives the exact rule behind every number that seed.vc reads from a source. If a number on a page surprises you, start here.

Numbers are only part of a page. The founder also writes a sentence or two about the team, the customers, the product, the market and what could go wrong. Those are marked as their word. [How the page is put together](../docs/raise.md)

The name in small type is the one to use in a seed file.

Every source is read when it is connected. After that, we read it again when someone opens the page, if the last reading is more than a day old. Each reading gets a signed receipt with the time on it. When a source stops answering, the last number stays on the page, marked as out of date.

## Stripe

The founder connects their own Stripe account, and no money goes through seed.vc. We ask for a key that can read charges and nothing else. A link on the Evidence page opens Stripe's form with that one permission chosen. Stripe calls this a restricted key, and a key with full access is refused.

| Fact | The rule |
| --- | --- |
| Revenue, last 30 days `revenue.monthly` | Payments that succeeded, less refunds. Disputed payments are left out |
| Revenue, the 30 days before `revenue.previous` | The same rule for days 31 to 60 |
| Largest customer `revenue.largest_share` | The biggest payer in the last 30 days, as a percentage of revenue |
| Paying customers `customers.paying` | Different customers who paid something in the last 30 days |

Things to know:

- It is money received, not monthly recurring revenue. An invoice that nobody has paid, or that was cancelled, adds nothing. A yearly payment counts in full on the day it is paid.
- If there were no payments, the page says zero in the currency of the raise.
- Only the currency with the most revenue is counted. The receipt says when others were left out.
- Sales tax and VAT are included if the customer paid them. Stripe's fees are not taken off.
- Whole units only. $6,240.99 is shown as $6,240.
- A customer is a Stripe customer. If a payment has none, we use the email address, then the card. One person with two emails counts twice.
- The receipt shows the name customers see on their card statements, when Stripe gives us one.
- We can read up to 4,000 payments from the last 60 days. Above that we stop and say so.

We keep the totals. We do not keep the payments or who made them.

## GitHub

| Fact | The rule |
| --- | --- |
| Weeks with new code `shipping.weeks` | How many of the last 12 weeks have at least one change on the main branch |
| Code changes `shipping.commits` | The number of changes on the main branch in the last 12 weeks, up to 2,000 |

To show the repository is yours, you add a small file called `.seedvc` with a code we give you.

We count changes and never read the code. The person who makes a change can set its date, so treat this as a sign and not as evidence.

## npm and PyPI

For companies that publish a package for other developers. The numbers are public, so we ask for no key.

| Fact | The rule |
| --- | --- |
| npm downloads `npm.downloads` | Downloads in the latest 30 days that npm has counted |
| The 30 days before `npm.downloads_before` | The same measure, for the 30 days before |
| PyPI downloads `pypi.downloads` | Downloads in the latest 30 days that PyPI Stats has counted, without known mirrors |
| The 30 days before `pypi.downloads_before` | The same measure, for the 30 days before |

The package has to say which public GitHub repository it is built from, and that repository has to hold the `.seedvc` file with your code. So nobody can show the downloads of a package that belongs to someone else.

A download is not a person. One company's test machines can download a package thousands of times a day, and anyone can write a program that does. Look at the change from month to month, and ask who uses it.

## Website

| Fact | The rule |
| --- | --- |
| Website `website.controlled` | A code we gave the founder is on the site, or in its DNS settings |

It shows control of the address on that day. It says nothing about what the site claims.

## Companies House

For UK companies only. This one is built, and not switched on yet.
| Fact | The rule |
| --- | --- |
| Company record `company.active` | The company number is on the public register, and its status is active |
| Shares issued `filings.share_issues` | How many times the company has filed form SH01, which says that it issued shares. The receipt gives the latest day |

It shows that the company exists. It does not show that the person asking works there.

After a round, the second one shows that the new shares were filed. It does not show who got them, or how much they paid. If the company has never filed one, nothing is shown.

## The SEC

For US companies only. The founder gives the CIK, the number the SEC gives to a company when it first files.

| Fact | The rule |
| --- | --- |
| Form D `filings.form_d` | How many Form D notices the company has filed. Changes to an earlier one are not counted. The receipt gives the latest day and the name it was filed under |

Form D tells the SEC about a private raise, and it is due within 15 days of the first sale. The SEC does not check or approve it. The fact does not show that the person asking works at that company, so compare the name.

## Five states, and what they mean

| On the page | In the data | What it means |
| --- | --- | --- |
| Read from the source | `proven` | The source gave this number at the time on the receipt |
| Confirmed by someone else | `confirmed` | The founder wrote it, and a person they asked says it is true. [What we check, and what we do not](../docs/raise.md#4-ask-someone-who-knows) |
| The founder's word | `claimed` | The founder wrote it. Nobody has checked it |
| Out of date | `stale` | It was read once, but we have not been able to read the source again |
| Not read yet | `missing` | The file asks for this number, but no source is connected. Investors do not see it |

None of them means that a company is a good investment. [How a founder could fool this page](https://seed.vc/guides/fooling-this-page) covers what these rules miss.
