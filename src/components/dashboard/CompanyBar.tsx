import { useMemo } from 'react'
import { ALL_COMPANY_TAGS, COMPANY_TAGS, companiesOf } from '../../data/companyTags'
import type { CompanyTag, Problem } from '../../problems/types'
import { CompanyTagMark } from '../companies/CompanyTagMark'
import { toggleSavedCompany, useSavedCompanies } from '../../lib/savedCompanies'

/**
 * One chip per company that has tagged problems, with a count, the way
 * LeetCode's company tags read. Picking one narrows the list to that company.
 */
export function CompanyBar({
  problems,
  active,
  onPick,
}: {
  problems: Problem[]
  active: CompanyTag | null
  onPick: (company: CompanyTag | null) => void
}) {
  const counts = useMemo(() => {
    const out = new Map<CompanyTag, number>()
    for (const problem of problems) {
      for (const id of companiesOf(problem)) out.set(id, (out.get(id) ?? 0) + 1)
    }
    return out
  }, [problems])

  const saved = useSavedCompanies()
  const shown = ALL_COMPANY_TAGS.filter((id) => (counts.get(id) ?? 0) > 0)
  if (shown.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter by company">
      <span className="mr-1 text-[13px] font-semibold text-muted">Companies</span>
      {shown.map((id) => {
        const on = id === active
        const isSaved = saved.has(id)
        return (
          <span key={id} className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onPick(on ? null : id)}
            aria-pressed={on}
            title={COMPANY_TAGS[id].rounds}
            className={`press flex h-8 items-center gap-2 rounded-full border pl-1.5 pr-3 text-[13px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand ${
              on
                ? 'border-brand bg-brand-soft text-ink'
                : 'border-line bg-surface text-ink-soft hover:border-line-strong hover:text-ink'
            }`}
          >
            <CompanyTagMark id={id} size={22} />
            {COMPANY_TAGS[id].name}
            <span
              className={`rounded-full px-1.5 text-[11px] font-semibold leading-[18px] tabular-nums ${
                on ? 'bg-brand text-on-brand' : 'bg-surface-alt text-muted'
              }`}
            >
              {counts.get(id)}
            </span>
          </button>
          <button
            type="button"
            onClick={() => toggleSavedCompany(id)}
            aria-pressed={isSaved}
            aria-label={isSaved ? `Unsave ${COMPANY_TAGS[id].name}` : `Save ${COMPANY_TAGS[id].name} to the sidebar`}
            title={isSaved ? 'Saved to the sidebar' : 'Save to the sidebar'}
            className={`press grid h-8 w-7 place-items-center rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand ${
              isSaved ? 'text-brand' : 'text-muted hover:text-ink'
            }`}
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden>
              <path d="M4 2.5h8v11L8 10.8 4 13.5v-11Z" />
            </svg>
          </button>
          </span>
        )
      })}
    </div>
  )
}
