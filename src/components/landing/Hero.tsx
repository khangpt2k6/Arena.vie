import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { Owl } from '../Owl'
import { BrowserFrame, shotSources } from './BrowserFrame'
import { ArrowRight } from './icons'
import { magnet, useScrollProgress, useSpotlight } from './motion'
import { SplitWords } from './SplitWords'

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
      {/* Two rings that leave the floor and spread past the stands, like a
          spotlight sweeping the bowl. landing.css owns the loop. */}
      <ellipse className="l-bowl-ring l-bowl-pulse" cx={CX} cy={CY} rx={floor.rx} ry={floor.ry} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      <ellipse
        className="l-bowl-ring l-bowl-pulse l-bowl-pulse-late"
        cx={CX}
        cy={CY}
        rx={floor.rx}
        ry={floor.ry}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
      />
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

// Faint stars over the arena, placed by hand so they never sit behind the
// headline's first words. x and y in percent of the hero, size in px.
const SPARKS = [
  [6, 12, 2, 0], [14, 78, 1.5, 1.2], [22, 34, 1, 2.4], [31, 8, 2, 0.6], [38, 88, 1.5, 3.1],
  [47, 20, 1, 1.8], [55, 6, 2.5, 2.7], [61, 66, 1.5, 0.3], [68, 14, 1, 3.6], [74, 42, 2, 1.1],
  [81, 9, 1.5, 2.2], [87, 74, 1, 0.9], [92, 28, 2, 3.3], [97, 56, 1.5, 1.6],
] as const

function Sparks() {
  return (
    <div aria-hidden="true" className="l-sparks">
      {SPARKS.map(([x, y, size, delay]) => (
        <span
          key={`${x}-${y}`}
          className="l-spark"
          style={{ left: `${x}%`, top: `${y}%`, width: size * 2, height: size * 2, animationDelay: `${delay}s` }}
        />
      ))}
    </div>
  )
}

/**
 * The first screen: what the site is, who it is for, and the way in.
 *
 * It paints no ground of its own: the page's aurora shows through, with two
 * ribbons of light swaying over the top, a light the mouse carries, and a
 * turning halo behind the app capture. The page's header floats over it
 * (hence the negative margin), and the scoreboard after it overlaps its
 * bottom edge, so the hero keeps generous padding at the bottom for that.
 */
export function Hero() {
  const section = useRef<HTMLElement>(null)

  // How far the hero has scrolled away, for the parallax layers in
  // landing.css. Written straight to the element, so scrolling never renders.
  useScrollProgress(section, (progress) => {
    section.current?.style.setProperty('--hero-p', progress.toFixed(4))
  })
  useSpotlight(section)

  return (
    <section ref={section} aria-labelledby="hero-title" className="l-night -mt-16 overflow-hidden pt-16">
      <div className="l-veil" aria-hidden="true">
        <span />
        <span />
      </div>
      <div className="l-cursor" aria-hidden="true" />
      <div className="l-spot" aria-hidden="true" />
      <div className="l-floor" aria-hidden="true" />
      <Sparks />

      <div className="mx-auto grid max-w-[1280px] items-center gap-14 px-4 pb-28 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10 lg:pb-40 lg:pt-20">
        <div className="l-hero-copy stagger relative z-10 max-w-[620px]">
          <p className="l-chip l-eyebrow">
            <span aria-hidden="true" className="l-pulse" />
            <span className="min-w-0">Interview practice for SWE intern and new grad loops</span>
          </p>
          <h1
            id="hero-title"
            className="l-hero-title l-display mt-6 text-[clamp(46px,5.5vw,82px)] leading-[0.95] tracking-[-0.045em] text-night-ink"
          >
            <SplitWords text="Practice the round" />{' '}
            <span className="l-mark">
              <SplitWords text="you'll actually get." start={3} />
            </span>
          </h1>
          <p className="mt-7 max-w-[540px] text-[17px] leading-[1.65] text-night-muted sm:text-[18px]">
            LeetCode covers one round. Real loops also hand you a multi-level simulation, a bug in someone
            else's repo, a pull request to review and a design whiteboard. Arena.vie drills all of them in
            Python or JavaScript, right in your browser.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link
              ref={magnet}
              to="/problems"
              className="l-cta l-cta-lg l-shine"
              onClick={() => track('landing_cta', { cta: 'hero_start' })}
            >
              Start practicing free
              <ArrowRight />
            </Link>
            <a href="#rounds" className="l-ghost l-cta-lg" onClick={() => track('landing_cta', { cta: 'hero_rounds' })}>
              See the rounds
            </a>
          </div>
          <p className="mt-6 font-mono text-[12px] font-medium tracking-[0.02em] text-night-muted">
            No install. No credit card. Your code runs in your browser.
          </p>
        </div>

        <div className="l-stage animate-fade-up [animation-delay:160ms] xl:-mr-6 min-[1440px]:-mr-20">
          <div className="l-halo" aria-hidden="true" />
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
