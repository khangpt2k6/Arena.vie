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
import type { Problem } from '../src/problems/types'

const DRIVER = `
import io, json, sys, traceback

payload = json.load(open(sys.argv[1], encoding="utf-8"))
judged = io.StringIO()
debug = io.StringIO()

def emit(*parts, sep=" ", end=chr(10)):
    judged.write(sep.join(str(part) for part in parts) + end)

namespace = {"__name__": "solution"}
saved = sys.stdout
sys.stdout = debug
ok = True
error = ""
try:
    exec(compile(payload["user"], "<solution>", "exec"), namespace)
    namespace["TEST_INPUT"] = payload["input"]
    namespace["emit"] = emit
    exec(compile(payload["runner"], "<runner>", "exec"), namespace)
except BaseException:
    ok = False
    error = traceback.format_exc()
finally:
    sys.stdout = saved

print(json.dumps({"ok": ok, "stdout": judged.getvalue(), "stderr": error}))
`

function normalize(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n+$/, '')
}

const workDir = mkdtempSync(join(tmpdir(), 'oop-arena-verify-'))
const driverPath = join(workDir, 'driver.py')
writeFileSync(driverPath, DRIVER, 'utf-8')

const pythonCommand = process.platform === 'win32' ? 'py' : 'python3'

function runPython(user: string, runner: string, input: string) {
  const payloadPath = join(workDir, 'payload.json')
  writeFileSync(payloadPath, JSON.stringify({ user, runner, input }), 'utf-8')
  const raw = execFileSync(pythonCommand, [driverPath, payloadPath], {
    encoding: 'utf-8',
    maxBuffer: 32 * 1024 * 1024,
  })
  return JSON.parse(raw) as { ok: boolean; stdout: string; stderr: string }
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

  const levels = new Set(problem.tests.map((test) => test.level))
  const samples = problem.tests.filter((test) => test.sample).length
  let passed = 0

  for (const test of problem.tests) {
    checked += 1
    const result = runPython(reference, runner, test.input)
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
    passed += 1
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

  const mark = passed === problem.tests.length ? 'OK ' : 'FAIL'
  console.log(
    `${mark} ${problem.slug.padEnd(34)} ${passed}/${problem.tests.length} cases, ` +
      `${declared || 1} stage(s), ${samples} samples`,
  )
}

rmSync(workDir, { recursive: true, force: true })

if (failures.length > 0) {
  console.log(`\n${failures.length} failures:\n`)
  for (const failure of failures) {
    console.log(`- [${failure.problem}] ${failure.test}\n${failure.detail}\n`)
  }
  process.exit(1)
}

console.log(`\nAll ${checked} cases pass across ${selected.length} problems.`)
