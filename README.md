# Arena.vie

A LeetCode style practice site built for one thing: object oriented design. Write code, run the
tests, and then read an analysis of the class structure you actually produced.

Everything runs client side. No account, no login, no server. Open it and start.

## What is different from a normal judge

Passing tests is table stakes. Two things here are aimed specifically at design practice.

**The design analyzer.** The Analysis tab parses your submission with Python's own `ast` module and
reports the shape of your solution: class count, methods per class, inheritance depth, plus design
smells like god classes, anemic data holders, long methods, deep nesting, mutable default arguments,
and `isinstance` chains where polymorphism belongs. It scores from 100 downward.

**Pattern drills that cannot be faked.** In the design pattern problems the judge registers classes
it wrote itself, which inherit from nothing you wrote. A solution that hardcodes an `if` chain over
known types passes the early levels and fails the last one. That is the point.

## Running it

```bash
npm install
npm run dev
```

Open the printed URL. The first run downloads the Python runtime, roughly 10MB, and caches it.

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build |
| `npm run verify` | Run every reference solution against every test, then check level isolation |
| `npm run gen` | Recompute expected outputs from the reference solutions |

`npm run verify` and `npm run gen` need a local Python 3 on `PATH` as `py`. They are authoring tools,
not part of the app.

## The problem set

Nine problems across three tracks.

**Multi-level simulation.** The format industry coding assessments use: one scenario that grows
across four levels, each adding methods and changing the rules underneath. You only see the
requirements for the level you are on. The next one unlocks when every test up to here passes, so
the design you commit to at level 1 is the design you live with at level 4.

- Overheat Prevention Controller (Hard, 4 levels, 28 tests)
- File Hosting Service (Medium, 4 levels, 23 tests)

**Classic OOP design.** The interview standards, sized to finish in one sitting. Single stage, one
description, no level gating.

- LRU Cache (Medium)
- Multi Size Parking Lot (Medium)
- Text Editor With Undo (Medium)

**Design pattern drills.** Single stage. Some of the tests hand your code a class the judge wrote,
which checks the pattern rather than the output.

- Observer: Stock Ticker (Easy)
- Strategy: Shipping Quotes (Easy)
- Factory: Notification Channels (Easy)
- State: Vending Machine (Medium)

## How it works

```
Browser tab
├── React UI (problem list, editor, console, analysis)
├── Monaco editor          lazily loaded, only on a problem page
└── Web Worker
    └── Pyodide (CPython compiled to WebAssembly)
        ├── oop_harness.py    runs your code plus the problem runner, captures stdout
        └── oop_analyzer.py   static design review over the AST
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

Python is fully supported. Java and C++ appear in the language dropdown marked coming soon, and the
runtime layer already has adapters for them behind a common `LanguageRuntime` interface.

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

## The assistant in AI-assisted rounds

AI-assisted problems put a chat panel next to the editor. It reads the files the solver shares and
cannot edit anything, the way Meta's AI-enabled round works. It reaches a model one of two ways:

- **The solver's own key.** The gear in the panel takes any OpenAI compatible endpoint, a key and a
  model id. OpenRouter is the default and has free models (ids ending in `:free`). The key stays in
  that browser's localStorage and goes only to that endpoint.
- **The site's key.** The `ai-assist` edge function calls the model on the server and streams the
  answer back. Signed in accounts only. Deploy it and set its secrets:

  ```
  supabase functions deploy ai-assist
  supabase secrets set LLM_API_KEY=sk-or-...
  # optional: LLM_BASE_URL (defaults to OpenRouter), ASSIST_MODELS (comma separated, tried in order)
  ```

## Adding your own problems

See [docs/adding-problems.md](docs/adding-problems.md). Short version: five files in a folder, then
`npm run gen` to compute the expected outputs and `npm run verify` to prove the reference solution
passes.

## Layout

```
src/
├── lib/
│   ├── runtime/         language runtimes; python.worker.ts drives Pyodide
│   │   └── py/          harness.py and analyzer.py, run inside Pyodide
│   ├── judge.ts         runs the tests, compares output, tracks cleared levels
│   ├── analysis.ts      types and labels for the design report
│   └── storage.ts       localStorage progress and drafts
├── problems/            one folder per track, five files per problem
├── components/          editor, console, description, analysis, celebration
└── pages/               problem list, problem workspace, progress
scripts/
├── fill_expected.py     computes expected outputs from reference solutions
└── verify.ts            runs every reference against every test
```
