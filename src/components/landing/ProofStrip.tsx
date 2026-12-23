import { useLandingStats } from './stats'
import type { CSSProperties } from 'react'
import { reveal } from './motion'
import { ROUNDS } from './rounds'

function Score({ value, label, index }: { value: number; label: string; index: number }) {
  return (
    // The term comes first for a screen reader; column-reverse puts the number on top.
    <div ref={reveal} data-reveal style={{ '--i': index } as CSSProperties} className="l-proof-item flex flex-col-reverse">
      <dt className="l-proof-label">{label}</dt>
      <dd className="l-proof-value">{value}</dd>
    </div>
  )
}

/**
 * The problem count's place while the registry is still loading: a still
 * block the width of a number, never a zero, which a skeptical visitor would
 * read as an empty product. The real figure replaces it.
 */
function Pending({ label, index }: { label: string; index: number }) {
  return (
    <div ref={reveal} data-reveal style={{ '--i': index } as CSSProperties} className="l-proof-item flex flex-col-reverse">
      <dt className="l-proof-label">{label}</dt>
      <dd className="l-proof-value">
        <span aria-hidden="true" className="l-proof-pending" />
        <span className="sr-only">loading</span>
      </dd>
    </div>
  )
}

/**
 * The proof row: four facts, each one checkable on the site. The AI round
 * and problem counts are read from the registry; the five dimensions are the
 * grader's (GRADE_SYSTEM in supabase/functions/_shared/assistant.ts).
 *
 * A plain row of figures between two hairlines, under the hero. The problem
 * count is read from the registry rather than typed in, so it can never go
 * stale. The registry loads after first paint (see stats.ts), and until then
 * the two figures that depend on it show a placeholder.
 */
export function ProofStrip() {
  const stats = useLandingStats()
  return (
    <div className="l-wrap">
      <dl className="l-proof">
        {stats ? (
          <Score index={0} value={stats.ai} label="AI-assisted assessments" />
        ) : (
          <Pending index={0} label="AI-assisted assessments" />
        )}
        <Score index={1} value={5} label="scorecard dimensions" />
        {stats ? (
          <Score index={2} value={stats.total} label={`problems across ${ROUNDS.length} interview stages`} />
        ) : (
          <Pending index={2} label={`problems across ${ROUNDS.length} interview stages`} />
        )}
        <Score index={3} value={0} label="installs required" />
      </dl>
    </div>
  )
}
