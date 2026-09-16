import { Link } from 'react-router-dom'
import { problems } from '../problems'
import type { Problem } from '../problems/types'
import { useProgress } from '../hooks/useProgress'
import { CategoryBadge, DifficultyBadge, LevelPips, StatusDot } from './badges'
import { formatDuration } from '../lib/clock'

/**
 * The problem table, shared by the list page and the roadmap.
 *
 * Numbers come from the position in the full catalogue rather than from the
 * position in the slice being drawn, so problem 14 is problem 14 wherever it is
 * listed.
 */

const GRID = 'grid grid-cols-[36px_1fr_130px_90px_92px_88px] items-center gap-3'

export function ProblemRows({
  items,
  empty = 'No problem matches these filters.',
}: {
  items: Problem[]
  empty?: string
}) {
  const progress = useProgress()

  return (
    <div className="card overflow-hidden">
      <div
        className={`${GRID} border-b border-line bg-surface-alt px-4 py-2 text-[11px] font-medium text-muted`}
      >
        <span />
        <span>Title</span>
        <span className="hidden lg:block">Track</span>
        <span>Difficulty</span>
        <span className="hidden sm:block">Levels</span>
        <span className="hidden md:block">Time</span>
      </div>

      <div className="stagger">
        {items.map((problem) => {
          const entry = progress[problem.slug]
          const number = problems.indexOf(problem) + 1

          return (
            <Link
              key={problem.slug}
              to={`/problem/${problem.slug}`}
              className={`${GRID} row-hover border-b border-line px-4 py-2.5 last:border-0 hover:bg-surface-alt`}
            >
              <StatusDot value={entry?.status ?? 'todo'} />
              <span className="truncate text-sm text-ink">
                <span className="tabular-nums text-muted">{number}.</span> {problem.title}
              </span>
              <span className="hidden lg:block">
                <CategoryBadge value={problem.category} />
              </span>
              <DifficultyBadge value={problem.difficulty} />
              <span className="hidden sm:block">
                <LevelPips cleared={entry?.levelsCleared ?? 0} total={problem.levels.length} />
              </span>
              {/*
                The target until time has gone into it, then what has gone in
                against the target. A problem nobody has opened shows what it
                is expected to cost, which is the question being browsed for.
              */}
              <span className="hidden font-mono text-[11px] tabular-nums text-muted md:block">
                {entry?.spentMs
                  ? `${formatDuration(entry.spentMs)} / ${entry.targetMinutes ?? problem.budgetMinutes}m`
                  : `${entry?.targetMinutes ?? problem.budgetMinutes} min`}
              </span>
            </Link>
          )
        })}

        {items.length === 0 && <p className="px-4 py-12 text-center text-sm text-muted">{empty}</p>}
      </div>
    </div>
  )
}
