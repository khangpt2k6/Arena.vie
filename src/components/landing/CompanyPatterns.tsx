import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { ALL_COMPANY_TAGS, COMPANY_TAGS } from '../../data/companyTags'
import { CompanyTagMark } from '../companies/CompanyTagMark'
import { useLandingStats } from './stats'
import { NOT_AFFILIATED } from './copy'
import { reveal } from './motion'

interface Chip {
  id: (typeof ALL_COMPANY_TAGS)[number]
  name: string
  count: number
}

/** One company as a link to the problem list filtered to it. */
function CompanyChip({ company }: { company: Chip }) {
  return (
    <li>
      <Link
        to={`/problems?company=${company.id}`}
        onClick={() => track('landing_cta', { cta: 'company', company: company.id })}
        className="l-co"
      >
        <CompanyTagMark id={company.id} size={26} />
        {company.name}
        <span className="l-co-count">{company.count}</span>
      </Link>
    </li>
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

  return (
    <section aria-labelledby="companies-title" className="l-section">
      <div className="l-wrap grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16">
        <div ref={reveal} data-reveal>
          <p className="l-eyebrow l-kicker">Company-specific preparation</p>
          <h2 id="companies-title" className="l-h2 mt-3">
            Modeled on publicly reported interview formats
          </h2>
          <p className="l-lede mt-5">
            Some problems follow interview formats that candidates describe in public write-ups.
          </p>
          <p className="mt-6 max-w-[60ch] text-[13px] leading-5 text-muted">{NOT_AFFILIATED}</p>
        </div>
        {companies.length > 0 && (
          <ul ref={reveal} data-reveal aria-label="Filter problems by company" className="flex flex-wrap gap-2.5 [--i:1]">
            {companies.map((company) => (
              <CompanyChip key={company.id} company={company} />
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
