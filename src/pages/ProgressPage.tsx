import { Link } from 'react-router-dom'
import { problems } from '../problems'
import { CATEGORY_LABEL } from '../problems/types'
import type { Category } from '../problems/types'
import { resetEverything } from '../lib/storage'
import { useProgress } from '../hooks/useProgress'
import { DifficultyBadge, LevelPips, StatusDot } from '../components/badges'
import { scoreLabel } from '../lib/analysis'

const CATEGORIES: Category[] = ['pattern', 'classic', 'icf']

function formatDate(value: number): string {
  return new Date(value).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function ProgressPage() {
  const progress = useProgress()
  const entries = problems.map((problem) => ({ problem, entry: progress[problem.slug] }))

  const solved = entries.filter((row) => row.entry?.status === 'solved').length
  const attempted = entries.filter((row) => row.entry?.status === 'attempted').length
  const submissions = entries.reduce((total, row) => total + (row.entry?.attempts ?? 0), 0)
  const scored = entries.filter((row) => typeof row.entry?.designScore === 'number')
  const averageScore =
    scored.length > 0
      ? Math.round(
          scored.reduce((total, row) => total + (row.entry?.designScore ?? 0), 0) / scored.length,
        )
      : null

  const history = entries
    .flatMap((row) =>
      (row.entry?.history ?? []).map((record) => ({ title: row.problem.title, record })),
    )
    .sort((a, b) => b.record.at - a.record.at)
    .slice(0, 12)

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8">
      <div className="animate-fade-up mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Your progress</h1>
          <p className="mt-1 text-sm text-ink-soft">
            All of this lives in this browser. Clearing site data clears it.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (window.confirm('Erase all progress and saved code?')) resetEverything()
          }}
          className="btn-outline press text-xs"
        >
          Reset everything
        </button>
      </div>

      <div className="stagger mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Solved', value: `${solved}/${problems.length}` },
          { label: 'In progress', value: attempted },
          { label: 'Submissions', value: submissions },
          { label: 'Avg design score', value: averageScore === null ? '-' : averageScore },
        ].map((card) => (
          <div key={card.label} className="card px-4 py-3">
            <div className="text-[11px] text-muted">{card.label}</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-ink">{card.value}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="space-y-6">
          {CATEGORIES.map((category) => {
            const rows = entries.filter((row) => row.problem.category === category)
            if (rows.length === 0) return null
            return (
              <div key={category} className="card animate-fade-up overflow-hidden">
                <div className="border-b border-line bg-surface-alt px-4 py-2 text-xs font-medium text-muted">
                  {CATEGORY_LABEL[category]}
                </div>
                <table className="w-full text-sm">
                  <tbody>
                    {rows.map(({ problem, entry }) => (
                      <tr
                        key={problem.slug}
                        className="row-hover border-b border-line last:border-0 hover:bg-surface-alt"
                      >
                        <td className="w-10 px-4 py-2.5">
                          <StatusDot value={entry?.status ?? 'todo'} />
                        </td>
                        <td className="px-2 py-2.5">
                          <Link
                            to={`/problem/${problem.slug}`}
                            className="font-medium text-ink transition-colors hover:text-brand-dark"
                          >
                            {problem.title}
                          </Link>
                        </td>
                        <td className="w-20 px-2 py-2.5">
                          <DifficultyBadge value={problem.difficulty} />
                        </td>
                        <td className="w-28 px-2 py-2.5">
                          <LevelPips
                            cleared={entry?.levelsCleared ?? 0}
                            total={problem.levels.length}
                          />
                        </td>
                        <td className="w-44 px-4 py-2.5 text-right text-xs text-muted">
                          {typeof entry?.designScore === 'number'
                            ? `${entry.designScore} · ${scoreLabel(entry.designScore)}`
                            : '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          })}
        </section>

        <section className="card animate-fade-up h-fit overflow-hidden">
          <div className="border-b border-line bg-surface-alt px-4 py-2 text-xs font-medium text-muted">
            Recent submissions
          </div>
          {history.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-muted">Nothing submitted yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {history.map(({ title, record }) => (
                <li
                  key={`${title}-${record.at}`}
                  className="row-hover px-4 py-2.5 hover:bg-surface-alt"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[13px] font-medium text-ink">{title}</span>
                    <span
                      className={`shrink-0 text-xs tabular-nums ${
                        record.status === 'accepted' ? 'text-easy' : 'text-hard'
                      }`}
                    >
                      {record.passed}/{record.total}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-muted">
                    {formatDate(record.at)} · {record.timeMs} ms
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
