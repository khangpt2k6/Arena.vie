import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { ParticleField } from './ParticleField'
import { openOwl } from './owlBus'

/** The assessment the hero's main button opens. */
const HERO_ROUND = 'ai-ride-fares'

/**
 * The first screen: what the product prepares you for in one line, the two
 * ways in (an assessment, or a chat with Owl), and the owl made of light on
 * the right. The field runs behind the whole screen, so its floor ripples out
 * under the words too; `.l-hero-art` is the empty box the owl stands in.
 */
export function Hero() {
  const stand = useRef<HTMLDivElement>(null)
  return (
    <section aria-labelledby="hero-title" className="l-hero">
      <ParticleField anchor={stand} clearLeft />
      <div className="l-wrap l-hero-grid">
        <div className="l-hero-copy stagger">
          <h1 id="hero-title" className="l-h1">
            Be ready for the <span className="l-mark">AI-assisted</span> interview.
          </h1>
          <p className="l-lede">A real repository, an AI assistant, and a scorecard on how you used it.</p>
          <div className="l-hero-actions">
            <Link
              to={`/problem/${HERO_ROUND}`}
              className="l-cta"
              onClick={() => track('landing_cta', { cta: 'hero_ai_round' })}
            >
              Start an assessment
            </Link>
            <button
              type="button"
              className="l-outline"
              onClick={() => {
                track('landing_cta', { cta: 'hero_owl' })
                openOwl()
              }}
            >
              Talk to Owl
            </button>
          </div>
        </div>
        <div ref={stand} aria-hidden="true" className="l-hero-art" />
      </div>
    </section>
  )
}
