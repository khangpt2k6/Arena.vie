import { useVisibleGroups } from '../../lib/scope'
import type { TopicGroupId } from '../../problems/types'

export function GroupChips({
  active,
  onPick,
}: {
  active: 'all' | TopicGroupId
  onPick: (group: 'all' | TopicGroupId) => void
}) {
  const groups = useVisibleGroups().filter(({ problems }) => problems.length > 0)
  return (
    <section className="card p-4" aria-label="Topic groups">
      <h2 className="mb-3 text-[15px] font-bold tracking-[-0.01em] text-ink">Topic groups</h2>
      <div className="flex flex-wrap gap-1.5">
        {groups.map(({ group, problems }) => {
          const on = active === group.id
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => onPick(on ? 'all' : group.id)}
              aria-pressed={on}
              className={`press flex h-7 items-center gap-1.5 rounded-full border pl-2.5 pr-1 text-[12.5px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand ${
                on
                  ? 'border-ink bg-ink text-surface'
                  : 'border-line bg-surface-alt/70 text-ink-soft hover:border-line-strong hover:text-ink'
              }`}
            >
              {group.title}
              <span
                className={`rounded-full px-1.5 text-[11px] font-bold leading-[18px] tabular-nums ${
                  on ? 'bg-brand text-on-brand' : 'bg-surface text-muted'
                }`}
              >
                {problems.length}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
