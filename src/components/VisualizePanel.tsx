import { useEffect, useMemo, useState } from 'react'
import type { AnyVisualAdapter } from '../lib/visual/types'
import type { Problem } from '../problems/types'
import { useTests } from '../lib/useTests'
import { loadVisual } from '../visuals'
import { TracePlayer } from './TracePlayer'

/**
 * Loads the visual for a problem and hands it the sample traces.
 *
 * This tab is not behind the solution spoiler wall on purpose: it replays a
 * sample case the user can already read in full under Testcase, so it gives
 * away nothing about how to build the classes.
 */

export function VisualizePanel({ problem }: { problem: Problem }) {
  const [adapter, setAdapter] = useState<AnyVisualAdapter | null>(null)
  const [failed, setFailed] = useState(false)

  const tests = useTests(problem)
  const cases = useMemo(
    () => tests.filter((test) => test.sample && (test.steps?.length ?? 0) > 0),
    [tests],
  )

  useEffect(() => {
    let live = true
    setAdapter(null)
    setFailed(false)

    loadVisual(problem.slug)
      .then((loaded) => {
        if (live) setAdapter(loaded)
      })
      .catch(() => {
        if (live) setFailed(true)
      })

    return () => {
      live = false
    }
  }, [problem.slug])

  if (failed) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-hard/[0.06] px-4 py-3 text-[13px] font-medium text-hard ring-1 ring-inset ring-hard/20">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-hard" aria-hidden="true" />
        <span className="flex-1">Visual failed to load.</span>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn-outline press h-8 px-3 text-xs"
        >
          Reload
        </button>
      </div>
    )
  }

  if (!adapter) {
    return (
      <div className="space-y-3" aria-label="Loading">
        <div className="skeleton h-3 w-3/5" />
        <div className="skeleton h-[220px] rounded-2xl" />
        <div className="flex gap-2">
          <div className="skeleton h-8 w-24 rounded-full" />
          <div className="skeleton h-8 flex-1 rounded-full" />
        </div>
      </div>
    )
  }

  return (
    <div className="animate-fade-up">
      <p className="mb-4 text-[13px] leading-6 text-ink-soft">{adapter.caption}</p>
      <TracePlayer adapter={adapter} cases={cases} />
    </div>
  )
}
