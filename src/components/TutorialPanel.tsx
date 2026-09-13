import { useMemo, useState } from 'react'
import type { ComponentType } from 'react'
import { highlightCodeBlocks } from '../lib/highlight'
import type { Problem } from '../problems/types'
import { CategoryBadge, DifficultyBadge } from './badges'
import { DescriptionIcon, RoadmapIcon, SolutionIcon } from './icons'

type Tab = 'step' | 'steps' | 'editorial'

const TAB_LABEL: Record<Tab, string> = {
  step: 'Step',
  steps: 'Steps',
  editorial: 'Solution',
}

const TAB_ICON: Record<Tab, ComponentType<{ className?: string }>> = {
  step: DescriptionIcon,
  steps: RoadmapIcon,
  editorial: SolutionIcon,
}

/** Mirrors DescriptionPanel's LockIcon. Not exported there, so copied rather than shared. */
function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
      <path d="M6 8V6a4 4 0 1 1 8 0v2h.5A1.5 1.5 0 0 1 16 9.5v6a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 15.5v-6A1.5 1.5 0 0 1 5.5 8H6Zm2 0h4V6a2 2 0 1 0-4 0v2Z" />
    </svg>
  )
}

function Dots({ total, active, cleared }: { total: number; active: number; cleared: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`Step ${active} of ${total}`}>
      {Array.from({ length: total }, (_unused, index) => {
        const level = index + 1
        const state = level <= cleared ? 'bg-easy' : level === active ? 'bg-brand' : 'bg-line'
        // The colour change is the only thing marking progress up here, and an
        // instant swap reads as a repaint rather than as a step being taken.
        return (
          <span
            key={level}
            className={`h-1.5 w-1.5 rounded-full transition-colors duration-500 ${state}`}
          />
        )
      })}
    </div>
  )
}

/**
 * The first column of a tutorial.
 *
 * No hints tab. The steps are the hints, and a separate ladder would be two
 * teaching systems arguing with each other. `scripts/check_tutorial.py` requires
 * `hints: []` on a tutorial for the same reason.
 */
export function TutorialPanel({
  problem,
  levelsCleared,
  activeLevel,
  revealed,
  onReveal,
  revealShown,
  justCleared,
  onNextStep,
}: {
  problem: Problem
  levelsCleared: number
  activeLevel: number
  revealed: number[]
  /** Null until the hatch is armed by three runs that did not clear the step. */
  onReveal: (() => void) | null
  /**
   * True once this step's answer has been handed over: pressed this session, or
   * recorded against the step in progress on an earlier visit. It reads
   * progress and not just session state on purpose, because the counter behind
   * `onReveal` is session state, and a refresh that took the prose away would
   * take the button with it.
   */
  revealShown: boolean
  /**
   * The step a run has just cleared, or null.
   *
   * Non-null means the panel holds that step's win instead of swapping straight
   * to the next one. Clearing a step moves `activeLevel` on the same render, so
   * without this the only sign of passing is that the prose being read is
   * replaced by different prose.
   */
  justCleared: number | null
  /** Move on from the held step. */
  onNextStep: () => void
}) {
  const [tab, setTab] = useState<Tab>('step')
  const [editorialShown, setEditorialShown] = useState(false)

  const step = problem.levels.find((level) => level.level === activeLevel)
  const total = problem.levels.length
  const done = levelsCleared >= total
  const clearedStep =
    justCleared === null ? undefined : problem.levels.find((level) => level.level === justCleared)

  // Authored HTML is static per problem, so colour it once rather than per render.
  const editorial = useMemo(() => highlightCodeBlocks(problem.editorial), [problem])
  const intro = useMemo(() => highlightCodeBlocks(problem.description), [problem])
  const why = useMemo(() => highlightCodeBlocks(step?.why ?? ''), [step])
  const statement = useMemo(() => highlightCodeBlocks(step?.statement ?? ''), [step])
  const reveal = useMemo(() => highlightCodeBlocks(step?.reveal ?? ''), [step])

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="shrink-0 border-b border-line px-4 py-3">
        <h1 className="text-base font-semibold text-ink">{problem.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <DifficultyBadge value={problem.difficulty} />
          <CategoryBadge value={problem.category} />
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1 border-b border-line px-3">
        {(Object.keys(TAB_LABEL) as Tab[]).map((key) => {
          const Icon = TAB_ICON[key]
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`tab press flex items-center gap-1.5 ${tab === key ? 'tab-active' : ''}`}
            >
              <Icon />
              {TAB_LABEL[key]}
            </button>
          )
        })}
      </div>

      <div key={tab} className="animate-fade-up min-h-0 flex-1 overflow-y-auto px-4 py-4">
        {/*
          A step that has just been cleared holds the column until the solver
          moves on. This is the hand-off: it names what they passed, says what
          the next step is about, and puts the move itself under their finger.
          Without it the panel swaps to the next step's prose in the same render
          that cleared this one, and nothing anywhere says they got it right.
        */}
        {tab === 'step' && clearedStep ? (
          <div className="animate-pop-in space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-easy">Step {clearedStep.level} cleared</span>
              <Dots total={total} active={activeLevel} cleared={levelsCleared} />
            </div>

            <h2 className="text-sm font-semibold text-ink">{clearedStep.title}</h2>

            {step && clearedStep.level < total ? (
              <div className="rounded-lg border border-line bg-surface-alt p-3">
                <p className="text-xs font-medium text-muted">
                  Next, step {step.level} of {total}
                </p>
                <p className="mt-1 text-sm font-medium text-ink">{step.title}</p>
                <p className="mt-1 text-xs text-muted">{step.description}</p>
              </div>
            ) : null}

            {clearedStep.level < total ? (
              <button type="button" onClick={onNextStep} className="btn-brand press px-4 py-2 text-sm">
                Start step {clearedStep.level + 1}
              </button>
            ) : (
              <button type="button" onClick={onNextStep} className="btn-outline press px-4 py-2 text-sm">
                Back to the last step
              </button>
            )}
          </div>
        ) : tab === 'step' && step ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted">
                Step {activeLevel} of {total}
              </span>
              <Dots total={total} active={activeLevel} cleared={levelsCleared} />
            </div>

            <h2 className="text-sm font-semibold text-ink">{step.title}</h2>
            <div className="prose-problem" dangerouslySetInnerHTML={{ __html: why }} />
            <div
              className="prose-problem rounded-lg border border-line bg-surface-alt p-3"
              dangerouslySetInnerHTML={{ __html: statement }}
            />

            {revealShown ? (
              <div className="space-y-2 rounded-lg border border-line p-3">
                <span className="text-xs font-medium text-muted">The answer to this step</span>
                <div className="prose-problem" dangerouslySetInnerHTML={{ __html: reveal }} />
              </div>
            ) : onReveal ? (
              <button type="button" onClick={onReveal} className="btn-outline press">
                Show me this step
              </button>
            ) : null}

            {done ? (
              <p className="text-sm text-ink-soft">
                Every step cleared.{' '}
                {revealed.length === 0
                  ? 'You solved all of them.'
                  : `${total - revealed.length} solved, ${revealed.length} shown.`}
              </p>
            ) : null}
          </div>
        ) : null}

        {tab === 'steps' ? (
          <div className="space-y-4">
            <div className="prose-problem" dangerouslySetInnerHTML={{ __html: intro }} />
            <ol className="space-y-2">
              {problem.levels.map((level) => {
                const locked = level.level > activeLevel
                const clearedHere = level.level <= levelsCleared
                const shown = revealed.includes(level.level)
                return (
                  <li
                    key={level.level}
                    className={`rounded-lg border border-line px-3 py-2 ${locked ? 'opacity-60' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-ink">
                        {level.level}. {level.title}
                      </span>
                      <span className="shrink-0 text-xs text-muted">
                        {locked ? (
                          <LockIcon />
                        ) : clearedHere ? (
                          shown ? (
                            'shown'
                          ) : (
                            'solved'
                          )
                        ) : (
                          'open'
                        )}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">{level.description}</p>
                  </li>
                )
              })}
            </ol>
          </div>
        ) : null}

        {tab === 'editorial' ? (
          editorialShown ? (
            <div className="prose-problem" dangerouslySetInnerHTML={{ __html: editorial }} />
          ) : (
            <div className="rounded-lg border border-line px-5 py-8 text-center">
              <p className="text-sm text-ink-soft">
                The solution walks through the answer to every step and why it works. It
                covers every step, including ones you have not unlocked.
              </p>
              <p className="mt-1 text-xs text-muted">
                Reading it early gives up most of the value of the tutorial.
              </p>
              <button
                type="button"
                onClick={() => setEditorialShown(true)}
                className="btn-outline press mt-4"
              >
                Show me anyway
              </button>
            </div>
          )
        ) : null}
      </div>
    </div>
  )
}
