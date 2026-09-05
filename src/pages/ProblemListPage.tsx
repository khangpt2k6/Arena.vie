import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { allCategories, allDifficulties, allTopics, problems } from '../problems'
import { CATEGORY_LABEL } from '../problems/types'
import type { Category, Difficulty } from '../problems/types'
import type { ProblemStatus } from '../lib/storage'
import { useProgress } from '../hooks/useProgress'
import { CategoryBadge, DifficultyBadge, LevelPips, StatusDot } from '../components/badges'

type StatusFilter = 'all' | ProblemStatus

const STATUS_LABEL: Record<StatusFilter, string> = {
  all: 'Any status',
  todo: 'Not started',
  attempted: 'In progress',
  solved: 'Solved',
}

function FilterSelect<T extends string>({
  label,
  value,
  options,
  render,
  onChange,
}: {
  label: string
  value: T
  options: T[]
  render: (option: T) => string
  onChange: (value: T) => void
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="press cursor-pointer rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink-soft outline-none hover:bg-surface-alt focus:border-brand"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {render(option)}
          </option>
        ))}
      </select>
    </label>
  )
}

export function ProblemListPage() {
  const progress = useProgress()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | Category>('all')
  const [difficulty, setDifficulty] = useState<'all' | Difficulty>('all')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [topic, setTopic] = useState('all')

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return problems.filter((problem) => {
      const problemStatus: ProblemStatus = progress[problem.slug]?.status ?? 'todo'
      if (category !== 'all' && problem.category !== category) return false
      if (difficulty !== 'all' && problem.difficulty !== difficulty) return false
      if (status !== 'all' && problemStatus !== status) return false
      if (topic !== 'all' && !problem.topics.includes(topic)) return false
      if (!needle) return true
      const haystack = [problem.title, problem.summary, ...problem.topics, ...problem.oopFocus]
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })
  }, [category, difficulty, progress, query, status, topic])

  const counts = useMemo(() => {
    const total = { Easy: 0, Medium: 0, Hard: 0 } as Record<Difficulty, number>
    const done = { Easy: 0, Medium: 0, Hard: 0 } as Record<Difficulty, number>
    for (const problem of problems) {
      total[problem.difficulty] += 1
      if (progress[problem.slug]?.status === 'solved') done[problem.difficulty] += 1
    }
    return { total, done }
  }, [progress])

  const solved = counts.done.Easy + counts.done.Medium + counts.done.Hard
  const filtersActive =
    query !== '' || category !== 'all' || difficulty !== 'all' || status !== 'all' || topic !== 'all'

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8">
      <section className="animate-fade-up mb-8 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Practice object oriented design
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-ink-soft">
            Write code, run the tests, then read an analysis of your own class design. Everything
            runs in this browser. No account, no server, progress stays on your machine.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-6 rounded-xl border border-line bg-surface px-5 py-4">
          <div>
            <div className="text-2xl font-semibold tabular-nums text-ink">
              {solved}
              <span className="text-base font-normal text-muted">/{problems.length}</span>
            </div>
            <div className="text-xs text-muted">solved</div>
          </div>
          <div className="h-10 w-px bg-line" />
          <div className="space-y-1 text-xs">
            {allDifficulties.map((level) => (
              <div key={level} className="flex items-center gap-2">
                <DifficultyBadge value={level} />
                <span className="tabular-nums text-muted">
                  {counts.done[level]}/{counts.total[level]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-[220px] flex-1">
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by title, topic or skill"
            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none transition-colors placeholder:text-muted focus:border-brand"
          />
        </div>
        <FilterSelect
          label="Track"
          value={category}
          options={['all', ...allCategories] as ('all' | Category)[]}
          render={(option) => (option === 'all' ? 'Any track' : CATEGORY_LABEL[option])}
          onChange={setCategory}
        />
        <FilterSelect
          label="Difficulty"
          value={difficulty}
          options={['all', ...allDifficulties] as ('all' | Difficulty)[]}
          render={(option) => (option === 'all' ? 'Any difficulty' : option)}
          onChange={setDifficulty}
        />
        <FilterSelect
          label="Status"
          value={status}
          options={['all', 'todo', 'attempted', 'solved'] as StatusFilter[]}
          render={(option) => STATUS_LABEL[option]}
          onChange={setStatus}
        />
        <FilterSelect
          label="Topic"
          value={topic}
          options={['all', ...allTopics]}
          render={(option) => (option === 'all' ? 'Any topic' : option)}
          onChange={setTopic}
        />
        {filtersActive && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setCategory('all')
              setDifficulty('all')
              setStatus('all')
              setTopic('all')
            }}
            className="btn-ghost press animate-slide-in px-3 py-2 text-xs"
          >
            Clear
          </button>
        )}
      </section>

      <section className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-surface-alt text-left text-xs font-medium text-muted">
              <th className="w-12 px-4 py-2.5" />
              <th className="px-4 py-2.5">Problem</th>
              <th className="hidden w-40 px-4 py-2.5 lg:table-cell">Track</th>
              <th className="w-24 px-4 py-2.5">Difficulty</th>
              <th className="hidden w-32 px-4 py-2.5 sm:table-cell">Levels</th>
            </tr>
          </thead>
          <tbody className="stagger">
            {rows.map((problem) => {
              const entry = progress[problem.slug]
              return (
                <tr
                  key={problem.slug}
                  className="row-hover border-b border-line last:border-0 hover:bg-surface-alt"
                >
                  <td className="px-4 py-3 align-top">
                    <StatusDot value={entry?.status ?? 'todo'} />
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`/problem/${problem.slug}`}
                      className="font-medium text-ink transition-colors hover:text-brand-dark"
                    >
                      {problem.title}
                    </Link>
                    <p className="mt-0.5 line-clamp-1 text-[13px] text-muted">{problem.summary}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {problem.oopFocus.slice(0, 2).map((focus) => (
                        <span key={focus} className="chip">
                          {focus}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 align-top lg:table-cell">
                    <CategoryBadge value={problem.category} />
                  </td>
                  <td className="px-4 py-3 align-top">
                    <DifficultyBadge value={problem.difficulty} />
                  </td>
                  <td className="hidden px-4 py-3 align-top sm:table-cell">
                    <LevelPips cleared={entry?.levelsCleared ?? 0} total={problem.levels.length} />
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-sm text-muted">
                  No problem matches these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  )
}
