import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { allCategories, allDifficulties, allGroupIds, problems } from '../problems'
import { CATEGORY_LABEL, TOPIC_GROUP_LABEL } from '../problems/types'
import type { Category, Difficulty, TopicGroupId } from '../problems/types'
import { RoadmapStrip } from '../components/RoadmapStrip'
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

const GRID = 'grid grid-cols-[36px_1fr_130px_90px_92px] items-center gap-3'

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
    <label>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value as T)}
        className="press cursor-pointer rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] text-ink-soft outline-none hover:bg-surface-alt focus:border-brand"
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
  const [group, setGroup] = useState<'all' | TopicGroupId>('all')

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return problems
      .map((problem, index) => ({ problem, number: index + 1 }))
      .filter(({ problem }) => {
        const problemStatus: ProblemStatus = progress[problem.slug]?.status ?? 'todo'
        if (category !== 'all' && problem.category !== category) return false
        if (difficulty !== 'all' && problem.difficulty !== difficulty) return false
        if (status !== 'all' && problemStatus !== status) return false
        if (group !== 'all' && problem.group !== group) return false
        if (!needle) return true
        const haystack = [problem.title, problem.summary, ...problem.topics, ...problem.oopFocus]
          .join(' ')
          .toLowerCase()
        return haystack.includes(needle)
      })
  }, [category, difficulty, group, progress, query, status])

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
    query !== '' || category !== 'all' || difficulty !== 'all' || status !== 'all' || group !== 'all'

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-6">
      <div className="animate-fade-up mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg font-semibold tracking-tight text-ink">Problems</h1>
        <div className="flex items-center gap-4 text-[13px]">
          <span className="tabular-nums text-muted">
            <span className="font-semibold text-ink">{solved}</span>/{problems.length} solved
          </span>
          {allDifficulties.map((level) => (
            <span key={level} className="flex items-center gap-1.5">
              <DifficultyBadge value={level} />
              <span className="tabular-nums text-muted">
                {counts.done[level]}/{counts.total[level]}
              </span>
            </span>
          ))}
        </div>
      </div>

      <RoadmapStrip active={group} onPick={setGroup} />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search problems"
          className="min-w-[200px] flex-1 rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] outline-none transition-colors placeholder:text-muted focus:border-brand"
        />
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
          value={group}
          options={['all', ...allGroupIds] as ('all' | TopicGroupId)[]}
          render={(option) => (option === 'all' ? 'Any topic' : TOPIC_GROUP_LABEL[option])}
          onChange={setGroup}
        />
        {filtersActive && (
          <button
            type="button"
            onClick={() => {
              setQuery('')
              setCategory('all')
              setDifficulty('all')
              setStatus('all')
              setGroup('all')
            }}
            className="btn-ghost press animate-slide-in px-3 py-1.5 text-[13px]"
          >
            Clear
          </button>
        )}
      </div>

      <div className="card overflow-hidden">
        <div
          className={`${GRID} border-b border-line bg-surface-alt px-4 py-2 text-[11px] font-medium text-muted`}
        >
          <span />
          <span>Title</span>
          <span className="hidden lg:block">Track</span>
          <span>Difficulty</span>
          <span className="hidden sm:block">Levels</span>
        </div>

        <div className="stagger">
          {rows.map(({ problem, number }) => {
            const entry = progress[problem.slug]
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
              </Link>
            )
          })}
          {rows.length === 0 && (
            <p className="px-4 py-12 text-center text-sm text-muted">
              No problem matches these filters.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
