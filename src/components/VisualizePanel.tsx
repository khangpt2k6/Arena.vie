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
      <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">
        The visual for this problem failed to load. Reload the page to try again.
      </p>
    )
  }

  if (!adapter) {
    return (
      <div className="rounded-xl border border-line px-4 py-10 text-center">
        <div className="mx-auto h-1 w-24 overflow-hidden rounded-full bg-line">
          <div className="judging-bar h-full" />
        </div>
        <p className="mt-3 text-[13px] text-muted">Loading the visual</p>
      </div>
    )
  }

  return (
    <div className="animate-fade-up">
      <p className="mb-3 text-[13px] leading-6 text-ink-soft">{adapter.caption}</p>
      <TracePlayer adapter={adapter} cases={cases} />
      <p className="mt-3 text-[11px] text-muted">
        This replays a sample case exactly as the reference solution ran it, so nothing here is a
        spoiler. The classes behind it are in the Solution tab.
      </p>
    </div>
  )
}
