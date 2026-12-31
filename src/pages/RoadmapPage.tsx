import { useEffect, useState } from 'react'
import type { TopicGroupId } from '../problems/types'
import { ProblemRows } from '../components/ProblemRows'
import { PULSE, ProgressRing, RoadmapTree, useGroupStats } from '../components/RoadmapTree'
import { PageHeader } from '../components/ui/PageHeader'
import { useProgress } from '../hooks/useProgress'

const STORAGE_KEY = 'oop-arena.roadmap-open'

/** Rows a stop shows before it is opened. The first group alone holds over a hundred. */
const PEEK = 5

/**
 * The roadmap on its own page: the dependency tree, then the problems in
 * whichever group is picked, or every group in order when none is.
 *
 * Below the tree the groups run as stops on one route, each a card with the
 * next few problems in it and a way to see the rest. A stop fills in once its
 * group is solved, and the line out of it fills with it.
 *
 * The tree collapses, and that choice is remembered. Once you know where you
 * are it is just a picture in the way of the list.
 */
export function RoadmapPage() {
  const [group, setGroup] = useState<'all' | TopicGroupId>('all')
  const [open, setOpen] = useState(true)
  const [opened, setOpened] = useState<ReadonlySet<TopicGroupId>>(new Set())
  const { stats, current } = useGroupStats()
  const progress = useProgress()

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

  const solved = stats.reduce((sum, stat) => sum + stat.solved, 0)
  const total = stats.reduce((sum, stat) => sum + stat.total, 0)
  const shown = group === 'all' ? stats : stats.filter((stat) => stat.group.id === group)

  return (
    <div className="mx-auto max-w-[1080px] px-4 pb-24 sm:px-6">
      <PageHeader
        title="Roadmap"
        count={`${solved}/${total}`}
        actions={
          <>
            {group !== 'all' && (
              <button
                type="button"
                onClick={() => setGroup('all')}
                className="btn-ghost press h-9 px-3 text-[13px]"
              >
                Show all
              </button>
            )}
            <button
              type="button"
              onClick={toggle}
              aria-expanded={open}
              className="btn-outline press h-9 px-3 text-[13px]"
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
          </>
        }
      />

      {open && <RoadmapTree active={group} onPick={setGroup} />}

      <ol className="stagger">
        {shown.map((stat, index) => {
          const { group: topic, problems: inGroup, solved: got, total: of } = stat
          const done = of > 0 && got === of
          const here = topic.id === current
          const stop = stats.indexOf(stat) + 1
          const last = index === shown.length - 1
          // One row more than a button would take is not worth hiding.
          const whole = group !== 'all' || opened.has(topic.id) || of <= PEEK + 1
          const next = inGroup.filter((problem) => progress[problem.slug]?.status !== 'solved')
          const rows = whole ? inGroup : (next.length > 0 ? next : inGroup).slice(0, PEEK)

          return (
            <li
              key={topic.id}
              className="relative grid grid-cols-1 pb-5 last:pb-0 sm:grid-cols-[44px_minmax(0,1fr)] sm:gap-x-5 sm:pb-8"
            >
              {/* The route: a numbered stop, and the line on to the next one. */}
              <div className="relative hidden justify-center pt-2.5 sm:flex" aria-hidden="true">
                {!last && (
                  <span
                    className={`absolute left-1/2 top-[50px] -bottom-2 w-0.5 -translate-x-1/2 rounded-full ${
                      done
                        ? 'bg-brand'
                        : 'bg-[repeating-linear-gradient(to_bottom,var(--color-line-strong)_0_6px,transparent_6px_12px)]'
                    }`}
                  />
                )}
                <span
                  className={`relative grid h-9 w-9 place-items-center rounded-full text-[13px] font-bold tabular-nums ${
                    done
                      ? 'bg-brand text-on-brand shadow-card'
                      : here
                        ? 'border-2 border-brand bg-surface text-ink shadow-card'
                        : 'border border-line-strong bg-surface text-muted'
                  }`}
                  style={here ? PULSE : undefined}
                >
                  {done ? (
                    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none">
                      <path d="m3.4 8.4 3 3 6.2-6.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    stop
                  )}
                </span>
              </div>

              <section
                aria-labelledby={`stop-${topic.id}`}
                className={`card min-w-0 p-1 sm:p-2 ${here ? 'border-brand-ring' : ''}`}
              >
                <header className="flex items-center gap-3 px-2 pb-2 pt-1.5 sm:px-2.5">
                  <ProgressRing solved={got} total={of} size={34} />
                  <h2
                    id={`stop-${topic.id}`}
                    className="min-w-0 flex-1 truncate text-[15px] font-bold tracking-[-0.01em] text-ink"
                  >
                    {topic.title}
                  </h2>
                  <span className="chip shrink-0 bg-surface-alt text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)]">
                    {got}/{of}
                  </span>
                </header>
                <ProblemRows bare items={rows} empty="Nothing yet" />
                {!whole && (
                  <button
                    type="button"
                    onClick={() => setOpened((was) => new Set(was).add(topic.id))}
                    className="btn-ghost press mt-1 h-9 w-full text-[13px]"
                  >
                    All {of} problems
                  </button>
                )}
              </section>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
