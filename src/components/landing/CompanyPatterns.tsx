import { useMemo } from 'react'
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

/** How many chips the still list shows. All of them are on the page behind the link. */
const VISIBLE = 12
const LIST_ID = 'company-chips'
const LIST_LABEL = 'Interview loops by company'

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

/** One company as a link to its interview loop. A wordmark already spells the name, so the name is only read out. */
function CompanyChip({ id }: { id: CompanyId }) {
  const { name, logo } = COMPANY_TAGS[id]
  const spelled = Boolean(logo && LOGO_SHAPE[id])
  return (
    <li>
      <Link
        to={`/loop/${id}`}
        onClick={() => track('landing_cta', { cta: 'company', company: id })}
        className="l-co"
        data-spelled={spelled || undefined}
      >
        <ChipLogo id={id} />
        <span className={spelled ? 'sr-only' : undefined}>{name}</span>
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
 * belt, most problems first, and the page behind the link has all of their
 * loops on one scale. Under reduced motion there is no belt, just the first
 * twelve.
 */
export function CompanyPatterns() {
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

  return (
    <section id="loops" aria-labelledby="companies-title" className="l-section">
      <div className="l-wrap">
        <div ref={reveal} data-reveal className="l-co-head">
          <h2 id="companies-title" className="l-h2">
            Play the loop your company gives
          </h2>
          <p className="l-lede">Every round in its order and length, put together from what candidates report in public.</p>
        </div>
      </div>

      {chips.length > 0 && (
        <>
          <div ref={reveal} data-reveal className="l-co-body [--i:1]">
            {still ? (
              <ul id={LIST_ID} aria-label={LIST_LABEL} className="l-wrap l-co-list">
                {chips.slice(0, VISIBLE)}
              </ul>
            ) : (
              <CompanyBelt id={LIST_ID} label={LIST_LABEL}>
                {chips}
              </CompanyBelt>
            )}
          </div>
          <Link to="/loops" onClick={() => track('landing_cta', { cta: 'loops' })} className="l-link l-co-all">
            See all {chips.length} loops, drawn to scale
          </Link>
        </>
      )}

      <p className="l-wrap l-co-note">{NOT_AFFILIATED}</p>
    </section>
  )
}
