import { useRef } from 'react'
import { useLandingStats } from './stats'
import type { CSSProperties } from 'react'
import { reveal, useCountUp } from './motion'
import { ROUNDS } from './rounds'

function Score({ value, label, index }: { value: number; label: string; index: number }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const shown = useCountUp(ref, value)
  return (
    // The term comes first for a screen reader; column-reverse puts the number on top.
    // data-flip turns the tile in about its top edge the first time it is seen.
    <div
      ref={(node) => {
        ref.current = node
        return reveal(node)
      }}
      data-flip
      style={{ '--i': index } as CSSProperties}
      className="l-score flex flex-col-reverse"
    >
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
 * The problem count's place while the registry is still loading: a shimmer
 * the width of a number, never a zero, which a skeptical visitor would read
 * as an empty product. The real tile replaces it and counts up from there.
 */
function Pending({ label }: { label: string }) {
  return (
    <div ref={reveal} data-flip className="l-score flex flex-col-reverse">
      <dt className="mt-2 text-[13px] font-medium leading-5 text-night-muted">{label}</dt>
      <dd className="l-score-value">
        <span aria-hidden="true" className="l-score-pending" />
        <span className="sr-only">loading</span>
      </dd>
    </div>
  )
}

/**
 * The scoreboard: four facts, each one checkable on the site.
 *
 * It overlaps the foot of the hero, the way a scoreboard hangs over a
 * floor, as a pane of glass with the numbers lit from inside. They count up the
 * first time it comes into view. The problem count is read from the registry
 * rather than typed in, so it can never go stale. The registry loads after
 * first paint (see stats.ts), and the tile is keyed on it so its count-up runs
 * once the real number is in rather than finishing at zero.
 */
export function ProofStrip() {
  const stats = useLandingStats()
  return (
    <div className="relative z-10 mx-auto -mt-16 max-w-[1200px] px-4 sm:px-6">
      <dl className="l-scoreboard l-card">
        {stats ? (
          <Score index={0} value={stats.total} label="problems, Easy to Hard" />
        ) : (
          <Pending label="problems, Easy to Hard" />
        )}
        <Score index={1} value={ROUNDS.length} label="tracks, one per interview round" />
        <Score index={2} value={2} label="languages: Python and JavaScript" />
        <Score index={3} value={0} label="installs. It all runs in your browser" />
      </dl>
    </div>
  )
}
