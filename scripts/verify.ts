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
namespace = {"__name__": "solution"}
buffer = io.StringIO()
saved = sys.stdout
sys.stdout = buffer
ok = True
error = ""
try:
    exec(compile(payload["user"], "<solution>", "exec"), namespace)
    namespace["TEST_INPUT"] = payload["input"]
    exec(compile(payload["runner"], "<runner>", "exec"), namespace)
except BaseException:
    ok = False
    error = traceback.format_exc()
finally:
    sys.stdout = saved

print(json.dumps({"ok": ok, "stdout": buffer.getvalue(), "stderr": error}))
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
  console.error(`Khong tim thay bai co slug "${wanted}"`)
  process.exit(1)
}

for (const problem of selected) {
  const reference = problem.reference.python
  const runner = problem.runner.python
  if (!reference || !runner) {
    failures.push({
      problem: problem.slug,
      test: '-',
      detail: 'Thieu loi giai tham chieu hoac runner cho Python',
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
        detail: `mong doi:\n${test.expected}\nnhan duoc:\n${result.stdout}`,
      })
      continue
    }
    passed += 1
  }

  if (samples === 0) {
    failures.push({ problem: problem.slug, test: '-', detail: 'Khong co test mau nao' })
  }
  if (problem.levels.length !== levels.size) {
    failures.push({
      problem: problem.slug,
      test: '-',
      detail: `Mo ta ${problem.levels.length} tang nhung test chi phu ${levels.size} tang`,
    })
  }

  const mark = passed === problem.tests.length ? 'OK ' : 'FAIL'
  console.log(
    `${mark} ${problem.slug.padEnd(34)} ${passed}/${problem.tests.length} case, ` +
      `${levels.size} tang, ${samples} mau`,
  )
}

rmSync(workDir, { recursive: true, force: true })

if (failures.length > 0) {
  console.log(`\n${failures.length} loi:\n`)
  for (const failure of failures) {
    console.log(`- [${failure.problem}] ${failure.test}\n${failure.detail}\n`)
  }
  process.exit(1)
}

console.log(`\nTat ca ${checked} case deu dat tren ${selected.length} bai.`)
