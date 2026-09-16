/**
 * Holds the problem clock's arithmetic to fixed behaviour.
 *
 * `src/lib/clock.ts` is the whole of the countdown that is worth testing. The
 * component around it renders a string and owns an interval; the interesting
 * failures are all in here. Two in particular:
 *
 *  - elapsed is derived from wall clock deltas rather than from counting
 *    ticks, because a backgrounded tab is throttled to roughly one tick a
 *    minute and a tick counter would report a solve as far shorter than it
 *    was. The frozen tab assertions below are what pin that.
 *  - the merge takes the max of two machines rather than the sum, because a
 *    sitting that synced twice is one sitting.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_clock.ts
 */
import {
  MAX_SANE_GAP_MS,
  elapsedMs,
  formatDuration,
  mergeSessions,
  mergeSpent,
  overrunMs,
  readout,
  remainingMs,
} from '../src/lib/clock'

const failures: string[] = []

function check(name: string, ok: boolean, detail?: string): void {
  if (ok) {
    console.log(`  ok   ${name}`)
    return
  }
  failures.push(detail ? `${name}: ${detail}` : name)
  console.error(`  FAIL ${name}${detail ? ` - ${detail}` : ''}`)
}

// ------------------------------------------------------------ formatDuration

check('formatDuration: zero is 00:00', formatDuration(0) === '00:00', formatDuration(0))
check(
  'formatDuration: rounds down, so 59.9s is still 00:59',
  formatDuration(59_999) === '00:59',
  formatDuration(59_999),
)
check('formatDuration: 60s rolls the minute', formatDuration(60_000) === '01:00')
check('formatDuration: pads both halves', formatDuration(65_000) === '01:05')
check(
  'formatDuration: an hour grows a third field rather than showing 60:00',
  formatDuration(3_600_000) === '1:00:00',
  formatDuration(3_600_000),
)
check('formatDuration: past the hour keeps mm:ss padded', formatDuration(3_723_000) === '1:02:03')
check(
  'formatDuration: a negative reads as its magnitude, the sign is the caller\u2019s job',
  formatDuration(-65_000) === '01:05',
  formatDuration(-65_000),
)

// ------------------------------------------------------------ elapsedMs

check(
  'elapsedMs: a paused clock is worth exactly what it banked',
  elapsedMs({ accumulatedMs: 90_000, runningSince: null }, 1_000_000) === 90_000,
)
check(
  'elapsedMs: a running clock adds the time since it started',
  elapsedMs({ accumulatedMs: 90_000, runningSince: 1_000_000 }, 1_030_000) === 120_000,
)
check(
  'elapsedMs: a fresh clock at the instant it starts is zero',
  elapsedMs({ accumulatedMs: 0, runningSince: 5_000 }, 5_000) === 0,
)

// A backgrounded tab is throttled hard, so the next tick can arrive minutes
// after the last one. The reading has to be the real gap, not the tick count.
check(
  'elapsedMs: a tab frozen for eight minutes reports eight minutes',
  elapsedMs({ accumulatedMs: 0, runningSince: 0 }, 480_000) === 480_000,
)

// Clock skew and laptop sleep both move `now` in ways a timer cannot predict.
check(
  'elapsedMs: a backwards clock never makes elapsed shrink',
  elapsedMs({ accumulatedMs: 30_000, runningSince: 1_000_000 }, 999_000) === 30_000,
  String(elapsedMs({ accumulatedMs: 30_000, runningSince: 1_000_000 }, 999_000)),
)
check(
  'elapsedMs: a gap longer than a sitting is capped rather than banked',
  elapsedMs({ accumulatedMs: 0, runningSince: 0 }, MAX_SANE_GAP_MS + 60_000) === MAX_SANE_GAP_MS,
  String(elapsedMs({ accumulatedMs: 0, runningSince: 0 }, MAX_SANE_GAP_MS + 60_000)),
)

// ------------------------------------------------------------ remaining / overrun

check('remainingMs: under budget is positive', remainingMs(35, 600_000) === 1_500_000)
check('remainingMs: exactly on budget is zero', remainingMs(35, 2_100_000) === 0)
check('remainingMs: past budget goes negative', remainingMs(35, 2_400_000) === -300_000)
check('overrunMs: nothing owed while under budget', overrunMs(35, 600_000) === 0)
check('overrunMs: owed time is positive once past', overrunMs(35, 2_400_000) === 300_000)

// ------------------------------------------------------------ readout

const under = readout(35, 600_000)
check('readout: under budget counts down', under.text === '25:00 left' && !under.over, under.text)

const at = readout(35, 2_100_000)
check('readout: the moment it runs out still reads as left', at.text === '00:00 left' && !at.over, at.text)

const over = readout(35, 2_400_000)
check('readout: past budget switches to over', over.text === '05:00 over' && over.over, over.text)

// ------------------------------------------------------------ merge

// Two machines, one sitting that synced to both. Summing would say an hour.
check('mergeSpent: takes the larger, never the sum', mergeSpent(1_800_000, 1_800_000) === 1_800_000)
check('mergeSpent: a missing side does not erase the other', mergeSpent(undefined, 600_000) === 600_000)
check('mergeSpent: two missing sides are zero', mergeSpent(undefined, undefined) === 0)
check('mergeSessions: takes the larger, never the sum', mergeSessions(3, 3) === 3)
check('mergeSessions: a missing side does not erase the other', mergeSessions(undefined, 4) === 4)

// ------------------------------------------------------------

console.log('')
if (failures.length) {
  console.error(`${failures.length} clock assertion(s) failed.`)
  process.exit(1)
}
console.log('The problem clock counts the way the countdown relies on.')
