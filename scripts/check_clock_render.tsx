/**
 * Render the problem clock once, outside a browser, to catch what the type
 * checker cannot: a hook used conditionally, a bad import, a crash on first
 * paint. `check_clock.ts` covers the arithmetic; this covers the component
 * around it actually mounting.
 *
 * Two shims, both harness rather than product. `localStorage` because
 * `src/lib/storage.ts` is a browser module, and `React` on the global because
 * tsx compiles JSX with the classic runtime here while Vite uses the automatic
 * one. Neither says anything about how the component behaves in the app.
 *
 * What this cannot reach: anything driven by an effect. `renderToStaticMarkup`
 * never runs them, so the interval, the banking and the sitting count are not
 * exercised here. Those are asserted against the storage layer below instead,
 * which is where the logic actually lives.
 *
 *   npx tsx --import ./scripts/register-hooks.mjs scripts/check_clock_render.tsx
 */
const shim = new Map<string, string>()
;(globalThis as any).localStorage = {
  getItem: (k: string) => shim.get(k) ?? null,
  setItem: (k: string, v: string) => void shim.set(k, v),
  removeItem: (k: string) => void shim.delete(k),
}
;(globalThis as any).window = globalThis

import * as React from 'react'
import { createElement } from 'react'
;(globalThis as any).React = React
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import { ProblemClock } from '../src/components/ProblemClock'
import { getProgress, recordClock, setTargetMinutes } from '../src/lib/storage'

const failures: string[] = []

function check(name: string, ok: boolean, detail?: string): void {
  if (ok) {
    console.log(`  ok   ${name}`)
    return
  }
  failures.push(name)
  console.error(`  FAIL ${name}${detail ? ` - ${detail}` : ''}`)
}

// ---------------------------------------------------------------- the render

const markup = renderToStaticMarkup(
  createElement(MemoryRouter, null, createElement(ProblemClock, { slug: 'meeting-scheduler', budgetMinutes: 35, solved: false })),
)

check('mounts without throwing', markup.length > 0)
check('opens at the authored budget', markup.includes('35:00'), markup.slice(0, 200))
check('says left rather than over while inside it', markup.includes('>left<'), markup.slice(0, 300))
check('shows the target under the countdown', markup.includes('of 35m'))
check('no override star until the solver sets one', !markup.includes('35m*'))
check('offers a pause once it is running', markup.includes('Pause the clock'))

// ---------------------------------------------------------------- the writes

// The render above reads a module level cache that only a mounted subscriber
// refreshes, so asserting the second render would test the harness. These go
// at the storage layer, which is what the component writes through.

recordClock('meeting-scheduler', 2_400_000, true)
const afterFirst = getProgress('meeting-scheduler')
check('a sitting banks its time', afterFirst?.spentMs === 2_400_000, String(afterFirst?.spentMs))
check('a fresh sitting is counted', afterFirst?.sessions === 1, String(afterFirst?.sessions))

recordClock('meeting-scheduler', 600_000)
const afterSecond = getProgress('meeting-scheduler')
check('more time adds to the total', afterSecond?.spentMs === 3_000_000, String(afterSecond?.spentMs))
check(
  'banking inside the same sitting does not count a new one',
  afterSecond?.sessions === 1,
  String(afterSecond?.sessions),
)

recordClock('meeting-scheduler', 0, true)
check('reopening the problem is a second sitting', getProgress('meeting-scheduler')?.sessions === 2)

setTargetMinutes('meeting-scheduler', 20)
check('an override is stored', getProgress('meeting-scheduler')?.targetMinutes === 20)
setTargetMinutes('meeting-scheduler', undefined)
check(
  'clearing an override stores nothing rather than the authored number',
  getProgress('meeting-scheduler')?.targetMinutes === undefined,
)
setTargetMinutes('meeting-scheduler', -5)
check(
  'a nonsense target is refused rather than stored',
  getProgress('meeting-scheduler')?.targetMinutes === undefined,
)

console.log('')
if (failures.length) {
  console.error(`${failures.length} clock render assertion(s) failed.`)
  process.exit(1)
}
console.log('The problem clock mounts, and its writes land where the countdown reads them.')
