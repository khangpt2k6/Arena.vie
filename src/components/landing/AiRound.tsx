import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { AgentDemo } from './AgentDemo'
import { ArrowRight, Check, Spark } from './icons'
import { Morph } from './Morph'
import { reveal } from './motion'
import { useLandingStats, type SampleFacts } from './stats'

/*
 * The AI-assisted rounds on the site, with their facts as a fallback for the
 * moment before the registry loads. The registry's facts win once it is in,
 * so a retitled problem never shows a stale name for long.
 */
const AI_ROUNDS: { slug: string; company?: string; fallback: SampleFacts }[] = [
  { slug: 'ai-ride-fares', fallback: { title: 'AI Round: Ride Fares', difficulty: 'Medium', budgetMinutes: 50 } },
  { slug: 'ai-rippling-expense-policy', company: 'Rippling style', fallback: { title: 'AI Round: Expense Policy', difficulty: 'Medium', budgetMinutes: 50 } },
  { slug: 'ai-microsoft-blob-service', company: 'Microsoft style', fallback: { title: 'AI Round: Blob Storage Service', difficulty: 'Medium', budgetMinutes: 45 } },
  { slug: 'ai-servicenow-case-portal', company: 'ServiceNow style', fallback: { title: 'AI Round: Support Case Portal', difficulty: 'Medium', budgetMinutes: 45 } },
  { slug: 'ai-warehouse-reservations', fallback: { title: 'AI Round: Warehouse Reservations', difficulty: 'Hard', budgetMinutes: 60 } },
]

/** The grader's five dimensions, in its order. */
const DIMENSIONS: [string, number][] = [
  ['Correctness', 4],
  ['Code quality', 3],
  ['Problem solving', 3],
  ['Verification', 4],
  ['AI use', 3],
]

function Pips({ score }: { score: number }) {
  return (
    <span className="l-agent-pips" aria-hidden="true">
      {[1, 2, 3, 4].map((pip) => (
        <i key={pip} data-on={pip <= score} />
      ))}
    </span>
  )
}

/*
 * Two scraps of the product that float over the demo: the repository as the
 * candidate first sees it, and the scorecard the assessment ends on.
 * Decorative; the demo's own description covers them for a screen reader.
 */
const REPO_SNIPPET = (
  <span className="grid gap-0.5">
    <span className="text-muted">rides/</span>
    <span className="pl-3">pricing.py</span>
    <span className="pl-3">money.py</span>
    <span className="text-muted">tests/</span>
    <span className="mt-1.5 text-ink">
      $ pytest -q <span className="text-grade-fail">3 failed</span>
    </span>
  </span>
)

const SCORECARD_SNIPPET = (
  <span className="grid gap-1">
    {DIMENSIONS.map(([label, score]) => (
      <span key={label} className="flex items-center gap-2">
        <span className="flex-1 truncate">{label}</span>
        <Pips score={score} />
      </span>
    ))}
    <span className="mt-1 flex items-center gap-2 font-semibold text-grade-pass">
      <Check className="h-3 w-3" />
      Verdict: Hire
    </span>
  </span>
)

const STEPS: { title: string; body: string }[] = [
  {
    title: 'Open an unfamiliar repository',
    body: 'A README, a file tree and pytest running in your browser.',
  },
  {
    title: 'Chat or agent mode',
    body: 'Every file the agent writes is a diff you accept or reject.',
  },
  {
    title: 'Review your scorecard',
    body: 'Five dimensions scored 1 to 4, anchored on hidden tests.',
  },
]

/**
 * How the AI-assisted round works: the three moves a candidate makes beside
 * the product playing one back (AgentDemo), and the rounds to try it on.
 * Every claim is something CodebasePage, AgentPanel and ScorecardPanel do.
 *
 * The demo sits in an ink frame with a hard shadow, a lime morph turning
 * behind its corner and two product scraps stuck over it like stickers.
 */
export function AiRound() {
  const stats = useLandingStats()
  return (
    <section id="ai-round" aria-labelledby="ai-round-title" className="l-section l-section-after-tape">
      <div className="l-wrap">
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <div ref={reveal} data-reveal>
            <p className="l-eyebrow l-kicker">
              <Spark className="l-eyebrow-spark" />
              Assessment
            </p>
            <h2 id="ai-round-title" className="l-h2">
              Practice the <span className="whitespace-nowrap">AI-assisted</span> coding assessment
            </h2>
            <p className="l-lede">
              Interviewers assess how you direct the assistant, what you accept, and whether you verify the result.
            </p>

            <ol className="l-steplist">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <span aria-hidden="true" className="l-stepnum">
                    0{index + 1}
                  </span>
                  <span>
                    <span className="l-step-title">{step.title}</span>
                    <span className="l-step-body">{step.body}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div ref={reveal} data-reveal className="l-showcase [--i:1]">
            <div aria-hidden="true" className="l-showcase-morph">
              <Morph shapes={['star4', 'squircle', 'flower', 'blob']} hole={0.42} period={3.4} spin={9} delay={0.8} />
            </div>
            <div className="l-tilt">
              <AgentDemo />
            </div>
            <div aria-hidden="true" className="l-float l-float-a l-snippet">
              {REPO_SNIPPET}
            </div>
            <div aria-hidden="true" className="l-float l-float-b l-snippet">
              {SCORECARD_SNIPPET}
            </div>
          </div>
        </div>

        <div ref={reveal} data-reveal className="mt-16 sm:mt-20">
          <h3 className="l-h3">Choose an assessment</h3>
          {/* One swipeable row on a phone, so five cards do not become a long
              column; a grid from 640px. The padding leaves room for the hard
              shadows. */}
          <ul className="scroll-strip -mx-5 mt-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-3 pt-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3 xl:grid-cols-5">
            {AI_ROUNDS.map((round, index) => {
              const facts = stats?.samples[round.slug] ?? round.fallback
              return (
                <li
                  key={round.slug}
                  ref={reveal}
                  data-reveal
                  style={{ '--i': index } as CSSProperties}
                  className="w-[72%] shrink-0 snap-start sm:w-auto"
                >
                  <Link
                    to={`/problem/${round.slug}`}
                    onClick={() => track('landing_cta', { cta: 'ai_round_card', slug: round.slug })}
                    className="l-card l-round-card"
                  >
                    <span className="l-round-card-title">{facts.title.replace(/^AI Round:\s*/, '')}</span>
                    <span className="l-round-card-sub">{round.company ?? 'Original'}</span>
                    <span className="l-round-card-foot">
                      <span className="l-tag">{facts.difficulty}</span>
                      <span className="text-muted">{facts.budgetMinutes} min</span>
                      <span className="l-round-card-go">
                        <ArrowRight />
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </section>
  )
}
