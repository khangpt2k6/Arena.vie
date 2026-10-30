import { Link } from 'react-router-dom'
import { useLandingStats } from './stats'
import { ADMIN_CONTACT, VIP_PRICE } from '../../lib/vipInfo'
import { Owl } from '../Owl'
import { Check } from './icons'
import { magnet, reveal, tilt } from './motion'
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

/**
 * Free and VIP, side by side, and the way to buy.
 *
 * Buying happens in the app (/vip), which needs a signed in account so the
 * payment lands on it. This section only says what each plan holds and
 * points there.
 */
export function Pricing() {
  const stats = useLandingStats()
  return (
    <section id="pro" aria-labelledby="pro-title" className="l-night scroll-mt-16 overflow-hidden py-20 [--spot-x:22%] sm:py-28">
      <div className="l-spot" aria-hidden="true" />
      <div className="mx-auto grid max-w-[1200px] gap-14 px-4 sm:px-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-16">
        <div ref={reveal} data-reveal>
          <p className="l-eyebrow flex items-center gap-2.5 text-night-muted">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
            Pricing
          </p>
          <h2 id="pro-title" className="l-display mt-4 text-[38px] text-night-ink sm:text-[52px]">
            <SplitWords text={`Free to start. VIP for ${VIP_PRICE}.`} />
          </h2>
          <p className="mt-5 max-w-[560px] text-[17px] leading-[1.65] text-night-muted">
            The rooms, the algorithms and a starter set of OOP cost nothing. VIP opens every other round, paid once,
            no subscription.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div ref={tilt} className="l-plan">
              <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-night-ink">Free</h3>
              <ul className="mt-4 grid gap-3">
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
            <div ref={tilt} className="l-plan">
              <h3 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-night-ink">
                VIP
                <span className="rounded-full border border-amber/50 px-2 py-0.5 font-mono text-[10.5px] tracking-[0.08em] text-amber">
                  {VIP_PRICE} once
                </span>
              </h3>
              <ul className="mt-4 grid gap-3">
                {VIP.map((item) => (
                  <li key={item} className="flex gap-3 text-[15px] leading-6 text-night-muted">
                    <span className="l-check bg-amber text-on-amber">
                      <Check className="h-3 w-3" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div ref={reveal} data-reveal className="relative pt-20 [--i:2]">
          <div className="l-perch right-2 top-20 -translate-y-[66%] sm:right-6">
            <Owl mood="graduate" size={124} motion="idle" alt="The owl in a graduation cap" />
          </div>
          <div ref={tilt} className="rounded-[20px] border border-night-line bg-night-raised p-6 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.8)] sm:p-8">
            <h3 className="font-display text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-night-ink max-sm:pr-24">
              Get VIP
            </h3>
            <p className="mt-2 text-[15px] leading-6 text-night-muted">
              {VIP_PRICE}, one payment through Stripe, for life. Sign in, pay, and every round opens on that account.
            </p>
            <Link ref={magnet} to="/vip" className="l-cta l-shine mt-6 h-12 w-full">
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
