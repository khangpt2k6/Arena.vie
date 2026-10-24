import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { problems } from '../../problems'
import { isAdvanced } from '../../problems/tiers'
import { ALL_COMPANY_TAGS, COMPANY_TAGS, companiesOf } from '../../data/companyTags'
import type { CompanyTag } from '../../problems/types'
import { NOT_AFFILIATED } from './copy'
import { reveal } from './motion'

// Counted over the list a new visitor sees, which leaves the advanced set out,
// so the number on a chip is the number of rows the link opens on.
const shown = problems.filter((problem) => !isAdvanced(problem))

function countFor(id: CompanyTag): number {
  return shown.filter((problem) => companiesOf(problem).includes(id)).length
}

/**
 * The company tags, as plain text and nothing more.
 *
 * No logos on the landing page: the names are facts about which public
 * reports a problem follows, and a logo would read as an endorsement the
 * companies never gave. The disclaimer sits right under the names for the
 * same reason, and again in the footer.
 */
export function CompanyPatterns() {
  const companies = ALL_COMPANY_TAGS.map((id) => ({ id, name: COMPANY_TAGS[id].name, count: countFor(id) }))
    .filter((company) => company.count > 0)
    .sort((a, b) => b.count - a.count)

  return (
    <section aria-labelledby="companies-title" className="bg-surface pb-20 sm:pb-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div ref={reveal} data-reveal className="grid gap-8 rounded-[22px] border border-line bg-surface-alt p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-14">
          <div>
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
                    className="press inline-flex items-center gap-2 rounded-full border border-line-strong bg-surface px-4 py-2 text-[14px] font-bold text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                  >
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
