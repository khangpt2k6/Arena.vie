import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { groupedProblems, problems } from '../../problems'

/*
 * Promo cards. The gradients and the art inside them are fixed colours on
 * purpose: they are pictures, and a picture looks the same in both themes.
 */

const CARD =
  'group relative block h-[130px] w-[260px] shrink-0 snap-start overflow-hidden rounded-xl text-left text-white outline-none transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_-12px_rgb(0_0_0/0.55)] focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:h-[150px] sm:w-[300px]'

function Face({ title, sub, art }: { title: ReactNode; sub: string; art: ReactNode }) {
  return (
    <>
      <svg
        viewBox="0 0 300 150"
        preserveAspectRatio="xMaxYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        {art}
      </svg>
      <span className="relative flex h-full max-w-[150px] flex-col justify-between p-5">
        <span className="text-[20px] font-bold leading-[1.15] tracking-tight [text-shadow:0_1px_2px_rgb(0_0_0/0.25)]">
          {title}
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-white/75">{sub}</span>
      </span>
      {/* Keeps the dark card's edge off a dark page. */}
      <span className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/10" />
    </>
  )
}

const interviewArt = (
  <>
    <defs>
      <linearGradient id="bn-interview" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#101214" />
        <stop offset="0.6" stopColor="#1b1e23" />
        <stop offset="1" stopColor="#3d2a08" />
      </linearGradient>
    </defs>
    <rect width="300" height="150" fill="url(#bn-interview)" />
    <path d="M0 138 58 126l52 9 58-18 66 11 66-14" fill="none" stroke="#ffa116" strokeWidth="3" strokeLinejoin="round" opacity="0.9" />
    <g transform="rotate(-4 215 72)">
      <rect x="152" y="24" width="128" height="92" rx="9" fill="#1f2328" stroke="rgb(255 255 255 / 0.14)" />
      <circle cx="166" cy="37" r="3" fill="#ef4743" />
      <circle cx="176" cy="37" r="3" fill="#f0a500" />
      <circle cx="186" cy="37" r="3" fill="#14b8a6" />
      <rect x="164" y="52" width="40" height="5" rx="2.5" fill="#ffa116" opacity="0.85" />
      <rect x="208" y="52" width="46" height="5" rx="2.5" fill="rgb(255 255 255 / 0.22)" />
      <rect x="174" y="64" width="58" height="5" rx="2.5" fill="rgb(255 255 255 / 0.22)" />
      <rect x="174" y="76" width="34" height="5" rx="2.5" fill="#60a5fa" opacity="0.8" />
      <rect x="212" y="76" width="30" height="5" rx="2.5" fill="rgb(255 255 255 / 0.22)" />
      <rect x="164" y="88" width="24" height="5" rx="2.5" fill="rgb(255 255 255 / 0.22)" />
      <rect x="164" y="100" width="70" height="5" rx="2.5" fill="rgb(255 255 255 / 0.22)" />
      <path d="M233 61v12" stroke="#ffa116" strokeWidth="2" strokeLinecap="round" />
      <rect x="233" y="54" width="20" height="8" rx="2" fill="#ffa116" />
      <path d="M190 85v12" stroke="#2dd4bf" strokeWidth="2" strokeLinecap="round" />
      <rect x="190" y="78" width="16" height="8" rx="2" fill="#2dd4bf" />
    </g>
  </>
)

const roadmapArt = (
  <>
    <defs>
      <linearGradient id="bn-roadmap" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#0a1633" />
        <stop offset="0.55" stopColor="#10286a" />
        <stop offset="1" stopColor="#1d4ed8" />
      </linearGradient>
      <radialGradient id="bn-roadmap-glow" cx="0.78" cy="0.45" r="0.5">
        <stop offset="0" stopColor="#60a5fa" stopOpacity="0.35" />
        <stop offset="1" stopColor="#60a5fa" stopOpacity="0" />
      </radialGradient>
    </defs>
    <rect width="300" height="150" fill="url(#bn-roadmap)" />
    <rect width="300" height="150" fill="url(#bn-roadmap-glow)" />
    <g stroke="rgb(191 219 254 / 0.35)" strokeWidth="1.5" fill="none">
      <path d="M180 38 226 30M180 38l20 44M226 30l40 22M200 82l66-30M200 82l-2 42M200 82l52 36M266 52l-14 66" />
    </g>
    <path d="M180 38l20 44 52 36" fill="none" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" />
    <g fill="#0a1633" stroke="#93c5fd" strokeWidth="2">
      <circle cx="226" cy="30" r="6" />
      <circle cx="266" cy="52" r="7" />
      <circle cx="198" cy="124" r="5" />
    </g>
    <g fill="#60a5fa" stroke="#dbeafe" strokeWidth="2">
      <circle cx="180" cy="38" r="7" />
      <circle cx="200" cy="82" r="8" />
    </g>
    <circle cx="252" cy="118" r="9" fill="#ffa116" stroke="#fff7e6" strokeWidth="2" />
  </>
)

const simsArt = (
  <>
    <defs>
      <linearGradient id="bn-sims" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#053d30" />
        <stop offset="0.55" stopColor="#047857" />
        <stop offset="1" stopColor="#10b981" />
      </linearGradient>
    </defs>
    <rect width="300" height="150" fill="url(#bn-sims)" />
    <circle cx="262" cy="20" r="54" fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="18" />
    <g>
      <rect x="170" y="104" width="24" height="24" rx="4" fill="rgb(255 255 255 / 0.25)" />
      <rect x="199" y="86" width="24" height="42" rx="4" fill="rgb(255 255 255 / 0.4)" />
      <rect x="228" y="68" width="24" height="60" rx="4" fill="rgb(255 255 255 / 0.6)" />
      <rect x="257" y="50" width="24" height="78" rx="4" fill="rgb(255 255 255 / 0.9)" />
    </g>
    <path d="M166 128h120" stroke="rgb(255 255 255 / 0.5)" strokeWidth="1.5" />
    <circle cx="269" cy="30" r="11" fill="#34d399" stroke="#ecfdf5" strokeWidth="2" />
    <path d="m264 30 3.4 3.4 6.4-6.8" fill="none" stroke="#053d30" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
  </>
)

const scoringArt = (
  <>
    <defs>
      <linearGradient id="bn-scoring" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#2a0e5e" />
        <stop offset="0.55" stopColor="#6d28d9" />
        <stop offset="1" stopColor="#b366f5" />
      </linearGradient>
    </defs>
    <rect width="300" height="150" fill="url(#bn-scoring)" />
    <circle cx="228" cy="70" r="40" fill="none" stroke="rgb(255 255 255 / 0.18)" strokeWidth="11" />
    <circle
      cx="228"
      cy="70"
      r="40"
      fill="none"
      stroke="#fde68a"
      strokeWidth="11"
      strokeLinecap="round"
      strokeDasharray="188 252"
      transform="rotate(-90 228 70)"
    />
    <path d="m214 71 9 9 18-19" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="186" y="124" width="84" height="5" rx="2.5" fill="rgb(255 255 255 / 0.3)" />
    <rect x="186" y="124" width="58" height="5" rx="2.5" fill="#fde68a" />
  </>
)

const simCount = problems.filter((problem) => problem.category === 'icf').length

export function BannerRow({ onSims }: { onSims: () => void }) {
  const strip = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ left: false, right: false })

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
        className="scroll-strip -mx-1 -mb-4 -mt-1 flex snap-x scroll-px-1 gap-4 overflow-x-auto px-1 pb-4 pt-1"
      >
        <Link to="/interview" className={CARD}>
          <Face title={<>Interview<br />rooms</>} sub="Live 1:1" art={interviewArt} />
        </Link>
        <Link to="/roadmap" className={CARD}>
          <Face title="Roadmap" sub={`${groupedProblems.length} groups`} art={roadmapArt} />
        </Link>
        <button type="button" onClick={onSims} className={CARD}>
          <Face title={<>Multi-level<br />sims</>} sub={`${simCount} problems`} art={simsArt} />
        </button>
        <Link to="/guide" className={CARD}>
          <Face title={<>Scoring<br />guide</>} sub="Rubric" art={scoringArt} />
        </Link>
      </div>

      {edges.left && (
        <button
          type="button"
          onClick={() => nudge(-1)}
          aria-label="Scroll back"
          className="press animate-fade-up absolute left-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink shadow-md ring-1 ring-line hover:bg-surface"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
            <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
      {edges.right && (
        <button
          type="button"
          onClick={() => nudge(1)}
          aria-label="Scroll on"
          className="press animate-fade-up absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-surface/90 text-ink shadow-md ring-1 ring-line hover:bg-surface"
        >
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
            <path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      )}
    </div>
  )
}
