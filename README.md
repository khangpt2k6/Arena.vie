# Arena.vie

An interview practice platform for the rounds SWE intern and new grad loops actually run: LeetCode
style algorithms, JavaScript fundamentals, object design, CodeSignal style multi-level simulations,
HTTP and API rounds, debugging, working in a codebase, reviewing a pull request and system design. Write code in
Python or JavaScript, run the sample tests, submit against hidden ones.

Everything runs in the browser. Python runs on Pyodide, JavaScript in a fresh web worker per run.

## Tracks

| Track | Format | Languages |
| --- | --- | --- |
| Algorithms | LeetCode's format: `class Solution` stubs, one JSON argument per line, design problems as operations and arguments, examples, constraints, hidden and perf tests | Python, JavaScript |
| JavaScript | Frontend round drills: prototypes, closures, `this`/`bind`, wrappers, promises. Built-ins you are meant to rebuild are blocked while your code runs | JavaScript |
| Multi-level simulation | One scenario that grows across levels; the next level unlocks when the current one passes, the way CodeSignal's industry framework does it | Python |
| Classic OOP and pattern drills | Class design sized for one sitting; pattern drills hand your code classes the judge wrote | Python |
| Integration | A collaborator you do not control (an HTTP client, a flaky API, a message log); the judge counts calls as well as checking answers | Python, JavaScript |
| Debugging, codebase, AI round | A small repository with a README, a file explorer and a terminal running `pytest` | Python |
| PR review | Leave line comments on a diff, graded against the planted issues | none |
| System design | HubSpot and Gemini style rounds: pasted requirements, a 45 to 60 minute clock, answers written stage by stage next to an Excalidraw board, follow-ups revealed one at a time, a rubric self-check and optional AI feedback | none |

**Company tags (VIP).** Problems taken from or mirroring a real round carry the company's logo, and the
Companies bar on the list filters by it (`/problems?company=hubspot`). Each statement says which report the
problem came from.

**The design analyzer.** For Python object design problems, the Analysis tab parses your submission
with `ast` and reports class count, methods per class, inheritance depth and design smells such as
god classes, long methods and `isinstance` chains where polymorphism belongs. Function style
problems run it in a mode that judges functions instead of asking for classes.

## Running it

```bash
npm install
npm run dev
```

Open the printed URL. The first Python run downloads the Pyodide runtime, roughly 10MB, and caches
it. JavaScript needs no download.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run verify` | Run every reference solution, in every language it ships, against every test, then the authoring checks |
| `npm run gen` | Recompute expected outputs from the reference solutions |

`npm run verify` and `npm run gen` need Python 3 on `PATH` as `py` and Node. They are authoring
tools, not part of the app.

## How it works

```
Browser tab
├── React UI (problem list, editor, console, analysis)
├── Monaco editor          lazily loaded, only on a problem page
├── Web Worker (Python)
│   └── Pyodide (CPython compiled to WebAssembly)
│       ├── oop_harness.py    runs your code plus the problem runner, captures stdout
│       └── oop_analyzer.py   static design review over the AST
└── Web Worker (JavaScript, one per run)
    └── jsHarness.ts          your code plus the runner in one async function; emit is judged
```

Each problem ships a driver script, called the runner, that exercises your classes against a text
command script. The runner writes judged output through `emit`, and the judge diffs that against the
expected output. A run that overruns its time budget is killed by discarding the whole worker, which
is the only reliable way to interrupt a tight loop inside WebAssembly.

**`print` is a real debugging tool here.** Anything your solution prints goes to a separate channel,
shown in the console as Stdout, and is never compared against the expected output. You can litter a
submission with prints and it still passes.

Progress and code drafts live in `localStorage` under the key `oop-arena.v1` (the old name, kept so
nobody loses progress after the rename). Clearing site data
clears them. Nothing leaves your machine.

## Language support

Python and JavaScript are fully supported. A problem ships whichever languages its round uses, and
the editor opens in one it ships. Java and C++ appear in the dropdown marked coming soon, behind the
same `LanguageRuntime` interface.

They are not wired up because both need a full toolchain shipped into the browser. Java needs a
WebAssembly JVM such as CheerpJ plus a compiler like ECJ. C++ needs clang compiled to WebAssembly.
Both are tens of megabytes on top of Pyodide. When either lands, only `src/lib/runtime/` changes,
plus a `runner` and `starter` entry per problem. Nothing in the UI or the judge needs to move.

## Deploying

The build is a static folder, so any static host works. Two paths are already set up.

**Vercel.** Works with a private repo and needs no settings. Import the repo at vercel.com, accept the
detected Vite preset, deploy. `vercel.json` supplies the single page app rewrite so deep links such as
`/problem/lru-cache` resolve.

**GitHub Pages.** `.github/workflows/deploy.yml` builds, runs the full reference suite, and publishes
on every push to `main`. It needs a public repo, because Pages on the free plan does not serve private
ones, so the workflow skips itself while the repo stays private. Once the repo is public, open Settings
then Pages and set the source to GitHub Actions. The site lands at
`https://<user>.github.io/<repo>/`, and the workflow passes that subpath through `--base`.

## Free and VIP

Free covers the interview rooms (hosting and joining), every algorithms problem and ten classic OOP
problems (`src/lib/access.ts`). Everything else, company tags and `/companies` included, needs VIP:
a one time $14.99 Stripe Checkout payment at `/vip`, or a grant from an admin at `/admin`. Admins are
listed in `private.admin_emails` and are VIP themselves. The lock decides what the app shows; the
problem files still ship in the bundle, so it is a paywall, not a secret.

Setup, once:

```
supabase db push                       # 20261025000000_vip_access.sql
supabase functions deploy vip-checkout
supabase functions deploy stripe-webhook   # verify_jwt = false comes from config.toml
supabase secrets set STRIPE_SECRET_KEY=sk_live_... SITE_URL=https://your.site
# Stripe dashboard: Developers, Webhooks, add <project url>/functions/v1/stripe-webhook
# with checkout.session.completed and checkout.session.async_payment_succeeded, then:
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_...
# optional: STRIPE_PRICE_ID=price_... to sell a Price from the dashboard instead of the inline $14.99
```

Another admin is one insert: `insert into private.admin_emails (email, name) values ('a@b.c', 'Name');`

## The assistant in AI-assisted rounds

AI-assisted problems put a chat panel next to the editor. It reads the files the solver shares and
cannot edit anything, the way Meta's AI-enabled round works. It reaches a model one of two ways:

- **The solver's own key.** The gear in the panel takes any OpenAI compatible endpoint, a key and a
  model id. OpenRouter is the default and has free models (ids ending in `:free`). The key stays in
  that browser's localStorage and goes only to that endpoint.
- **The site's key.** The `ai-assist` edge function calls the model on the server and streams the
  answer back. VIP accounts only. Deploy it and set its secrets:

  ```
  supabase functions deploy ai-assist
  supabase secrets set LLM_API_KEY=sk-or-...
  # optional: LLM_BASE_URL (defaults to OpenRouter), ASSIST_MODELS (comma separated, tried in order)
  ```

System design rounds reuse the same two paths for their "AI feedback" view. The request carries
`kind: 'design'`, which swaps the coding assistant's instructions for an interviewer's debrief. The
edge function picks that up once it is redeployed; an older deploy still answers, with the coding
instructions.

## Adding your own problems

See [docs/adding-problems.md](docs/adding-problems.md). Short version: four files in a folder and a
test suite in `.problem-tests/`, then `npm run gen` to compute the expected outputs, `npm run verify` to
prove the reference solution passes and `npm run tests:push` to publish the suite.

## Layout

```
src/
├── lib/
│   ├── runtime/         language runtimes; python.worker.ts drives Pyodide
│   │   └── py/          harness.py and analyzer.py, run inside Pyodide
│   ├── judge.ts         runs the tests, compares output, tracks cleared levels
│   ├── analysis.ts      types and labels for the design report
│   └── storage.ts       localStorage progress and drafts
├── problems/            one folder per track, four files per problem
├── components/          editor, console, description, analysis, celebration
└── pages/               problem list, problem workspace, progress
scripts/
├── problem_tests.py     syncs the test suites between .problem-tests/ and Supabase
├── fill_expected.py     computes expected outputs from reference solutions
└── verify.ts            runs every reference against every test
```
