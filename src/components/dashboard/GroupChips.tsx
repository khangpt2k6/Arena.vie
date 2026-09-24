import { groupedProblems } from '../../problems'
import type { TopicGroupId } from '../../problems/types'

export function GroupChips({
  active,
  onPick,
}: {
  active: 'all' | TopicGroupId
  onPick: (group: 'all' | TopicGroupId) => void
}) {
  return (
    <section className="card p-4" aria-label="Topic groups">
      <h2 className="mb-3 text-[15px] font-semibold text-ink">Topic groups</h2>
      <div className="flex flex-wrap gap-2">
        {groupedProblems.map(({ group, problems }) => {
          const on = active === group.id
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => onPick(on ? 'all' : group.id)}
              aria-pressed={on}
              className={`press flex items-center gap-1.5 rounded-full py-1 pl-3 pr-1 text-[13px] outline-none focus-visible:ring-2 focus-visible:ring-brand ${
                on ? 'bg-ink text-surface' : 'bg-line/50 text-ink-soft hover:bg-line hover:text-ink'
              }`}
            >
              {group.title}
              <span className="rounded-full bg-brand px-1.5 text-[11px] font-semibold leading-[18px] tabular-nums text-on-brand">
                {problems.length}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
