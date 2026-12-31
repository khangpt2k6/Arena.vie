import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { problems } from '../problems/catalog'
import { DIFFICULTY_ORDER } from '../problems/types'
import type { Category, CompanyTag, Difficulty, ProblemCard, TopicGroupId } from '../problems/types'
import { COMPANY_TAGS, companiesOf } from '../data/companyTags'
import { INTERN_RANKING, internPick } from '../data/internRanking'
import type { InternTier } from '../data/internRanking'
import { CompanyBar } from '../components/dashboard/CompanyBar'
import { ProblemRows } from '../components/ProblemRows'
import type { ProblemStatus } from '../lib/storage'
import { useProgress } from '../hooks/useProgress'
import { useFavorites } from '../lib/favorites'
import { DashSidebar } from '../components/dashboard/DashSidebar'
import { BannerRow } from '../components/dashboard/BannerRow'
import { NextInterview } from '../components/loops/NextInterview'
import { TopicTags } from '../components/dashboard/TopicTags'
import { TrackPills } from '../components/dashboard/TrackPills'
import { ListToolbar } from '../components/dashboard/ListToolbar'
import type { Filters, SortState } from '../components/dashboard/ListToolbar'
import { CalendarCard } from '../components/dashboard/CalendarCard'
import { ProgressCard } from '../components/dashboard/ProgressCard'
import { GroupChips } from '../components/dashboard/GroupChips'
import { dailyProblem } from '../components/dashboard/dates'
import { useVisibleProblems } from '../lib/scope'
import { useCanOpen, useVip } from '../lib/access'
import { VipChip } from '../components/vip/Vip'

const NO_FILTERS: Filters = { difficulty: 'all', status: 'all', group: 'all' }

const catalogIndex = new Map(problems.map((problem, index) => [problem.slug, index]))

const TIER_STYLE: Record<InternTier, string> = {
  likely: 'bg-easy/10 text-easy ring-easy/40',
  possible: 'bg-medium/10 text-medium ring-medium/40',
  unlikely: 'bg-surface-alt text-muted ring-line',
}

function InternMark({ company, problem }: { company: CompanyTag; problem: ProblemCard }) {
  const pick = internPick(company, problem.slug)
  if (!pick) return null
  return (
    <span
      title={`Intern odds: ${pick.tier}. ${pick.why}`}
      className={`shrink-0 rounded-full px-1.5 py-px text-[10px] font-bold tracking-[0.04em] uppercase ring-1 ring-inset ${TIER_STYLE[pick.tier]}`}
    >
      {pick.tier}
    </span>
  )
}

/** A company with an intern ranking opens sorted by it, since that is what its filter is for. */
function sortFor(company: CompanyTag | null): SortState {
  return { key: company && INTERN_RANKING[company] ? 'intern' : 'default', dir: 'asc' }
}

export function ProblemListPage() {
  const progress = useProgress()
  const favorites = useFavorites()
  const navigate = useNavigate()
  const vip = useVip()
  const canOpen = useCanOpen()

  const [query, setQuery] = useState('')
  const [category, setCategory] = useState<'all' | Category>('all')
  const [topic, setTopic] = useState<string | null>(null)
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [favoritesOnly, setFavoritesOnly] = useState(false)
  // In the URL, so /problems?company=hubspot is a link worth sharing. Old
  // links to /?company=hubspot still land here: the landing page forwards them.
  const [params, setParams] = useSearchParams()
  const companyParam = params.get('company')
  // Company filters are VIP, so a shared ?company= link opens the plain list for anyone else.
  const company: CompanyTag | null =
    vip && companyParam && companyParam in COMPANY_TAGS ? (companyParam as CompanyTag) : null
  const [sort, setSort] = useState<SortState>(() => sortFor(company))
  const internRanked = Boolean(company && INTERN_RANKING[company])
  // An intern sort left over from a company that no longer filters the list means nothing.
  const sortKey = sort.key === 'intern' && !internRanked ? 'default' : sort.key
  // Arriving at a ranked company, by the bar or by a link, switches to its
  // ranking, and leaving it drops back. A sort the person picked stays.
  useEffect(() => {
    const wanted = sortFor(company)
    setSort((was) => (was.key === 'default' || was.key === 'intern') && was.key !== wanted.key ? wanted : was)
  }, [company])
  const setCompany = (next: CompanyTag | null) => {
    setParams(
      (was) => {
        const out = new URLSearchParams(was)
        if (next) out.set('company', next)
        else out.delete('company')
        return out
      },
      { replace: true },
    )
  }

  const daily = useMemo(() => dailyProblem(), [])
  const visible = useVisibleProblems()

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const shown = visible.filter((problem) => {
      const problemStatus: ProblemStatus = progress[problem.slug]?.status ?? 'todo'
      if (favoritesOnly && !favorites.has(problem.slug)) return false
      if (category !== 'all' && problem.category !== category) return false
      if (company && !companiesOf(problem).includes(company)) return false
      if (topic && !problem.topics.includes(topic)) return false
      if (filters.difficulty !== 'all' && problem.difficulty !== filters.difficulty) return false
      if (filters.status !== 'all' && problemStatus !== filters.status) return false
      if (filters.group !== 'all' && problem.group !== filters.group) return false
      if (!needle) return true
      const haystack = [
        problem.title,
        problem.summary,
        ...problem.topics,
        ...problem.oopFocus,
        ...(vip ? companiesOf(problem).map((id) => COMPANY_TAGS[id].name) : []),
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(needle)
    })

    if (sortKey === 'default') return shown
    const sign = sort.dir === 'asc' ? 1 : -1
    const budget = (problem: ProblemCard) => progress[problem.slug]?.targetMinutes ?? problem.budgetMinutes
    // Unranked problems go after every ranked one, in catalog order.
    const internRank = (problem: ProblemCard) =>
      (company && internPick(company, problem.slug)?.rank) ?? Number.MAX_SAFE_INTEGER
    const compare: Record<Exclude<SortState['key'], 'default'>, (a: ProblemCard, b: ProblemCard) => number> = {
      intern: (a, b) => internRank(a) - internRank(b),
      difficulty: (a, b) => DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty],
      time: (a, b) => budget(a) - budget(b),
      title: (a, b) => a.title.localeCompare(b.title),
    }
    return [...shown].sort(
      (a, b) =>
        sign * compare[sortKey](a, b) ||
        (catalogIndex.get(a.slug) ?? 0) - (catalogIndex.get(b.slug) ?? 0),
    )
  }, [category, company, favorites, favoritesOnly, filters, progress, query, sort.dir, sortKey, topic, visible, vip])

  const counts = useMemo(() => {
    const total = { Easy: 0, Medium: 0, Hard: 0, Advanced: 0 } as Record<Difficulty, number>
    const done = { Easy: 0, Medium: 0, Hard: 0, Advanced: 0 } as Record<Difficulty, number>
    let attempted = 0
    for (const problem of visible) {
      total[problem.difficulty] += 1
      const status = progress[problem.slug]?.status
      if (status === 'solved') done[problem.difficulty] += 1
      if (status === 'attempted') attempted += 1
    }
    return { total, done, attempted }
  }, [progress, visible])

  const solved = counts.done.Easy + counts.done.Medium + counts.done.Hard + counts.done.Advanced
  const favoritesCount = visible.filter((problem) => favorites.has(problem.slug)).length
  const companyCounts = useMemo(() => {
    const out = new Map<CompanyTag, number>()
    for (const problem of visible) {
      for (const id of companiesOf(problem)) out.set(id, (out.get(id) ?? 0) + 1)
    }
    return out
  }, [visible])

  const shuffle = () => {
    const open = (problem: ProblemCard) => canOpen(problem)
    const unsolved = (problem: ProblemCard) => open(problem) && progress[problem.slug]?.status !== 'solved'
    const pool =
      [rows.filter(unsolved), visible.filter(unsolved), visible.filter(open), visible].find((list) => list.length) ?? visible
    navigate(`/problem/${pool[Math.floor(Math.random() * pool.length)].slug}`)
  }

  const setGroup = (group: 'all' | TopicGroupId) => setFilters((was) => ({ ...was, group }))

  return (
    <div className="flex min-h-full flex-col">
      <div className="mx-auto flex w-full max-w-[1600px] flex-1">
        <aside aria-label="Library" className="hidden w-[212px] shrink-0 lg:block">
          <DashSidebar
            favoritesOnly={favoritesOnly}
            favoritesCount={favoritesCount}
            onLibrary={() => setFavoritesOnly(false)}
            onFavorites={() => setFavoritesOnly((was) => !was)}
            company={company}
            companyCounts={companyCounts}
            vip={vip}
            onCompany={(next) => {
              setFavoritesOnly(false)
              setCompany(next)
            }}
          />
        </aside>

        <div className="min-w-0 flex-1 px-4 pb-24 pt-5 sm:px-6 sm:pt-7 lg:pl-4 lg:pr-6">
          <h1 className="sr-only">{favoritesOnly ? 'Favorites' : 'Problems'}</h1>

          <NextInterview />

          <div className="animate-fade-up">
            <BannerRow onSims={() => setCategory('icf')} />
          </div>

          <div className="animate-fade-up mt-7 [animation-delay:60ms]">
            <TopicTags active={topic} onPick={setTopic} />
          </div>

          <div className="animate-fade-up mt-4 [animation-delay:80ms]">
            {vip ? (
              <CompanyBar problems={visible} active={company} onPick={setCompany} />
            ) : (
              <Link
                to="/vip"
                className="press inline-flex h-8 items-center gap-2 rounded-full border border-dashed border-line-strong bg-surface pl-3 pr-3.5 text-[13px] font-semibold text-ink-soft outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-brand"
              >
                <VipChip />
                Company tags, filters and intern odds
              </Link>
            )}
          </div>

          <div className="animate-fade-up mt-4 [animation-delay:100ms]">
            <TrackPills active={category} onPick={setCategory} />
          </div>

          {/* z-20 so the sort and filter popovers sit over the rows. */}
          <section className="card animate-fade-up relative z-20 mt-3 p-1 [animation-delay:140ms] sm:p-2">
            <div className="px-1.5 pb-2.5 pt-1.5 sm:px-2">
              <ListToolbar
                query={query}
                onQuery={setQuery}
                sort={{ key: sortKey, dir: sort.dir }}
                onSort={setSort}
                internRanked={internRanked}
                filters={filters}
                onFilters={(patch) => setFilters((was) => ({ ...was, ...patch }))}
                onClearFilters={() => setFilters(NO_FILTERS)}
                solved={solved}
                total={visible.length}
                onShuffle={shuffle}
                favoritesOnly={favoritesOnly}
                onFavorites={() => setFavoritesOnly((was) => !was)}
              />
            </div>

            <ProblemRows
              bare
              items={rows}
              pinned={favoritesOnly || company || !rows.includes(daily) ? undefined : daily}
              note={
                company && sortKey === 'intern'
                  ? (problem) => <InternMark company={company} problem={problem} />
                  : undefined
              }
              empty={favoritesOnly && favoritesCount === 0 ? 'No favorites yet' : 'No matches'}
            />
          </section>
        </div>

        <aside aria-label="Your progress" className="hidden w-[300px] shrink-0 flex-col gap-4 pb-24 pr-6 pt-7 xl:flex">
          <CalendarCard />
          <ProgressCard total={counts.total} done={counts.done} attempted={counts.attempted} />
          <GroupChips active={filters.group} onPick={setGroup} />
        </aside>
      </div>
    </div>
  )
}
