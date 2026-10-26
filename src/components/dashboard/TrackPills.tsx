import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { allCategories, problems } from '../../problems'
import { isFreeProblem, useVip } from '../../lib/access'
import { LockGlyph } from '../vip/Vip'
import { CATEGORY_LABEL } from '../../problems/types'
import type { Category } from '../../problems/types'
import { useIndicator } from '../ui/useIndicator'

/*
 * One track, one ink thumb that slides to the picked track. Each icon keeps a
 * hue from the categorical set until its pill is picked, then takes the label
 * colour so it reads on the thumb in both themes.
 */

const SHORT: Record<Category, string> = {
  algorithm: 'Algorithms',
  javascript: 'JavaScript',
  icf: 'Simulations',
  classic: 'Classic OOP',
  pattern: 'Patterns',
  debug: 'Debugging',
  integration: 'Integration',
  tutorial: 'Tutorials',
  codebase: 'Codebase',
  review: 'PR review',
  ai: 'AI round',
  design: 'System design',
}

const HUE: Record<Category, string> = {
  algorithm: 'text-aurora-3',
  javascript: 'text-medium',
  icf: 'text-easy',
  classic: 'text-accent-1',
  pattern: 'text-accent-2',
  debug: 'text-hard',
  integration: 'text-aurora-3',
  tutorial: 'text-brand-dark',
  codebase: 'text-accent-1',
  review: 'text-accent-3',
  ai: 'text-brand-dark',
  design: 'text-accent-2',
}

function Glyph({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`h-4 w-4 shrink-0 transition-colors duration-200 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  )
}

const SHAPE: Record<Category, ReactNode> = {
  algorithm: (
    <>
      <path d="M2.2 12.8 5.6 8.6l3 2.2 5.2-6.6" />
      <circle cx="13.8" cy="4.2" r="1.3" fill="currentColor" fillOpacity="0.25" />
      <path d="M2.2 2.8v10h11.6" strokeOpacity="0.55" />
    </>
  ),
  javascript: (
    <>
      <rect x="2" y="2" width="12" height="12" rx="2" fill="currentColor" fillOpacity="0.16" />
      <path d="M7.2 6.2v4.1c0 .9-.6 1.4-1.4 1.4-.6 0-1-.3-1.2-.7M12 6.8c-.3-.4-.8-.7-1.4-.7-.8 0-1.3.5-1.3 1.1 0 1.5 2.8 1 2.8 2.8 0 .7-.6 1.3-1.5 1.3-.7 0-1.3-.3-1.6-.8" />
    </>
  ),
  icf: (
    <>
      <path d="M8 1.8 14.2 5 8 8.2 1.8 5 8 1.8Z" fill="currentColor" fillOpacity="0.18" />
      <path d="m1.8 8.2 6.2 3.2 6.2-3.2M1.8 11.2 8 14.4l6.2-3.2" />
    </>
  ),
  classic: (
    <>
      <path d="M8 1.6 14 4.8v6.4L8 14.4 2 11.2V4.8L8 1.6Z" fill="currentColor" fillOpacity="0.16" />
      <path d="M2 4.8 8 8l6-3.2M8 8v6.4" />
    </>
  ),
  pattern: (
    <>
      <rect x="2" y="2" width="5" height="5" rx="1.2" fill="currentColor" fillOpacity="0.18" />
      <circle cx="11.5" cy="4.5" r="2.5" />
      <path d="m4.5 9 2.7 4.8H1.8L4.5 9Z" />
      <rect x="9" y="9" width="5" height="5" rx="1.2" fill="currentColor" fillOpacity="0.18" />
    </>
  ),
  debug: (
    <>
      <rect x="4.5" y="4.8" width="7" height="9" rx="3.5" fill="currentColor" fillOpacity="0.16" />
      <path d="M6 4.6a2 2 0 0 1 4 0M8 8v5.6M1.8 7.4h2.7M11.5 7.4h2.7M2.2 12h2.5M11.3 12h2.5M2.8 3l2 1.6M13.2 3l-2 1.6" />
    </>
  ),
  integration: (
    <>
      <path d="M5.5 7.2 8.8 3.9a2.2 2.2 0 0 1 3.1 3.1L8.6 10.3" />
      <path d="M10.5 8.8 7.2 12.1a2.2 2.2 0 0 1-3.1-3.1l3.3-3.3" />
      <path d="M6.3 9.7 9.7 6.3" />
    </>
  ),
  tutorial: (
    <>
      <path d="M8 2.6 15 6 8 9.4 1 6l7-3.4Z" fill="currentColor" fillOpacity="0.2" />
      <path d="M4 7.6v3.2c0 1 1.8 2 4 2s4-1 4-2V7.6M14 6.6v3.6" />
    </>
  ),
  codebase: (
    <>
      <path d="M1.8 4.2a1 1 0 0 1 1-1h3.4l1.4 1.6h5.6a1 1 0 0 1 1 1v6.9a1 1 0 0 1-1 1H2.8a1 1 0 0 1-1-1V4.2Z" fill="currentColor" fillOpacity="0.16" />
      <path d="m6.4 8.2-1.6 1.5 1.6 1.5M9.6 8.2l1.6 1.5-1.6 1.5" />
    </>
  ),
  review: (
    <>
      <path d="M2.2 3.4a1 1 0 0 1 1-1h9.6a1 1 0 0 1 1 1v6.6a1 1 0 0 1-1 1H7.4L4.6 13.6V11H3.2a1 1 0 0 1-1-1V3.4Z" fill="currentColor" fillOpacity="0.16" />
      <path d="m5.6 6.7 1.6 1.5 3.2-3.2" />
    </>
  ),
  ai: (
    <>
      <path d="M8 1.8 9.4 6.6 14.2 8 9.4 9.4 8 14.2 6.6 9.4 1.8 8l4.8-1.4L8 1.8Z" fill="currentColor" fillOpacity="0.18" />
      <path d="M12.6 1.8v2.6M11.3 3.1h2.6" />
    </>
  ),
  design: (
    <>
      <rect x="1.8" y="2" width="5" height="3.6" rx="1" fill="currentColor" fillOpacity="0.18" />
      <rect x="9.2" y="2" width="5" height="3.6" rx="1" />
      <rect x="5.5" y="10.4" width="5" height="3.6" rx="1" fill="currentColor" fillOpacity="0.18" />
      <path d="M4.3 5.6v2.4h7.4V5.6M8 8v2.4" />
    </>
  ),
}

/** A round button over one end of the strip, shown only while there is more that way. */
function Nudge({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'left' ? 'Scroll tracks left' : 'Scroll tracks right'}
      className={`press absolute top-1 z-[2] grid h-[42px] w-[42px] place-items-center rounded-full border border-line bg-surface text-ink-soft shadow-pop outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand ${
        side === 'left' ? 'left-0' : 'right-0'
      }`}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d={side === 'left' ? 'M10 3.5 5.5 8l4.5 4.5' : 'M6 3.5 10.5 8 6 12.5'} />
      </svg>
    </button>
  )
}

/** Tracks with nothing in them on the free plan, which get a lock. */
const LOCKED_TRACKS: ReadonlySet<Category> = new Set(
  allCategories.filter((category) => !problems.some((problem) => problem.category === category && isFreeProblem(problem))),
)

const PILL =
  'press relative z-[1] flex h-8 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-3.5 text-[13.5px] font-semibold outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1 focus-visible:ring-offset-surface'
const ON = 'text-surface'
const OFF = 'text-ink-soft hover:text-ink'

export function TrackPills({
  active,
  onPick,
}: {
  active: 'all' | Category
  onPick: (category: 'all' | Category) => void
}) {
  const vip = useVip()
  const strip = useRef<HTMLDivElement>(null)
  const [fade, setFade] = useState({ left: false, right: false })
  const { ref: track, style: thumb, ready } = useIndicator<HTMLDivElement>('[aria-pressed="true"]', active)

  const measure = useCallback(() => {
    const row = strip.current
    if (!row) return
    setFade({
      left: row.scrollLeft > 2,
      right: row.scrollLeft + row.clientWidth < row.scrollWidth - 2,
    })
  }, [])

  useEffect(() => {
    const row = strip.current
    if (!row) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    return () => observer.disconnect()
  }, [measure])

  // A page of pills at a time, or most of one, so a click always shows new tracks.
  const nudge = (direction: -1 | 1) => {
    const row = strip.current
    if (!row) return
    let smooth = true
    try {
      smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
      // Keep the slide.
    }
    row.scrollBy({ left: direction * Math.max(160, row.clientWidth * 0.6), behavior: smooth ? 'smooth' : 'auto' })
  }

  // A soft edge where there is more to scroll to, so a cut pill reads as more,
  // with an arrow over it so it is also something to press.
  const mask = `linear-gradient(to right, ${fade.left ? 'transparent 24px, black 72px' : 'black'}, ${
    fade.right ? 'black calc(100% - 72px), transparent calc(100% - 24px)' : 'black'
  })`

  return (
    <div className="relative">
      {fade.left && <Nudge side="left" onClick={() => nudge(-1)} />}
      {fade.right && <Nudge side="right" onClick={() => nudge(1)} />}
      <div
        ref={strip}
        onScroll={measure}
        className="scroll-strip -mx-2 overflow-x-auto px-2 pb-3 pt-1"
        style={{ scrollbarWidth: 'none', maskImage: mask, WebkitMaskImage: mask }}
      >
        <div
          ref={track}
          className="relative flex w-max items-center gap-0.5 rounded-full border border-line bg-surface p-1 shadow-card"
        >
          <span
            aria-hidden="true"
            data-ready={ready}
            className="slide-indicator rounded-full bg-ink shadow-[0_1px_2px_rgb(15_26_23/0.18),0_4px_10px_-4px_rgb(15_26_23/0.35)]"
            style={thumb}
          />
          <button
            type="button"
            onClick={() => onPick('all')}
            aria-pressed={active === 'all'}
            className={`${PILL} ${active === 'all' ? ON : OFF}`}
          >
            <Glyph className={active === 'all' ? '' : 'text-muted'}>
              <rect x="2" y="2" width="5" height="5" rx="1.2" />
              <rect x="9" y="2" width="5" height="5" rx="1.2" />
              <rect x="2" y="9" width="5" height="5" rx="1.2" />
              <rect x="9" y="9" width="5" height="5" rx="1.2" />
            </Glyph>
            All Topics
          </button>
          {allCategories.map((category) => {
            const on = active === category
            return (
              <button
                key={category}
                type="button"
                onClick={() => onPick(on ? 'all' : category)}
                aria-pressed={on}
                title={
                  !vip && LOCKED_TRACKS.has(category) ? `${CATEGORY_LABEL[category]} (VIP)` : CATEGORY_LABEL[category]
                }
                className={`${PILL} ${on ? ON : OFF}`}
              >
                <Glyph className={on ? '' : HUE[category]}>{SHAPE[category]}</Glyph>
                {SHORT[category]}
                {!vip && LOCKED_TRACKS.has(category) && (
                  <LockGlyph className={`h-3 w-3 ${on ? '' : 'text-medium'}`} />
                )}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
