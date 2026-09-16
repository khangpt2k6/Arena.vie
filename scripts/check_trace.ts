/**
 * Hold the failure trace to telling the truth about a run that stopped early.
 *
 * Steps are cut out of one run of lines by counting expected lines, because the
 * output does not say where a step's share ends. `buildReport` already refuses
 * to compare past the first mismatch, which is what stops one wrong line being
 * reported as three failures.
 *
 * What is asserted here is the other half. A run that crashed printed fewer
 * lines than the script asked for, and the first command left without its
 * output has not printed the wrong thing: it has not run. Calling that a
 * mismatch sends the reader to a command that is fine. On the debug suite that
 * is five of the cases, all of them crashes, and finding the location is the
 * whole task there.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_trace.ts
 */
import { buildReport } from '../src/components/StepTable'
import type { TraceStep } from '../src/problems/types'

const failures: string[] = []

function check(name: string, ok: boolean, detail?: string): void {
  if (ok) {
    console.log(`  ok   ${name}`)
    return
  }
  failures.push(name)
  console.error(`  FAIL ${name}${detail ? ` - ${detail}` : ''}`)
}

// The lru-eviction case, trimmed. Two commands print nothing and three print
// one line each, which is the shape every problem in this app has.
const STEPS: TraceStep[] = [
  { cmd: 'New 2', out: [] },
  { cmd: 'Put a 1', out: [] },
  { cmd: 'Get a', out: ['get a 1'] },
  { cmd: 'Put c 3', out: [] },
  { cmd: 'Keys', out: ['keys c,a'] },
  { cmd: 'Size', out: ['size 2'] },
]

// ------------------------------------------------ nothing run yet

const blank = buildReport(STEPS)
check('with no run, nothing stopped', blank.stoppedAt === null, String(blank.stoppedAt))
check('with no run, nothing diverged', !blank.rows.some((r) => r.diverged))

// ------------------------------------------------ a clean pass

const clean = buildReport(STEPS, 'get a 1\nkeys c,a\nsize 2')
check('a matching run stopped nowhere', clean.stoppedAt === null)
check('a matching run diverged nowhere', !clean.rows.some((r) => r.diverged))
check('a matching run is short of nothing', clean.lineDelta === 0)

// ------------------------------------------------ a wrong value, right count

const swapped = buildReport(STEPS, 'get a 1\nkeys c,b\nsize 2')
const bad = swapped.rows.find((r) => r.diverged)
check('a wrong line is still pinned to its command', bad?.cmd === 'Keys', String(bad?.cmd))
check('a wrong value is not reported as a stop', swapped.stoppedAt === null, String(swapped.stoppedAt))

// ------------------------------------------------ a crash before any output

// The old behaviour called `Get a` the first mismatch. It printed nothing
// because the process was already gone, which is not the same accusation.
const dead = buildReport(STEPS, '')
check(
  'a run that printed nothing names where output ran out',
  dead.stoppedAt === 3,
  String(dead.stoppedAt),
)
check(
  'a command that never ran is not called a mismatch',
  !dead.rows.some((r) => r.diverged),
  JSON.stringify(dead.rows.filter((r) => r.diverged).map((r) => r.cmd)),
)
check('with nothing printed, no command is vouched for', dead.lastGood === 0, String(dead.lastGood))
check('the command that ran out is marked as cut off', dead.rows[2].truncated === true)

// ------------------------------------------------ a crash partway through

const partial = buildReport(STEPS, 'get a 1\nkeys c,a')
check('a partial run names the last command that worked', partial.lastGood === 5, String(partial.lastGood))
check('a partial run names where it stopped', partial.stoppedAt === 6, String(partial.stoppedAt))
check(
  'the commands that did finish are not accused',
  !partial.rows.some((r) => r.diverged),
  JSON.stringify(partial.rows.filter((r) => r.diverged).map((r) => r.cmd)),
)
check(
  'the completed commands keep their comparison',
  partial.rows[4].actual?.[0] === 'keys c,a',
  JSON.stringify(partial.rows[4]),
)

// ------------------------------------------------ wrong, then cut off

// A real mismatch outranks a stop: the wrong value came first, so that is what
// the reader should be sent to.
const both = buildReport(STEPS, 'get a 9')
check('a mismatch before the cut off is still the headline', both.rows[2].diverged === true)
check('and the cut off is still reported', both.stoppedAt === 5, String(both.stoppedAt))

console.log('')
if (failures.length) {
  console.error(`${failures.length} trace assertion(s) failed.`)
  process.exit(1)
}
console.log('The failure trace separates a wrong answer from a run that stopped.')
