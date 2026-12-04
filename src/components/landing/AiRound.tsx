import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { Owl } from '../Owl'
import type { OwlMood } from '../Owl'
import { ArrowRight, Check } from './icons'
import { reveal } from './motion'
import { SplitWords } from './SplitWords'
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

const STEPS: { mood: OwlMood; title: string; body: string; artifact: ReactNode }[] = [
  {
    mood: 'reading',
    title: 'Open a repo you have never seen',
    body: 'A README spec, a file tree, a terminal that runs pytest in your browser, and stages that build on each other: fix a bug at its source, finish half written code, then ship a feature.',
    artifact: (
      <span className="grid gap-0.5">
        <span className="text-muted">rides/</span>
        <span className="pl-3">pricing.py</span>
        <span className="pl-3">money.py</span>
        <span className="text-muted">tests/</span>
        <span className="mt-1.5 text-ink">
          $ pytest -q <span className="text-grade-fail">3 failed</span>
        </span>
      </span>
    ),
  },
  {
    mood: 'laptop',
    title: 'Pair in chat or agent mode',
    body: 'Chat answers about the files you choose to share. The agent works the repo through tools, and every file it writes waits as a diff for you to accept or reject.',
    artifact: (
      <span className="grid gap-1.5">
        <span className="flex flex-wrap gap-1.5">
          {['list_files', 'read_file', 'write_file', 'run_command'].map((tool) => (
            <span key={tool} className="l-tool-chip">
              {tool}
            </span>
          ))}
        </span>
        <span className="flex items-center gap-2">
          <span className="l-agent-accept">Accept</span>
          <span className="l-tool-chip">Reject</span>
          <span className="truncate text-muted">rides/money.py, 1 line</span>
        </span>
      </span>
    ),
  },
  {
    mood: 'checklist',
    title: 'Get the debrief',
    body: 'Hidden tests anchor the score. A grader model reads your diff, every prompt you sent and what the agent did, then scores five dimensions from 1 to 4 with a hire verdict and what to fix next time.',
    artifact: (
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
    ),
  },
]

/**
 * How the AI-assisted round works, in the three moves a candidate makes, and
 * the rounds to try it on. Every claim is something CodebasePage,
 * AgentPanel and ScorecardPanel do.
 */
export function AiRound() {
  const stats = useLandingStats()
  return (
    <section id="ai-round" aria-labelledby="ai-round-title" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div ref={reveal} data-reveal className="max-w-[720px]">
          <p className="l-eyebrow l-kicker">The AI round</p>
          <h2 id="ai-round-title" className="l-display mt-3 text-[38px] text-ink sm:text-[52px]">
            <SplitWords text="The assistant types. You steer." />
          </h2>
          <p className="mt-5 text-[17px] leading-[1.65] text-ink-soft">
            Interviewers in these rounds are not checking whether the model can code. They watch what you point it at,
            what you accept, and whether you verified before you said done. That is what you practice here.
          </p>
        </div>

        <ol className="mt-12 grid gap-4 sm:gap-5 lg:grid-cols-3">
          {STEPS.map((step, index) => (
            <li
              key={step.title}
              ref={reveal}
              data-reveal
              style={{ '--i': index + 1 } as CSSProperties}
              className="l-card l-lift flex flex-col overflow-hidden p-6 sm:p-7"
            >
              <span aria-hidden="true" className="l-numeral">
                0{index + 1}
              </span>
              <Owl mood={step.mood} size={84} motion="idle" />
              <h3 className="mt-5 font-display text-[22px] font-bold tracking-[-0.025em] text-ink">{step.title}</h3>
              <p className="mt-2 text-[15px] leading-[1.65] text-ink-soft">{step.body}</p>
              <div className="mt-auto pt-6">
                <div className="l-snippet" aria-hidden="true">
                  {step.artifact}
                </div>
              </div>
            </li>
          ))}
        </ol>

        <div ref={reveal} data-reveal className="mt-14">
          <h3 className="font-display text-[22px] font-bold tracking-[-0.02em] text-ink">Pick a repo to start</h3>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {AI_ROUNDS.map((round, index) => {
              const facts = stats?.samples[round.slug] ?? round.fallback
              return (
                <li key={round.slug} ref={reveal} data-reveal style={{ '--i': index } as CSSProperties}>
                  <Link
                    to={`/problem/${round.slug}`}
                    onClick={() => track('landing_cta', { cta: 'ai_round_card', slug: round.slug })}
                    className="l-card l-lift l-round-card group flex h-full flex-col p-5"
                  >
                    <span className="text-[15.5px] font-bold leading-snug text-ink">{facts.title.replace(/^AI Round:\s*/, '')}</span>
                    <span className="mt-1 text-[12.5px] text-muted">{round.company ?? 'Original repo'}</span>
                    <span className="mt-auto flex items-center gap-2 pt-4 text-[12px]">
                      <span className="rounded-full bg-surface px-2 py-0.5 font-semibold text-ink-soft ring-1 ring-inset ring-line">
                        {facts.difficulty}
                      </span>
                      <span className="text-muted">{facts.budgetMinutes} min</span>
                      <span className="ml-auto text-[var(--l-accent)] transition-transform group-hover:translate-x-0.5">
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
