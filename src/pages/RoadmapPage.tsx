import { useEffect, useState } from 'react'
import { groupedProblems } from '../problems'
import type { TopicGroupId } from '../problems/types'
import { ProblemRows } from '../components/ProblemRows'
import { RoadmapTree } from '../components/RoadmapTree'

const STORAGE_KEY = 'oop-arena.roadmap-open'

/**
 * The roadmap on its own page: the dependency tree, then the problems in
 * whichever group is picked, or every group in order when none is.
 *
 * The tree collapses, and that choice is remembered. Once you know where you
 * are it is just a picture in the way of the list.
 */
export function RoadmapPage() {
  const [group, setGroup] = useState<'all' | TopicGroupId>('all')
  const [open, setOpen] = useState(true)

  // Read after mount rather than during render: a private window or blocked
  // site data makes this throw, and the page still has to draw.
  useEffect(() => {
    try {
      if (localStorage.getItem(STORAGE_KEY) === '0') setOpen(false)
    } catch {
      // keep the default
    }
  }, [])

  const toggle = () => {
    setOpen((was) => {
      try {
        localStorage.setItem(STORAGE_KEY, was ? '0' : '1')
      } catch {
        // a forgotten preference is not worth failing the click over
      }
      return !was
    })
  }

  const shown = group === 'all' ? groupedProblems : groupedProblems.filter((g) => g.group.id === group)

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-6">
      <div className="animate-fade-up mb-3 flex items-center gap-3">
        <h1 className="text-lg font-semibold tracking-tight text-ink">Roadmap</h1>

        <div className="ml-auto flex items-center gap-2">
          {group !== 'all' && (
            <button
              type="button"
              onClick={() => setGroup('all')}
              className="btn-ghost press px-2.5 py-1 text-xs"
            >
              Show all groups
            </button>
          )}
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            className="btn-outline press px-2.5 py-1 text-xs"
          >
            <svg
              viewBox="0 0 16 16"
              className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? '' : '-rotate-90'}`}
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 6l4 4 4-4"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {open ? 'Hide tree' : 'Show tree'}
          </button>
        </div>
      </div>

      {open && <RoadmapTree active={group} onPick={setGroup} />}

      <div className="flex flex-col gap-5">
        {shown.map(({ group: topic, problems: inGroup }) => (
          <section key={topic.id}>
            <div className="mb-1.5 flex items-baseline gap-2">
              <h2 className="text-[13px] font-semibold text-ink">{topic.title}</h2>
              <p className="min-w-0 flex-1 truncate text-[11px] text-muted">{topic.blurb}</p>
            </div>
            <ProblemRows items={inGroup} empty="Nothing here yet." />
          </section>
        ))}
      </div>
    </div>
  )
}
