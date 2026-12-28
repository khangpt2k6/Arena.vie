import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { AgentDemo } from './AgentDemo'
import { ArrowRight } from './icons'
import { reveal } from './motion'
import { useLandingStats, type SampleFacts } from './stats'

/*
 * The AI-assisted rounds on the site, with their facts as a fallback for the
 * moment before the registry loads. The registry's facts win once it is in,
 * so a retitled problem never shows a stale name for long.
 */
const AI_ROUNDS: { slug: string; company?: string; fallback: SampleFacts }[] = [
  { slug: 'ai-ride-fares', fallback: { title: 'AI Round: Ride Fares', difficulty: 'Medium', budgetMinutes: 50 } },
  { slug: 'ai-rippling-expense-policy', company: 'Rippling style', fallback: { title: 'AI Round: Expense Policy', difficulty: 'Hard', budgetMinutes: 50 } },
  { slug: 'ai-microsoft-blob-service', company: 'Microsoft style', fallback: { title: 'AI Round: Blob Storage Service', difficulty: 'Hard', budgetMinutes: 45 } },
  { slug: 'ai-servicenow-case-portal', company: 'ServiceNow style', fallback: { title: 'AI Round: Support Case Portal', difficulty: 'Hard', budgetMinutes: 45 } },
  { slug: 'ai-warehouse-reservations', fallback: { title: 'AI Round: Warehouse Reservations', difficulty: 'Advanced', budgetMinutes: 60 } },
]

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
 * The demo is the one picture here: nothing is stacked on it or behind it.
 */
export function AiRound() {
  const stats = useLandingStats()
  return (
    <section id="ai-round" aria-labelledby="ai-round-title" className="l-section">
      <div className="l-wrap">
        <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <div ref={reveal} data-reveal>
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
            <div className="l-tilt">
              <AgentDemo />
            </div>
          </div>
        </div>

        <div ref={reveal} data-reveal className="l-glow mt-16 sm:mt-20">
          <h3 className="l-h3">Choose an assessment</h3>
          {/* One swipeable row on a phone, so five cards do not become a long
              column; a grid from 640px. */}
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
