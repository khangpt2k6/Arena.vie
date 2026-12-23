import { useState } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { ALL_COMPANY_TAGS, COMPANY_TAGS } from '../../data/companyTags'
import { CompanyTagMark } from '../companies/CompanyTagMark'
import { useLandingStats } from './stats'
import { NOT_AFFILIATED } from './copy'
import { Spark } from './icons'
import { Morph } from './Morph'
import { reveal } from './motion'

type CompanyId = (typeof ALL_COMPANY_TAGS)[number]

interface Chip {
  id: CompanyId
  name: string
  count: number
}

/** How many chips show before the "+N more" one. */
const VISIBLE = 12

/*
 * Logos that are a wordmark rather than a square mark get a wide tile so the
 * letters read. Intuit's file draws its wordmark in a thin band across a
 * square canvas, so its tile crops in on that band; Morgan Stanley's is a
 * wordmark on a navy square, so its tile crops in on the words.
 */
const LOGO_SHAPE: Partial<Record<CompanyId, 'wide' | 'band' | 'crop'>> = {
  citadel: 'wide',
  janestreet: 'wide',
  optiver: 'wide',
  ramp: 'wide',
  twosigma: 'wide',
  intuit: 'band',
  morganstanley: 'crop',
}

/** The company's real logo on a white tile, sized for the chip. */
function ChipLogo({ id }: { id: CompanyId }) {
  const company = COMPANY_TAGS[id]
  if (!company.logo) return <CompanyTagMark id={id} size={34} />
  return (
    <span className="l-co-logo" data-shape={LOGO_SHAPE[id] ?? 'square'}>
      {/* The name is the chip's text, so the logo itself is not read out. */}
      <img src={company.logo} alt="" loading="lazy" decoding="async" />
    </span>
  )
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
        <ChipLogo id={company.id} />
        {company.name}
        <span className="l-co-count">{company.count}</span>
      </Link>
    </li>
  )
}

/**
 * The company tags, each with its real logo. The names are facts about which
 * public reports a problem follows, not an endorsement, so the disclaimer sits
 * right under them and again in the footer.
 *
 * Set centred, unlike the sections around it, with a small violet morph
 * turning at the end of the heading like a last glyph. The twelve companies
 * with the most problems show; the rest open from a "+N more" chip.
 */
export function CompanyPatterns() {
  const [expanded, setExpanded] = useState(false)
  // Counted over the list a new visitor sees (see stats.ts), so the number on
  // a chip is the number of rows the link opens on. Before the registry is in,
  // the chips wait rather than show names with no count.
  const stats = useLandingStats()
  const companies = stats
    ? ALL_COMPANY_TAGS.map((id) => ({ id, name: COMPANY_TAGS[id].name, count: stats.byCompany[id] ?? 0 }))
        .filter((company) => company.count > 0)
        .sort((a, b) => b.count - a.count)
    : []
  const hidden = companies.length - VISIBLE
  const shown = expanded || hidden <= 1 ? companies : companies.slice(0, VISIBLE)

  return (
    <section aria-labelledby="companies-title" className="l-section">
      <div className="l-wrap l-co-wrap">
        <div ref={reveal} data-reveal className="l-co-head">
          <p className="l-eyebrow l-kicker">
            <Spark className="l-eyebrow-spark" />
            Company-specific preparation
          </p>
          <h2 id="companies-title" className="l-h2">
            Modeled on publicly reported interview formats
            <span aria-hidden="true" className="l-co-glyph">
              <Morph shapes={['circle', 'flower', 'triangle']} hole={0.5} color="var(--l-violet)" period={3.5} spin={16} delay={0.5} />
            </span>
          </h2>
          <p className="l-lede">Some problems follow interview formats that candidates describe in public write-ups.</p>
        </div>

        {companies.length > 0 && (
          <ul id="company-chips" ref={reveal} data-reveal aria-label="Filter problems by company" className="l-co-list [--i:1]">
            {shown.map((company) => (
              <CompanyChip key={company.id} company={company} />
            ))}
            {hidden > 1 && (
              <li>
                <button
                  type="button"
                  className="l-co l-co-more"
                  aria-expanded={expanded}
                  aria-controls="company-chips"
                  onClick={() => setExpanded((open) => !open)}
                >
                  {expanded ? 'Show fewer' : `+${hidden} more`}
                </button>
              </li>
            )}
          </ul>
        )}

        <p className="l-co-note">{NOT_AFFILIATED}</p>
      </div>
    </section>
  )
}
