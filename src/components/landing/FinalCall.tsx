import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { VIP_OPEN_TO_ALL } from '../../lib/vipInfo'
import { ParticleField } from './ParticleField'
import { reveal } from './motion'
import { openOwl } from './owlBus'

/**
 * The last block before the footer: the two ways in once more (an AI round,
 * or a plan from Owl) for somebody who read to the end. Centred on the navy
 * band, with the hero's rippling floor running under it.
 */
export function FinalCall() {
  const stand = useRef<HTMLDivElement>(null)
  return (
    <section aria-labelledby="final-title" className="l-deep l-final">
      <ParticleField anchor={stand} owl={false} tone="band" />
      <div ref={stand} aria-hidden="true" className="l-final-stand" />
      <div ref={reveal} data-reveal className="l-wrap l-final-copy">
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
        <p className="l-fineprint mt-6">
          {VIP_OPEN_TO_ALL
            ? 'No installation, no account. Everything is free right now.'
            : 'No installation. Every algorithms problem is free.'}
        </p>
      </div>
    </section>
  )
}
