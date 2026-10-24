import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { ALL_COMPANY_TAGS, COMPANY_TAGS } from '../../data/companyTags'
import { CompanyTagMark } from '../companies/CompanyTagMark'
import { useLandingStats } from './stats'
import { NOT_AFFILIATED } from './copy'
import { reveal } from './motion'
import { SplitWords } from './SplitWords'

interface Chip {
  id: (typeof ALL_COMPANY_TAGS)[number]
  name: string
  count: number
}

/**
 * One marquee row. The chips are rendered twice side by side and the pair
 * slides left by one copy's width, so the loop has no seam. The second copy is
 * hidden from screen readers and taken out of the tab order, so each company
 * is announced and focusable once. Hover or focus pauses the row; with reduced
 * motion the copy is dropped and the row simply wraps (landing.css).
 */
function MarqueeRow({ chips, reverse, seconds }: { chips: Chip[]; reverse?: boolean; seconds: number }) {
  const chip = (company: Chip, copy: boolean) => (
    <li key={company.id}>
      <Link
        to={`/problems?company=${company.id}`}
        tabIndex={copy ? -1 : undefined}
        onClick={() => track('landing_cta', { cta: 'company', company: company.id })}
        className="press inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-line-strong bg-surface py-1.5 pl-1.5 pr-4 text-[14px] font-bold text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        <CompanyTagMark id={company.id} size={26} />
        {company.name}
        <span className="font-mono text-[12px] font-semibold text-muted">{company.count}</span>
      </Link>
    </li>
  )
  return (
    <div className="l-marquee" data-reverse={reverse ? '' : undefined} style={{ '--marquee-s': `${seconds}s` } as CSSProperties}>
      <ul className="l-marquee-track" aria-label="Filter problems by company">
        {chips.map((company) => chip(company, false))}
      </ul>
      <ul className="l-marquee-track" aria-hidden="true">
        {chips.map((company) => chip(company, true))}
      </ul>
    </div>
  )
}

/**
 * The company tags, each with its logo tile, the same one the problem list
 * shows. The names are facts about which public reports a problem follows,
 * not an endorsement, so the disclaimer sits right under them and again in
 * the footer.
 */
export function CompanyPatterns() {
  // Counted over the list a new visitor sees (see stats.ts), so the number on
  // a chip is the number of rows the link opens on. Before the registry is in,
  // the chips wait rather than show names with no count.
  const stats = useLandingStats()
  const companies = stats
    ? ALL_COMPANY_TAGS.map((id) => ({ id, name: COMPANY_TAGS[id].name, count: stats.byCompany[id] ?? 0 }))
        .filter((company) => company.count > 0)
        .sort((a, b) => b.count - a.count)
    : []

  // Two rows, dealt alternately so both carry big and small names, drifting
  // opposite ways at slightly different speeds so they never line up.
  const rows = [companies.filter((_, index) => index % 2 === 0), companies.filter((_, index) => index % 2 === 1)]

  return (
    <section aria-labelledby="companies-title" className="overflow-hidden bg-surface pb-20 sm:pb-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div ref={reveal} data-reveal className="rounded-[22px] border border-line bg-surface-alt py-6 sm:py-10">
          <div className="grid gap-4 px-6 sm:px-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-end lg:gap-14">
            <div>
              <p className="l-eyebrow mb-3 text-amber-text">Scouting report</p>
              <h2 id="companies-title" className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[34px]">
                <SplitWords text="Built from what candidates report" />
              </h2>
            </div>
            <p className="text-[15.5px] leading-[1.65] text-ink-soft">
              Some problems follow the formats and patterns candidates describe in public write-ups of specific
              loops. Each of those problems says which report it is based on.
            </p>
          </div>
          {companies.length > 0 && (
            <div className="mt-8 grid gap-3">
              <MarqueeRow chips={rows[0]} seconds={46} />
              <MarqueeRow chips={rows[1]} seconds={54} reverse />
            </div>
          )}
          <p className="mt-6 px-6 text-[13px] leading-5 text-muted sm:px-10">{NOT_AFFILIATED}</p>
        </div>
      </div>
    </section>
  )
}
