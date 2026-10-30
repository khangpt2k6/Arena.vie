import { Link } from 'react-router-dom'
import { useLandingStats } from './stats'
import { ADMIN_CONTACT, VIP_PRICE } from '../../lib/vipInfo'
import { Owl } from '../Owl'
import { Check } from './icons'
import { bothRefs, magnet, reveal, tilt } from './motion'
import { SplitWords } from './SplitWords'

const free = (algorithms: number | null) => [
  'Mock interview rooms, hosting and joining',
  `All ${algorithms ?? 'the'} algorithms problems`,
  '10 classic OOP problems',
  'Roadmap, progress and the scoring guide',
]

const VIP = [
  'Every OOP, pattern and simulation problem',
  'Integration, debugging and AI coding rounds',
  'System design rounds',
  'Company tags and the companies list',
]

// The VIP card both rises in with the column and turns toward the cursor.
const revealTilt = bothRefs(reveal, tilt)

/**
 * Free and VIP, and the way to buy.
 *
 * VIP is the hero of the band: one lit card with the price, what it opens and
 * the button, under a gold ribbon. Free sits quieter beside the heading.
 *
 * Buying happens in the app (/vip), which needs a signed in account so the
 * payment lands on it. This section only says what each plan holds and
 * points there.
 */
export function Pricing() {
  const stats = useLandingStats()
  return (
    <section id="pro" aria-labelledby="pro-title" className="l-night scroll-mt-16 overflow-hidden py-20 [--pool-x:72%] [--spot-x:72%] sm:py-28">
      <div className="l-spot" aria-hidden="true" />
      <div className="mx-auto grid max-w-[1200px] gap-14 px-4 sm:px-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-16">
        <div ref={reveal} data-reveal>
          <p className="l-eyebrow l-kicker">Pricing</p>
          <h2 id="pro-title" className="l-display mt-4 text-[38px] text-night-ink sm:text-[52px]">
            <SplitWords text={`Free to start. VIP for ${VIP_PRICE}.`} />
          </h2>
          <p className="mt-5 max-w-[560px] text-[17px] leading-[1.65] text-night-muted">
            The rooms, the algorithms and a starter set of OOP cost nothing. VIP opens every other round, paid once,
            no subscription.
          </p>

          <div ref={tilt} className="l-card l-plan mt-10 max-w-[520px]">
            <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-night-ink">Free</h3>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 sm:gap-x-6">
              {free(stats?.algorithms ?? null).map((item) => (
                <li key={item} className="flex gap-3 text-[15px] leading-6 text-night-muted">
                  <span className="l-check bg-night-ink/10 text-night-ink">
                    <Check className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="relative pt-16">
          <div className="l-perch right-2 top-16 z-[4] -translate-y-[66%] sm:right-6">
            <Owl mood="graduate" size={124} motion="idle" alt="The owl in a graduation cap" />
          </div>
          <div ref={revealTilt} data-reveal className="l-card l-vip p-6 [--i:2] sm:p-8">
            <span className="l-ribbon">Every round</span>
            <h3 className="mt-2 flex flex-wrap items-center gap-2 font-display text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-night-ink max-sm:pr-24">
              Get VIP
              <span className="rounded-full border border-[var(--vip-card-ring)] px-2 py-0.5 font-mono text-[10.5px] font-bold tracking-[0.08em] text-[var(--vip-text-to)]">
                {VIP_PRICE} once
              </span>
            </h3>
            <p aria-hidden="true" className="l-price mt-5">
              {VIP_PRICE}
            </p>
            <p className="mt-3 text-[15px] leading-6 text-night-muted">
              {VIP_PRICE}, one payment through Stripe, for life. Sign in, pay, and every round opens on that account.
            </p>
            <ul className="mt-6 grid gap-3 border-t border-[rgb(var(--l-glass)/0.1)] pt-6">
              {VIP.map((item) => (
                <li key={item} className="flex gap-3 text-[15px] leading-6 text-night-ink">
                  <span className="l-check l-check-vip">
                    <Check className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <Link ref={magnet} to="/vip" className="l-cta l-cta-lg l-shine mt-7 h-12 w-full">
              Unlock VIP
            </Link>
            <p className="mt-4 text-[13.5px] leading-5 text-night-muted">
              Rather not pay by card? Ask the admin,{' '}
              <a
                href={`mailto:${ADMIN_CONTACT.email}?subject=${encodeURIComponent('Arena.vie VIP access')}`}
                className="font-semibold text-night-ink underline decoration-night-ink/30 underline-offset-2"
              >
                {ADMIN_CONTACT.name}
              </a>
              , to grant access.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
