import { useId } from 'react'

/** Passed over total as an aurora ring that fills on arrival, the count in the middle. */
export function ScoreRing({
  passed,
  total,
  className = 'h-11 w-11 sm:h-12 sm:w-12',
}: {
  passed: number
  total: number
  /** Size utilities; the ring scales to fit. */
  className?: string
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
        {ratio > 0 && (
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
            className="animate-ring-draw"
          />
        )}
      </svg>
      <span className="relative font-mono text-[10.5px] font-semibold tabular-nums text-ink">
        {passed}/{total}
      </span>
    </span>
  )
}
