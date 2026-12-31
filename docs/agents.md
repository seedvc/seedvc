# Use it with an AI assistant

To set up a real raise, give your assistant one line: `Read https://seed.vc/start.md and set up my raise.` The founder still makes every decision.

There are three ways in. The first two need no account.

| | What it can reach | What it needs |
| --- | --- | --- |
| [Open server](#open-server) | Nothing. It works out sums from what you tell it | An address |
| [Sandbox](../docs/sandbox.md) | A practice raise, for a day | One request |
| [Your venture](https://seed.vc/agents) | Your draft, your evidence and your versions, as far as you allow | Your email, once. You can start the raise at the same moment |

## Open server

In your assistant's settings, add a custom connector with this address:

```
https://seed.vc/mcp/open
```

Leave any sign-in fields empty. Then ask in your own words:

- "What do we give up if we raise $750,000 at a $12 million cap?"
- "We already took $250,000 at a $5 million cap. Add that."
- "An investor offers $2 million at $8 million pre-money, with a new 10% option pool. What is left for us?"
- "Help me find the loose ends in who owns my company."
- "Now show me what is left after a $4 million round at $20 million."

In Claude, and in other apps that can show interactive tools, the answer comes with a picture of who owns what. Move the sliders, then press **Use these terms** to put the new figures in the chat. Ask "who might own part of my company?" and you get the list of loose ends as a card too.

In Claude Code:

```
claude mcp add --transport http seedvc-open https://seed.vc/mcp/open
```

### What it can do

| Tool | What it does |
| --- | --- |
| `seed_page` | Draws the page so far, says which parts are empty, and gives the founder a link to check it and keep it |
| `seed_terms` | Works out who owns what from a raise and a cap, or a raise and a valuation in a priced round. The quickest answer |
| `seed_template` | Gives a valid file to start from |
| `seed_validate` | Finds problems and says how to fix them |
| `seed_preview` | Works out ownership for a whole file, now or after a later round |
| `seed_compare` | Compares two versions in plain English |
| `seed_loose_ends` | Takes who might own something and what each side says, and lists what is still open. [Loose ends](https://seed.vc/docs/loose-ends) |
| `seed_where` | Names who publishes the usual agreement and the rules in a country, with links. [By country](https://seed.vc/docs/where) |
| `seed_link` | Makes a link that opens the file in the calculator |

### What it cannot do

It cannot send, sign, publish or contact anyone. We do not store what your assistant sends it. Your assistant's own app decides what happens to your conversation, so check its settings if the figures are private.

## On your own computer

The same nine tools also run offline, as part of the [command line tool](../docs/commands.md). Nothing leaves your machine. In the folder of your company, type:

```
npx seed.vc assistant
```

It finds the assistants on your computer, asks which ones you want, shows which files change and adds itself. It works with Claude Code, Codex, Cursor, Gemini CLI and VS Code. It keeps everything that is in those files already. If you leave `npx seed.vc` open beside your assistant, you see each change to your company as it happens.

To do it by hand in Claude Code:

```
claude mcp add seed -- npx -y seed.vc mcp
```

In other assistants that support MCP, add this to the settings:

```
{
  "mcpServers": {
    "seed": { "command": "npx", "args": ["-y", "seed.vc", "mcp"] }
  }
}
```

## No server at all

An assistant that can read web pages can start from [llms.txt](https://seed.vc/llms.txt). It lists the format, the rules and plain-text versions of these pages. There is also a [skill file](../skills/seed-vc/SKILL.md) you can give it.
