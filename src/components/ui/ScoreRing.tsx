import { useId } from 'react'
import type { ReactNode } from 'react'

/** Passed over total as an aurora ring that fills on arrival, the count in the middle. */
export function ScoreRing({
  passed,
  total,
  className = 'h-11 w-11 sm:h-12 sm:w-12',
  label,
  live = false,
}: {
  passed: number
  total: number
  /** Size utilities; the ring scales to fit. */
  className?: string
  /** What sits in the middle instead of passed/total, eg a percentage. */
  label?: ReactNode
  /**
   * A count still going up while a run judges. It glides to each new value
   * instead of drawing from empty, and spins an arc until the first case lands.
   */
  live?: boolean
}) {
  const id = `ring${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const ratio = total > 0 ? Math.min(passed / total, 1) : 0
  return (
    <span className={`relative grid shrink-0 place-items-center ${className}`} title={`${passed} of ${total} passed`}>
      <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="var(--color-aurora-1)" />
            <stop offset="0.6" stopColor="var(--color-aurora-2)" />
            <stop offset="1" stopColor="var(--color-aurora-3)" />
          </linearGradient>
        </defs>
        <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" className="stroke-surface-alt" />
        {live && ratio === 0 ? (
          <circle
            cx="24"
            cy="24"
            r="20"
            fill="none"
            strokeWidth="4"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="22 78"
            stroke={`url(#${id})`}
            className="origin-center animate-spin [transform-box:fill-box]"
          />
        ) : (
          ratio > 0 && (
            <circle
              cx="24"
              cy="24"
              r="20"
              fill="none"
              strokeWidth="4"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray="100"
              strokeDashoffset={100 - ratio * 100}
              stroke={`url(#${id})`}
              className={live ? 'transition-[stroke-dashoffset] duration-300 ease-out' : 'animate-ring-draw'}
            />
          )
        )}
      </svg>
      <span className="relative font-mono text-[10.5px] font-semibold tabular-nums text-ink">
        {label ?? `${passed}/${total}`}
      </span>
    </span>
  )
}
