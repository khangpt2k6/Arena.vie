import { Link } from 'react-router-dom'
import { useLandingStats } from './stats'
import { ADMIN_CONTACT, VIP_OPEN_TO_ALL, VIP_PRICE } from '../../lib/vipInfo'
import { Check, Spark } from './icons'
import { Morph } from './Morph'
import { reveal } from './motion'

const free = (algorithms: number | null) => [
  'Mock interview rooms',
  `All ${algorithms ?? 'the'} algorithms problems`,
  '10 classic OOP problems',
  'Roadmap and scoring guide',
]

const VIP = [
  'Every OOP, pattern and simulation problem',
  'Integration, debugging and AI-assisted assessments',
  'System design exercises',
  'Company tags and companies list',
]

/**
 * Free and VIP, and the way to buy.
 *
 * The second deep blue band. VIP is the featured plan: a white card with
 * the price set huge and a sun sticker on its edge. Free sits quieter under
 * the heading. A coral morph rises from the band's lower left edge.
 *
 * Buying happens in the app (/vip), which needs a signed in account so the
 * payment lands on it. This section only says what each plan holds and
 * points there.
 *
 * While the free trial is on (VIP_OPEN_TO_ALL) the card says so and its button
 * goes straight to the problems, since there is nothing to buy.
 */
export function Pricing() {
  const stats = useLandingStats()
  return (
    <section id="pro" aria-labelledby="pro-title" className="l-section l-deep">
      <div aria-hidden="true" className="l-pro-morph">
        <Morph shapes={['blob', 'star4', 'squircle', 'flower']} hole={0.4} color="var(--l-hot)" period={3.7} spin={-6} delay={2.4} />
      </div>

      <div className="l-wrap relative grid gap-14 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-16">
        <div ref={reveal} data-reveal>
          <p className="l-eyebrow l-kicker">
            <Spark className="l-eyebrow-spark" />
            Pricing
          </p>
          <h2 id="pro-title" className="l-h2">
            {VIP_OPEN_TO_ALL ? 'Full access is free during the trial.' : `Free to start. ${VIP_PRICE} for full access.`}
          </h2>

          <div className="l-card l-plan l-plan-free">
            <h3 className="l-h3">Free</h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-x-6">
              {free(stats?.algorithms ?? null).map((item) => (
                <li key={item} className="flex gap-3 text-[15px] leading-6 text-ink-soft">
                  <span className="l-check">
                    <Check className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div ref={reveal} data-reveal className="l-card l-plan l-plan-featured [--i:1]">
          <span className="l-sticker l-sticker-pop l-ribbon">Full access</span>
          <h3 className="l-h3 flex flex-wrap items-center gap-2.5">
            VIP
            {!VIP_OPEN_TO_ALL && <span className="l-tag">{VIP_PRICE} one-time</span>}
          </h3>
          <p aria-hidden={!VIP_OPEN_TO_ALL} className="l-price">
            {VIP_OPEN_TO_ALL ? 'Free' : VIP_PRICE}
          </p>
          <p className="mt-3 text-[15px] leading-6 text-ink-soft">
            {VIP_OPEN_TO_ALL
              ? `Open to everyone during the trial. Usually ${VIP_PRICE}, paid once.`
              : 'One payment through Stripe. Lifetime access.'}
          </p>
          <ul className="l-plan-list">
            {VIP.map((item) => (
              <li key={item} className="flex gap-3 text-[15px] leading-6 text-ink">
                <span className="l-check">
                  <Check className="h-3 w-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <Link to={VIP_OPEN_TO_ALL ? '/problems' : '/vip'} className="l-cta mt-8 w-full">
            {VIP_OPEN_TO_ALL ? 'Start practicing' : 'Get VIP access'}
          </Link>
          {!VIP_OPEN_TO_ALL && (
            <p className="mt-4 text-[13.5px] leading-5 text-muted">
              To pay another way, contact{' '}
              <a
                href={`mailto:${ADMIN_CONTACT.email}?subject=${encodeURIComponent('Arena.vie VIP access')}`}
                className="font-semibold text-[var(--l-accent)] underline underline-offset-2"
              >
                {ADMIN_CONTACT.name}
              </a>
              .
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
