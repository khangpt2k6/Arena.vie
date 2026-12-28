import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { ALL_COMPANY_TAGS, COMPANY_TAGS } from '../../data/companyTags'
import { CompanyTagMark } from '../companies/CompanyTagMark'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { CompanyBelt } from './CompanyBelt'
import { useLandingStats } from './stats'
import { NOT_AFFILIATED } from './copy'
import { reveal } from './motion'

type CompanyId = (typeof ALL_COMPANY_TAGS)[number]

/** How many chips the still list shows before "See all". */
const VISIBLE = 12
const LIST_ID = 'company-chips'
const LIST_LABEL = 'Filter problems by company'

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
function CompanyChip({ id }: { id: CompanyId }) {
  return (
    <li>
      <Link
        to={`/problems?company=${id}`}
        onClick={() => track('landing_cta', { cta: 'company', company: id })}
        className="l-co"
      >
        <ChipLogo id={id} />
        {COMPANY_TAGS[id].name}
      </Link>
    </li>
  )
}

/**
 * The company tags, each with its real logo. The names are facts about which
 * public reports a problem follows, not an endorsement, so the disclaimer sits
 * right under them and again in the footer.
 *
 * Set centred, unlike the sections around it. Every company rides a two-row
 * belt, most problems first; "See all" lays them out still, to find one by
 * name. Under reduced motion there is no belt, just the first twelve.
 */
export function CompanyPatterns() {
  const [expanded, setExpanded] = useState(false)
  const still = useReducedMotion()
  // Counted over the list a new visitor sees (see stats.ts), so no chip opens
  // on an empty list. Until the registry is in, the chips wait.
  const stats = useLandingStats()
  const chips = useMemo(() => {
    const count = (id: CompanyId) => stats?.byCompany[id] ?? 0
    return ALL_COMPANY_TAGS.filter((id) => count(id) > 0)
      .sort((a, b) => count(b) - count(a))
      .map((id) => <CompanyChip key={id} id={id} />)
  }, [stats])
  const canExpand = !still || chips.length > VISIBLE

  return (
    <section aria-labelledby="companies-title" className="l-section">
      <div className="l-wrap">
        <div ref={reveal} data-reveal className="l-co-head">
          <h2 id="companies-title" className="l-h2">
            Modeled on publicly reported interview formats
          </h2>
          <p className="l-lede">Some problems follow interview formats that candidates describe in public write-ups.</p>
        </div>
      </div>

      {chips.length > 0 && (
        <>
          <div ref={reveal} data-reveal className="l-co-body [--i:1]">
            {expanded || still ? (
              <ul id={LIST_ID} aria-label={LIST_LABEL} className="l-wrap l-co-list">
                {expanded ? chips : chips.slice(0, VISIBLE)}
              </ul>
            ) : (
              <CompanyBelt id={LIST_ID} label={LIST_LABEL}>
                {chips}
              </CompanyBelt>
            )}
          </div>
          {canExpand && (
            <button
              type="button"
              className="l-link l-co-all"
              aria-expanded={expanded}
              aria-controls={LIST_ID}
              onClick={() => setExpanded((open) => !open)}
            >
              {expanded ? 'Show fewer' : `See all ${chips.length} companies`}
            </button>
          )}
        </>
      )}

      <p className="l-wrap l-co-note">{NOT_AFFILIATED}</p>
    </section>
  )
}
