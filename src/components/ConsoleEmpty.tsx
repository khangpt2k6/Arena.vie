import type { CSSProperties, ReactNode } from 'react'
import { Sparkle } from './brand/Sparkle'

/**
 * EmptyState laid on its side, for the console. The console is a short pane,
 * so the art sits beside the title rather than above it and the action stays
 * in view without a scroll.
 */
export function ConsoleEmpty({ art, title, action }: { art: ReactNode; title: string; action?: ReactNode }) {
  return (
    <div className="animate-fade-up flex flex-wrap items-center justify-center gap-x-6 gap-y-3 px-4 py-5">
      <div className="relative grid h-[112px] w-[150px] shrink-0 place-items-center" aria-hidden="true">
        <div className="absolute inset-x-3 inset-y-4 rounded-full bg-[radial-gradient(closest-side,var(--color-brand-soft),transparent)]" />
        <svg viewBox="0 0 150 112" className="absolute inset-0 h-full w-full -rotate-[10deg] overflow-visible">
          <ellipse
            cx="75"
            cy="64"
            rx="70"
            ry="27"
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
        <Sparkle size={14} className="absolute top-2 right-3 text-brand" />
        <Sparkle size={9} delay={1.2} duration={3.2} className="absolute top-9 left-3 text-aurora-3" />
        <div className="relative">{art}</div>
      </div>
      <div className="flex flex-col items-center gap-3 sm:items-start">
        <h3 className="text-[16px] font-bold tracking-[-0.01em] text-ink">{title}</h3>
        {action}
      </div>
    </div>
  )
}
