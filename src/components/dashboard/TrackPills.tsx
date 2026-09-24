import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { allCategories } from '../../problems'
import { CATEGORY_LABEL } from '../../problems/types'
import type { Category } from '../../problems/types'

/*
 * The icon strokes keep their hue in both themes, the way the tab icons do.
 * The pill label carries the meaning.
 */

const SHORT: Record<Category, string> = {
  icf: 'Simulations',
  classic: 'Classic OOP',
  pattern: 'Patterns',
  debug: 'Debugging',
  integration: 'Integration',
  tutorial: 'Tutorials',
}

function Glyph({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {children}
    </svg>
  )
}

const ICON: Record<Category, ReactNode> = {
  icf: (
    <Glyph>
      <path d="M8 1.8 14.2 5 8 8.2 1.8 5 8 1.8Z" fill="rgb(16 185 129 / 0.2)" stroke="#10b981" />
      <path d="m1.8 8.2 6.2 3.2 6.2-3.2M1.8 11.2 8 14.4l6.2-3.2" stroke="#10b981" />
    </Glyph>
  ),
  classic: (
    <Glyph>
      <path d="M8 1.6 14 4.8v6.4L8 14.4 2 11.2V4.8L8 1.6Z" fill="rgb(59 130 246 / 0.18)" stroke="#3b82f6" />
      <path d="M2 4.8 8 8l6-3.2M8 8v6.4" stroke="#3b82f6" />
    </Glyph>
  ),
  pattern: (
    <Glyph>
      <rect x="2" y="2" width="5" height="5" rx="1.2" fill="rgb(139 92 246 / 0.2)" stroke="#8b5cf6" />
      <circle cx="11.5" cy="4.5" r="2.5" stroke="#8b5cf6" />
      <path d="m4.5 9 2.7 4.8H1.8L4.5 9Z" stroke="#8b5cf6" />
      <rect x="9" y="9" width="5" height="5" rx="1.2" fill="rgb(139 92 246 / 0.2)" stroke="#8b5cf6" />
    </Glyph>
  ),
  debug: (
    <Glyph>
      <rect x="4.5" y="4.8" width="7" height="9" rx="3.5" fill="rgb(239 68 68 / 0.18)" stroke="#ef4444" />
      <path d="M6 4.6a2 2 0 0 1 4 0M8 8v5.6M1.8 7.4h2.7M11.5 7.4h2.7M2.2 12h2.5M11.3 12h2.5M2.8 3l2 1.6M13.2 3l-2 1.6" stroke="#ef4444" />
    </Glyph>
  ),
  integration: (
    <Glyph>
      <path d="M5.5 7.2 8.8 3.9a2.2 2.2 0 0 1 3.1 3.1L8.6 10.3" stroke="#0ea5e9" />
      <path d="M10.5 8.8 7.2 12.1a2.2 2.2 0 0 1-3.1-3.1l3.3-3.3" stroke="#0ea5e9" />
      <path d="M6.3 9.7 9.7 6.3" stroke="#0ea5e9" />
    </Glyph>
  ),
  tutorial: (
    <Glyph>
      <path d="M8 2.6 15 6 8 9.4 1 6l7-3.4Z" fill="rgb(245 158 11 / 0.22)" stroke="#f59e0b" />
      <path d="M4 7.6v3.2c0 1 1.8 2 4 2s4-1 4-2V7.6M14 6.6v3.6" stroke="#f59e0b" />
    </Glyph>
  ),
}

const PILL =
  'press flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface'
const ON = 'bg-ink text-surface'
const OFF = 'bg-line/50 text-ink-soft hover:bg-line hover:text-ink'

export function TrackPills({
  active,
  onPick,
}: {
  active: 'all' | Category
  onPick: (category: 'all' | Category) => void
}) {
  const strip = useRef<HTMLDivElement>(null)
  const [fade, setFade] = useState({ left: false, right: false })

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

  // A soft edge where there is more to scroll to, so a cut pill reads as more.
  const mask = `linear-gradient(to right, ${fade.left ? 'transparent, black 40px' : 'black'}, ${
    fade.right ? 'black calc(100% - 48px), transparent' : 'black'
  })`

  return (
    <div
      ref={strip}
      onScroll={measure}
      className="scroll-strip -mx-1 flex gap-2.5 overflow-x-auto px-1 py-1"
      style={{ scrollbarWidth: 'none', maskImage: mask, WebkitMaskImage: mask }}
    >
      <button
        type="button"
        onClick={() => onPick('all')}
        aria-pressed={active === 'all'}
        className={`${PILL} ${active === 'all' ? ON : OFF}`}
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
          <rect x="2" y="2" width="5" height="5" rx="1.2" />
          <rect x="9" y="2" width="5" height="5" rx="1.2" />
          <rect x="2" y="9" width="5" height="5" rx="1.2" />
          <rect x="9" y="9" width="5" height="5" rx="1.2" />
        </svg>
        All Topics
      </button>
      {allCategories.map((category) => (
        <button
          key={category}
          type="button"
          onClick={() => onPick(active === category ? 'all' : category)}
          aria-pressed={active === category}
          title={CATEGORY_LABEL[category]}
          className={`${PILL} ${active === category ? ON : OFF}`}
        >
          {ICON[category]}
          {SHORT[category]}
        </button>
      ))}
    </div>
  )
}
