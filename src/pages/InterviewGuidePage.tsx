import { useState } from 'react'
import { Link } from 'react-router-dom'
import { problems } from '../problems'
import { useProgress } from '../hooks/useProgress'
import { GuideBot } from '../components/GuideBot'
import { DIMENSIONS, SHARE_TOTAL, SLOT_MINUTES } from '../lib/interviewGuide'
import type { Dimension, DimensionId } from '../lib/interviewGuide'

/**
 * What the hour is marked on, drawn once at the top and then argued a row at a
 * time.
 *
 * The strip is the page. Five weights are the sort of thing a reader nods at in
 * prose and forgets by the next paragraph, so they are one measured bar before
 * they are words, and the words underneath only say what earns a slice and what
 * loses it.
 *
 * The caption under the strip is not decoration. A percentage next to the word
 * interview invites exactly one wrong reading, so the page states the right one
 * where the numbers are rather than in a footnote at the bottom.
 *
 * The second pair of bars is minutes against marks. They disagree on purpose:
 * the cheapest rows in time are not the cheapest rows in score, and watching
 * the two fail to line up is the whole argument for slowing down at the start.
 */

/**
 * The paragraph that keeps the percentages honest. Named because the bot has to
 * know which element it is never allowed to sit on.
 */
const HONESTY = 'scoring-honesty'

function Mark({ good }: { good: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`mt-0.5 h-3.5 w-3.5 flex-none ${good ? 'text-easy' : 'text-hard'}`}
      fill="none"
      aria-hidden
    >
      {good ? (
        <path
          d="M3.5 8.5l3 3 6-7"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : (
        <path
          d="M4.5 4.5l7 7M11.5 4.5l-7 7"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

/** One measured bar. The caller says what the number means; this only draws it. */
function Bar({ tint, percent, label }: { tint: string; percent: number; label: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-surface-alt">
        <span
          className={`animate-bar-grow block h-full rounded-full ${tint}`}
          style={{ width: `${percent}%` }}
        />
      </span>
      <span className="w-14 flex-none text-right text-[11px] tabular-nums text-muted">{label}</span>
    </span>
  )
}

function DimensionCard({
  item,
  onEnter,
  onLeave,
}: {
  item: Dimension
  onEnter: () => void
  onLeave: () => void
}) {
  return (
    <article
      id={item.id}
      className={`card scroll-mt-20 border-l-2 p-5 ${item.edge}`}
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
    >
      <header className="flex items-start gap-4">
        <div className="w-16 flex-none text-right">
          <div className="text-3xl font-semibold leading-none tabular-nums text-ink">
            {item.share}
            <span className="text-base font-medium text-muted">%</span>
          </div>
          <div className="mt-1 text-[10px] font-medium uppercase tracking-wider text-muted">
            of the score
          </div>
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-semibold tracking-tight text-ink">{item.title}</h2>
          <p className="mt-1 max-w-[62ch] text-[13px] leading-6 text-ink-soft">{item.claim}</p>
        </div>
      </header>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Earns the slice
          </h3>
          <ul className="mt-2 space-y-1.5">
            {item.strong.map((line) => (
              <li key={line} className="flex gap-2 text-[13px] leading-5 text-ink-soft">
                <Mark good />
                <span className="min-w-0">{line}</span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted">Loses it</h3>
          <ul className="mt-2 space-y-1.5">
            {item.weak.map((line) => (
              <li key={line} className="flex gap-2 text-[13px] leading-5 text-ink-soft">
                <Mark good={false} />
                <span className="min-w-0">{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <p className="mt-4 border-t border-line pt-3 text-[11px] leading-5 text-muted">
        Every solution page works this under{' '}
        <span className="font-medium text-ink-soft">{item.section}</span>. It gets {item.minutes} of
        the {SLOT_MINUTES} minutes.
      </p>
    </article>
  )
}

export function InterviewGuidePage() {
  const progress = useProgress()

  // Which row the reader is on. It dims the strip, and it is the same value the
  // bot talks about, so the two can never disagree about what is being read.
  const [lit, setLit] = useState<DimensionId | null>(null)

  const solved = problems.filter((problem) => progress[problem.slug]?.status === 'solved').length

  return (
    <div className="mx-auto max-w-[960px] px-4 py-8">
      <div className="animate-fade-up">
        <h1 className="text-2xl font-semibold tracking-tight text-ink">How the hour is scored</h1>
        <p className="mt-1 max-w-[68ch] text-sm leading-6 text-ink-soft">
          An object design interview is marked on five things, and they are not weighted evenly.
          Almost all the preparation goes into the one in the middle. Here is where the weight
          actually sits, and what a debrief tends to say about each row.
        </p>
      </div>

      <section className="card animate-fade-up mt-5 p-5" aria-labelledby="weights-heading">
        <div className="flex items-baseline justify-between gap-3">
          <h2
            id="weights-heading"
            className="text-[11px] font-semibold uppercase tracking-wider text-muted"
          >
            Share of the score
          </h2>
          <span className="text-[11px] tabular-nums text-muted">{SHARE_TOTAL}% in total</span>
        </div>

        <div className="mt-2.5 flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          {DIMENSIONS.map((item) => (
            <span
              key={item.id}
              className={`animate-bar-grow block transition-opacity duration-200 ${item.tint} ${
                lit && lit !== item.id ? 'opacity-25' : 'opacity-100'
              }`}
              style={{ width: `${item.share}%` }}
            />
          ))}
        </div>

        <ol className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
          {DIMENSIONS.map((item) => (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onMouseEnter={() => setLit(item.id)}
                onMouseLeave={() => setLit(null)}
                onFocus={() => setLit(item.id)}
                onBlur={() => setLit(null)}
                className="press flex items-center gap-1.5 rounded-md px-1 py-0.5 text-[12px] text-ink-soft hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <span className={`h-2 w-2 flex-none rounded-full ${item.tint}`} aria-hidden />
                {item.title}
                <span className="tabular-nums text-muted">{item.share}%</span>
              </a>
            </li>
          ))}
        </ol>

        <p
          id={HONESTY}
          className="mt-4 rounded-lg bg-surface-alt px-3 py-2.5 text-[12px] leading-5 text-muted"
        >
          These are shares of the score, not odds. They say where a panel puts its attention when
          the debrief gets written, and nothing at all about whether an offer follows. That turns
          on the level you are hired at, the rest of the loop, and who else sat that week. No two
          companies run the same rubric either, so the ordering here is firmer than the exact
          figures. Read them as where to spend a week of preparation.
        </p>
      </section>

      <div className="stagger mt-5 flex flex-col gap-4">
        {DIMENSIONS.map((item) => (
          <DimensionCard
            key={item.id}
            item={item}
            onEnter={() => setLit(item.id)}
            onLeave={() => setLit(null)}
          />
        ))}
      </div>

      <section className="card animate-fade-up mt-8 p-5" aria-labelledby="clock-heading">
        <h2 id="clock-heading" className="text-base font-semibold tracking-tight text-ink">
          The two bars do not line up
        </h2>
        <p className="mt-1 max-w-[68ch] text-[13px] leading-6 text-ink-soft">
          Minutes are not marks. Clarifying takes five of the {SLOT_MINUTES} and carries 15 percent.
          Writing the code takes twenty-two and carries 20. The minutes that are worth the most sit
          at the two ends of the hour, and those are the two people skip.
        </p>

        <div className="mt-4 hidden grid-cols-[11rem_1fr_1fr] gap-x-5 sm:grid">
          <span />
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Minutes of {SLOT_MINUTES}
          </span>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">
            Share of the score
          </span>
        </div>

        <ul className="mt-2 space-y-3">
          {DIMENSIONS.map((item) => (
            <li
              key={item.id}
              className="grid items-center gap-x-5 gap-y-1.5 sm:grid-cols-[11rem_1fr_1fr]"
              onMouseEnter={() => setLit(item.id)}
              onMouseLeave={() => setLit(null)}
            >
              <span className="truncate text-[13px] text-ink">{item.title}</span>
              <Bar
                tint={item.tint}
                percent={(item.minutes / SLOT_MINUTES) * 100}
                label={`${item.minutes} min`}
              />
              <Bar tint={item.tint} percent={item.share} label={`${item.share}%`} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card animate-fade-up mt-5 p-5" aria-labelledby="practise-heading">
        <h2 id="practise-heading" className="text-base font-semibold tracking-tight text-ink">
          Where to practise it
        </h2>
        {solved === 0 ? (
          <p className="mt-1 max-w-[68ch] text-[13px] leading-6 text-ink-soft">
            Nothing solved here yet. The first groups on the roadmap are all entity ownership, which
            is the 30 percent row above and the one that moves a score furthest. Start there, and
            read the Clarify section on a solution page before you open the editor.
          </p>
        ) : (
          <p className="mt-1 max-w-[68ch] text-[13px] leading-6 text-ink-soft">
            You have solved {solved} of {problems.length} problems. Typing covers the middle row and
            little else, so the two worth doing deliberately are the ends: write the clarifying
            questions down before you touch the editor, and read the follow-ups at the bottom of a
            solution page even on a problem you already passed.
          </p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <Link to="/roadmap" className="btn-outline press text-xs">
            Open the roadmap
          </Link>
          <Link to="/interview" className="btn-outline press text-xs">
            Run a mock interview
          </Link>
        </div>
      </section>

      <GuideBot active={lit} clearOf={HONESTY} />
    </div>
  )
}
