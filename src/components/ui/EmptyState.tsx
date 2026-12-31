import type { ReactNode } from 'react'
import type { OwlMood } from '../Owl'

// A prompt with nothing after it, [column, row] on the slab's 8px lamps.
const PROMPT = [[3, 2], [4, 3], [5, 4], [4, 5], [3, 6]]
const CURSOR = [[8, 6], [9, 6], [10, 6], [11, 6]]

const lamps = (spots: number[][]) =>
  spots.map(([x, y]) => <circle key={`${x}-${y}`} cx={x * 8 + 4} cy={y * 8 + 4} r="2.8" />)

/** Empty screen: a dark slab with a cursor waiting on it, a short title (4 words max), optional action. No body text. */
export function EmptyState({
  title,
  action,
  script = false,
  className = '',
}: {
  title: string
  /** Not drawn. Ask Owl is the page's one owl; some pages still pass this. */
  owl?: OwlMood
  /** Usually one .btn-brand. */
  action?: ReactNode
  /** Set the title in the display face. One display word per page, at most. */
  script?: boolean
  className?: string
}) {
  return (
    <div className={`animate-fade-up flex flex-col items-center px-4 py-10 text-center ${className}`}>
      <span
        aria-hidden="true"
        className="grid place-items-center rounded-2xl p-2"
        style={{ background: 'var(--slab)', boxShadow: 'var(--slab-lip), var(--shadow-pop)' }}
      >
        <svg viewBox="0 0 120 72" width="120" height="72" fill="#fff" style={{ background: 'var(--slab-lamps)' }}>
          {lamps(PROMPT)}
          <g className="animate-[room-blink_1.2s_ease-in-out_infinite]">{lamps(CURSOR)}</g>
        </svg>
      </span>

      <h2
        className={
          script
            ? 'mt-5 font-display text-[20px] font-semibold leading-8 tracking-[-0.04em] text-ink'
            : 'mt-5 text-[17px] font-bold tracking-[-0.01em] text-ink'
        }
      >
        {title}
      </h2>

      {action && <div className="mt-4 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}
