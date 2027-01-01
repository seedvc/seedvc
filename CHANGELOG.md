# Changelog

## A shorter front page, and plainer examples, 1st January 2027

- The front page is about half as long on a phone. It shows your company, three steps, and how to start
- The pages for founders and investors are shorter too
- The company in the examples is now called Entrymark, and the people in it have new names. That is in the site, the docs, the demo, the file format and the command line tool

## The website, redrawn, 1st January 2027

- The front page opens with one company, as wide as the window, and the part of it that its founder did not know about. Under it is what she wrote, and what each person said
- Headlines say what the product does. Headings stand on top of what they name, and there are fewer boxes
- The app looks the same way. Overview shows your company as wide as the page, what waits for you comes first, and an investor's page is a white document with the company's name at the top
- **Your country is said in words, beside the amounts it changes,** and you can pick another one there. We guess it from your time zone, in your browser, and send nothing. Before, it was a switch at the foot of every page

## Everyone can ask, 31st December 2026

Loose ends is the best place to start, and until now you had to wait for us before you could ask anybody.

- **Ask people what they have, from your first day.** Up to five in 24 hours, in any country. You still read and approve each email, and they still answer before they see what you wrote
- Your name has to be on your account page first, so that they know who wants to know
- Asking more people opens with early access. So do links to investors and asking somebody to confirm a fact, as before

## Ready for the first founders, 31st December 2026

We used the live site the way a new founder does, from the first email to the page an investor reads, and fixed what got in the way.

- **Your name is asked for when you start.** Until now, people you asked or invited could see your email address in its place
- **Loose ends are in your list of things to do from the first day**, and not only after you publish
- The page for loose ends and the page for early access both say, before you type anything, what works now and what we open for one company at a time
- If you ask people about loose ends and choose nobody, the page says so in plain words
- An assistant is told when the terms are only the examples that every new page starts with, so it does not repeat them as yours
- **The guide for assistants** says what to do when an assistant can only paste, how to read "$2 million at $8 million", and what to write when nobody knows which kind of cap it was

## Priced rounds, 31st December 2026

Until now seed.vc only worked for money that turns into shares later. Now it also works when investors get new shares straight away, at a set price.

- **Choose Priced round under Terms**, in any country and currency. Give the pre-money valuation, and the new option pool if there is one
- **Everything you signed earlier is worked out in the same round**: each SAFE or loan turns into shares at its cap or at this price, whichever gives that investor more. One with no cap is counted too, because now there is a price
- We always say what the valuation is taken to cover, because two term sheets with the same number can differ on it
- Compare a written agreement with your page, by its valuation and its option pool
- When you start the round after it, what was sold is part of what existing holders own. Nothing is counted twice
- `seed init --template priced`, the tools `seed_terms` and `seed_template`, the card in a chat and the calculator all do it

## Everything checked again, 31st December 2026

We went through every screen, sum and command, looking for faults. These are the ones we found and fixed.

- **Yen, won, rupees and other currencies with large numbers.** The sliders stopped too early, the first amounts were far too small, and a page said that 10,000 buys 0%. The amounts now fit the currency, and long numbers are no longer cut off
- **Deleting a company left something behind.** Answers that we kept so that an assistant could safely repeat a call stayed in our database. They now go when the company goes, and after seven days in any case
- **Find knows every page.** It could not take you to Loose ends or Questions
- Very long names and addresses stay inside the screen
- Most pages on the website load about a third less, and pages in the app load a tenth of the script they did
- A guess about the next round that is far too low is no longer blamed on your terms
- `seed init --country` takes a country by its name or its two letters, and so does `seed where`

## For a company anywhere, 31st December 2026

The website used to show the US version to everybody outside the UK. Now it has a version for everywhere else too.

- **Every page has a third version**, for a company outside the US and the UK, with its own example, currency and rules. Your browser picks one from its clock, and you can change it at the foot of any page
- **Four more countries** where we link to the people who publish the answers: Brazil, India, South Korea and the United Arab Emirates. That makes 13
- Two more templates: a convertible loan, and a SAFE written for another country
- The calculator starts with a local agreement when you are not in the US or the UK
- When we cannot tell where your company is, we ask. Before, we chose the US
- After you record an investment, the overview no longer asks you to invite your first investor
- seed.vc now checks itself every week, and every link it gives you to a law, a form or a publisher every month

## What was signed stays signed, 31st December 2026

This version mostly puts right things that were wrong. If you raised before, or somebody has already signed, look at your terms again.

- **Starting the next round dropped the discount.** It kept the cap and said nothing about the rest, so earlier investors looked smaller than they were. Now every term goes across, and you read what was added
- **Earlier agreements can be written down as they were signed**: with a pre-money cap, a discount, interest, the best later terms, or no cap at all. Before, only a post-money cap was allowed
- **What is not counted is always said.** An agreement with no cap has no price yet, and interest is never guessed. Each picture says so, on the page, in a chat and in a terminal
- **Form D is counted from the first signature**, and not from the first payment. A last day on a weekend or a US holiday moves to the next working day
- **The last day of a UK advance subscription is counted from the day it was signed**, for each agreement
- Days that have already started to count are on your list while the round is open. Before, the list started when the round closed
- When you record an investment, we now ask for the day it was signed too
- A UK advance subscription can have neither a cap nor a discount, as many do
- **Who publishes what, by country.** We link to the law firms, funds and regulators who publish the usual agreement and the rules in nine countries. `seed where DE` and the tool `seed_where` say the same
- A cap table export now brings in loan notes, pre-money caps and discounts too

## Asked once, 31st December 2026

A round is mostly people chasing each other. This version takes more of those jobs away, on every side, and after the round as well as before it.

- **Questions.** Investors ask on the page. The founder answers once, and everyone who was invited can read it. Nobody is told who asked
- **Where are you with this?** An investor says it in one press, even if it is a no, with a reason if they want to give one
- **After the round.** A short list of what is left to do, such as Form D, Companies House and the tax certificates, with the day where an official rule gives one. Investors see the same list
- **Companies you follow.** An investor signs in once and sees every founder who sent them a page: what changed, what they put in and what is still due. It downloads as a spreadsheet
- **The terminal is one window.** `seed` shows what needs you first, with a picture of whatever you choose. You can answer investors from it. If your assistant changes the file, you see what it changed straight away
- `seed assistant` adds seed.vc to Claude Code, Codex, Cursor, Gemini CLI and VS Code. `seed next` says what to do next
- In assistants that can show pictures, questions and the list after a round come as a card, and every card carries our name
- A new front page

## In the terminal, 30th December 2026

- `seed` on its own now starts a raise. It asks four questions, draws what the terms sell, and you move the raise and the cap with the arrow keys
- `seed ends` finds loose ends on your own computer, and `seed page` draws the whole company
- `seed login` signs you in with your browser, so there is no key to copy. The terminal can prepare, and never publish, invite or approve
- In assistants that can show pictures, loose ends now come as a card. So do the emails that wait for your approval
- Scripts and assistants get plain text, and are never left waiting for a key

## Live now, 29th December 2026

**Loose ends.** Old promises and unsigned work come out when an investor's lawyer looks. Now you can find them first.

- Write down everyone who might own something, be owed something or have built something, and see what is not settled
- Ask them. Each person says what they have before they see what you wrote. Then you both see the two answers, line by line
- If you choose to, investors see how many people agree and what is still open, by role, with no names or figures. If somebody is taken off the list after answering, they see that too
- seed.vc remembers what earlier investors were promised, and tells you before you publish a lower cap or close a round
- Assistants can prepare the list. They cannot answer for anybody, or change it while investors can see it
- The open agent server has an eighth tool, `seed_loose_ends`, which needs no account
- A new guide: what an investor's lawyer will ask about who owns your company

**Evidence from people**

We read how founders describe raising a first round, and what accelerators and angels say they look for. Investors care most about the team and about real customers, and those are the parts they most often take on trust. So this version is about both.

- A customer or a past colleague who confirms something now answers two or three short questions, such as whether they pay and since when. The founder does not write the answers
- If the person agrees, those answers can go on a proof link, without their name. A company with no revenue can now have something to show
- Proof links have a page of their own, with everything that can go on one
- People can change their mind. When they take an answer back, it goes from every page and every link
- UK companies can say where HMRC's advance assurance stands
- A new guide: your first round in the UK, in order
- A company in any country can start. Terms work in your currency, for any agreement with a cap or a discount
- Before anybody signs, type in what the agreement says. seed.vc puts it beside the version your investor read, and shows what a difference does to the share
- Connections has three parts now: facts come in, your terms go out, and everybody stays on the same version. Ready requests let your assistant carry things between seed.vc and the tools you already use
- Investors can give their assistant a request that puts a company in their own records
- Three new sources that need no key from you: downloads from npm and PyPI, and Form D at the SEC
- A new website, larger and calmer. The front page shows one company on two dates, so you can see what an investor sees when something changes
- The founder page shows each step with the real screen beside it
- The docs have a menu in four groups
- You can choose that only a passkey opens your account. A code by email is then not enough, to sign in or to approve. If you lose every passkey, email lets you back in after three days, and you are warned at once
- Codes have eight digits, so they cannot be guessed
- Your account page shows where you are signed in. You can end one place, choose your emails, download what we hold and delete your account
- Deleting a company needs a fresh sign-in
- Every email says why you got it. If somebody else asked us to send it, it says who, a reply goes to them, and one press stops it. No account needed
- The web framework is up to date, and a release now stops if a package we use has a known weakness, even a moderate one
- An assistant that nobody has used for 90 days has to be let in again
- Four new guides: what to show investors when you have no revenue, how to show revenue without sharing your Stripe login, whether a UK company needs a SAFE or an advance subscription, and what to ask your portfolio companies
- The public pages can now be found with a search engine. The demo, the example companies and everything private cannot
- The front page says what seed.vc is and what it is for
- Connecting Stripe takes one link and one key. The form opens with the only permission we need already chosen
- What needs early access is now said before you fill anything in
- You can start with an assistant before you have chosen a cap

## 28th December 2026

A calmer version of everything. The front page is half as long. A company now reads like a document and not a grid of boxes, on every page that shows one. The overview starts with what needs you, evidence is written where it is read, and the file under Terms is folded away. The demo and the site speak for any assistant.

**Proof links, and free for everyone**

- Put numbers read from their source behind one link, and use it in a deck, an application form or an email. The reader needs no account, and their own assistant can read it too
- A link shows the newest number, never the raise, and can be switched off
- An accelerator or an investor can ask for one without joining anything
- seed.vc is now free for accelerators, funds and networks as well. There is no paid plan

Three independent pieces of research said the same thing: a company should keep its facts current once, and everyone who is allowed to see them should stop asking. So this version does more of that.

**For accelerators and funds**

- Ask every company the same short questions in one go. Paste the list from a spreadsheet, choose the questions, and read exactly what goes out before it does
- Companies answer from a private link, with no account. Their last answers are beside each box
- See who has answered and who is late. Send the links yourself, or let us send the emails once we have checked who you are
- Every total says how many companies it comes from. A gap is never a zero, and a change counts only the companies that answered both times
- Results over time, sentences for your report, a spreadsheet of every answer, and the same thing as data
- Colleagues can work on the same firm

**For founders**

- Say what you will do and by when, and then what happened. The page keeps the first day you gave
- Told one firm already? Sign in, and the next firm's page fills itself in
- See everything you have told anyone in one place
- Your assistant can fill in an update. Only you can send it

**For investors**

- Goals drawn on one line: the day they said, and the day it happened
- Take a copy of the page, as a PDF or as plain text

Before that, on the same day:

We also went through the whole site as five kinds of first-time visitor, with AI playing each one, and fixed what was unclear or wrong.

- Give one line to your assistant, and it shows you your page before it asks you anything. There is no account and nothing to install
- A private link opens the draft as a page. Keep it with your email, or it is deleted after three days
- A new picture in the chat: the whole company, what is empty and who owns what, with a button to fill the gaps
- A connected assistant is told what comes next, and whose turn it is
- One clear choice when you let an assistant in: what it can do, and what it can never do
- Security says what your security team will ask, how to check our claims yourself, and what we do not have yet
- Our public keys, and how to check a receipt without us
- See the draft as an investor will, before you publish it
- When you publish, you are told by name which firms will read it
- A firm's list shows each company's revenue and customers, and downloads as a spreadsheet
- A receipt says in plain words what was read, from where and when
- The calculator answers for this round first, and says what a cap is
- Every page now says the same thing about who you can invite today
- A private link says why it asks for your email, and who runs seed.vc

Also new since 0.4.0:

- Anyone can start, with no form. Give one line to an assistant, and it drafts your page. Inviting investors opens one company at a time
- Connect an assistant before you have a raise, and it starts one
- A founder can say what they keep after costs, such as AI models and hosting, under Revenue
- A new example company that looks like the ones being started now
- Free, with no plans to choose from
- Close the round: write down who invested, each of them says if it is right, and the page carries on as your updates
- Start the next round with the agreements from the last one already counted
- Connect with seed.vc: an accelerator, a fund, a network or a platform reads the evidence of companies that said yes, on one page or with a key. It never sees terms
- Your seed round, live: when an investor comes back, the page starts with what changed since they last looked
- The whole company on one page. A statement can now say if it is about the team, the customers, the product, the market or what could go wrong
- Pictures before words. Ownership, revenue, customers and new code are drawn wherever they appear, and Terms shows your share through this round and the next
- Investors can move a slider to see what their money would buy
- Every decision shows what it does to your share, and what you will be saying, before you say yes
- Founders can see who has read which version
- Ask someone who knows: a customer, an old colleague or an accountant can confirm one sentence, and investors see who they are
- Connections: Slack, Discord, Zapier or your own system is told when something happens, with signed webhooks
- Investors and firms can follow a page by email or in their own chat tool, and read it into their own system
- Open a cap table in the Open Cap Table Format, and earlier SAFEs are filled in. It is read in your browser
- The website has a UK and a US version, with the agreement, prices and rules of each country
- A guide to raising in the UK and in the US, with a source for each rule
- Emails have our look, with no pictures and no tracking
- A partner page, for funds, advisers and platforms who want to connect something
- A new look in green. A full circle was read from the source, a half one was confirmed by someone else, an empty one is the founder's word, and orange means that something changed
- Facts, Approvals and Access are now called Evidence, Decisions, Investors, and Team and assistants
- The site says plainly that seed.vc is software, and not a fund
- A page for venture firms, who can publish their standard terms as a link that founders can try
- A link to a demo that has ended opens the same page of a new one
- The site lives at seed.vc, and old addresses lead there

## 0.4.0, 27th December 2026

An assistant can now start on its own, and finds the same limits as before.

- An open agent server at `/mcp/open`: ask Claude or another assistant what your terms sell, with no account
- The answer comes with a picture of who owns what, in apps that can show one, with sliders to try other terms
- A sandbox: one request gives a coding assistant a whole made-up raise to work on, and gives you the link to decide
- `seed_terms` answers from a raise and a cap, without a file
- A request to publish ends as soon as the draft changes, and says why
- Stripe receipts show the name customers see on their card statements
- Eight templates for common raises in the US and the UK, each with its own address
- A new owner saves a passkey first, and nothing is offered that a server without email cannot do
- Guides, and a page with the exact rule behind every proven number

## 0.3.0, 26th December 2026

The product runs on a live server, and anyone can try it on a made-up company.

- A demo anyone can use: a made-up company with a question waiting, on the real product
- The first account is made with a one-time link and a passkey, so nothing depends on email
- A GitHub check that says what a change to `seed.yaml` does to who owns what
- The note investors will read is shown to whoever approves it
- Codes, sessions and demos that have run out are deleted once a day

## 0.2.0, 26th December 2026

Accounts, and facts read from the source.

- Sign in with a passkey or an emailed code
- Facts from Stripe, GitHub, your website and Companies House, each with a signed receipt
- Drafts that save as you type, and published versions that never change
- Approvals: publishing and inviting always wait for a person
- Private investor links with an entry check, and a data version for each investor's assistant
- A hosted agent server and an API, with four grades of access
- One download with every version, receipt and line of history

## 0.1.0, 26th December 2026

The first version of the seed file format and the tools that read it.

- The `seed.yaml` format, with templates for a US post-money SAFE and a UK advance subscription
- A calculator that shows who owns what, now and after a next round
- Commands: `init`, `validate`, `preview`, `diff`, `link`, `verify`, `mcp`
- A local agent server with five tools that only read
- The receipt format
