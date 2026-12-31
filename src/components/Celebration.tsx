import { useMemo } from 'react'
import { spell } from '../lib/replay/story'
import { GuestLine } from './GuestLine'
import { Owl } from './Owl'
import { Modal } from './ui/Modal'

const COLORS = ['#2350ff', '#8fb0ff', '#1a2f8f', '#4f74ff', '#c9d7ff', '#5b7dff']

function Confetti({ pieces = 40 }: { pieces?: number }) {
  const items = useMemo(
    () =>
      Array.from({ length: pieces }, (_, index) => ({
        id: index,
        left: Math.random() * 100,
        drift: `${(Math.random() - 0.5) * 220}px`,
        spin: `${360 + Math.random() * 720}deg`,
        delay: `${Math.random() * 450}ms`,
        duration: `${1300 + Math.random() * 900}ms`,
        color: COLORS[index % COLORS.length],
      })),
    [pieces],
  )

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {items.map((piece) => (
        <span
          key={piece.id}
          className="confetti-piece"
          style={
            {
              left: `${piece.left}%`,
              background: piece.color,
              '--drift': piece.drift,
              '--spin': piece.spin,
              '--delay': piece.delay,
              '--duration': piece.duration,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}

export interface CelebrationDetails {
  title: string
  passed: number
  total: number
  /**
   * What `passed` counts when it is not tests: a quiz has lines, a review has
   * issues. No code ran in such a round, so its `timeMs` is how long it took.
   */
  counted?: string
  timeMs: number
  levelsCleared: number
  totalLevels: number
  firstSolve: boolean
  /** Set when there is still a level to go, so this is a checkpoint not a finish. */
  unlockedLevel?: number
  /**
   * A tutorial calls a level a step, and reads that step out of its own Step
   * tab rather than the Description tab every other category has. The wording
   * below is the only place that difference reaches this dialog, so it is a
   * flag rather than a second component.
   */
  tutorial?: boolean
  /** What a level is called here, when it is not a level: a classic problem has parts. */
  levelNoun?: string
  /**
   * Set when the level just cleared was the last core one and only stretch
   * levels remain. The interview's part is done, so the dialog says so instead
   * of reading like one more checkpoint.
   */
  coreDone?: boolean
}

export function Celebration({
  details,
  onClose,
  onStart,
  onNext,
  onReview,
}: {
  details: CelebrationDetails | null
  onClose: () => void
  /** Closes it and goes to the level that just opened. Closing is all there is to do without one. */
  onStart?: () => void
  onNext?: () => void
  /** Set when the round was recorded, which makes its review the thing to do next. */
  onReview?: () => void
}) {
  if (!details) return null
  const noun = details.levelNoun ?? (details.tutorial ? 'Step' : 'Level')

  return (
    <Modal labelledBy="celebration-title" onClose={onClose} className="max-w-md">
      <div className="relative overflow-hidden px-6 pb-7 pt-8 text-center sm:px-8">
        {/* A blue wash across the top, under the confetti. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(70%_100%_at_50%_0%,color-mix(in_srgb,var(--color-royal)_20%,transparent),transparent)]"
        />
        <Confetti />

        <Owl
          mood={details.coreDone ? 'graduate' : details.unlockedLevel ? 'thumbsup' : 'celebrate'}
          size={140}
          motion="hop"
          className="relative"
          eager
        />

        <h2 id="celebration-title" className="relative mt-3 font-display text-[20px] font-semibold tracking-[-0.04em]">
          {details.coreDone
            ? 'Core done'
            : details.unlockedLevel
            ? `${noun} ${details.levelsCleared} cleared`
            : details.firstSolve
              ? 'First solve!'
              : details.tutorial
                ? 'All steps cleared'
                : details.totalLevels > 1
                  ? 'All levels passed'
                  : 'Solved again'}
        </h2>
        <p className="relative mt-1 text-[14px] font-medium text-ink-soft">{details.title}</p>
        {details.coreDone && (
          <p className="relative mt-2 text-[13px] leading-5 text-muted">
            The rest is stretch. Interviewers usually only talk it through, so code it for extra practice.
          </p>
        )}

        <div
          className={`relative mt-6 grid gap-2.5 ${
            details.totalLevels > 1 ? 'grid-cols-3' : 'grid-cols-2'
          }`}
        >
          {[
            { label: details.counted ?? 'Tests', value: `${details.passed}/${details.total}` },
            ...(details.totalLevels > 1
              ? [
                  {
                    label: `${noun}s`,
                    value: `${details.levelsCleared}/${details.totalLevels}`,
                  },
                ]
              : []),
            details.counted
              ? { label: 'Time', value: spell(details.timeMs) }
              : { label: 'Runtime', value: `${details.timeMs} ms` },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-line bg-surface-alt/70 px-3 py-2.5">
              <div className="text-[11px] font-semibold text-muted">{stat.label}</div>
              <div className="mt-0.5 font-mono text-[15px] font-semibold tabular-nums text-ink">{stat.value}</div>
            </div>
          ))}
        </div>

        <div className="relative mt-7 flex justify-center gap-2">
          <button type="button" onClick={onClose} className="btn-outline press h-10">
            {details.counted ? 'See the result' : 'Keep editing'}
          </button>
          {details.unlockedLevel ? (
            <button type="button" onClick={onStart ?? onClose} className="btn-brand press h-10">
              Start {details.coreDone ? 'stretch ' : ''}
              {noun.toLowerCase()} {details.unlockedLevel}
            </button>
          ) : (
            onNext && (
              <button type="button" onClick={onNext} className={`${onReview ? 'btn-outline' : 'btn-brand'} press h-10`}>
                Next problem
              </button>
            )
          )}
          {onReview && (
            <button type="button" onClick={onReview} className="btn-brand press h-10">
              Review this round
            </button>
          )}
        </div>
        <GuestLine className="relative mt-5" />
      </div>
    </Modal>
  )
}
