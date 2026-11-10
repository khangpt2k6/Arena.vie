import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { Owl } from '../Owl'
import { ArrowRight } from './icons'
import { magnet, reveal } from './motion'
import { openOwl } from './owlBus'
import { SplitWords } from './SplitWords'

/**
 * The last stage before the footer: the owl under the spotlight on the arena
 * floor, and the page's two ways in once more (an AI round, or a plan from
 * Owl) for somebody who read to the end.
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
          <h2 id="final-title" className="l-display mx-auto mt-4 max-w-[820px] text-[clamp(40px,6vw,76px)] leading-[0.98] text-ink">
            <SplitWords text="Walk in knowing how to steer it." />
          </h2>
          <p className="mx-auto mt-5 max-w-[540px] text-[17px] leading-[1.65] text-ink-soft">
            Practice the AI round until reading diffs and running tests is a habit, and let Owl plan the rest of the loop.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link
              ref={magnet}
              to="/problem/ai-ride-fares"
              className="l-cta l-cta-lg l-shine"
              onClick={() => track('landing_cta', { cta: 'final_ai_round' })}
            >
              Try an AI round
              <ArrowRight />
            </Link>
            <button
              type="button"
              className="l-outline l-cta-lg"
              onClick={() => {
                track('landing_cta', { cta: 'final_owl' })
                openOwl('Plan my two weeks of prep')
              }}
            >
              Plan my prep with Owl
            </button>
          </div>
          <p className="mt-5 font-mono text-[12px] font-medium tracking-[0.02em] text-muted">
            No install. Python runs in your browser. Every algorithms problem is free.
          </p>
        </div>
      </div>
    </section>
  )
}
