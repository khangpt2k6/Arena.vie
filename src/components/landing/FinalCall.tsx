import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { Owl } from '../Owl'
import { ArrowRight } from './icons'
import { magnet, reveal } from './motion'
import { SplitWords } from './SplitWords'

/**
 * The last stage before the footer: the owl under the spotlight on the arena
 * floor, and the page's main way in, once more, for somebody who read to the
 * end. Everything in it is a line the page has already made good on.
 */
export function FinalCall() {
  return (
    <section aria-labelledby="final-title" className="pb-20 sm:pb-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div ref={reveal} data-reveal data-live="" className="l-card l-finale px-6 pb-14 pt-12 sm:px-12 sm:pb-20 sm:pt-16">
          <div className="l-spot [--spot-x:50%]" aria-hidden="true" />
          <div className="l-floor" aria-hidden="true" />
          <div className="l-finale-glow" aria-hidden="true" />

          <Owl mood="warrior" size={120} motion="idle" alt="" className="mx-auto" />
          <p className="l-eyebrow mt-6 text-[var(--l-accent)]">Your loop is coming</p>
          <h2 id="final-title" className="l-display mx-auto mt-4 max-w-[760px] text-[clamp(40px,6vw,76px)] leading-[0.98] text-ink">
            <SplitWords text="Step into the arena." />
          </h2>
          <p className="mx-auto mt-5 max-w-[520px] text-[17px] leading-[1.65] text-ink-soft">
            Pick the round on your calendar and practice it in the format it actually comes in.
          </p>
          <div className="mt-9 flex justify-center">
            <Link
              ref={magnet}
              to="/problems"
              className="l-cta l-cta-lg l-shine"
              onClick={() => track('landing_cta', { cta: 'final_start' })}
            >
              Start practicing free
              <ArrowRight />
            </Link>
          </div>
          <p className="mt-5 font-mono text-[12px] font-medium tracking-[0.02em] text-muted">
            No install. No credit card. Your code runs in your browser.
          </p>
        </div>
      </div>
    </section>
  )
}
