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
      <h2 className="mb-1.5 text-[15px] font-bold tracking-[-0.01em] text-ink">Topic groups</h2>
      <div className="-mx-2">
        {groups.map(({ group, problems }) => {
          const on = active === group.id
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => onPick(on ? 'all' : group.id)}
              aria-pressed={on}
              title={group.title}
              className={`press flex h-8 w-full items-center gap-3 rounded-lg px-2 text-left text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand ${
                on ? 'bg-brand-soft text-brand-dark' : 'text-ink-soft hover:bg-surface-alt hover:text-ink'
              }`}
            >
              <span className="min-w-0 flex-1 truncate">{group.title}</span>
              <span className={`text-[12px] tabular-nums ${on ? '' : 'text-muted'}`}>{problems.length}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
