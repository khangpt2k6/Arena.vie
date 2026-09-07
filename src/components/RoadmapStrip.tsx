import { groupedProblems } from '../problems'
import { TOPIC_GROUP_LABEL } from '../problems/types'
import type { TopicGroupId } from '../problems/types'
import { useProgress } from '../hooks/useProgress'

interface Props {
  active: 'all' | TopicGroupId
  onPick: (group: 'all' | TopicGroupId) => void
}

/**
 * The roadmap. Groups are listed in the order they build on each other, and
 * picking one filters the list below rather than opening a page of its own.
 *
 * Nothing is locked. A group that leans on earlier ones says so, and that is
 * as far as it goes: guessing which problem someone is ready for is a worse
 * failure than letting them start one that turns out to be too hard.
 */
export function RoadmapStrip({ active, onPick }: Props) {
  const progress = useProgress()

  return (
    <div className="mb-4">
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <h2 className="text-[13px] font-semibold text-ink">Roadmap</h2>
        <p className="text-xs text-muted">
          Ordered so each group leans on the ones before it. Pick one to filter the list.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {groupedProblems.map(({ group, problems: inGroup }, index) => {
          const solved = inGroup.filter(
            (problem) => progress[problem.slug]?.status === 'solved',
          ).length
          const percent = inGroup.length ? Math.round((solved / inGroup.length) * 100) : 0
          const complete = inGroup.length > 0 && solved === inGroup.length
          const isActive = active === group.id

          return (
            <button
              key={group.id}
              type="button"
              onClick={() => onPick(isActive ? 'all' : group.id)}
              aria-pressed={isActive}
              className={`press animate-fade-up rounded-xl border px-3 py-2.5 text-left ${
                isActive
                  ? 'border-brand-ring bg-brand-soft/40'
                  : 'border-line bg-surface hover:bg-surface-alt'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${
                    complete ? 'bg-easy text-white' : 'bg-surface-alt text-muted'
                  }`}
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-ink">
                  {group.title}
                </span>
                <span className="shrink-0 text-[11px] tabular-nums text-muted">
                  {solved}/{inGroup.length}
                </span>
              </div>

              <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-alt">
                <div
                  className="h-full rounded-full bg-brand transition-[width] duration-500 ease-out"
                  style={{ width: `${percent}%` }}
                />
              </div>

              <p className="mt-2 text-[11px] leading-4 text-muted">{group.blurb}</p>

              {group.after.length > 0 && (
                <p className="mt-1.5 text-[11px] leading-4 text-muted">
                  Worth doing after{' '}
                  <span className="text-ink-soft">
                    {group.after.map((id) => TOPIC_GROUP_LABEL[id]).join(' and ')}
                  </span>
                </p>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
