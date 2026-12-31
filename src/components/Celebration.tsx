import { useEffect, useMemo, useState } from 'react'
import { Owl } from './Owl'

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
  onNext,
  onReview,
}: {
  details: CelebrationDetails | null
  onClose: () => void
  onNext?: () => void
  /** Set when the round was recorded, which makes its review the thing to do next. */
  onReview?: () => void
}) {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    setVisible(Boolean(details))
  }, [details])

  useEffect(() => {
    if (!details) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [details, onClose])

  if (!details || !visible) return null

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 grid place-items-center bg-night/45 px-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="animate-pop-in relative w-full max-w-md overflow-hidden rounded-[20px] border border-line bg-surface px-6 pb-7 pt-8 text-center shadow-float sm:px-8"
        onClick={(event) => event.stopPropagation()}
      >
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
          className="relative mx-auto"
          eager
        />

        <h2 className="relative mt-3 font-display text-[20px] font-semibold tracking-[-0.04em] text-ink">
          {details.coreDone
            ? 'Core done'
            : details.unlockedLevel
            ? `${details.levelNoun ?? (details.tutorial ? 'Step' : 'Level')} ${details.levelsCleared} cleared`
            : details.firstSolve
              ? 'First solve!'
              : details.tutorial
                ? 'All steps cleared'
                : 'All levels passed'}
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
            { label: 'Tests', value: `${details.passed}/${details.total}` },
            ...(details.totalLevels > 1
              ? [
                  {
                    label: `${details.levelNoun ?? (details.tutorial ? 'Step' : 'Level')}s`,
                    value: `${details.levelsCleared}/${details.totalLevels}`,
                  },
                ]
              : []),
            { label: 'Runtime', value: `${details.timeMs} ms` },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-line bg-surface-alt/70 px-3 py-2.5">
              <div className="text-[11px] font-semibold text-muted">{stat.label}</div>
              <div className="mt-0.5 font-mono text-[15px] font-semibold tabular-nums text-ink">{stat.value}</div>
            </div>
          ))}
        </div>

        <div className="relative mt-7 flex justify-center gap-2">
          <button type="button" onClick={onClose} className="btn-outline press h-10">
            Keep editing
          </button>
          {details.unlockedLevel ? (
            <button type="button" onClick={onClose} className="btn-brand press h-10">
              Start {details.coreDone ? 'stretch level' : details.tutorial ? 'step' : 'level'} {details.unlockedLevel}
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
      </div>
    </div>
  )
}
