import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { allDifficulties } from '../../problems'
import type { Difficulty } from '../../problems/types'
import { Owl, progressOwl } from '../Owl'

const LABEL: Record<Difficulty, string> = { Easy: 'Easy', Medium: 'Med.', Hard: 'Hard', Advanced: 'Adv.' }
const TEXT: Record<Difficulty, string> = { Easy: 'text-easy', Medium: 'text-medium', Hard: 'text-hard', Advanced: 'text-advanced' }
const FILL: Record<Difficulty, string> = { Easy: 'bg-easy', Medium: 'bg-medium', Hard: 'bg-hard', Advanced: 'bg-advanced' }

const R = 38
const CIRCUMFERENCE = 2 * Math.PI * R
const GAP = 10

/** False for the first frame, so arcs and bars grow in from nothing. */
function useArrived(): boolean {
  const [arrived, setArrived] = useState(false)
  useEffect(() => {
    const frame = requestAnimationFrame(() => setArrived(true))
    return () => cancelAnimationFrame(frame)
  }, [])
  return arrived
}

/** One arc per difficulty, sized by its share of the catalogue, filled by what is solved. */
function Ring({
  total,
  done,
  arrived,
}: {
  total: Record<Difficulty, number>
  done: Record<Difficulty, number>
  arrived: boolean
}) {
  const all = allDifficulties.reduce((sum, level) => sum + total[level], 0) || 1
  let start = 0
  return (
    <svg viewBox="0 0 96 96" className="h-24 w-24 -rotate-90" aria-hidden>
      {allDifficulties.map((level) => {
        const span = (total[level] / all) * CIRCUMFERENCE
        const track = Math.max(0, span - GAP)
        const fill = total[level] ? (done[level] / total[level]) * track : 0
        const offset = -start
        start += span
        return (
          <g key={level} className={TEXT[level]}>
            <circle
              cx="48"
              cy="48"
              r={R}
              fill="none"
              stroke="currentColor"
              strokeOpacity="0.18"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${track} ${CIRCUMFERENCE}`}
              strokeDashoffset={offset}
            />
            {fill > 0 && (
              <circle
                cx="48"
                cy="48"
                r={R}
                fill="none"
                stroke="currentColor"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={`${arrived ? fill : 0} ${CIRCUMFERENCE}`}
                strokeDashoffset={offset}
                className="transition-[stroke-dasharray] duration-1000 ease-out"
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}

export function ProgressCard({
  total,
  done,
  attempted,
}: {
  total: Record<Difficulty, number>
  done: Record<Difficulty, number>
  attempted: number
}) {
  const arrived = useArrived()
  const solved = allDifficulties.reduce((sum, level) => sum + done[level], 0)
  const count = allDifficulties.reduce((sum, level) => sum + total[level], 0)

  return (
    <section className="card p-4" aria-label="Progress">
      <header className="mb-3 flex items-center">
        <Owl mood={progressOwl(solved, count)} size={34} motion="none" className="-my-2 mr-1.5" />
        <h2 className="text-[15px] font-bold tracking-[-0.01em] text-ink">Progress</h2>
        <Link
          to="/progress"
          aria-label="Open progress"
          className="press ml-auto grid h-7 w-7 place-items-center rounded-full text-muted outline-none transition-colors hover:bg-surface-alt hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
        >
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
            <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </header>

      <div className="flex items-center gap-4">
        <div className="relative shrink-0">
          <Ring total={total} done={done} arrived={arrived} />
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[22px] font-extrabold leading-none tracking-[-0.02em] tabular-nums text-ink">
              {solved}
              <span className="text-[12px] font-semibold text-muted">/{count}</span>
            </span>
            <span className="mt-1 text-[11px] font-medium text-muted">Solved</span>
          </div>
        </div>

        <ul className="flex min-w-0 flex-1 flex-col gap-2.5">
          {allDifficulties.map((level) => (
            <li key={level} className="text-[13px]">
              <div className="flex items-center justify-between">
                <span className={`font-semibold ${TEXT[level]}`}>{LABEL[level]}</span>
                <span className="font-semibold tabular-nums text-ink">
                  {done[level]}
                  <span className="font-medium text-muted">/{total[level]}</span>
                </span>
              </div>
              <div className="mt-1 h-1 overflow-hidden rounded-full bg-surface-alt">
                <div
                  className={`h-full rounded-full transition-[width] duration-1000 ease-out ${FILL[level]}`}
                  style={{ width: arrived && total[level] ? `${(done[level] / total[level]) * 100}%` : 0 }}
                />
              </div>
            </li>
          ))}
        </ul>
      </div>

      {attempted > 0 && (
        <div className="mt-3.5 flex items-center gap-1.5 text-[12px] font-medium text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-medium" />
          {attempted} attempting
        </div>
      )}
    </section>
  )
}
