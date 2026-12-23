import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { HeroScene } from './HeroScene'
import { openOwl } from './owlBus'

/** The assessment the hero's main button opens. */
const HERO_ROUND = 'ai-ride-fares'

/**
 * The first screen: what the product prepares you for in one line, the two
 * ways in (an assessment, or a chat with Owl), and a 3D scene on the right.
 * The scene (HeroScene) draws on a transparent ground and fills the box given
 * here, so the hero owns its size and paints nothing behind it.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="overflow-x-clip">
      <div className="l-wrap l-hero-grid grid items-center gap-6 pb-14 pt-10 sm:pb-20 sm:pt-14 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:gap-10 lg:pb-24 lg:pt-16">
        <div className="stagger">
          <p className="l-eyebrow l-kicker">AI-assisted interview preparation</p>
          <h1 id="hero-title" className="l-h1 mt-4">
            Be ready for the <span className="whitespace-nowrap">AI-assisted</span> interview.
          </h1>
          <p className="l-lede mt-6">A real repository, an AI assistant, and a scorecard on how you used it.</p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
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

        <div className="l-hero-scene">
          <HeroScene />
        </div>
      </div>
    </section>
  )
}
