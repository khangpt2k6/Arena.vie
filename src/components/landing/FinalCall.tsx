import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { reveal } from './motion'
import { openOwl } from './owlBus'

/**
 * The last block before the footer: one tinted panel with the page's two
 * ways in once more (an AI round, or a plan from Owl) for somebody who read
 * to the end, beside a photograph.
 */
export function FinalCall() {
  return (
    <section aria-labelledby="final-title" className="l-section">
      <div className="l-wrap">
        <div ref={reveal} data-reveal className="l-panel grid items-center gap-10 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-14">
          <div>
            <h2 id="final-title" className="l-h2 l-h2-xl mt-3">
              Practice before the real interview
            </h2>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                to="/problem/ai-ride-fares"
                className="l-cta"
                onClick={() => track('landing_cta', { cta: 'final_ai_round' })}
              >
                Start an assessment
              </Link>
              <button
                type="button"
                className="l-outline"
                onClick={() => {
                  track('landing_cta', { cta: 'final_owl' })
                  openOwl('Plan two weeks of prep')
                }}
              >
                Plan with Owl
              </button>
            </div>
            <p className="l-fineprint mt-6">
              No installation. Every algorithms problem is free.
            </p>
          </div>
          <img
            src="/landing/photo-engineer.webp"
            srcSet="/landing/photo-engineer.webp 1x, /landing/photo-engineer@2x.webp 2x"
            width={800}
            height={534}
            alt="An engineer reviewing code on a monitor"
            loading="lazy"
            decoding="async"
            className="l-photo"
          />
        </div>
      </div>
    </section>
  )
}
