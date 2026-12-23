import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { Morph } from './Morph'
import { reveal } from './motion'
import { openOwl } from './owlBus'

/**
 * The last block before the footer, and the page's one sun band:
 * the two ways in once more (an AI round, or a plan from Owl) for somebody
 * who read to the end. A big blue ring turns in open band space with the
 * photograph tucked under it, overlapping only the ring's lower edge, and a
 * small coral shape turns off the photograph's corner.
 */
export function FinalCall() {
  return (
    <section aria-labelledby="final-title" className="l-section l-deep l-sun l-final">
      <div className="l-wrap relative grid items-center gap-14 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:gap-16">
        <div ref={reveal} data-reveal>
          <h2 id="final-title" className="l-h2 l-h2-xl">
            Practice before the real interview
          </h2>
          <div className="l-hero-actions">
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
          <p className="l-fineprint mt-7">No installation. Every algorithms problem is free.</p>
        </div>

        <div className="l-final-art">
          <div aria-hidden="true" className="l-final-ring">
            <Morph shapes={['star4', 'squircle', 'blob', 'clover']} hole={0.4} color="var(--l-brand)" period={4} spin={5} delay={1.5} />
          </div>
          <div ref={reveal} data-reveal className="l-final-photo [--i:1]">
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
          <div aria-hidden="true" className="l-final-spark">
            <Morph shapes={['flower', 'circle', 'triangle', 'clover']} hole={0.36} color="var(--l-hot)" period={3.1} spin={-13} delay={0.6} />
          </div>
        </div>
      </div>
    </section>
  )
}
