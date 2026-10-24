import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { groupedProblems } from '../../problems'
import { useVisibleProblems } from '../../lib/scope'
import { sparklePath } from '../brand/Sparkle'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { Owl, type OwlMood } from '../Owl'

/*
 * Promo cards. The gradients and the art inside them are fixed colours on
 * purpose: they are pictures, and a picture looks the same in both themes.
 * All four are cut from the aurora ramp: a night sky, a teal dawn, a blue to
 * violet dusk, and one pale mint card.
 */

const CARD =
  'group relative block h-[130px] w-[260px] shrink-0 snap-start overflow-hidden rounded-2xl text-left shadow-card outline-none transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:shadow-pop focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface-alt sm:h-[150px] sm:w-[300px]'

// Turned about its own middle, or an SVG group swings round the card's corner.
const drift = (seconds: number, delay = 0) =>
  ({
    '--drift-dur': `${seconds}s`,
    '--drift-delay': `${delay}s`,
    transformBox: 'fill-box',
    transformOrigin: 'center',
  }) as CSSProperties

const twinkle = (seconds: number, delay = 0) =>
  ({ '--twinkle-dur': `${seconds}s`, '--twinkle-delay': `${delay}s` }) as CSSProperties

function Face({
  title,
  sub,
  art,
  owl,
  light = false,
}: {
  title: ReactNode
  sub: string
  art: ReactNode
  /** The owl that sits in the card's corner, over the art. Wiggles on hover. */
  owl: OwlMood
  /** Ink text for the pale card. */
  light?: boolean
}) {
  return (
    <>
      <svg
        viewBox="0 0 300 150"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-0 h-full w-full origin-right transition-transform duration-500 ease-out group-hover:scale-[1.035]"
        aria-hidden
      >
        {art}
      </svg>
      <Owl mood={owl} size={88} motion="wiggle" eager className="absolute -bottom-1 right-2" />
      <span
        className={`relative flex h-full max-w-[150px] flex-col justify-between p-5 ${
          light ? 'text-[#121820]' : 'text-white'
        }`}
      >
        <span
          className={`text-[20px] font-extrabold leading-[1.12] tracking-[-0.02em] ${
            light ? '' : '[text-shadow:0_1px_2px_rgb(0_0_0/0.3)]'
          }`}
        >
          {title}
        </span>
        <span
          className={`text-[11px] font-bold uppercase tracking-[0.09em] ${
            light ? 'text-[#121820]/60' : 'text-white/70'
          }`}
        >
          {sub}
        </span>
      </span>
      {/* Keeps the card's edge off a page of the same value. */}
      <span
        className={`pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ${
          light ? 'ring-[#121820]/8' : 'ring-white/10'
        }`}
      />
    </>
  )
}

/** Green to teal to blue, a touch of violet at the end. */
function AuroraStops({ id, x2 = 1, y2 = 0 }: { id: string; x2?: number; y2?: number }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2={x2} y2={y2}>
      <stop offset="0" stopColor="#a8c7ff" />
      <stop offset="0.4" stopColor="#7eabfe" />
      <stop offset="0.75" stopColor="#2d8cf0" />
      <stop offset="1" stopColor="#7c6cf5" />
    </linearGradient>
  )
}

// A few fixed stars for the night card, [x, y, r].
const STARS: [number, number, number][] = [
  [132, 18, 0.9], [164, 10, 0.7], [198, 22, 1.1], [246, 12, 0.8], [290, 40, 0.9],
  [150, 58, 0.6], [276, 128, 0.8], [120, 104, 0.7], [224, 138, 0.6], [108, 30, 0.6],
]

// The ring the first card's window sits in, and the star that rides it.
const ORBIT = 'M142 76 A76 25 0 1 1 294 76 A76 25 0 1 1 142 76'
const ORBIT_FRONT = 'M142 76 A76 25 0 0 0 294 76'

function InterviewArt({ still }: { still: boolean }) {
  return (
    <>
      <defs>
        <linearGradient id="bn-night" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#04080e" />
          <stop offset="0.55" stopColor="#09121c" />
          <stop offset="1" stopColor="#131d2a" />
        </linearGradient>
        <AuroraStops id="bn-aurora" />
        <filter id="bn-veil" x="-20%" y="-60%" width="140%" height="220%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <path id="bn-orbit" d={ORBIT} />
      </defs>
      <rect width="300" height="150" fill="url(#bn-night)" />

      {/* The aurora itself: two soft ribbons over the sky, drifting apart and back. */}
      <g filter="url(#bn-veil)" opacity="0.62">
        <path
          d="M60 44 C120 10 180 70 240 26 S320 30 340 18"
          fill="none"
          stroke="url(#bn-aurora)"
          strokeWidth="20"
          strokeLinecap="round"
          className="animate-drift"
          style={drift(16)}
        />
        <path
          d="M40 118 C110 88 170 126 230 96 S310 104 330 92"
          fill="none"
          stroke="url(#bn-aurora)"
          strokeWidth="12"
          strokeLinecap="round"
          opacity="0.6"
          className="animate-drift"
          style={drift(19, -7)}
        />
      </g>

      <g fill="#f6f9fe">
        {STARS.map(([x, y, r], index) => (
          <circle
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            r={r}
            opacity={0.75}
            className={index % 3 === 0 ? 'animate-twinkle' : undefined}
            style={index % 3 === 0 ? twinkle(2.6 + index * 0.2, -index * 0.4) : undefined}
          />
        ))}
      </g>

      <path d="M0 140 58 128l52 8 58-17 66 10 66-13" fill="none" stroke="url(#bn-aurora)" strokeWidth="3" strokeLinejoin="round" opacity="0.9" />

      <g transform="rotate(-10 218 76)">
        <ellipse cx="218" cy="76" rx="76" ry="25" fill="none" stroke="rgb(237 243 255 / 0.2)" strokeWidth="1.2" />
      </g>

      <g className="animate-drift" style={drift(15)}>
        <g transform="rotate(-4 215 72)">
          <rect x="156" y="28" width="120" height="86" rx="9" fill="#0f161e" stroke="rgb(255 255 255 / 0.14)" />
          <circle cx="170" cy="41" r="3" fill="#ff6b6b" />
          <circle cx="180" cy="41" r="3" fill="#7c6cf5" />
          <circle cx="190" cy="41" r="3" fill="#a8c7ff" />
          <rect x="168" y="55" width="38" height="5" rx="2.5" fill="#a8c7ff" opacity="0.9" />
          <rect x="210" y="55" width="42" height="5" rx="2.5" fill="rgb(255 255 255 / 0.22)" />
          <rect x="178" y="67" width="54" height="5" rx="2.5" fill="rgb(255 255 255 / 0.22)" />
          <rect x="178" y="79" width="32" height="5" rx="2.5" fill="#2d8cf0" opacity="0.85" />
          <rect x="214" y="79" width="28" height="5" rx="2.5" fill="rgb(255 255 255 / 0.22)" />
          <rect x="168" y="91" width="22" height="5" rx="2.5" fill="#7c6cf5" opacity="0.8" />
          <rect x="194" y="91" width="30" height="5" rx="2.5" fill="rgb(255 255 255 / 0.16)" />
          <rect x="168" y="102" width="64" height="5" rx="2.5" fill="rgb(255 255 255 / 0.12)" />
          <path d="M233 64v12" stroke="#a8c7ff" strokeWidth="2" strokeLinecap="round" />
          <rect x="233" y="57" width="20" height="8" rx="2" fill="#a8c7ff" />
        </g>
      </g>

      {/* The near half of the ring crosses in front of the window. */}
      <g transform="rotate(-10 218 76)">
        <path d={ORBIT_FRONT} fill="none" stroke="rgb(237 243 255 / 0.55)" strokeWidth="1.5" strokeLinecap="round" />
        {still ? (
          <path d={sparklePath(6)} transform="translate(160 94)" fill="#a8c7ff" stroke="#f6f9fe" strokeWidth="1" />
        ) : (
          <g>
            <animateMotion dur="10s" repeatCount="indefinite" calcMode="paced">
              <mpath href="#bn-orbit" />
            </animateMotion>
            <path
              d={sparklePath(6)}
              fill="#a8c7ff"
              stroke="#f6f9fe"
              strokeWidth="1"
              paintOrder="stroke"
              className="animate-twinkle"
              style={twinkle(1.8)}
            />
          </g>
        )}
      </g>

      <g transform="translate(284 22)">
        <path d={sparklePath(7)} fill="#d8e6fe" className="animate-twinkle" style={twinkle(3.2)} />
      </g>
    </>
  )
}

const roadmapArt = (
  <>
    <defs>
      <linearGradient id="bn-roadmap" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#06192b" />
        <stop offset="0.55" stopColor="#0b3a5c" />
        <stop offset="1" stopColor="#0e6390" />
      </linearGradient>
      <radialGradient id="bn-roadmap-glow" cx="0.78" cy="0.45" r="0.55">
        <stop offset="0" stopColor="#a8c7ff" stopOpacity="0.34" />
        <stop offset="1" stopColor="#a8c7ff" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="bn-roadmap-route" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#a8c7ff" />
        <stop offset="1" stopColor="#2d8cf0" />
      </linearGradient>
    </defs>
    <rect width="300" height="150" fill="url(#bn-roadmap)" />
    <rect width="300" height="150" fill="url(#bn-roadmap-glow)" />
    <g className="animate-drift" style={drift(17, -4)}>
      <g stroke="rgb(231 240 255 / 0.28)" strokeWidth="1.5" fill="none">
        <path d="M180 38 226 30M180 38l20 44M226 30l40 22M200 82l66-30M200 82l-2 42M200 82l52 36M266 52l-14 66" />
      </g>
      <path d="M180 38l20 44 52 36" fill="none" stroke="url(#bn-roadmap-route)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <g fill="#131d2b" stroke="#d2e2ff" strokeWidth="2">
        <circle cx="226" cy="30" r="6" />
        <circle cx="266" cy="52" r="7" />
        <circle cx="198" cy="124" r="5" />
      </g>
      <g fill="#7eabfe" stroke="#e7f0ff" strokeWidth="2">
        <circle cx="180" cy="38" r="7" />
        <circle cx="200" cy="82" r="8" />
      </g>
      <circle cx="252" cy="118" r="9" fill="#f6f9fe" stroke="#a8c7ff" strokeWidth="3" />
    </g>
    <g transform="translate(272 98)">
      <path d={sparklePath(6)} fill="#d8e6fe" className="animate-twinkle" style={twinkle(2.9, -0.8)} />
    </g>
  </>
)

const simsArt = (
  <>
    <defs>
      <linearGradient id="bn-sims" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#0a1240" />
        <stop offset="0.55" stopColor="#1f45b0" />
        <stop offset="1" stopColor="#6a5ae6" />
      </linearGradient>
      <radialGradient id="bn-sims-glow" cx="0.85" cy="0.15" r="0.6">
        <stop offset="0" stopColor="#7eabfe" stopOpacity="0.35" />
        <stop offset="1" stopColor="#7eabfe" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="300" height="150" fill="url(#bn-sims)" />
    <rect width="300" height="150" fill="url(#bn-sims-glow)" />
    <circle cx="262" cy="20" r="54" fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="18" className="animate-drift" style={drift(19, -6)} />
    <g className="animate-drift" style={drift(14, -2)}>
      <rect x="170" y="104" width="24" height="24" rx="4" fill="rgb(231 241 255 / 0.25)" />
      <rect x="199" y="86" width="24" height="42" rx="4" fill="rgb(231 241 255 / 0.42)" />
      <rect x="228" y="68" width="24" height="60" rx="4" fill="rgb(231 241 255 / 0.62)" />
      <rect x="257" y="50" width="24" height="78" rx="4" fill="rgb(231 241 255 / 0.92)" />
    </g>
    <path d="M166 128h120" stroke="rgb(231 241 255 / 0.5)" strokeWidth="1.5" />
    <circle cx="269" cy="30" r="11" fill="#a8c7ff" stroke="#f6f9fe" strokeWidth="2" />
    <path d="m264 30 3.4 3.4 6.4-6.8" fill="none" stroke="#131e2b" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </>
)

const scoringArt = (
  <>
    <defs>
      <linearGradient id="bn-scoring" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#f5f9fe" />
        <stop offset="0.55" stopColor="#e3effe" />
        <stop offset="1" stopColor="#d6e5f7" />
      </linearGradient>
      <radialGradient id="bn-scoring-glow" cx="0.8" cy="0.4" r="0.5">
        <stop offset="0" stopColor="#7c6cf5" stopOpacity="0.14" />
        <stop offset="1" stopColor="#7c6cf5" stopOpacity="0" />
      </radialGradient>
      <pattern id="bn-scoring-dots" width="11" height="11" patternUnits="userSpaceOnUse">
        <circle cx="5.5" cy="5.5" r="0.9" fill="rgb(18 24 32 / 0.09)" />
      </pattern>
      <AuroraStops id="bn-scoring-ring" x2={0} y2={1} />
    </defs>
    <rect width="300" height="150" fill="url(#bn-scoring)" />
    <rect width="300" height="150" fill="url(#bn-scoring-glow)" />
    <rect width="300" height="150" fill="url(#bn-scoring-dots)" />
    <g className="animate-drift" style={drift(16, -3)}>
      <circle cx="228" cy="68" r="38" fill="#ffffff" fillOpacity="0.6" />
      <circle cx="228" cy="68" r="38" fill="none" stroke="rgb(18 24 32 / 0.1)" strokeWidth="10" />
      <circle
        cx="228"
        cy="68"
        r="38"
        fill="none"
        stroke="url(#bn-scoring-ring)"
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray="179 239"
        transform="rotate(-90 228 68)"
      />
      <path d="m215 69 9 9 18-19" fill="none" stroke="#121820" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    </g>
    <rect x="186" y="124" width="84" height="5" rx="2.5" fill="rgb(18 24 32 / 0.12)" />
    <rect x="186" y="124" width="58" height="5" rx="2.5" fill="#121820" />
    <g transform="translate(276 28)">
      <path d={sparklePath(7)} fill="#121820" className="animate-twinkle" style={twinkle(3.4, -1.5)} />
    </g>
  </>
)

function Nudge({ back, onClick }: { back?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={back ? 'Scroll back' : 'Scroll on'}
      className={`btn-icon press animate-fade-up absolute top-1/2 -translate-y-1/2 text-ink shadow-pop ${
        back ? 'left-2' : 'right-2'
      }`}
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
        <path
          d={back ? 'M10 3.5 5.5 8l4.5 4.5' : 'M6 3.5 10.5 8 6 12.5'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  )
}

export function BannerRow({ onSims }: { onSims: () => void }) {
  const simCount = useVisibleProblems().filter((problem) => problem.category === 'icf').length
  const strip = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })
  const still = useReducedMotion()

  const measure = useCallback(() => {
    const row = strip.current
    if (!row) return
    setEdges({
      left: row.scrollLeft > 2,
      right: row.scrollLeft + row.clientWidth < row.scrollWidth - 2,
    })
  }, [])

  useEffect(() => {
    const row = strip.current
    if (!row) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    return () => observer.disconnect()
  }, [measure])

  const nudge = (direction: 1 | -1) => {
    strip.current?.scrollBy({ left: direction * 316, behavior: 'smooth' })
  }

  return (
    <div className="relative">
      <div
        ref={strip}
        onScroll={measure}
        style={{ scrollbarWidth: 'none' }}
        className="scroll-strip -mx-2 -mb-5 -mt-2 flex snap-x scroll-px-2 gap-4 overflow-x-auto px-2 pb-5 pt-2"
      >
        <Link to="/interview" className={CARD}>
          <Face title={<>Interview<br />rooms</>} sub="Live 1:1" owl="music" art={<InterviewArt still={still} />} />
        </Link>
        <Link to="/roadmap" className={CARD}>
          <Face title="Roadmap" sub={`${groupedProblems.length} groups`} owl="graduate" art={roadmapArt} />
        </Link>
        <button type="button" onClick={onSims} className={CARD}>
          <Face title={<>Multi-level<br />sims</>} sub={`${simCount} problems`} owl="fire" art={simsArt} />
        </button>
        <Link to="/guide" className={CARD}>
          <Face light title={<>Scoring<br />guide</>} sub="Rubric" owl="checklist" art={scoringArt} />
        </Link>
      </div>

      {edges.left && <Nudge back onClick={() => nudge(-1)} />}
      {edges.right && <Nudge onClick={() => nudge(1)} />}
    </div>
  )
}
