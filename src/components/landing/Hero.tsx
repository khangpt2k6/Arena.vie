import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { HeroScene } from './HeroScene'
import { Spark } from './icons'
import { Morph } from './Morph'
import { openOwl } from './owlBus'

/** The assessment the hero's main button opens. */
const HERO_ROUND = 'ai-ride-fares'

/**
 * The first screen: what the product prepares you for in one line, the two
 * ways in (an assessment, or a chat with Owl), and the 3D piece on the right.
 *
 * HeroScene draws on a transparent ground and fills the box given here. A
 * pale morphing plate sits behind it as its stage, two small morphs (one
 * coral, one blue) orbit it, and two stickers name what the round gives you.
 * All of that is decoration; the words on the left carry the meaning.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="l-hero">
      <div className="l-wrap l-hero-grid">
        <div className="l-hero-copy stagger">
          <p className="l-eyebrow l-kicker">
            <Spark className="l-eyebrow-spark" />
            AI-assisted interview preparation
          </p>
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

        <div className="l-hero-art" aria-hidden="true">
          <div className="l-hero-plate">
            <Morph shapes={['squircle', 'blob', 'flower', 'circle']} hole={0} color="var(--l-morph-soft)" period={4.6} spin={-4} delay={0.4} />
          </div>
          <div className="l-hero-scene">
            <HeroScene />
          </div>
          <div className="l-hero-orbit-a">
            <Morph shapes={['star4', 'clover', 'squircle']} hole={0.4} color="var(--l-hot)" period={3.2} spin={14} delay={1.3} />
          </div>
          <div className="l-hero-orbit-b">
            <Morph shapes={['triangle', 'circle', 'pill']} hole={0.34} color="var(--l-brand)" period={3.8} spin={-10} delay={2.1} />
          </div>
          <span className="l-sticker l-sticker-pop l-hero-sticker-a">Agent mode</span>
          <span className="l-sticker l-hero-sticker-b">Scorecard</span>
        </div>
      </div>
    </section>
  )
}
