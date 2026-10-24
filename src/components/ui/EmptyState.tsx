import type { CSSProperties, ReactNode } from 'react'
import { Owl, type OwlMood } from '../Owl'
import { Sparkle } from '../brand/Sparkle'

// The stage is a fixed 240 x 160 so the orbit path can be stated in pixels.
const ORBIT = "path('M10 88 A110 42 0 1 0 230 88 A110 42 0 1 0 10 88')"

/** Empty screen: art inside a slowly turning orbit, a short title (4 words max), optional action. No body text. */
export function EmptyState({
  title,
  art,
  owl = 'sleep',
  action,
  script = false,
  className = '',
}: {
  title: string
  /** Replaces the owl outright, for art that is not one. */
  art?: ReactNode
  /** Which owl sits in the orbit when no art is given. Pick it for what the screen says. */
  owl?: OwlMood
  /** Usually one .btn-amber or .btn-brand. */
  action?: ReactNode
  /** Set the title in the brand script. One display word per page, at most. */
  script?: boolean
  className?: string
}) {
  return (
    <div className={`animate-fade-up flex flex-col items-center px-4 py-10 text-center ${className}`}>
      <div className="relative grid h-[160px] w-[240px] place-items-center" aria-hidden="true">
        <div className="absolute inset-x-6 inset-y-3 rounded-full bg-[radial-gradient(closest-side,var(--color-brand-soft),transparent)] opacity-90" />

        <div className="absolute inset-0 -rotate-[10deg]">
          <svg viewBox="0 0 240 160" className="absolute inset-0 h-full w-full overflow-visible">
            <ellipse
              cx="120"
              cy="88"
              rx="110"
              ry="42"
              fill="none"
              stroke="var(--color-line-strong)"
              strokeWidth="1.5"
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray="1.2 2.8"
              className="animate-dash-flow"
              style={{ '--dash-dur': '60s' } as CSSProperties}
            />
          </svg>
          <span
            className="animate-orbit absolute left-0 top-0 h-[7px] w-[7px] rounded-full bg-brand shadow-[0_0_0_3px_rgb(255_161_22/0.18)]"
            style={{ offsetPath: ORBIT, '--orbit-dur': '14s' } as CSSProperties}
          />
        </div>

        <Sparkle size={18} className="absolute right-5 top-4 text-brand" />
        <Sparkle size={11} delay={1.2} duration={3.2} className="absolute left-6 top-12 text-owl-eye" />

        <div className="relative">{art ?? <Owl mood={owl} size={132} />}</div>
      </div>

      <h2
        className={
          script
            ? 'mt-3 font-script text-[28px] leading-10 text-ink [text-shadow:1.5px_2px_0_var(--wm-shadow)]'
            : 'mt-3 text-[17px] font-bold tracking-[-0.01em] text-ink'
        }
      >
        {title}
      </h2>

      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}
