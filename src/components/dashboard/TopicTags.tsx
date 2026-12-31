import { useEffect, useMemo, useRef, useState } from 'react'
import { useVisibleProblems } from '../../lib/scope'
import type { ProblemCard } from '../../problems/types'

/** Most used first, so the one line that shows collapsed is the useful one. */
function tagCounts(list: readonly ProblemCard[]): { name: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const problem of list) {
    for (const topic of problem.topics) counts.set(topic, (counts.get(topic) ?? 0) + 1)
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}

const LINE = 28

function Chevron({ up }: { up: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 transition-transform ${up ? 'rotate-180' : ''}`} fill="none" aria-hidden>
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function TopicTags({
  active,
  onPick,
}: {
  active: string | null
  onPick: (topic: string | null) => void
}) {
  const visible = useVisibleProblems()
  const TAGS = useMemo(() => tagCounts(visible), [visible])
  const box = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [overflows, setOverflows] = useState(false)

  useEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => setOverflows(el.scrollHeight > LINE + 4)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const toggle = (
    <button
      type="button"
      onClick={() => setOpen((was) => !was)}
      aria-expanded={open}
      className="press flex h-7 shrink-0 items-center gap-1 text-[14px] font-medium text-muted hover:text-ink"
    >
      {open ? 'Collapse' : 'Expand'}
      <Chevron up={open} />
    </button>
  )

  return (
    <div className="relative">
      <div
        ref={box}
        className="flex flex-wrap gap-x-5 gap-y-2 overflow-hidden"
        style={open ? undefined : { maxHeight: LINE }}
      >
        {TAGS.map((tag) => {
          const on = tag.name === active
          return (
            <button
              key={tag.name}
              type="button"
              onClick={() => onPick(on ? null : tag.name)}
              aria-pressed={on}
              className={`press flex h-7 items-center gap-1.5 whitespace-nowrap rounded-md text-[14px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand ${
                on ? 'text-brand-dark' : 'text-ink-soft hover:text-ink'
              }`}
            >
              {tag.name}
              <span
                className={`rounded-full px-1.5 text-[11px] font-semibold leading-[18px] tabular-nums transition-colors ${
                  on
                    ? 'bg-brand-soft text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]'
                    : 'bg-surface text-muted shadow-[inset_0_0_0_1px_var(--color-line)]'
                }`}
              >
                {tag.count}
              </span>
            </button>
          )
        })}
        {open && toggle}
      </div>

      {!open && overflows && (
        <div className="absolute right-0 top-0 flex h-7 items-center bg-linear-to-l from-surface-alt from-65% to-transparent pl-12">
          {toggle}
        </div>
      )}
    </div>
  )
}
