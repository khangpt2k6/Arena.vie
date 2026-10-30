import type { CSSProperties, ReactNode } from 'react'
import { useLandingStats, type SampleFacts } from './stats'
import { Owl } from '../Owl'
import type { OwlMood } from '../Owl'
import { Check } from './icons'
import { reveal } from './motion'
import { SplitWords } from './SplitWords'

// A real problem for the first step's example row, so its numbers are true.
// The fallback is the same problem's facts, shown for the moment before the
// registry arrives.
const EXAMPLE_SLUG = 'lru-cache'
const EXAMPLE_FALLBACK: SampleFacts = { title: 'LRU Cache', difficulty: 'Medium', budgetMinutes: 35 }

/** A passing case. Inside a revealed step they pop in one by one, each tick drawing itself. */
function PassLine({ label, value }: { label: string; value: string }) {
  return (
    <span className="l-pass flex items-center gap-2">
      <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-easy/15 text-grade-pass">
        <Check className="l-tick h-2.5 w-2.5" />
      </span>
      <span className="flex-1 truncate">{label}</span>
      <span className="font-semibold text-grade-pass">{value}</span>
    </span>
  )
}

const steps = (EXAMPLE: SampleFacts): { mood: OwlMood; title: string; body: string; artifact: ReactNode }[] => [
  {
    mood: 'flex',
    title: 'Pick your round',
    body: 'Choose the track that matches your loop, or filter the list by company. Every problem has a time budget and a clock you can start.',
    artifact: (
      <span className="flex items-center gap-2.5">
        <span className="min-w-0 flex-1 truncate font-sans text-[13px] font-semibold text-ink">{EXAMPLE.title}</span>
        <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink-soft ring-1 ring-inset ring-line">
          {EXAMPLE.difficulty}
        </span>
        <span className="text-[11.5px] text-muted">{EXAMPLE.budgetMinutes} min</span>
      </span>
    ),
  },
  {
    mood: 'coffee',
    title: 'Write it and run it',
    body: 'Python or JavaScript in a full editor. Run the sample cases as often as you like; anything you print goes to its own panel and never breaks the judge.',
    artifact: (
      <span className="grid gap-1">
        <span className="text-muted">Run samples</span>
        <PassLine label="Example 1" value="passed" />
        <PassLine label="Example 2" value="passed" />
      </span>
    ),
  },
  {
    mood: 'celebrate',
    title: 'Submit for the verdict',
    body: 'Hidden and performance tests decide it. Design problems also get an analysis of your classes, PR reviews are scored against the planted issues, system design against a rubric.',
    artifact: (
      <span className="grid gap-1">
        <span className="text-muted">Submit</span>
        <PassLine label="Hidden tests" value="pass" />
        <PassLine label="Performance tests" value="pass" />
      </span>
    ),
  },
]

/*
 * Where each step sits in the bento on wide screens: the first two side by
 * side, the verdict across the full width under them, owl, words and result
 * in one row (padded on the right, where its numeral stands).
 */
const PLACE = ['lg:col-span-7', 'lg:col-span-5', 'lg:col-span-12 lg:grid lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,320px)] lg:items-center lg:gap-10 lg:pr-44']

/** Three moves from cold open to verdict, as a bento of glass cards. */
export function HowItWorks() {
  const stats = useLandingStats()
  const STEPS = steps(stats?.samples[EXAMPLE_SLUG] ?? EXAMPLE_FALLBACK)
  return (
    <section id="how" aria-labelledby="how-title" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
        <div ref={reveal} data-reveal className="max-w-[640px]">
          <p className="l-eyebrow l-kicker">How it works</p>
          <h2 id="how-title" className="l-display mt-3 text-[38px] text-ink sm:text-[52px]">
            <SplitWords text="Three moves to a verdict." />
          </h2>
        </div>

        <ol className="l-steps mt-12 grid gap-4 sm:gap-5 lg:grid-cols-12">
          {STEPS.map((step, index) => {
            const wide = index === STEPS.length - 1
            return (
              <li
                key={step.title}
                ref={reveal}
                data-reveal
                style={{ '--i': index + 1 } as CSSProperties}
                className={`l-card l-lift overflow-hidden p-6 sm:p-8 ${PLACE[index]}`}
              >
                <span aria-hidden="true" className="l-numeral">
                  0{index + 1}
                </span>
                <div className="relative z-[1] flex items-end gap-3">
                  <Owl mood={step.mood} size={wide ? 104 : 92} motion="idle" />
                </div>
                <div className={wide ? 'relative mt-5 lg:mt-0' : 'relative mt-5'}>
                  <h3 className="font-display text-[24px] font-bold tracking-[-0.025em] text-ink">{step.title}</h3>
                  <p className="mt-2 max-w-[520px] text-[15.5px] leading-[1.65] text-ink-soft">{step.body}</p>
                </div>
                <div className={`l-snippet relative ${wide ? 'mt-5 lg:mt-0' : 'mt-6'}`} aria-hidden="true">
                  {step.artifact}
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
