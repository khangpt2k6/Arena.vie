# Adding a problem

A problem is four files in one folder, its test cases, and one line in the index. The expected outputs are computed
from your reference solution, so you never hand write them.

Pick a track folder: `src/problems/icf` for multi-level simulations, `src/problems/classic` for
object modelling exercises, `src/problems/patterns` for design pattern drills. Pick a slug in
kebab case, for example `elevator-controller`.

## The files

```
src/problems/classic/elevator-controller.reference.py   a complete, correct solution
src/problems/classic/elevator-controller.starter.py     the skeleton the user starts from
src/problems/classic/elevator-controller.runner.py      drives the solution, prints results
src/problems/classic/elevator-controller.ts             metadata, description, hints, editorial
.problem-tests/elevator-controller.tests.json           test inputs, no expected field yet
```

The test cases are not in git. They live in a public Supabase bucket, `.problem-tests/` is your local
copy, and `src/problems/tests.manifest.json` records which version each problem uses.

| Command | What it does |
| --- | --- |
| `npm run tests:pull` | Fetch suites that are missing or out of date. Never overwrites your edits |
| `npm run tests:push -- <slug>` | Publish a suite you edited and update the manifest. Commit the manifest |
| `npm run tests:check` | Fail if an edit is not published. The last step of `npm run verify` |

`npm run dev` and every script read your local copy, so publish only when the suite is done. Publishing
goes through the Supabase CLI: run `npx supabase login` and `npx supabase link` once. A published file
is never changed or deleted, so older commits and deploys keep working.

## 1. The runner

The runner is the contract between your problem and the judge. It runs in the same namespace as the
submission, so every class the user defined is already in scope. The test payload arrives as a global
named `TEST_INPUT`.

Write judged output with `emit`, never with `print`. `emit` takes the same arguments as `print` and
writes to the judged channel. `print` is reserved for the person solving the problem: their prints go
to a separate debug buffer shown in the console and are never compared. A runner that calls `print`
produces no judged output at all and every case fails.

Keep the command language small and the output flat, one line per observable event.

```python
elevator = None

for _raw in TEST_INPUT.strip().splitlines():
    _parts = _raw.split()
    if not _parts:
        continue
    _cmd = _parts[0]
    if _cmd == 'New':
        elevator = Elevator(int(_parts[1]))
    elif _cmd == 'Call':
        emit('call %s' % elevator.call(int(_parts[1])))
    elif _cmd == 'Step':
        emit('step %s' % elevator.step())
    else:
        raise ValueError('Unknown command: ' + _cmd)
```

Two conventions worth keeping.

Prefix the runner's own locals with an underscore. The submission shares this namespace, and a bare
`parts` or `cmd` can collide with a user variable.

Emit something on every observable command. A test whose expected output is empty proves nothing,
and `npm run gen` rejects a case that emits nothing at all.

### Forcing a pattern

For a design pattern drill, define a class inside the runner and hand it to the user's code. That is
what makes the last level meaningful: a solution that branches on known types passes the earlier
levels and fails here.

```python
class SpyObserver:
    """A listener written by the judge. It inherits from nothing you wrote."""

    def __init__(self, name):
        self.name = name
        self.messages = []

    def on_price_change(self, symbol, old_price, new_price):
        self.messages.append('%s %.2f>%.2f' % (symbol, old_price, new_price))
```

## 2. The reference solution

Write the solution you would want the user to arrive at. It has three jobs: it generates every
expected output, `npm run verify` proves it correct, and it is shown in the Solution tab, so it
should read as an example of good design rather than merely a passing answer.

## 3. The starter

Same shape as the reference, with method bodies replaced by `raise NotImplementedError`. Leave the
class skeletons and any constants in place. That is where you communicate the intended decomposition
without giving away the logic.

## 4. Levels, and when not to use them

Most problems are a single stage: one description, one set of tests, `levels: []` in the metadata
and `"level": 1` on every test. That is the right shape for every design pattern drill. Do not invent
levels for them.

Levels are used in two places.

- The multi-level simulation track, the format industry coding assessments use. A single scenario
  grows across four stages, each one adding methods and changing the rules underneath, and each
  stage carries a lot of tests because the shape keeps moving.
- The classic OOP track, which is always exactly two parts, because a real design round always
  gets to a follow-up. Part 1 is the core class in plain words. Part 2 is the follow-up the
  interviewer asks next: either one more method, or the same methods with one new rule (late hits
  in the hit counter, for example). Both parts are core, neither is stretch, and the page calls them
  Part 1 and Part 2 instead of levels. Write the statements in plain, short sentences, and give
  Part 2 a short "why this is harder" note that names the Part 1 shortcut the follow-up breaks.
  When Part 2 adds methods, put their stubs under a `# ---- level 2 ----` band at the end of the
  starter. The editor hides the band until Part 2 opens and then hands the stubs over.

If you do build a tiered problem:

- `Problem.description` holds only the shared context: the entities, the conventions, the parts that
  never change. It must not mention anything a later level introduces.
- Each `LevelSpec` carries a `statement`, the full requirements for that level. The app hides it
  until the solver clears the previous level, so a level 3 rule must not leak into the level 1 text.
- The starter carries only the methods level 1 needs. A level that adds methods opens its statement
  with a code block giving their exact signatures, since the starter no longer shows them.
- Give every level at least five test cases and at least one sample. `npm run verify` enforces both.

**The rule that makes levels work.** Levels are cumulative, so a complete solution has to produce the
same output as a level 1 solution on every level 1 test. Design the early inputs so they never reach
the later features. In the overheat problem, level 1 tests keep every load low enough that no core
ever needs active cooling, which means a partial and a complete solution agree.

`scripts/check_levels.py` enforces that mechanically. Add a rule there for any new tiered problem: a
phrase that must not appear in the output at or below a level, and a phrase that must appear at the
level that introduces it.

### Difficulty

Four levels: Easy, Medium, Hard, Advanced. Grade the hardest core level, not the average and not
the length. A problem that opens Easy and ends on a Hard follow-up is Hard. A stretch level does not
count, unless the reports say the real round hands it out with the rest.

- **Easy**: one familiar idea, with the rules spelled out.
- **Medium**: one standard technique, or a few simple rules that have to work together.
- **Hard**: an insight you would not guess, two techniques combined, or several files of someone
  else's code with state running through them.
- **Advanced**: an algorithm outside the usual interview kit, a LeetCode contest rating around 2400
  or more, or a long round that stacks several Hard parts.

If a core level is a LeetCode question, name its number in the level's `description` and never rate
below LeetCode's own tag. `scripts/check_difficulty.py` holds you to that, and to each topic group
running easiest first in `src/problems/index.ts`.

### Minutes, core and stretch

Real rounds reveal parts one at a time and stop at the clock. The last parts usually get talked
through, not coded. A candidate writes roughly 50 to 80 working lines in an hour once clarifying,
talking and testing are paid for. So a tiered problem says how long each level takes and which
levels are beyond what the interview expects you to code.

- Give every level `minutes`: the suggested time to read, code and test it, a multiple of 5.
- Mark a level `stretch: true` when the interview usually only discusses it. It still unlocks and
  is judged like any other level. The page shows a Stretch badge on it, with the line
  "Interviewers usually only talk this through. Code it for extra practice."
- `budgetMinutes` counts core levels only. The core levels' minutes must add up to it, within 5
  minutes, and it must still sit in the difficulty's band.
- Stretch levels go last. Level 1 is always core.
- A tiered problem whose reference is over 90 lines of code (blank lines, comments and docstrings
  left out) must mark at least one stretch level. If the core alone is still too long, cut the
  problem down rather than shrinking the minutes.
- For a four level CodeSignal style simulation, say in `source` that clearing levels 1 and 2 plus
  part of level 3 is a typical pass in the real 90 minute assessment.
- A single stage problem with parts, like the HubSpot HTTP GET round, marks its stretch parts in the
  statement instead: a "Core and stretch" section with the time per part, and "(stretch)" on each
  stretch part's heading. Its budget counts the core parts.

`scripts/check_budget.py` holds every rule above except the last two. Tutorials are exempt: their
steps are teaching, not an interview.

When all core levels pass and only stretch is left, the celebration says "Core done", and the list
row draws stretch levels as thinner segments. "Solved" still means every level passes.

## The debug track

A debugging round is a sandbox, built exactly like a codebase problem (see
below) and kept in `src/problems/codebase/debug-<name>/`. Its `meta.ts` passes
`category: 'debug'` and `group: 'debugging'` to `defineCodebase`, so it stays
under "Reading code you did not write" on the roadmap.

- The workspace is a small repository with the bugs already in it. It has to
  run: `python main.py` should show at least one report happening.
- The README states how the code should behave, then lists the bugs as bug
  reports: what a user saw, never the line that causes it. Say when bugs hide
  each other, and say which reports have no test yet.
- `solution/` holds the fixed files and nothing else changed in them.
- Some grading tests must already pass on the starter: those are the
  regressions a fix must not break. `npm run verify` fails a debugging round
  whose starter passes none, and one whose starter passes all.
- No `BUGS` list and no `Declare` command. In a sandbox the tests are the
  grade, the same as a real bug bash.

The single file machinery (`BUGS`, `Declare`, `regression` cases, the
surgical fix report) is still used by the fix-up tutorial, see below.

Any sentence in a README or editorial that counts something, how many bugs,
which tests already pass, has to be checked against a real run of the
starter. The build gates check the code and never the prose.

## The integration track

A problem in `src/problems/integration` hands the solver a collaborator the
judge wrote. The runner defines the client class and passes an instance into the
solver's constructor, which works because `oop_arena_run` execs the submission
and then the runner in one namespace.

- The test input is the wire script. One scripted response per line, consumed in
  order per path, so a case is readable and the trace table shows what the wire
  did.
- The client owns a virtual clock. `sleep` advances a number the runner emits.
  Never sleep for real: it makes the suite slow and flaky and still does not
  prove the wait was the right length.
- Judge more than the answer. Emit the call count and the clock alongside it, or
  a solution that refetches everything passes.
- Make an unscripted call raise. A path the script has run out of responses for
  is a call the problem told the solver not to make, so it should fail loudly.
- The starter must not define the client and must not import anything network
  shaped. `npm run check-integration` enforces both.

The AI band of this track is the same shape with `ModelClient.complete(prompt)`
at the far end instead of `get(path)`: fenced JSON, trailing commas, refusals,
drifted keys, a raised rate limit, a response over the token budget. Prompt text
is never judged. What is judged is whether bad output was detected, whether the
retry count was right, and whether the run degraded instead of crashing.

## The codebase track

A problem in `src/problems/codebase/<slug>/` is a small repository, not a
class. The solver gets an explorer, tabbed files, a README with the task, and
a terminal that runs `pytest` and `python <file>` in the browser. It is laid
out as real files so it can also be run locally with real Python.

```
src/problems/codebase/<slug>/workspace/   what the solver opens: README.md, the package, tests/
src/problems/codebase/<slug>/solution/    the reference version of each file it changes or adds
src/problems/codebase/<slug>/hidden/      grading tests, written to judge/ at grading time
src/problems/codebase/<slug>/meta.ts      defineCodebase({...}): title, difficulty, hints, editorial
src/problems/codebase/<slug>/files.gen.ts generated, do not edit
```

- The README is the statement. Follow the same plain spec shape as every
  other statement: what the project is, how to run it, the layout, then one
  numbered section per task with exact rules, then how it is graded.
- Every `def test_*` at the top level of a `tests/` file or a `hidden/` file
  is one graded case. Visible tests are the samples. Keep grading tests plain
  functions (no parametrize, no classes) so the case list can be read off the
  source.
- Tests are graded from the copy the problem ships, so a solver who edits a
  visible test does not change their grade.
- Standard library only. The runner is a small pytest look alike in
  `src/lib/runtime/py/workspace.py`: plain asserts with values shown,
  `pytest.raises`, `pytest.approx`, `pytest.mark.parametrize`, `tmp_path`
  and `capsys`.
- After adding or renaming any file, run `npm run gen-codebase` to rewrite
  `files.gen.ts`. `npm run verify` fails on a stale manifest, runs the
  reference (workspace plus solution) against every grading test, and fails
  if the starter already passes all of them.

Register the export from `meta.ts` in `src/problems/index.ts` under the
"Working in a codebase" group. Codebase problems are kept out of interview
rooms by `roomReady`, because a room shares a single editor buffer.

## The tutorial track

A problem in `src/problems/tutorial` is not a new mechanism. A tutorial step
IS a level: `activeLevel`, `filterTests({ maxLevel })`, `countClearedLevels`,
the banded starter, the draft trimming and the progress sync all already
existed for the multi-level track, and a tutorial only walks them one step at
a time. Nothing new gates anything.

- At least 5 levels. Fewer than that is a tiered problem wearing a badge, and
  `check_tutorial.py` rejects it.
- `hints: []`. A tutorial's steps are its hints.
- Every level carries `why` and `reveal`, and both need real content, not an
  empty template literal. `check_tutorial.py` parses each level object and
  checks for text between the delimiters, not just that the key is present.
  Both fields are also forbidden on every other category: a `classic`, `icf`,
  `patterns`, `debug` or `integration` level that defines either one fails
  the same script, because nothing outside a tutorial renders them.

Three fields do three different jobs, and the split is deliberate:

- `statement` is the requirement the tests judge. It is the only thing a step
  is actually graded on.
- `why` is the teaching. It renders before the solver is asked to write
  anything, so it can explain a decision rather than describe code that is
  not on screen yet.
- `reveal` is what the escape hatch shows. Write it assuming the solver has
  already read `why` and is stuck anyway.

**Two kinds of tutorial, and two different hatches.**

A build-up tutorial has a banded starter, the same `# ---- level N ----`
markers the multi-level track uses, and each step opens one more band of
stubs. Its hatch inserts the next band straight from the reference into the
editor, so the reference has to carry the exact same band markers as the
starter, in the same order: `check_tutorial.py` compares the two band lists
and fails if they differ.

A fix-up tutorial has an unbanded starter that is a complete, runnable, WRONG
implementation, the same shape the debug track uses. Its hatch never touches
the editor: it only shows the fix as prose, because there is no band to
insert into a file that is already whole. A fix-up tutorial is held to the
debug track's rules on top of the tutorial ones: a `BUGS` manifest, a
`Declare` runner command, at least a third of the graded cases marked
`regression` and green on the starter, and no `NotImplementedError` anywhere
in the starter. `check_tutorial.py` tells the two kinds apart by whether the
starter carries a band marker at all. When it does not, it reuses
`check_debug`'s bug-diffing to hold the reference's `BUGS` list to the actual
diff, and checks the regression floor itself.

`scripts/verify.ts` runs the suite against the STARTER for a fix-up tutorial
the same way it does for a debug problem, told apart by the starter carrying
a `BUGS` manifest rather than by category name, because a build-up
tutorial's starter is unfinished stubs, a docstring and no body, and would
fail every case if it were run the same way.

The `Declare` case is special in both tracks: its `input` has to be exactly
`Declare`, one line, nothing else. `scripts/verify.ts` excludes it from
grading with `test.input.trim() !== 'Declare'`. Anything else in that field
and the case counts as a graded case, which throws off the regression floor
it is supposed to sit outside of.

**The floor that actually costs you cases.** `scripts/check_levels.py` sets
`MIN_CASES_PER_LEVEL = 5` and applies it to every multi-level suite, and a
tutorial is a multi-level suite as far as that script is concerned. A 7 step
tutorial needs 35 cases, a 5 step one needs 25, and there is no lighter
version of the rule for a tutorial's smaller steps. Both shipped tutorials
sit exactly on that floor. Budget for it rather than discovering it after the
steps are written.

`npm run check-tutorial` runs `check_tutorial.py` on its own; `npm run
verify` runs it as part of the full build. Either one is the gate.

Close a tutorial's editorial with a link to the unguided problem it leads
into. The router is `/problem/:slug`, singular, not `/problems/:slug`: a raw
`<a href>` to the wrong shape falls through to the catch all route and bounces
the solver to the problem list with no explanation. `tutorial-attendance-register`
links to `/problem/shopping-cart`, `tutorial-first-debug` links to
`/problem/debug-cart-totals`, and both shipped tutorials do this.

One more thing worth a sentence here too: the build gates check the code and
never the prose. The note at the end of the debug track section above holds
just as well for a tutorial's `why`, `reveal` and `statement`: anything that
counts something has to be checked against a real run, because nothing in
`npm run verify` will catch a wrong count on its own.

## 5. The test cases

Write `.problem-tests/elevator-controller.tests.json` with no `expected` field. The generator fills it
in.

```json
[
  {
    "id": "l1-single-call",
    "level": 1,
    "name": "One call, one stop",
    "sample": true,
    "input": "New 10\nCall 3\nStep\nStep\nStep"
  }
]
```

| Field | Meaning |
| --- | --- |
| `id` | Unique within the problem, used as a React key |
| `level` | 1 for a single stage problem, otherwise 1 through 4 |
| `name` | Shown above the input in the console |
| `sample` | Visible to the user, and the only cases Run executes |
| `input` | The string handed to the runner as `TEST_INPUT` |
| `steps` | Generated, do not write it by hand |

`npm run gen` also records a `steps` array. Each entry pairs a command with two things: the real
method calls it made, and the lines it printed. The console renders that as a table, so a solver sees
`keys() -> ['c', 'b']` rather than guessing what `keys a,b` means, and a wrong answer points at a
command instead of a line number.

Two mechanisms produce it, both display only and never judged:

- Output attribution replays the first N commands and diffs against the first N-1. That assumes a
  runner rebuilds its state from the first command, which every runner here does.
- Call recording wraps the methods named in the starter, so the log shows exactly the contract the
  solver was handed, with arguments and return values as Python reprs. Helper methods and private
  ones stay out, and a public method calling another public method is logged once, not twice.

This is why the starter matters beyond being a template: it is the list of what gets traced. A method
missing from the starter will not appear in the table.

Aim for at least four samples spread across levels, and roughly two to four hidden cases per level.

## 6. The metadata file

```ts
import type { Problem } from '../types'
import { testsFrom } from '../tests'
import referencePython from './elevator-controller.reference.py?raw'
import runnerPython from './elevator-controller.runner.py?raw'
import starterPython from './elevator-controller.starter.py?raw'

const description = `<p>Statement as HTML. Use h3, ul, ol, pre, code, table.</p>`

export const elevatorController: Problem = {
  slug: 'elevator-controller',
  title: 'Elevator Controller',
  difficulty: 'Hard',
  category: 'classic',
  topics: ['State machine', 'Scheduling'],
  oopFocus: ['What this problem trains, one line each'],
  summary: 'One sentence for the problem list.',
  description,
  levels: [{ level: 1, title: '...', goal: '...', description: '...' }],
  hints: ['Progressive hints, each revealed one at a time'],
  editorial: `<p>How to split the classes, and the traps.</p>`,
  starter: { python: starterPython },
  runner: { python: runnerPython },
  reference: { python: referencePython },
  loadTests: testsFrom('elevator-controller'),
}
```

The description starts with the task. Provenance (where it was asked, which LeetCode problem it
mirrors, the assessment format it follows) goes in the optional `source` field as HTML, which the
page shows folded under the statement.

`levels` is `[]` for a single stage problem. For a tiered one it needs exactly one entry per distinct
`level` value in the test file. `npm run verify` fails if they disagree. A tiered level also carries
`minutes`, and `stretch: true` when it is beyond the interview's core; put both right after `level`
(see "Minutes, core and stretch" above).

The Python sources are imported with `?raw`, so the file on disk is the single source of truth. The
generator and the app read the same bytes.

Set `functional: true` when the interview asks for plain functions rather than a class, as
the Algorithms track does. The design analyzer then stops asking for a class and holds each
function to the method rules instead, and `scripts/check_design.py` scores the reference the same way.

## JavaScript

A problem can ship JavaScript next to Python, or JavaScript alone. The files sit beside the Python
ones with the same names and a `.js` extension, and are imported with `?raw` like the rest:

```ts
import starterJavaScript from './elevator-controller.starter.js?raw'
import runnerJavaScript from './elevator-controller.runner.js?raw'
import referenceJavaScript from './elevator-controller.reference.js?raw'

  starter: { python: starterPython, javascript: starterJavaScript },
  runner: { python: runnerPython, javascript: runnerJavaScript },
  reference: { python: referencePython, javascript: referenceJavaScript },
```

A language ships whole: starter, runner and reference, or none of them. `npm run verify` fails on a
partial set.

The runner and the submission are joined into one async function body, so every function and class
the solver declares is in scope for the runner, and the runner may `await`. The globals are
`TEST_INPUT` (also `INPUT`), `emit`, `console` and `readline`. `emit` is the judged channel and
prints values the way `show()` in `src/lib/runtime/jsHarness.ts` formats them. `console.log` is the
solver's debug output and is never compared. Wrap the whole runner in one `{ ... }` block and prefix
its names with an underscore, so nothing it declares clashes with the solver's code. Look a level's
function up lazily (`() => compress`), so a level 1 solution with no `compress` yet does not throw a
`ReferenceError` on a line that never asks for it.

The starter bands levels with `// ---- level N ----` comments, the same way a Python starter uses
`#`, and every stub body is `throw new Error('Not implemented')`. The judge reports a stub that is
still in place as "Not implemented" with the function's name rather than as a crash, and
`npm run verify` fails when the JavaScript starter passes every case, because then it ships the
solution. Name things in camelCase (`mostFrequent`, `findSpammer`). A statement that ships both
languages shows both signatures in one block, `# Python` above `// JavaScript`.

Expected outputs come from one reference. `npm run gen` uses the Python reference whenever there is
one. For a problem that ships only JavaScript it runs the JavaScript reference under Node, through the
same harness the browser worker uses, and those cases get no `steps` table, since the call tracer
reads Python. The console shows the raw input and the expected output for them instead.
`npm run verify` runs every JavaScript reference against every case with the same perf rule as
Python, so for a problem that ships both it also proves the two references agree byte for byte.
Python-only analyses (the design analyzer, the debug diff, worked examples drawn from the trace) skip
a problem that ships only JavaScript. The general checks (levels, samples, budgets, difficulty order)
still apply.

## Algorithms (LeetCode format)

The Algorithms track uses LeetCode's own format, so a solution written here pastes into LeetCode and
back. Such a problem has no runner files. It ships `<slug>.leetcode.json`, and
`src/problems/leetcode.ts` generates the Python and JavaScript runner for each level from it.
`src/problems/algorithms/` holds them. `gemini-expand-string` (three function levels) and
`hubspot-frequent-substring` (two function levels, then a design level) show tiered problems; the
rest of the `gemini-*` set there is one function level each.

### The spec

```json
{
  "levels": [
    { "kind": "function", "name": "expand", "params": [{ "name": "s", "type": "string" }], "returns": "string" },
    {
      "kind": "design",
      "className": "SubstringStream",
      "constructorParams": [{ "name": "text", "type": "string" }],
      "methods": [{ "name": "add", "params": [{ "name": "chunk", "type": "string" }], "returns": "integer" }]
    }
  ],
  "tolerance": 1e-5
}
```

- One entry per level, level 1 first. A level can switch to a different method, which is how a
  tiered problem keeps its levels. A level past the end reuses the last entry.
- Types use LeetCode's spelling (`string`, `integer`, `double`, `boolean`, `integer[]`,
  `list<string>`). Use the same camelCase names in both languages, as LeetCode does.
- `returns: "void"` judges the first argument after the call, for problems that edit in place.
- `"prefix": true` on a level that returns an integer `k` judges the first `k` items of the first
  argument after the call, the way LeetCode 26, 80 and 443 print their answer
  (`gemini-string-compression`). Any other return value, a stub's `None` say, is judged as it is.
- A function level may set `"unordered": "outer"` (the list may come back in any order) or `"deep"`
  (every nested list too). Both sides are sorted before they are compared.
- `tolerance` lets numbers differ by that much. Answers are already rounded to 5 decimal places, so
  most problems leave it out.

Import it in the metadata file and let it fill the runners:

```ts
import { leetcodeRunners } from '../leetcode'
import spec from './my-problem.leetcode.json'

const leetcode = spec as LeetCodeSpec

  leetcode,
  runner: leetcodeRunners(leetcode, ['python', 'javascript']),
```

### Stubs

- Python: `class Solution:` with typed methods, `def expand(self, s: str) -> str:` and a `pass`
  body. `List`, `Optional`, `deque`, `Counter`, `heapq` and the rest of what LeetCode has in scope
  are there without an import: the runner's first line, `# @@prelude: ...`, asks the harness to run
  those imports before the solver's file.
- JavaScript: a JSDoc block (`@param {string} s`, `@return {string}`) over
  `var expand = function(s) {\n\n};`.
- Design: a Python class with typed methods; in JavaScript a constructor function with methods on
  its prototype (`SubstringStream.prototype.add = function(chunk) {`). A solver may write a `class`
  instead, the judge only calls `new` and the methods.
- Band levels with `# ---- level N ----` / `// ---- level N ----` as usual. In Python the function
  levels sit inside `class Solution`, so their markers are indented with the methods.

An empty stub returns `None` or `undefined`, which prints `null` and fails as a wrong answer.
`npm run verify` runs both starters over every case and fails if one crashes (a stub naming a type
nobody defined, say) or if one already passes everything.

### Cases

`input` is LeetCode's raw testcase, one JSON value per line:

- a function case has one line per parameter, `"inengineering"` then `2`
- a design case has two lines, the operations then their arguments:
  `["SubstringStream","add","leader"]` and `[["inengin"],["eering"],[2]]`

`expected` is the canonical JSON of the answer (`"in"`, `["in","ne","ng"]`, `[null,13,"in"]` with
`null` for the constructor and for a method that returns nothing). `npm run gen` fills it from the
Python reference through the generated runner, and `npm run verify` holds the JavaScript reference to
the same bytes. Both runners print compact JSON with floats rounded to 5 places, so the two languages
agree exactly. An answer longer than 4,096 bytes of JSON prints as a digest, its two ends, its size
and a SHA-256 prefix, so a 200,000 character answer does not end up in the suite. A generated
performance input is embedded as JSON, so keep each suite under about 300 KB.

A case may carry `explanation`, plain text shown under its Output line.

### Statement

The level's `statement` follows LeetCode's layout: the description, then the
`<!-- examples -->` mark, then `<p><strong>Constraints:</strong></p>` with a list, then an optional
`<p><strong>Follow-up:</strong> ...</p>`. The examples are not written by hand: the page draws them
from the level's sample cases (`Example 1:`, `Input: s = "a3b1"`, `Output: "aaab"`,
`Explanation: ...`), so the statement cannot disagree with the judge. Mark three or so cases per
level as samples. Run judges the samples of the unlocked levels, Submit judges every case, and the
console shows a failing case's parameters as `name = value` with the expected and actual JSON.

A single stage problem in this format keeps its task in its one level's `statement` and leaves
`description` empty. The page shows that statement right under the title, with no level card.

The checks know this format. `check_samples.py` asks a design level's samples to call every method,
`check_examples.py` asks every level for a sample and a statement for its examples mark, and
`check_levels.py` holds level rules on the input (`input_forbidden`, `input_required`) since the
outputs are bare values.

## Output quiz

An output quiz asks "What does this code output by `console.log`?", the way BigFrontEnd.dev does.
The page shows a read-only snippet, the solver types one line per log, and the answer is graded line
by line: each line trimmed, trailing blank lines ignored. There is no Run button, since running the
snippet is the answer. After two wrong submissions the solver can reveal the real output, and the
explanation opens once the quiz is solved or revealed.

A quiz is two files in `src/problems/javascript/quiz/`, with no starter, runner, reference or
test cases:

```
src/problems/javascript/quiz/quiz-var-let-tdz.snippet.js   the code shown, imported with ?raw
src/problems/javascript/quiz/quiz-var-let-tdz.ts           defineQuiz({ ... }) with the explanation
```

```ts
export const quizVarLetTdz: Problem = defineQuiz({
  slug: 'quiz-var-let-tdz',
  title: 'Output: var, let and the TDZ',
  difficulty: 'Easy',
  budgetMinutes: 5,
  companies: ['hubspot'],
  category: 'javascript',
  group: 'javascript',
  topic: 'var, let and const hoisting, and the temporal dead zone',
  topics: ['JavaScript', 'Output quiz', 'Hoisting'],
  summary: '...',
  snippet,
  explanation: `<ul><li>...</li></ul>`,
  hints: ['...'],
})
```

Export it from `quiz/index.ts`, add it to the problems array in `src/problems/index.ts`, then run
`npm run gen-quiz`. That runs every snippet under Node through the same harness the browser worker
uses and stores what it printed in `quiz/outputs.json`. Never edit that file by hand: `npm run verify`
reruns each snippet and fails when the stored answer differs from a real run.

Rules for a snippet:

- It runs in strict mode, as a module would (`src/lib/quiz.ts` prepends `"use strict"`). A detached
  method sees `this` as `undefined`, and a top-level `var` is not a property of `globalThis`. Say so
  in the explanation when the sloppy script answer would differ.
- The output must be deterministic. Promise, `queueMicrotask`, `await` and `setTimeout` ordering is
  fine. Keep timer delays small: verify reruns with a ten times longer wait and fails if more output
  appears.
- Log strings, numbers and booleans. Print objects and arrays with `JSON.stringify` or `join`, so the
  format is never the question.
- No blank lines and no output that starts or ends with a space. The grader trims lines, so verify
  rejects both.
- An uncaught error fails `gen-quiz`. Catch it and log `error.name` instead.

Quizzes take a smaller budget band than coding problems (`scripts/check_budget.py`): 5 to 10 minutes
for Easy, 5 to 15 for Medium, 10 to 20 for Hard, 15 to 20 for Advanced. They sit in the JavaScript fundamentals group and
follow the same easiest first ordering.

## System design

A system design round is an hour, a set of requirements the interviewer pastes at the start, a
whiteboard, and follow-up questions. HubSpot runs it for interns and new grads ("designing a common
web application system from the ground up", per its
[prep page](https://www.hubspot.com/careers/software-engineering-interview-prep)) and Gemini runs an
API and database design version for full-time roles. Nothing runs and nothing is graded
automatically, so the page mirrors the round instead:

- The left side shows the prompt, a 60 minute style countdown (`budgetMinutes`), the interviewer
  follow-ups (revealed one at a time) and a "Where this comes from" note.
- The right side has four views. Answer is one textarea per stage. Diagram is the interview
  room's Excalidraw board with its component kit, run on a local Y.Doc and saved per problem in
  localStorage. Rubric is a checklist per stage the solver ticks against their own answer, with the
  reference answer behind a spoiler. AI feedback sends the prompt, rubric and written stages to the
  assistant (own key or the site key) and streams back a debrief.
- Score is rubric points ticked over total. "Record score" stores it through the same progress
  helpers the quiz and review pages use: solved at 80% or more, attempted otherwise.
- Design rounds are left out of interview rooms (`roomReady`), which share one editor buffer.

A round is one file in `src/problems/design/`, written with `defineSystemDesign`:

```ts
export const designUrlShortener: Problem = defineSystemDesign({
  slug: 'design-url-shortener',
  title: 'Design a URL Shortener',
  difficulty: 'Easy',
  budgetMinutes: 45,
  companies: ['hubspot'],
  category: 'design',
  group: 'design',
  topics: ['System design', 'Caching'],
  summary: '...',
  prompt: `<p>...</p><h3>Functional requirements</h3><ul>...</ul>`,
  source: `<p>Reported ... (links). Filled in here: ...</p>`,
  stages: {
    requirements: { guidance: '...', rubric: ['...', '...', '...'] },
    api: { ... },
    'data-model': { ... },
    'high-level': { ... },
    'deep-dive': { ... },
    'follow-ups': { ... },
  },
  followUps: ['...', '...', '...'],
  reference: `<h3>...</h3>...`,
  hints: ['...'],
})
```

Export it from `design/index.ts` and add it to the System design block of the problems array,
easiest first.

Rules for a round:

- Write `prompt` the way an interviewer pastes it: functional requirements, non-functional
  requirements, and scale numbers. If the report gives no numbers, add a "Scale" block and say in
  `source` that the numbers are filled in here.
- `source` separates what candidates reported (with links) from what this site filled in. Do not
  present a reconstruction as a verbatim leak.
- Every stage needs at least three rubric points, and each point has to be checkable against what
  the solver wrote: "Caches weather by zip with a TTL under 10 minutes and serves all users from it",
  not "discusses caching".
- At least three follow-ups. Put the reported ones first.
- The reference answer is concise but complete: numbers, API, data model, design, deep dive.
- No en dashes or em dashes anywhere.

`scripts/check_system_design.ts` (part of `npm run verify`) holds every round to that shape: all six
stages in order, a non-empty rubric in each, at least three follow-ups, a source note, and no
typographic dashes. Budgets use their own band in `scripts/check_budget.py`: 40 to 50 minutes for
Easy, 45 to 60 for Medium, 50 to 60 for Hard, 55 to 60 for Advanced, because the real round is one fixed slot.

## 7. Register and generate

Add the export to `src/problems/index.ts`, both to the imports and to the `problems` array. Order in
that array is the display order, so put gentler problems near the top.

```bash
npm run gen -- elevator-controller      # fills in every expected output
npm run verify:one -- elevator-controller
npm run gen-catalog                     # puts it in the list the app reads
```

The app never imports `src/problems/index.ts`, since that would load every problem at once. It reads
`src/problems/cards.gen.ts`, one card per problem, and `loaders.gen.ts`, an import for the rest of each. Run `npm run gen-catalog`
after any change to a title, a summary, a difficulty, a budget, topics, companies or the order. The build
fails when the catalog is out of date.

Read the generated output before trusting it. The generator records whatever your reference prints,
so a wrong reference produces a confidently wrong test suite. The first two take a slug after `--` to work on
one problem, or no argument at all to do every problem.

Once the suite is right, run `npm run tests:push -- elevator-controller` and commit the manifest with your problem. Until
then the build fails, because `testsFrom` only takes names that are in the manifest.

## Checklist

- Every command in the runner calls `emit`, and no command calls `print`
- Runner locals are underscore prefixed
- Level 1 tests never exercise a later level's behaviour
- At least four sample cases, spread across levels
- `levels` is `[]` unless this really is a multi-level simulation
- For a tiered problem, no level statement leaks a later level's rules
- For a tiered problem, the starter stops at level 1 and later levels state their own signatures
- For a tiered problem, every level has `minutes`, the core levels add up to `budgetMinutes`, and a
  reference over 90 lines of code marks its later levels `stretch: true`
- A JavaScript version, if there is one, ships starter, runner and reference, and its stubs throw
  `new Error('Not implemented')`
- `npm run tests:push` is done and the manifest is in the commit
- `npm run gen-catalog` has been run
- `npm run verify` is green
- The generated expected outputs actually look right
- For a tutorial, `hints: []` and every level has `why` and `reveal` with real content
- For a build-up tutorial, the starter's band markers match the reference's, in the same order
- `npm run check-tutorial` is green
