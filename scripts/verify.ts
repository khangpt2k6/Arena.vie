/**
 * Runs every reference solution against every test case using the local
 * CPython interpreter. Pyodide executes the same source with the same
 * semantics, so a suite that is green here is green in the browser.
 *
 * Every JavaScript reference runs too, under Node through the harness the
 * browser worker uses. Expected outputs come from one reference, Python when
 * the problem ships it, so for a problem that ships both this is also the
 * check that the two references agree.
 *
 *   npx tsx scripts/verify.ts [slug]
 *
 * With no slug it splits the problems over a few processes. Perf cases are
 * timed, so a problem that fails next to others runs again on its own, and
 * that run is the one that counts.
 */
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { availableParallelism, tmpdir } from 'node:os'
import { join } from 'node:path'
import { problems } from '../src/problems'
import { runnerFor, sameAnswer } from '../src/problems/leetcode'
import { sameStdout, stdinCase } from '../src/problems/formats'
import { declaredName, methodsAtLevel, starterUpTo, trimDraftTo } from '../src/problems/starter'
import type { Problem, TestCase } from '../src/problems/types'
import { RARELY_ASKED } from '../src/problems/tiers'
import { runJsCases } from './js_cases'
import { QUIZ_SETTLE_MS, runQuizSnippet } from '../src/lib/quiz'

const DRIVER = `
import io, json, os, sys, tempfile, time, traceback

payload = json.load(open(sys.argv[1], encoding="utf-8"))
results = []


def emit_into(judged):
    def emit(*parts, sep=" ", end=chr(10)):
        judged.write(sep.join(str(part) for part in parts) + end)

    return emit


output_path = os.path.join(tempfile.mkdtemp(), "output.txt")


def run_program(case):
    """A HackerRank case: the file runs as __main__, stdin in, OUTPUT_PATH judged."""
    debug = io.StringIO()
    saved_in, saved_out = sys.stdin, sys.stdout
    sys.stdin, sys.stdout = io.StringIO(case["input"]), debug
    os.environ["OUTPUT_PATH"] = output_path
    if os.path.exists(output_path):
        os.remove(output_path)
    ok, error = True, ""
    started = time.perf_counter()
    try:
        exec(compile(payload["user"], "<solution>", "exec"), {"__name__": "__main__"})
    except BaseException:
        ok = False
        error = traceback.format_exc()
    finally:
        sys.stdin, sys.stdout = saved_in, saved_out
    written = ""
    if os.path.exists(output_path):
        with open(output_path, encoding="utf-8") as handle:
            written = handle.read()
    return {
        "id": case["id"],
        "ok": ok,
        "stdout": written,
        "stderr": error,
        "ms": round((time.perf_counter() - started) * 1000),
    }


for case in payload["cases"]:
    if case.get("program"):
        results.append(run_program(case))
        continue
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
        runner = case.get("runner") or payload["runner"]
        # The setup line a generated LeetCode runner asks for, run first the
        # way src/lib/runtime/py/harness.py runs it.
        if runner.startswith("# @@prelude: "):
            exec(runner.split(chr(10), 1)[0][len("# @@prelude: "):], namespace)
        exec(compile(payload["user"], "<solution>", "exec"), namespace)
        namespace["TEST_INPUT"] = case["input"]
        namespace["emit"] = emit_into(judged)
        exec(compile(runner, "<runner>", "exec"), namespace)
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
function runProblem(
  user: string,
  runner: string,
  cases: { id: string; input: string; runner?: string; program?: boolean }[],
) {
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

/** `--part 2/4` is one process of a split run: every fourth problem, starting with the third. */
const [part, parts] = process.argv[2] === '--part' ? process.argv[3].split('/').map(Number) : [0, 1]
const wanted = process.argv[2] === '--part' ? undefined : process.argv[2]
const selected: Problem[] = wanted
  ? problems.filter((problem) => problem.slug === wanted)
  : problems.filter((_, index) => index % parts === part)

if (wanted && selected.length === 0) {
  console.error(`No problem with slug "${wanted}"`)
  process.exit(1)
}

interface Report {
  checked: number
  failures: Failure[]
}

/** This script again, in its own process, with its lines passed through. */
function runSelf(...args: string[]): Promise<Report> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [...process.execArgv, process.argv[1], ...args], {
      stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
    })
    let report: Report | undefined
    child.on('message', (message) => (report = message as Report))
    child.on('error', reject)
    child.on('exit', (code) =>
      report ? resolve(report) : reject(new Error(`verify ${args.join(' ')} stopped early with code ${code}`)),
    )
  })
}

/** Says what was found and ends the process. A split run hears it as a message and prints it itself. */
function finish({ checked, failures }: Report, count: number): void {
  if (process.send) {
    process.send({ checked, failures } satisfies Report)
    process.disconnect()
    return
  }
  if (failures.length > 0) {
    console.log(`\n${failures.length} failures:\n`)
    for (const failure of failures.slice(0, 40)) {
      console.log(`- [${failure.problem}] ${failure.test}\n${failure.detail}\n`)
    }
    if (failures.length > 40) console.log(`...and ${failures.length - 40} more`)
    process.exit(1)
  }
  console.log(`\nAll ${checked} cases pass across ${count} problems.`)
}

// Half the cores, so the timed cases still have room.
const PROCESSES = Math.min(4, Math.floor(availableParallelism() / 2))
if (!wanted && parts === 1 && PROCESSES > 1) {
  rmSync(workDir, { recursive: true, force: true })
  const found = await Promise.all(
    Array.from({ length: PROCESSES }, (_, index) => runSelf('--part', `${index}/${PROCESSES}`)),
  )
  const suspects = new Set(found.flatMap((report) => report.failures.map((failure) => failure.problem)))
  for (const slug of suspects) {
    if (!problems.some((problem) => problem.slug === slug)) continue
    console.log(`\n${slug} failed next to other problems. Once more on its own:`)
    for (const report of found) report.failures = report.failures.filter((failure) => failure.problem !== slug)
    found.push({ checked: 0, failures: (await runSelf(slug)).failures })
  }
  finish(
    { checked: found.reduce((sum, report) => sum + report.checked, 0), failures: found.flatMap((report) => report.failures) },
    problems.length,
  )
  process.exit(0)
}

/** What one language's run of every case found. */
interface Judged {
  passed: number
  slowest: number
}

/**
 * Compares one language's runs with the expected outputs, and holds a perf
 * case to a quarter of its budget. A perf case the reference itself cannot
 * finish well inside its own budget is a broken case, not a slow solver.
 * CPython and Node here are faster than Pyodide and a busy tab in the browser,
 * so the reference gets a wide margin.
 */
function judge(problem: Problem, tests: TestCase[], runs: CaseRun[], language: string): Judged {
  const byId = new Map(runs.map((run) => [run.id, run]))
  const tag = (id: string) => (language === 'python' ? id : `${id} (${language})`)
  let passed = 0
  let slowest = 0
  const seen = new Set<string>()
  for (const test of tests) {
    if (seen.has(test.id)) continue
    seen.add(test.id)
    const result = byId.get(test.id)
    if (!result) {
      failures.push({ problem: problem.slug, test: tag(test.id), detail: 'The driver skipped it' })
      continue
    }
    slowest = Math.max(slowest, result.ms)
    if (!result.ok) {
      failures.push({ problem: problem.slug, test: tag(test.id), detail: result.stderr.trim() })
      continue
    }
    const same = !problem.leetcode
      ? normalize(result.stdout) === normalize(test.expected)
      : asProgram(problem, test, language)
        ? sameStdout(problem.leetcode, result.stdout, test.expected)
        : sameAnswer(problem.leetcode, result.stdout, test.expected)
    if (!same) {
      failures.push({
        problem: problem.slug,
        test: tag(test.id),
        detail: `expected:\n${test.expected}\ngot:\n${result.stdout}`,
      })
      continue
    }
    const budget = test.timeoutMs ?? problem.timeoutMs ?? 8000
    if (test.perf && result.ms > budget / 4) {
      failures.push({
        problem: problem.slug,
        test: tag(test.id),
        detail: `perf case: the ${language} reference took ${result.ms} ms of a ${budget} ms budget`,
      })
      continue
    }
    passed += 1
  }
  return { passed, slowest }
}

/** A HackerRank case is judged as a program in Python, see src/lib/judge.ts. */
function asProgram(problem: Problem, test: TestCase, language: string): boolean {
  // Only a converted case reaches here as a program; a digest stays JSON.
  return problem.format === 'hackerrank' && language === 'python' && !test.viaFunction
}

/** The languages a reference can be judged in here. */
const LANGUAGES = ['python', 'javascript'] as const
type Judgeable = (typeof LANGUAGES)[number]

for (const problem of selected) {
  // A review has nothing to run. scripts/check_review.py holds its answer key.
  if (problem.review) continue
  // Neither does a system design round. scripts/check_system_design.ts holds its stages.
  if (problem.systemDesign) continue

  // An output quiz has no starter, runner or cases. Its answer is what the
  // snippet prints, so run it again and hold the stored answer to that run.
  // A second run with a much longer wait proves no timer was still pending
  // when the short one ended.
  if (problem.quiz) {
    checked += 1
    const before = failures.length
    const { snippet, expected, explanation } = problem.quiz
    const fail = (detail: string) => failures.push({ problem: problem.slug, test: 'quiz', detail })
    if (!snippet.trim()) fail('the snippet is empty')
    if (!explanation.trim()) fail('the explanation is empty')
    const run = await runQuizSnippet(snippet)
    const slow = await runQuizSnippet(snippet, QUIZ_SETTLE_MS * 10)
    if (!run.ok) fail(`the snippet threw:\n${run.error}`)
    else if (normalize(run.output) !== normalize(expected)) {
      fail(`the stored answer is stale, run npm run gen-quiz\nstored:\n${expected}\nreal run:\n${run.output}`)
    } else if (normalize(slow.output) !== normalize(run.output)) {
      fail(`the snippet still logs after ${QUIZ_SETTLE_MS} ms, keep its timers shorter`)
    } else if (expected.split('\n').some((line) => line === '' || line !== line.trim())) {
      // The grader trims every line, so a blank or padded line cannot be typed back.
      fail('a logged line is blank or has spaces at either end, which the grader cannot tell apart')
    }
    const lines = expected ? expected.split('\n').length : 0
    const mark = failures.length === before ? 'OK ' : 'FAIL'
    console.log(`${mark} ${problem.slug.padEnd(32)} output quiz, ${lines} lines`)
    continue
  }

  // A language ships whole or not at all. A starter with no runner opens an
  // editor that can never be judged, and a runner with no reference has no
  // proof the cases are right in that language.
  const shipped = LANGUAGES.filter(
    (language) =>
      problem.reference[language] !== undefined ||
      problem.runner[language] !== undefined ||
      problem.starter[language] !== undefined,
  )
  for (const language of shipped) {
    const missing = (['starter', 'runner', 'reference'] as const).filter(
      (kind) => !problem[kind][language],
    )
    if (missing.length > 0) {
      failures.push({
        problem: problem.slug,
        test: '-',
        detail: `ships ${language} but has no ${language} ${missing.join(' or ')}`,
      })
    }
  }
  const python =
    problem.reference.python && problem.runner.python
      ? { reference: problem.reference.python, runner: problem.runner.python }
      : undefined
  const javascript =
    problem.reference.javascript && problem.runner.javascript
      ? { reference: problem.reference.javascript, runner: problem.runner.javascript }
      : undefined
  if (!python && !javascript) {
    failures.push({
      problem: problem.slug,
      test: '-',
      detail: 'Missing a reference solution and runner, in Python or in JavaScript',
    })
    continue
  }

  // Cases live in their own chunk now, so the suite is fetched rather than read.
  const tests = await problem.loadTests()
  const levels = new Set(tests.map((test) => test.level))
  const samples = tests.filter((test) => test.sample).length
  const cases = tests.map((test) => ({ id: test.id, input: test.input }))
  // A LeetCode format problem generates a runner per level, so each case
  // carries the one its level needs.
  // A HackerRank problem's Python cases are judged as stdin and stdout.
  const testsIn = (language: Judgeable) =>
    problem.format === 'hackerrank' && language === 'python' && problem.leetcode
      ? tests.map((test) => stdinCase(problem.leetcode!, test))
      : tests
  const casesIn = (language: Judgeable) =>
    problem.leetcode
      ? testsIn(language).map((test) => ({
          id: test.id,
          input: test.input,
          runner: runnerFor(problem, language, test.level),
          program: asProgram(problem, test, language),
        }))
      : cases

  const ids = new Set<string>()
  for (const test of tests) {
    checked += 1
    if (ids.has(test.id)) {
      failures.push({ problem: problem.slug, test: test.id, detail: 'Duplicate case id' })
    }
    ids.add(test.id)
  }

  const results: Partial<Record<Judgeable, Judged>> = {}
  if (python) {
    results.python = judge(problem, testsIn('python'), runProblem(python.reference, python.runner, casesIn('python')), 'python')
  }
  if (javascript) {
    const runs = await runJsCases(javascript.reference, javascript.runner, casesIn('javascript'))
    results.javascript = judge(problem, tests, runs, 'javascript')

    // The JavaScript starter is the solver's first file, so it must not be the
    // answer. Bodies that throw new Error('Not implemented') fail every case,
    // and a starter that passes them all ships the solution.
    const starter = problem.starter.javascript
    if (starter && problem.category !== 'debug' && problem.category !== 'tutorial') {
      const expected = new Map(tests.map((test) => [test.id, test.expected]))
      const green = (await runJsCases(starter, javascript.runner, casesIn('javascript'))).filter(
        (run) => run.ok && normalize(run.stdout) === normalize(expected.get(run.id) ?? ''),
      ).length
      if (green === tests.length) {
        failures.push({
          problem: problem.slug,
          test: '-',
          detail: 'the JavaScript starter passes every case, so it ships the solution',
        })
      }
    }
  }
  // A LeetCode format starter is the stub the solver opens: it has to load
  // and answer every case without crashing (an empty body returns null), so
  // a stub that names a type it never imports fails here, not in the
  // browser. And it must not already be the answer.
  if (problem.leetcode) {
    for (const language of shipped) {
      const starter = problem.starter[language]
      const runner = problem.runner[language]
      if (!starter || !runner) continue
      const runs =
        language === 'python'
          ? runProblem(starter, runner, casesIn('python'))
          : await runJsCases(starter, runner, casesIn('javascript'))
      // HackerRank's own stub has no body, so it cannot load until it is written.
      const bodiless = language === 'python' && problem.format === 'hackerrank'
      const crashed = bodiless ? undefined : runs.find((run) => !run.ok)
      if (crashed) {
        failures.push({
          problem: problem.slug,
          test: `${crashed.id} (${language} starter)`,
          detail: `the starter crashes instead of returning a wrong answer:
${crashed.stderr.trim()}`,
        })
      }
      const byId = new Map(testsIn(language).map((test) => [test.id, test]))
      const green = runs.filter((run) => {
        const test = byId.get(run.id)
        if (!run.ok || !test) return false
        return asProgram(problem, test, language)
          ? sameStdout(problem.leetcode!, run.stdout, test.expected)
          : sameAnswer(problem.leetcode!, run.stdout, test.expected)
      }).length
      if (green === tests.length) {
        failures.push({
          problem: problem.slug,
          test: '-',
          detail: `the ${language} starter passes every case, so it ships the solution`,
        })
      }
    }
  }

  // A case passes only when it passes in every language the problem ships.
  const judged = Object.values(results)
  const passed = Math.min(...judged.map((entry) => entry.passed))
  const slowest = Math.max(...judged.map((entry) => entry.slowest))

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
  if (python && ((problem.category === 'debug' && !problem.workspace) || fixUpTutorial)) {
    const starterSource = problem.starter.python ?? ''
    const starterRuns = runProblem(
      starterSource,
      python.runner,
      cases,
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
  if (python && problem.workspace) {
    const starterRuns = runProblem(
      problem.starter.python ?? '',
      python.runner,
      cases,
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
  //
  // Every language's starter is banded the same way, `# ---- level N ----`
  // in Python and `// ---- level N ----` in JavaScript.
  for (const language of shipped) {
    const starter = problem.starter[language] ?? ''
    const where = language === 'python' ? '' : ` (${language})`
    for (let level = 1; level < declared; level += 1) {
      const shown = starterUpTo(starter, level)
      const named = new Set(shown.split('\n').map(declaredName))
      for (let later = level + 1; later <= declared; later += 1) {
        const leaked = methodsAtLevel(starter, later).filter((name) => named.has(name))
        if (leaked.length > 0) {
          failures.push({
            problem: problem.slug,
            test: '-',
            detail: `the level ${level} scaffold${where} already names ${leaked.join(', ')}, which level ${later} introduces`,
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
          detail: `a draft holding every band${where} does not trim back to the level ${level} scaffold`,
        })
      }
    }
  }

  const mark = passed === tests.length ? 'OK ' : 'FAIL'
  const perf = tests.filter((test) => test.perf).length
  console.log(
    `${mark} ${problem.slug.padEnd(32)} ${String(passed).padStart(4)}/${String(
      tests.length,
    ).padEnd(4)} cases, ${declared || 1} stage(s), ${samples} samples, ${perf} perf, ` +
      `slowest ${slowest} ms${javascript ? `, judged in ${Object.keys(results).join(' and ')}` : ''}`,
  )
}

rmSync(workDir, { recursive: true, force: true })

// A slug in the rarely asked list that no problem carries hides nothing and would
// quietly start hiding the next problem to take that name.
for (const slug of part === 0 ? RARELY_ASKED : []) {
  if (!problems.some((problem) => problem.slug === slug)) {
    failures.push({ problem: slug, test: '-', detail: 'listed in src/problems/tiers.ts but no such problem' })
  }
}

finish({ checked, failures }, selected.length)
