import { useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { CATEGORIES, companies } from '../data/companies'
import type { CompanyCategory } from '../data/companies'
import { companiesOf } from '../data/companyTags'
import { useVisibleProblems } from '../lib/scope'
import { CompanyCard } from '../components/companies/CompanyCard'
import { TechIcon } from '../components/companies/TechChip'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { useEdgeFade } from '../components/ui/useEdgeFade'

const PILL =
  'press flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand'

/** How many companies ask for each technology, most asked first. */
const MOST_ASKED = (() => {
  const counts = new Map<string, number>()
  for (const company of companies) for (const tech of company.need) counts.set(tech, (counts.get(tech) ?? 0) + 1)
  return [...counts.entries()].filter(([tech]) => tech !== 'Any language').sort((a, b) => b[1] - a[1]).slice(0, 14)
})()

export default function CompaniesPage() {
  // Filters live in the URL, so "who wants Go" is a link you can send.
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const tech = params.get('tech')
  const category = (params.get('type') as CompanyCategory | null) ?? null

  const set = (key: string, value: string | null) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return companies.filter((company) => {
      if (category && company.category !== category) return false
      if (tech && !company.need.includes(tech) && !company.stack.includes(tech)) return false
      if (!needle) return true
      return [company.name, company.category, company.summary, ...company.need, ...company.stack, ...company.niche]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    })
  }, [category, query, tech])

  const perCategory = useMemo(() => {
    const counts = new Map<CompanyCategory, number>()
    for (const company of companies) counts.set(company.category, (counts.get(company.category) ?? 0) + 1)
    return counts
  }, [])

  // Another set than the cards: some companies here have no problem yet, and
  // some with problems have no card.
  const problems = useVisibleProblems()
  const practiced = useMemo(() => new Set(problems.flatMap(companiesOf)).size, [problems])

  const kinds = useRef<HTMLDivElement>(null)
  const kindsFade = useEdgeFade(kinds)
  const techs = useRef<HTMLDivElement>(null)
  const techsFade = useEdgeFade(techs)

  const pickTech = (name: string) => set('tech', tech === name ? null : name)

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-24">
      <PageHeader
        title="Companies"
        count={shown.length}
        actions={
          <label className="relative block w-full sm:w-72">
            <span className="sr-only">Search companies</span>
            <svg
              viewBox="0 0 16 16"
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden
            >
              <circle cx="7" cy="7" r="4.5" />
              <path d="m10.5 10.5 3 3" strokeLinecap="round" />
            </svg>
            <input
              value={query}
              onChange={(event) => set('q', event.target.value || null)}
              placeholder="Company or tech"
              className="input w-full pl-9"
            />
          </label>
        }
      />

      <p className="-mt-2 mb-4 text-[13.5px] text-muted sm:-mt-3">
        What each one asks for in its postings.{' '}
        <Link to="/problems" className="font-semibold text-brand-dark hover:underline">
          Practice problems cover {practiced} companies
        </Link>
      </p>

      <div
        ref={kinds}
        onScroll={kindsFade.onScroll}
        className="scroll-strip -mx-4 flex gap-1.5 overflow-x-auto px-4 py-1"
        style={kindsFade.style}
      >
        {([null, ...CATEGORIES] as (CompanyCategory | null)[]).map((value) => {
          const on = category === value
          return (
            <button
              key={value ?? 'all'}
              type="button"
              aria-pressed={on}
              onClick={() => set('type', value)}
              className={`${PILL} ${on ? 'bg-brand-soft text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]' : 'text-ink-soft hover:bg-surface hover:text-ink'}`}
            >
              {value ?? 'All'}
              <span className={`text-[11px] tabular-nums ${on ? '' : 'text-muted'}`}>
                {value ? perCategory.get(value) : companies.length}
              </span>
            </button>
          )
        })}
      </div>

      <div
        ref={techs}
        onScroll={techsFade.onScroll}
        className="scroll-strip -mx-4 mt-2 flex items-center gap-1.5 overflow-x-auto px-4 py-1 sm:flex-wrap sm:overflow-visible"
        style={techsFade.style}
      >
        <span className="mr-1 shrink-0 text-[12px] font-semibold text-muted">Most asked</span>
        {MOST_ASKED.map(([name, count]) => {
          const on = tech === name
          return (
            <button
              key={name}
              type="button"
              aria-pressed={on}
              onClick={() => pickTech(name)}
              className={`press inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-semibold transition-colors ${
                on
                  ? 'bg-brand-soft text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]'
                  : 'bg-surface text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)] hover:text-ink'
              }`}
            >
              <TechIcon name={name} />
              {name}
              <span className={`tabular-nums ${on ? '' : 'text-muted'}`}>{count}</span>
            </button>
          )
        })}
        {tech && !MOST_ASKED.some(([name]) => name === tech) && (
          <button
            type="button"
            onClick={() => set('tech', null)}
            className="press inline-flex h-7 items-center gap-1.5 rounded-lg bg-brand-soft px-2.5 text-[12px] font-semibold text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]"
          >
            <TechIcon name={tech} />
            {tech}
            <span aria-hidden>×</span>
          </button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="mt-10">
          <EmptyState title="No matches" />
        </div>
      ) : (
        <div className="stagger mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((company) => (
            <CompanyCard key={company.slug} company={company} tech={tech} onPickTech={pickTech} />
          ))}
        </div>
      )}
    </div>
  )
}
