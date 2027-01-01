# Hosting Arena.vie

The site is a static folder. Accounts, interview rooms, payments and the live AI model need a Supabase
project. Without one the app still runs, keeps everything in the browser, and every AI round is played
with Rook.

## The site

**Vercel.** Import the repository and deploy. [`vercel.json`](../vercel.json) has the build command, the
caching and the rewrites. Settings to add:

| Variable | What it is |
| --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | The Supabase project. Leave out to run without accounts |
| `VITE_POSTHOG_KEY`, `VITE_POSTHOG_HOST` | Product analytics. Leave out and nothing is tracked |
| `SITE_URL` | The address used in canonical links, link previews and the sitemap |

**GitHub Pages.** [`deploy.yml`](../.github/workflows/deploy.yml) publishes `main` after CI passes. Turn
Pages on in the repository settings and set the source to GitHub Actions. It skips itself while Pages is
off. Pages gets the plain app, without the page written ahead of time for each problem.

## Supabase

```bash
supabase link --project-ref <ref>
supabase db push
supabase functions deploy ai-assist
```

`db push` is for a new project. On one that already has data, read the migrations it has not had yet and
apply them one file at a time:

```bash
supabase db query --linked --file supabase/migrations/<file>.sql
```

Sign in buttons follow the providers that are on in the dashboard, so there is nothing to set in the code.

The hidden tests are in a public storage bucket and not in git. `npm run tests:pull` fetches them and
`npm run tests:push` publishes a changed suite.

## The MCP server

`/mcp` is one Vercel function, [`api/mcp.js`](../api/mcp.js), bundled from [`server/mcp`](../server/mcp) by
`npm run build`. It lets a player's own agent join a round and plays the merge queue inside a chat. It reads
`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and needs nothing else.

A round and its agent meet on a Realtime channel, so "Allow public access" has to stay on in the Realtime
settings of the Supabase project. Without it the merge queue and the two lookup tools still work.

GitHub Pages has no functions, so there is no `/mcp` there.

[Listing it in the app directories](listing.md) has the texts for Claude, ChatGPT and the MCP registry.

## Models on the player's computer

Nothing to set up. The tab talks to Ollama, LM Studio or llama.cpp on the same computer. The models that run
inside the tab are fetched from Hugging Face at fixed commits, and the `connect-src` and `worker-src` lines in
`vercel.json` allow for both.

## The live model

The agent, the chat, the scorecard and the design feedback go through the
[`ai-assist`](../supabase/functions/ai-assist/index.ts) function. It needs an account, and it checks the
budget before it calls anybody.

```bash
supabase secrets set LLM_API_KEY=...
```

| Secret | Default | What it does |
| --- | --- | --- |
| `LLM_BASE_URL` | OpenRouter | Any OpenAI compatible endpoint |
| `ASSIST_MODELS` | Free models on OpenRouter | Comma separated, tried in order |
| `ASSIST_ROUTES` | In `_shared/assistant.ts` | On OpenAI only: JSON with a list of models for each kind of request |

Apply `20261231000000_ai_usage.sql` before deploying the function. With no budget to ask, it answers that
it is unavailable instead of spending uncounted.

The limits are one row, read on every call:

```sql
select * from private.ai_limits;
update private.ai_limits set site_day_micros = 5000000;   -- 5 dollars a day for everybody
update private.ai_limits set enabled = false;             -- off, until it is set back
```

| Limit | Default |
| --- | --- |
| One account, per day | $1.00 and 300 calls |
| One account, per minute | 40 calls |
| An account younger than a day | $0.25 |
| All accounts younger than a day | $3.00 |
| The whole site, per day | $10.00 |

Set a monthly budget at the model provider as well. Each call leaves a row in `ai_calls` with its cost,
tokens and time, never the prompt or the answer:

```sql
select day, kind, count(*) as calls, round(sum(micros) / 1e6, 2) as dollars
from public.ai_calls group by 1, 2 order by 1 desc, 4 desc;
```

Players can also use a key of their own from the gear in the panel. It stays in their browser and goes only
to the endpoint they typed.

## Free and VIP

VIP is open to everyone at the moment. The switch is `VIP_OPEN_TO_ALL`, and it is in two files that have to
agree: `src/lib/vipInfo.ts` and `supabase/functions/_shared/access.ts`. Deploy `ai-assist` again after
changing it.

With the trial over, free covers the interview rooms, every algorithms problem and ten object design
problems ([`src/lib/access.ts`](../src/lib/access.ts)). The rest needs a one time Stripe payment at `/vip`
or a grant from an admin at `/admin`. The lock decides what the app shows. The problems still ship with the
site, so it is a paywall and not a secret.

```bash
supabase functions deploy vip-checkout
supabase functions deploy stripe-webhook
supabase secrets set STRIPE_SECRET_KEY=sk_live_... SITE_URL=https://your.site
```

In the Stripe dashboard, add a webhook to `<project url>/functions/v1/stripe-webhook` for
`checkout.session.completed` and `checkout.session.async_payment_succeeded`, then:

```bash
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
supabase secrets set STRIPE_PRICE_ID=price_...   # optional: sell a price from the dashboard
```

An admin is one row:

```sql
insert into private.admin_emails (email, name) values ('a@b.c', 'Name');
```
