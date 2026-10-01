/**
 * Runs every reference solution against every test case using the local
 * CPython interpreter. Pyodide executes the same source with the same
 * semantics, so a suite that is green here is green in the browser.
 *
 *   npx tsx scripts/verify.ts [slug]
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { problems } from '../src/problems'
import { methodsAtLevel, starterUpTo, trimDraftTo } from '../src/problems/starter'
import type { Problem } from '../src/problems/types'
import { ADVANCED } from '../src/problems/tiers'

const DRIVER = `
import io, json, sys, time, traceback

payload = json.load(open(sys.argv[1], encoding="utf-8"))
results = []


def emit_into(judged):
    def emit(*parts, sep=" ", end=chr(10)):
        judged.write(sep.join(str(part) for part in parts) + end)

    return emit


for case in payload["cases"]:
    judged = io.StringIO()
    debug = io.StringIO()
    # A fresh namespace per case, so nothing one case builds leaks into the next.
    namespace = {"__name__": "solution"}
    saved = sys.stdout
    sys.stdout = debug
    ok = True
    error = ""
    started = time.perf_counter()
    try:
        exec(compile(payload["user"], "<solution>", "exec"), namespace)
        namespace["TEST_INPUT"] = case["input"]
        namespace["emit"] = emit_into(judged)
        exec(compile(payload["runner"], "<runner>", "exec"), namespace)
    except BaseException:
        ok = False
        error = traceback.format_exc()
    finally:
        sys.stdout = saved
    results.append(
        {
            "id": case["id"],
            "ok": ok,
            "stdout": judged.getvalue(),
            "stderr": error,
            "ms": round((time.perf_counter() - started) * 1000),
        }
    )

print(json.dumps(results))
`

function normalize(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n+$/, '')
}

const workDir = mkdtempSync(join(tmpdir(), 'arena-vie-verify-'))
const driverPath = join(workDir, 'driver.py')
writeFileSync(driverPath, DRIVER, 'utf-8')

const pythonCommand = process.platform === 'win32' ? 'py' : 'python3'

interface CaseRun {
  id: string
  ok: boolean
  stdout: string
  stderr: string
  ms: number
}

/**
 * Every case for one problem goes through a single interpreter. At a thousand
 * cases the process spawn was costing more than the cases themselves.
 */
function runProblem(user: string, runner: string, cases: { id: string; input: string }[]) {
  const payloadPath = join(workDir, 'payload.json')
  writeFileSync(payloadPath, JSON.stringify({ user, runner, cases }), 'utf-8')
  const raw = execFileSync(pythonCommand, [driverPath, payloadPath], {
    encoding: 'utf-8',
    maxBuffer: 256 * 1024 * 1024,
  })
  return JSON.parse(raw) as CaseRun[]
}

interface Failure {
  problem: string
  test: string
  detail: string
}

const failures: Failure[] = []
let checked = 0

const wanted = process.argv[2]
const selected: Problem[] = wanted
  ? problems.filter((problem) => problem.slug === wanted)
  : problems

if (wanted && selected.length === 0) {
  console.error(`No problem with slug "${wanted}"`)
  process.exit(1)
}

for (const problem of selected) {
  // A review has nothing to run. scripts/check_review.py holds its answer key.
  if (problem.review) continue
  const reference = problem.reference.python
  const runner = problem.runner.python
  if (!reference || !runner) {
    failures.push({
      problem: problem.slug,
      test: '-',
      detail: 'Missing a Python reference solution or runner',
    })
    continue
  }

  // Cases live in their own chunk now, so the suite is fetched rather than read.
  const tests = await problem.loadTests()
  const levels = new Set(tests.map((test) => test.level))
  const samples = tests.filter((test) => test.sample).length
  let passed = 0
  let slowest = 0

  const runs = runProblem(
    reference,
    runner,
    tests.map((test) => ({ id: test.id, input: test.input })),
  )
  const byId = new Map(runs.map((run) => [run.id, run]))

  const ids = new Set<string>()
  for (const test of tests) {
    checked += 1
    if (ids.has(test.id)) {
      failures.push({ problem: problem.slug, test: test.id, detail: 'Duplicate case id' })
      continue
    }
    ids.add(test.id)

    const result = byId.get(test.id)
    if (!result) {
      failures.push({ problem: problem.slug, test: test.id, detail: 'The driver skipped it' })
      continue
    }
    slowest = Math.max(slowest, result.ms)
    if (!result.ok) {
      failures.push({ problem: problem.slug, test: test.id, detail: result.stderr.trim() })
      continue
    }
    if (normalize(result.stdout) !== normalize(test.expected)) {
      failures.push({
        problem: problem.slug,
        test: test.id,
        detail: `expected:\n${test.expected}\ngot:\n${result.stdout}`,
      })
      continue
    }
    // A perf case the reference itself cannot finish well inside its own budget
    // is a broken case, not a slow solver. CPython here is faster than Pyodide
    // in the browser, so leave the reference a wide margin.
    const budget = test.timeoutMs ?? problem.timeoutMs ?? 8000
    if (test.perf && result.ms > budget / 4) {
      failures.push({
        problem: problem.slug,
        test: test.id,
        detail: `perf case: the reference took ${result.ms} ms of a ${budget} ms budget`,
      })
      continue
    }
    passed += 1
  }

  // A debug problem's starter is a complete, runnable, wrong implementation
  // rather than a skeleton, so it gets a run of its own. Two things are being
  // proved: the planted bugs are real, and the cases marked as regressions
  // were actually green before the fix.
  //
  // A fix-up tutorial is the same thing with a guide rail, so it gets the same
  // run. It is told apart from a build-up tutorial by its starter carrying a
  // BUGS manifest, which is the one thing only a fix-up has.
  const fixUpTutorial =
    problem.category === 'tutorial' && /BUGS\s*=\s*\[/.test(problem.starter.python ?? '')
  if ((problem.category === 'debug' && !problem.workspace) || fixUpTutorial) {
    const starterSource = problem.starter.python ?? ''
    const starterRuns = runProblem(
      starterSource,
      runner,
      tests.map((test) => ({ id: test.id, input: test.input })),
    )
    const starterById = new Map(starterRuns.map((run) => [run.id, run]))
    // The Declare case is excluded from both counts below: it is never green
    // on a starter whose BUGS list is empty, so counting it would keep
    // brokeOnStarter permanently above zero and the gate would never fire.
    const graded = tests.filter((test) => test.input.trim() !== 'Declare')
    const regressions = graded.filter((test) => test.regression)
    let brokeOnStarter = 0

    for (const test of graded) {
      const run = starterById.get(test.id)
      const green = run?.ok === true && normalize(run.stdout) === normalize(test.expected)
      if (test.regression && !green) {
        failures.push({
          problem: problem.slug,
          test: test.id,
          detail: 'marked regression, but it does not pass on the starter either',
        })
      }
      if (!test.regression && !green) brokeOnStarter += 1
    }

    if (brokeOnStarter === 0) {
      failures.push({
        problem: problem.slug,
        test: '-',
        detail: 'every case passes on the buggy starter, so nothing here is actually broken',
      })
    }
    if (regressions.length * 3 < graded.length) {
      failures.push({
        problem: problem.slug,
        test: '-',
        detail: `only ${regressions.length} of ${graded.length} cases are regressions, needs a third`,
      })
    }
    if (starterSource.includes('NotImplementedError')) {
      failures.push({
        problem: problem.slug,
        test: '-',
        detail:
          'a debug or fix-up tutorial starter is a working implementation, ' +
          'not a skeleton with stubs',
      })
    }
  }

  // A sandbox task that is already done when the folder opens is not a task.
  // The starter has to fail at least one grading test, visible or hidden. A
  // debugging round in a sandbox also has to pass at least one on the starter:
  // those are the regressions a fix must not break.
  if (problem.workspace) {
    const starterRuns = runProblem(
      problem.starter.python ?? '',
      runner,
      tests.map((test) => ({ id: test.id, input: test.input })),
    )
    const green = starterRuns.filter(
      (run) => run.ok && normalize(run.stdout) === normalize('PASSED'),
    ).length
    if (green === tests.length) {
      failures.push({
        problem: problem.slug,
        test: '-',
        detail: 'the starter workspace already passes every grading test',
      })
    }
    if (problem.category === 'debug' && green === 0) {
      failures.push({
        problem: problem.slug,
        test: '-',
        detail: 'a debugging round needs regression tests that already pass on the starter',
      })
    }
  }

  if (samples === 0) {
    failures.push({ problem: problem.slug, test: '-', detail: 'No sample test cases' })
  }
  // An empty levels array means a single stage problem, so every test is level 1.
  const declared = problem.levels.length
  const levelsOk = declared === 0 ? levels.size === 1 && levels.has(1) : declared === levels.size
  if (!levelsOk) {
    failures.push({
      problem: problem.slug,
      test: '-',
      detail: `Declares ${declared} levels but tests cover ${levels.size}`,
    })
  }

  // The editor may only ever hold the bands a solver has unlocked. A locked
  // band's signatures give away as much as its statement does, so the scaffold
  // for level N is checked against every band above it.
  const starter = problem.starter.python ?? ''
  for (let level = 1; level < declared; level += 1) {
    const shown = starterUpTo(starter, level)
    for (let later = level + 1; later <= declared; later += 1) {
      const leaked = methodsAtLevel(starter, later).filter((name) =>
        shown.includes(`def ${name}(`),
      )
      if (leaked.length > 0) {
        failures.push({
          problem: problem.slug,
          test: '-',
          detail: `the level ${level} scaffold already names ${leaked.join(', ')}, which level ${later} introduces`,
        })
      }
    }

    // A saved draft is the other way a locked band reaches the editor, so the
    // trim that gates drafts on load is exercised on the real starter here.
    const stale = trimDraftTo(starter, level, starterUpTo(starter, declared))
    if (stale.replace(/\s+$/, '') !== shown.replace(/\s+$/, '')) {
      failures.push({
        problem: problem.slug,
        test: '-',
        detail: `a draft holding every band does not trim back to the level ${level} scaffold`,
      })
    }
  }

  const mark = passed === tests.length ? 'OK ' : 'FAIL'
  const perf = tests.filter((test) => test.perf).length
  console.log(
    `${mark} ${problem.slug.padEnd(32)} ${String(passed).padStart(4)}/${String(
      tests.length,
    ).padEnd(4)} cases, ${declared || 1} stage(s), ${samples} samples, ${perf} perf, ` +
      `slowest ${slowest} ms`,
  )
}

rmSync(workDir, { recursive: true, force: true })

// A slug in the advanced list that no problem carries hides nothing and would
// quietly start hiding the next problem to take that name.
for (const slug of ADVANCED) {
  if (!problems.some((problem) => problem.slug === slug)) {
    failures.push({ problem: slug, test: '-', detail: 'listed in src/problems/tiers.ts but no such problem' })
  }
}

if (failures.length > 0) {
  console.log(`\n${failures.length} failures:\n`)
  for (const failure of failures.slice(0, 40)) {
    console.log(`- [${failure.problem}] ${failure.test}\n${failure.detail}\n`)
  }
  if (failures.length > 40) console.log(`...and ${failures.length - 40} more`)
  process.exit(1)
}

console.log(`\nAll ${checked} cases pass across ${selected.length} problems.`)
