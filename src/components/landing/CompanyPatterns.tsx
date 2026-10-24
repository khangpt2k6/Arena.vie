import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { ALL_COMPANY_TAGS, COMPANY_TAGS } from '../../data/companyTags'
import { CompanyTagMark } from '../companies/CompanyTagMark'
import { useLandingStats } from './stats'
import { NOT_AFFILIATED } from './copy'
import { reveal } from './motion'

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

  return (
    <section aria-labelledby="companies-title" className="bg-surface pb-20 sm:pb-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div ref={reveal} data-reveal className="grid gap-8 rounded-[22px] border border-line bg-surface-alt p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-14">
          <div>
            <p className="l-eyebrow mb-3 text-amber-text">Scouting report</p>
            <h2 id="companies-title" className="font-display text-[28px] font-extrabold leading-tight tracking-[-0.03em] text-ink sm:text-[34px]">
              Built from what candidates report
            </h2>
            <p className="mt-3 text-[15.5px] leading-[1.65] text-ink-soft">
              Some problems follow the formats and patterns candidates describe in public write-ups of specific
              loops. Each of those problems says which report it is based on.
            </p>
          </div>
          <div>
            <ul className="flex flex-wrap gap-2.5" aria-label="Filter problems by company">
              {companies.map((company) => (
                <li key={company.id}>
                  <Link
                    to={`/problems?company=${company.id}`}
                    onClick={() => track('landing_cta', { cta: 'company', company: company.id })}
                    className="press inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface py-1.5 pl-1.5 pr-4 text-[14px] font-bold text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
                    <CompanyTagMark id={company.id} size={26} />
                    {company.name}
                    <span className="font-mono text-[12px] font-semibold text-muted">{company.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[13px] leading-5 text-muted">{NOT_AFFILIATED}</p>
          </div>
        </div>
      </div>
    </section>
  )
}
