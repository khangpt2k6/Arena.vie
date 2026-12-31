# Arena.vie

Practice the coding interview where an AI writes the code and you decide what gets merged.

**[Open the site](https://arenaofoop.vercel.app)** &nbsp; [A reviewed round](https://arenaofoop.vercel.app/replay/sample) &nbsp; [The merge queue](https://arenaofoop.vercel.app/queue) &nbsp; [Interview loops](https://arenaofoop.vercel.app/loops)

![A reviewed round on the site: tests passing after each merge, and the merge that let a bug in](docs/images/review.webp)

More interviews now put a coding agent next to the candidate and watch what they accept. Arena.vie runs
that round in a browser tab and then grades the decisions. Every accept and every reject is checked by
running the hidden tests with the change and without it.

## What you can do

- **Play an AI round.** An unfamiliar repository, a terminal with `pytest`, and an agent that proposes
  every edit as a diff. Five rounds of two or three stages.
- **Read the review.** Which merge let a bug in, which reject was right, what you checked first, and a
  judgment score from 0 to 100. It is counted from test results, with no language model involved. A round
  can be shared as a link.
- **Clear the merge queue.** 99 pull requests from an AI, all with passing tests, 58 of them with a bug.
  Merge or send back, point at the line, and one line of Python settles it.
- **Play a company's whole loop.** 27 companies, each drawn round by round on one time scale, with the
  sources and a word on how good they are. A run deals one problem per round against a clock that does not
  stop, records your spoken answers in the tab, and ends with what you solved and when.
- **Practice one round.** 234 problems: algorithms, multi-level simulations, object design, debugging, API
  rounds, pull request review and system design. Interview rooms have a shared editor, a whiteboard and
  video.

There is nothing to install, and running or submitting code needs no account.

![The merge queue: an AI's pull request, the line it goes wrong on, and the proof](docs/images/queue.webp)

## Rook, the scripted agent

A live model gives every candidate a different round. One gets a perfect diff, the next a broken one, and
their scores mean different things. So every round also has Rook, an agent whose edits and mistakes are
written down in advance. The page says so openly.

Rook works through the same tools as the live model: it reads files, runs the tests and proposes diffs. It
fits its edits to whatever the files look like by then, tries again when it is turned down, and answers when
you point at a bug. It needs no key and no account, and it is the same for everyone.

[`scripts/check_rook.ts`](scripts/check_rook.ts) plays every round as four kinds of people (one merges
everything, one is careful, one turns everything down first, one complains until it is fixed) and compares
the review's verdicts with the mistakes that were planted.

## How a call is judged

```mermaid
flowchart LR
  round["Round in the browser"] -- "edits, diffs, answers, test runs" --> tape["Recording"]
  tape --> versions["Every version of the code,<br/>before and after each call"]
  versions --> tests["Hidden tests on each version<br/>(Python in a web worker)"]
  tests --> merged["Merged: tests with it<br/>against tests without it"]
  tests --> sent["Sent back: tests as if<br/>it had been merged"]
  merged --> mark["A mark and a sentence"]
  sent --> mark
  mark --> score["Judgment score"]
```

A merge that turns five tests green and leaves a bug in is still marked as a bug that got through. A reject
only counts as a catch when the change would have failed a test.

## How it is built

- **No server runs your code.** Python runs on [Pyodide](https://pyodide.org) in a web worker, JavaScript in
  a fresh worker per run. A run that takes too long is stopped by dropping the worker.
- **A shared round is a stranger's code**, so it runs in a sandboxed frame that cannot reach the page, its
  storage or the account. The round travels in the link after the `#` and never reaches a server.
- **Supabase** holds accounts, progress and interview rooms behind row level security. Rooms sync with
  [Yjs](https://yjs.dev).
- **The live model** sits behind an edge function with a budget per account, per day and for the whole site.
- **Every answer is proven.** `npm run verify` runs every reference solution against every test (8,114 cases),
  every planted bug against the test that should catch it, and every pull request in the queue against its
  proof.

- **A page loads only what it shows.** Every problem is its own chunk behind a generated catalog, and the
  public pages are written out as HTML at build time.

React 19, TypeScript, Vite, Tailwind, Monaco.

```
src/problems/      one folder per track; diffs/ is the merge queue
src/data/loops/    the companies' loops, with their sources
src/lib/runtime/   Python and JavaScript in the browser
src/lib/replay/    recording a round, grading its versions, the judgment score
src/lib/ai/        the agent loop, Rook, the scorecard
supabase/          migrations and edge functions
scripts/           everything npm run verify runs
```

## Running it

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Type check and production build into `dist/` |
| `npm run verify` | Everything above, in order. Needs Python 3 on `PATH`, as `py` on Windows and `python3` elsewhere |
| `npm run gen` | Works out expected outputs from the reference solutions |
| `npm run gen-catalog` | Rewrites the catalog the app reads, after a problem was added or changed |

The test suites live in Supabase storage and not in this repository. `npm run tests:pull` fetches them.

## More

- [Hosting, payments and the AI function](docs/deploying.md)
- [Adding a problem](docs/adding-problems.md)
- [Where the object design problems come from](docs/problem-catalog.md)

Practice rounds and loops are based on public reports, and companies change them. Arena.vie is not affiliated
with the companies it names.
