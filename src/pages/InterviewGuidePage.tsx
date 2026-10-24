import { useId, useState } from 'react'
import { Link } from 'react-router-dom'
import { problems } from '../problems'
import { useProgress } from '../hooks/useProgress'
import { GuideBot } from '../components/GuideBot'
import { PageHeader } from '../components/ui/PageHeader'
import { Sparkle } from '../components/brand/Sparkle'
import { DIMENSIONS, SHARE_TOTAL, SLOT_MINUTES } from '../lib/interviewGuide'
import type { Dimension, DimensionId } from '../lib/interviewGuide'

/**
 * What the hour is marked on, drawn once at the top and then argued a row at a
 * time.
 *
 * The ring is the page. Five weights are the sort of thing a reader nods at in
 * prose and forgets by the next paragraph, so they are one measured shape
 * before they are words, and the words underneath only say what earns a slice
 * and what loses it.
 *
 * The caption under the ring is not decoration. A percentage next to the word
 * interview invites exactly one wrong reading, so the page states the right one
 * where the numbers are rather than in a footnote at the bottom.
 *
 * The flow chart is minutes against marks. They disagree on purpose: the
 * cheapest rows in time are not the cheapest rows in score, and watching the
 * bands fan out is the whole argument for slowing down at the start.
 */

/**
 * The paragraph that keeps the percentages honest. Named because the bot has to
 * know which element it is never allowed to sit on.
 */
const HONESTY = 'scoring-honesty'

/**
 * The owl's colours, one per row: sky, royal and navy from its feathers,
 * amber from its eye, and slate. Neighbours on the ring never share a family,
 * so the rows a reader has to tell apart stay apart.
 */
const HUE: Record<DimensionId, { fill: string; bg: string }> = {
  clarify: { fill: 'var(--color-aurora-1)', bg: 'bg-aurora-1' },
  entities: { fill: 'var(--color-aurora-3)', bg: 'bg-aurora-3' },
  code: { fill: 'var(--color-aurora-4)', bg: 'bg-aurora-4' },
  complexity: { fill: 'var(--color-owl-eye)', bg: 'bg-owl-eye' },
  followups: { fill: 'var(--color-accent-4)', bg: 'bg-accent-4' },
}

const TOP_SHARE = Math.max(...DIMENSIONS.map((item) => item.share))

/** Running start of each row along a total, in percent. */
function spans(values: number[], total: number): [number, number][] {
  let at = 0
  return values.map((value) => {
    const from = at
    at += (value / total) * 100
    return [from, at]
  })
}

const SHARE_SPANS = spans(DIMENSIONS.map((item) => item.share), SHARE_TOTAL)
const MINUTE_SPANS = spans(DIMENSIONS.map((item) => item.minutes), SLOT_MINUTES)

function Mark({ good }: { good: boolean }) {
  return (
    <span
      className={`mt-0.5 grid h-4 w-4 flex-none place-items-center rounded-full ${
        good ? 'bg-easy/15 text-easy' : 'bg-hard/12 text-hard'
      }`}
      aria-hidden
    >
      <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none">
        {good ? (
          <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        )}
      </svg>
    </span>
  )
}

/** A ring cut into the five shares. It sweeps in once, and the lit row lifts out of it. */
function ShareRing({ lit, onLight }: { lit: DimensionId | null; onLight: (id: DimensionId | null) => void }) {
  const id = `share${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const R = 78
  const point = (percent: number) => {
    const turn = (percent / 100) * Math.PI * 2
    return `${100 + R * Math.cos(turn)} ${100 + R * Math.sin(turn)}`
  }
  const active = DIMENSIONS.find((item) => item.id === lit)

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[250px]">
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90 overflow-visible" aria-hidden>
        <defs>
          <mask id={`${id}-sweep`} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
            <circle
              cx="100"
              cy="100"
              r={R}
              fill="none"
              stroke="#fff"
              strokeWidth="48"
              pathLength={100}
              strokeDasharray="100"
              strokeDashoffset="0"
              className="animate-ring-draw"
            />
          </mask>
        </defs>
        <circle cx="100" cy="100" r={R} fill="none" strokeWidth="26" className="stroke-surface-alt" />
        <g mask={`url(#${id}-sweep)`}>
          {DIMENSIONS.map((item, index) => {
            const [from, to] = SHARE_SPANS[index]
            const on = lit === item.id
            return (
              <path
                key={item.id}
                d={`M ${point(from + 0.7)} A ${R} ${R} 0 ${to - from > 50 ? 1 : 0} 1 ${point(to - 0.7)}`}
                fill="none"
                stroke={HUE[item.id].fill}
                strokeWidth={on ? 34 : 26}
                className="cursor-pointer transition-[opacity,stroke-width] duration-200"
                style={{ opacity: lit && !on ? 0.22 : 1 }}
                onMouseEnter={() => onLight(item.id)}
                onMouseLeave={() => onLight(null)}
              />
            )
          })}
        </g>
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div key={lit ?? 'all'} className="animate-fade-up">
          <div className="text-[46px] font-extrabold leading-none tracking-[-0.04em] tabular-nums text-ink">
            {active ? active.share : SHARE_TOTAL}
            <span className="text-[22px] font-bold text-muted">%</span>
          </div>
          <div className="mx-auto mt-2 max-w-[120px] text-[12px] font-semibold leading-4 text-muted">
            {active ? active.title : 'in total'}
          </div>
        </div>
      </div>
      <Sparkle size={16} className="absolute -right-1 top-3 text-brand" />
      <Sparkle size={10} delay={1.3} duration={3.2} className="absolute bottom-6 left-0 text-ink-soft" />
    </div>
  )
}

function DimensionCard({
  item,
  lit,
  onEnter,
  onLeave,
}: {
  item: Dimension
  lit: boolean
  onEnter: () => void
  onLeave: () => void
}) {
  return (
    <article
      id={item.id}
      className={`card scroll-mt-24 p-5 transition-[border-color,box-shadow] duration-200 sm:p-7 ${
        lit ? 'border-line-strong shadow-pop' : ''
      }`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <div className="grid gap-5 md:grid-cols-[150px_1fr] md:gap-8">
        <header>
          <div className="flex items-baseline gap-0.5">
            <span className="text-[52px] font-extrabold leading-[0.9] tracking-[-0.04em] tabular-nums text-ink">
              {item.share}
            </span>
            <span className="text-xl font-bold text-muted">%</span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-alt">
            <span
              className={`animate-bar-grow block h-full rounded-full ${HUE[item.id].bg}`}
              style={{ width: `${(item.share / TOP_SHARE) * 100}%` }}
            />
          </div>
          <div className="mt-2 text-[12px] font-semibold tabular-nums text-muted">
            {item.minutes} of {SLOT_MINUTES} min
          </div>
        </header>

        <div className="min-w-0">
          <h2 className="text-[18px] font-bold tracking-[-0.01em] text-ink">{item.title}</h2>

          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <div>
              <h3 className="text-[12px] font-bold text-easy">Strong</h3>
              <ul className="mt-2 space-y-2">
                {item.strong.map((line) => (
                  <li key={line} className="flex gap-2.5 text-[13.5px] leading-5 text-ink-soft">
                    <Mark good />
                    <span className="min-w-0">{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="text-[12px] font-bold text-hard">Weak</h3>
              <ul className="mt-2 space-y-2">
                {item.weak.map((line) => (
                  <li key={line} className="flex gap-2.5 text-[13.5px] leading-5 text-ink-soft">
                    <Mark good={false} />
                    <span className="min-w-0">{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-line pt-3.5 text-[12px] text-muted">
            Solution tab
            <span className="rounded-full bg-surface-alt px-2.5 py-0.5 font-semibold text-ink-soft">{item.section}</span>
          </p>
        </div>
      </div>
    </article>
  )
}

export function InterviewGuidePage() {
  const progress = useProgress()

  // Which row the reader is on. It dims the ring and the flow, and it is the
  // same value the bot talks about, so the two can never disagree about what
  // is being read.
  const [lit, setLit] = useState<DimensionId | null>(null)

  const solved = problems.filter((problem) => progress[problem.slug]?.status === 'solved').length
  const solvedShare = problems.length ? solved / problems.length : 0
  const dim = (id: DimensionId) => (lit && lit !== id ? 'opacity-25' : 'opacity-100')

  return (
    <div className="mx-auto max-w-[1040px] px-4 pb-24">
      <PageHeader owl="reading" title="How the hour is scored" />

      <section className="card animate-fade-up overflow-hidden p-5 sm:p-8" aria-labelledby="weights-heading">
        <h2 id="weights-heading" className="text-[12px] font-bold text-muted">
          Share of the score
        </h2>

        <div className="mt-4 grid items-center gap-8 md:grid-cols-[260px_1fr] md:gap-12">
          <ShareRing lit={lit} onLight={setLit} />

          <ol className="stagger -mx-2 flex flex-col">
            {DIMENSIONS.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  onMouseEnter={() => setLit(item.id)}
                  onMouseLeave={() => setLit(null)}
                  onFocus={() => setLit(item.id)}
                  onBlur={() => setLit(null)}
                  className={`press grid grid-cols-[64px_1fr] items-center gap-3 rounded-xl px-2 py-2 transition-[background-color,opacity] duration-200 hover:bg-surface-alt focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand sm:grid-cols-[76px_1fr] ${dim(item.id)}`}
                >
                  <span className="text-[30px] font-extrabold leading-none tracking-[-0.03em] tabular-nums text-ink sm:text-[34px]">
                    {item.share}
                    <span className="text-[15px] font-bold text-muted">%</span>
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-[14px] font-semibold text-ink">
                      <span className={`h-2 w-2 flex-none rounded-full ${HUE[item.id].bg}`} aria-hidden />
                      <span className="truncate">{item.title}</span>
                    </span>
                    <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-surface-alt">
                      <span
                        className={`animate-bar-grow block h-full rounded-full ${HUE[item.id].bg}`}
                        style={{ width: `${(item.share / TOP_SHARE) * 100}%` }}
                      />
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ol>
        </div>

        <p id={HONESTY} className="mt-6 border-t border-line pt-4 text-[12px] leading-5 text-muted">
          Shares of the score, not odds of an offer. Rubrics vary, so trust the order more than the exact
          numbers.
        </p>
      </section>

      <div className="stagger mt-6 flex flex-col gap-4">
        {DIMENSIONS.map((item) => (
          <DimensionCard
            key={item.id}
            item={item}
            lit={lit === item.id}
            onEnter={() => setLit(item.id)}
            onLeave={() => setLit(null)}
          />
        ))}
      </div>

      <section className="card animate-fade-up mt-6 p-5 sm:p-8" aria-labelledby="clock-heading">
        <h2 id="clock-heading" className="text-[18px] font-bold tracking-[-0.01em] text-ink">
          Minutes vs score
        </h2>

        <div className="mt-6" aria-hidden="true">
          <div className="flex items-baseline justify-between text-[12px] font-bold text-muted">
            <span>Minutes</span>
            <span className="tabular-nums">{SLOT_MINUTES} min</span>
          </div>

          <div className="relative mt-2 h-5">
            {DIMENSIONS.map((item, index) => {
              const [from, to] = MINUTE_SPANS[index]
              return (
                <span
                  key={item.id}
                  className={`absolute top-0 -translate-x-1/2 text-[12px] font-bold tabular-nums text-ink-soft transition-opacity duration-200 ${dim(item.id)}`}
                  style={{ left: `${(from + to) / 2}%` }}
                >
                  {item.minutes}
                </span>
              )
            })}
          </div>
          <div className="relative h-3">
            {DIMENSIONS.map((item, index) => {
              const [from, to] = MINUTE_SPANS[index]
              return (
                <span
                  key={item.id}
                  className={`absolute inset-y-0 rounded-full transition-opacity duration-200 ${HUE[item.id].bg} ${dim(item.id)}`}
                  style={{ left: `calc(${from}% + 1.5px)`, width: `calc(${to - from}% - 3px)` }}
                  onMouseEnter={() => setLit(item.id)}
                  onMouseLeave={() => setLit(null)}
                />
              )
            })}
          </div>

          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="block h-20 w-full sm:h-28">
            {DIMENSIONS.map((item, index) => {
              const [t0, t1] = MINUTE_SPANS[index]
              const [b0, b1] = SHARE_SPANS[index]
              const on = lit === item.id
              return (
                <path
                  key={item.id}
                  d={`M ${t0 + 0.3} 0 C ${t0 + 0.3} 55 ${b0 + 0.3} 45 ${b0 + 0.3} 100 L ${b1 - 0.3} 100 C ${b1 - 0.3} 45 ${t1 - 0.3} 55 ${t1 - 0.3} 0 Z`}
                  fill={HUE[item.id].fill}
                  className="cursor-pointer transition-[fill-opacity] duration-200"
                  style={{ fillOpacity: on ? 0.5 : lit ? 0.06 : 0.2 }}
                  onMouseEnter={() => setLit(item.id)}
                  onMouseLeave={() => setLit(null)}
                />
              )
            })}
          </svg>

          <div className="relative h-3">
            {DIMENSIONS.map((item, index) => {
              const [from, to] = SHARE_SPANS[index]
              return (
                <span
                  key={item.id}
                  className={`absolute inset-y-0 rounded-full transition-opacity duration-200 ${HUE[item.id].bg} ${dim(item.id)}`}
                  style={{ left: `calc(${from}% + 1.5px)`, width: `calc(${to - from}% - 3px)` }}
                  onMouseEnter={() => setLit(item.id)}
                  onMouseLeave={() => setLit(null)}
                />
              )
            })}
          </div>
          <div className="relative mt-1.5 h-5">
            {DIMENSIONS.map((item, index) => {
              const [from, to] = SHARE_SPANS[index]
              return (
                <span
                  key={item.id}
                  className={`absolute top-0 -translate-x-1/2 text-[12px] font-bold tabular-nums text-ink-soft transition-opacity duration-200 ${dim(item.id)}`}
                  style={{ left: `${(from + to) / 2}%` }}
                >
                  {item.share}%
                </span>
              )
            })}
          </div>

          <div className="mt-1 flex items-baseline justify-between text-[12px] font-bold text-muted">
            <span>Score</span>
            <span className="tabular-nums">{SHARE_TOTAL}%</span>
          </div>
        </div>

        <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2 border-t border-line pt-4">
          {DIMENSIONS.map((item) => (
            <li
              key={item.id}
              className={`flex items-center gap-1.5 text-[12px] font-semibold text-ink-soft transition-opacity duration-200 ${dim(item.id)}`}
              onMouseEnter={() => setLit(item.id)}
              onMouseLeave={() => setLit(null)}
            >
              <span className={`h-2 w-2 rounded-full ${HUE[item.id].bg}`} aria-hidden />
              {item.title}
              <span className="sr-only">
                : {item.minutes} of {SLOT_MINUTES} minutes, {item.share}% of the score
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section
        className="card animate-fade-up mt-6 flex flex-wrap items-center gap-x-5 gap-y-4 p-5 sm:p-6"
        aria-labelledby="practise-heading"
      >
        <span className="relative grid h-14 w-14 shrink-0 place-items-center">
          <svg viewBox="0 0 48 48" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
            <defs>
              <linearGradient id="guide-solved" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="var(--color-aurora-1)" />
                <stop offset="1" stopColor="var(--color-aurora-3)" />
              </linearGradient>
            </defs>
            <circle cx="24" cy="24" r="20" fill="none" strokeWidth="4" className="stroke-surface-alt" />
            {solved > 0 && (
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                strokeDashoffset={100 - solvedShare * 100}
                stroke="url(#guide-solved)"
                className="animate-ring-draw"
              />
            )}
          </svg>
          <span className="relative text-[13px] font-extrabold tabular-nums text-ink">{solved}</span>
        </span>
        <div className="min-w-0">
          <h2 id="practise-heading" className="text-[18px] font-bold tracking-[-0.01em] text-ink">
            Practise
          </h2>
          <p className="text-[13px] font-semibold tabular-nums text-muted">
            {solved} of {problems.length} solved
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:ml-auto">
          <Link to="/roadmap" className="btn-outline press">
            Roadmap
          </Link>
          <Link to="/interview" className="btn-brand press">
            Mock interview
          </Link>
        </div>
      </section>

      <GuideBot active={lit} clearOf={HONESTY} />
    </div>
  )
}
