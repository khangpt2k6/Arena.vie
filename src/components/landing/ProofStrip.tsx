import { useRef } from 'react'
import { useLandingStats } from './stats'
import { useCountUp } from './motion'
import { ROUNDS } from './rounds'

function Score({ value, label }: { value: number; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const shown = useCountUp(ref, value)
  return (
    // The term comes first for a screen reader; column-reverse puts the number on top.
    <div ref={ref} className="l-score flex flex-col-reverse">
      <dt className="mt-2 text-[13px] font-medium leading-5 text-night-muted">{label}</dt>
      <dd className="l-score-value">
        {/* The counting copy is for the eye. A screen reader gets the real number once. */}
        <span aria-hidden="true">{shown}</span>
        <span className="sr-only">{value}</span>
      </dd>
    </div>
  )
}

/**
 * The scoreboard: four facts, each one checkable on the site.
 *
 * It straddles the seam under the hero, half on the night and half on the
 * paper, the way a scoreboard hangs over a floor. The numbers count up the
 * first time it comes into view. The problem count is read from the registry
 * rather than typed in, so it can never go stale. The registry loads after
 * first paint (see stats.ts), and the tile is keyed on it so its count-up runs
 * once the real number is in rather than finishing at zero.
 */
export function ProofStrip() {
  const stats = useLandingStats()
  return (
    <div className="relative z-10 mx-auto -mt-14 max-w-[1200px] px-4 sm:px-6">
      <dl className="l-scoreboard">
        <Score key={stats ? 'ready' : 'wait'} value={stats?.total ?? 0} label="problems, Easy to Hard" />
        <Score value={ROUNDS.length} label="tracks, one per interview round" />
        <Score value={2} label="languages: Python and JavaScript" />
        <Score value={0} label="installs. It all runs in your browser" />
      </dl>
    </div>
  )
}
