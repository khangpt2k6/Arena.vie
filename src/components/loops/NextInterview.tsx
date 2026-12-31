import { Suspense, lazy, useState } from 'react'
import { ahead, dayOf, isInRound, openRun } from '../../lib/loops/state'
import { useLoops } from '../../lib/loops/store'

const NextUp = lazy(() => import('./NextUp'))

/**
 * One line on top of the problem list for somebody with an interview ahead:
 * how far off it is, how much of its loop they have solved, and the problem to
 * do next. A run that waits between two rounds comes first.
 *
 * Most visitors have neither, and they do not download the loops for it.
 */
export function NextInterview() {
  const state = useLoops()
  const [today] = useState(() => dayOf(new Date()))
  const run = openRun(state)
  if (!(run && !isInRound(run)) && ahead(state, today).length === 0) return null
  return (
    <Suspense fallback={<div className="mb-4 h-[68px]" />}>
      <NextUp />
    </Suspense>
  )
}
