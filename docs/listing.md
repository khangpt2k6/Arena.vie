# Listing Arena.vie in the app directories

The server at `https://arenaofoop.vercel.app/mcp` works today for anyone who adds the address by hand. A
listing makes it something people can find. Each of these is submitted from the owner's account.

| Where | How |
| --- | --- |
| Claude | claude.ai/directory/manage, "MCP connector". Needs a paid plan |
| ChatGPT | The plugin submission in OpenAI's developer dashboard. It asks for a file on the domain as proof |
| MCP registry | `mcp-publisher login github`, then `mcp-publisher publish` in this folder. It reads [`server.json`](../server.json) |

## What the forms ask for

**Name.** Arena.vie

**One line.** Interview practice for software engineers: review pull requests an AI wrote, and see the proof.

**Description.**

> More interviews now put a coding agent next to the candidate and watch what they accept. Arena.vie is
> practice for that.
>
> Ask for a pull request and it opens in the conversation: a change an AI wrote, with all visible tests
> passing. Merge it or send it back. Then you see the line that decides it and what the code gives when it
> runs. There are 99 of them, and 58 have a bug.
>
> Ask how a company interviews and you get its rounds in order, with the sources. Ask for a practice problem
> by topic, company or length and you get links to open in the browser.
>
> An agent such as Claude Code can also join a round that is open in your browser. You give it the code from
> the screen, it reads the files and runs the tests, and every edit it proposes waits there for your answer.
>
> No account and no key. Arena.vie is not affiliated with the companies it names.

**Links.** Documentation `https://arenaofoop.vercel.app/agents`, privacy policy
`https://arenaofoop.vercel.app/privacy`, support `https://github.com/khangpt2k6/Arena.vie/issues`.

**Sign in.** None.

**Addresses the card opens.** `https://arenaofoop.vercel.app`

## Prompts to test it with

1. Give me a pull request to review.
2. How does Rippling interview interns?
3. Find me a 30 minute practice problem about debugging.
4. Join my Arena round with the code from the screen. (Open `/problem/ai-ride-fares?agent=own` first.)

## Pictures

Three to five PNG files at least 1,000 pixels wide, each cropped to the card. `public/landing/chat-card.webp`
is one of them after a wrong call.
