import { useId, useMemo, useState } from 'react'
import { highlightCodeBlocks } from '../lib/highlight'
import type { Problem } from '../problems/types'
import { CategoryBadge, DifficultyBadge } from './badges'
import { LevelNode, LockIcon } from './DescriptionPanel'
import { PanelTabs, panelId, tabId } from './PanelTabs'
import type { PanelTab } from './PanelTabs'
import { SpoilerGate } from './SpoilerGate'
import { Sparkle } from './brand/Sparkle'
import { DescriptionIcon, RoadmapIcon, SolutionIcon } from './icons'
import { Owl } from './Owl'

type Tab = 'step' | 'steps' | 'editorial'

const TABS: PanelTab<Tab>[] = [
  { key: 'step', label: 'Step', icon: DescriptionIcon },
  { key: 'steps', label: 'Steps', icon: RoadmapIcon },
  { key: 'editorial', label: 'Solution', icon: SolutionIcon },
]

/** One segment per step: brand filled once cleared, a brand edge on the open one. */
function Track({ total, active, cleared }: { total: number; active: number; cleared: number }) {
  return (
    <div className="flex items-center gap-1" aria-label={`Step ${active} of ${total}`}>
      {Array.from({ length: total }, (_unused, index) => {
        const level = index + 1
        const state =
          level <= cleared
            ? 'bg-brand'
            : level === active
              ? 'bg-brand-soft ring-1 ring-inset ring-brand'
              : 'bg-line'
        // The colour change is the only thing marking progress up here, and an
        // instant swap reads as a repaint rather than as a step being taken.
        return (
          <span
            key={level}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${state} ${
              level === active ? 'min-w-6' : 'min-w-2.5'
            }`}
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
  const ids = useId()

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
      <PanelTabs tabs={TABS} value={tab} onChange={setTab} label="Tutorial" idBase={ids} />

      <div
        key={tab}
        id={panelId(ids, tab)}
        role="tabpanel"
        aria-labelledby={tabId(ids, tab)}
        className="animate-fade-up min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-8"
      >
        <header className="mb-4">
          <h1 className="text-[19px] font-extrabold leading-7 tracking-[-0.02em] text-ink">{problem.title}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <DifficultyBadge value={problem.difficulty} />
            <CategoryBadge value={problem.category} />
          </div>
        </header>

        {/*
          A step that has just been cleared holds the column until the solver
          moves on. This is the hand-off: it names what they passed, says what
          the next step is about, and puts the move itself under their finger.
          Without it the panel swaps to the next step's prose in the same render
          that cleared this one, and nothing anywhere says they got it right.
        */}
        {tab === 'step' && clearedStep ? (
          <div className="animate-pop-in space-y-4">
            <Track total={total} active={activeLevel} cleared={levelsCleared} />

            <div className="relative overflow-hidden rounded-2xl bg-easy/[0.07] py-4 pl-4 pr-24 ring-1 ring-inset ring-easy/25">
              <Sparkle size={16} className="absolute top-3 right-24 text-brand" />
              <Sparkle size={10} delay={0.9} className="absolute top-9 right-[7.5rem] text-owl-eye" />
              <Owl mood="thumbsup" size={80} motion="hop" eager className="absolute -bottom-1 right-2" />
              <div className="flex items-center gap-3">
                <LevelNode n={clearedStep.level} state="done" />
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-easy">
                    Step {clearedStep.level} cleared
                  </div>
                  <h2 className="text-[15px] font-bold text-ink">{clearedStep.title}</h2>
                </div>
              </div>
            </div>

            {step && clearedStep.level < total ? (
              <div className="rounded-2xl px-4 py-3 ring-1 ring-inset ring-line">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                  Next: step {step.level}
                </p>
                <p className="mt-1 text-[14px] font-bold text-ink">{step.title}</p>
                <p className="mt-1 text-[12px] leading-5 text-muted">{step.description}</p>
              </div>
            ) : null}

            {clearedStep.level < total ? (
              <button type="button" onClick={onNextStep} className="btn-brand press px-4">
                Start step {clearedStep.level + 1}
                <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
                  <path d="M3 8h9M8.5 4.5 12 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            ) : (
              <button type="button" onClick={onNextStep} className="btn-outline press px-4">
                Back to last step
              </button>
            )}
          </div>
        ) : tab === 'step' && step ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
                  Step {activeLevel} of {total}
                </span>
              </div>
              <Track total={total} active={activeLevel} cleared={levelsCleared} />
            </div>

            <h2 className="text-[16px] font-bold leading-6 text-ink">{step.title}</h2>
            <div className="prose-problem" dangerouslySetInnerHTML={{ __html: why }} />
            <div
              className="prose-problem rounded-2xl bg-brand-soft/40 px-4 py-1 ring-1 ring-inset ring-brand-ring/60"
              dangerouslySetInnerHTML={{ __html: statement }}
            />

            {revealShown ? (
              <div className="animate-fade-up rounded-2xl px-4 pt-3 pb-1 ring-1 ring-inset ring-line">
                <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Answer</span>
                <div className="prose-problem" dangerouslySetInnerHTML={{ __html: reveal }} />
              </div>
            ) : onReveal ? (
              <button type="button" onClick={onReveal} className="btn-outline press animate-fade-up">
                Show answer
              </button>
            ) : null}

            {done ? (
              <p className="flex items-center gap-2 text-[13px] font-semibold text-ink-soft">
                <Owl mood="graduate" size={36} motion="pop" className="-my-1" />
                All steps cleared.
                {revealed.length === 0
                  ? ''
                  : ` ${total - revealed.length} solved, ${revealed.length} shown.`}
              </p>
            ) : null}
          </div>
        ) : null}

        {tab === 'steps' ? (
          <div className="space-y-5">
            <div className="prose-problem" dangerouslySetInnerHTML={{ __html: intro }} />
            <ol className="stagger">
              {problem.levels.map((level, index) => {
                const locked = level.level > activeLevel
                const clearedHere = level.level <= levelsCleared
                const shown = revealed.includes(level.level)
                const last = index === problem.levels.length - 1
                return (
                  <li key={level.level} className="relative flex gap-3 pb-3 last:pb-0">
                    {!last && (
                      <span
                        aria-hidden="true"
                        className={`absolute top-7 bottom-0 left-[11px] w-[2px] rounded-full ${
                          clearedHere ? 'bg-brand' : 'bg-line'
                        }`}
                      />
                    )}
                    <LevelNode
                      n={level.level}
                      state={clearedHere ? 'done' : locked ? 'locked' : 'current'}
                      size="sm"
                    />
                    <div className={`min-w-0 flex-1 pb-1 ${locked ? 'opacity-60' : ''}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[13px] font-bold text-ink">
                          {level.level}. {level.title}
                        </span>
                        <span className="shrink-0 text-[11px] font-semibold text-muted">
                          {locked ? <LockIcon className="h-3 w-3" /> : clearedHere ? (shown ? 'shown' : 'solved') : 'open'}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[12px] leading-5 text-muted">{level.description}</p>
                    </div>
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
            <SpoilerGate onOpen={() => setEditorialShown(true)} />
          )
        ) : null}
      </div>
    </div>
  )
}
