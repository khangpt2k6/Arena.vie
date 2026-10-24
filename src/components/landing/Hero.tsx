import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { Owl } from '../Owl'
import { BrowserFrame, shotSources } from './BrowserFrame'
import { ArrowRight } from './icons'
import { useScrollProgress } from './motion'

const HERO_SHOT = shotSources('hero')

/*
 * The bowl from the logo, in perspective: four rims stepping down to a lit
 * floor, with radial lines for the aisles between the stands. Drawn in a
 * 1000 x 300 box and centred under the screenshot, so the frame reads as
 * standing on the arena floor.
 */
const CX = 500
const CY = 170
const RIMS = [
  { rx: 492, ry: 128, opacity: 0.34 },
  { rx: 420, ry: 106, opacity: 0.28 },
  { rx: 348, ry: 86, opacity: 0.22 },
  { rx: 276, ry: 66, opacity: 0.3 },
]
const AISLES = Array.from({ length: 24 }, (_, index) => (index * 15 * Math.PI) / 180)

function ArenaBowl() {
  const outer = RIMS[0]
  const floor = RIMS[RIMS.length - 1]
  return (
    <svg viewBox="0 0 1000 320" className="l-bowl" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="l-floor-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--color-sky)" stopOpacity="0.32" />
          <stop offset="1" stopColor="var(--color-sky)" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={CX} cy={CY} rx={floor.rx} ry={floor.ry} fill="url(#l-floor-glow)" />
      {AISLES.map((angle) => (
        <line
          key={angle}
          className="l-bowl-ring"
          x1={CX + floor.rx * Math.cos(angle)}
          y1={CY + floor.ry * Math.sin(angle)}
          x2={CX + outer.rx * Math.cos(angle)}
          y2={CY + outer.ry * Math.sin(angle)}
          strokeWidth="1"
          opacity="0.12"
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {RIMS.map((rim) => (
        <ellipse
          key={rim.rx}
          className="l-bowl-ring"
          cx={CX}
          cy={CY}
          rx={rim.rx}
          ry={rim.ry}
          strokeWidth="1.25"
          opacity={rim.opacity}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </svg>
  )
}

/**
 * The first screen: what the site is, who it is for, and the way in.
 *
 * Dark in both themes. The page's header floats over it (hence the negative
 * margin), and the scoreboard after it overlaps its bottom edge, so the hero
 * keeps generous padding at the bottom for that.
 */
export function Hero() {
  const section = useRef<HTMLElement>(null)

  // How far the hero has scrolled away, for the parallax layers in
  // landing.css. Written straight to the element, so scrolling never renders.
  useScrollProgress(section, (progress) => {
    section.current?.style.setProperty('--hero-p', progress.toFixed(4))
  })

  return (
    <section ref={section} aria-labelledby="hero-title" className="l-night -mt-16 overflow-hidden pt-16">
      <div className="l-spot" aria-hidden="true" />
      <div className="l-floor" aria-hidden="true" />

      <div className="mx-auto grid max-w-[1200px] items-center gap-14 px-4 pb-28 pt-12 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10 lg:pb-36 lg:pt-20">
        <div className="l-hero-copy stagger relative z-10 max-w-[600px]">
          <p className="l-eyebrow flex items-center gap-2.5 text-night-muted">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
            Interview practice for SWE intern and new grad loops
          </p>
          <h1 id="hero-title" className="l-display mt-5 text-[44px] text-night-ink sm:text-[60px] lg:text-[64px] xl:text-[74px]">
            Practice the round <span className="l-mark">you'll actually get.</span>
          </h1>
          <p className="mt-6 text-[17px] leading-[1.65] text-night-muted sm:text-[18px]">
            LeetCode covers one round. Real loops also hand you a multi-level simulation, a bug in someone
            else's repo, a pull request to review and a design whiteboard. Arena.vie drills all of them in
            Python or JavaScript, right in your browser.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/problems" className="l-cta" onClick={() => track('landing_cta', { cta: 'hero_start' })}>
              Start practicing free
              <ArrowRight />
            </Link>
            <a href="#rounds" className="l-ghost" onClick={() => track('landing_cta', { cta: 'hero_rounds' })}>
              See the rounds
            </a>
          </div>
          <p className="mt-5 text-[13.5px] font-medium text-night-muted">
            No install. No credit card. Your code runs in your browser.
          </p>
        </div>

        <div className="l-stage animate-fade-up [animation-delay:160ms] xl:-mr-8 min-[1440px]:-mr-24">
          <ArenaBowl />
          <BrowserFrame tone="night" title="LRU Cache" className="l-stage-frame">
            <img
              {...HERO_SHOT}
              sizes="(min-width: 1024px) 760px, 100vw"
              width={1440}
              height={900}
              alt="An Arena.vie problem page: the LRU Cache statement, a Python solution in the editor and every sample case passing"
              fetchPriority="high"
              decoding="async"
            />
          </BrowserFrame>
          <div className="l-stage-owl origin-bottom-left max-sm:scale-75">
            <Owl mood="warrior" size={128} motion="idle" eager alt="The Arena.vie owl with a sword and shield" />
          </div>
        </div>
      </div>
    </section>
  )
}
