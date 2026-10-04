import { useEffect, useMemo, useState } from 'react'
import { CritterGif } from './CritterGif'
import { Sparkle } from './brand/Sparkle'

const COLORS = ['#38bdf8', '#3b82f6', '#6366f1', '#8b5cf6', '#2563eb', '#bfdbfe']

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
}: {
  details: CelebrationDetails | null
  onClose: () => void
  onNext?: () => void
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
      className="animate-backdrop-in fixed inset-0 z-50 grid place-items-center bg-[rgb(4_10_8/0.42)] px-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="animate-pop-in relative w-full max-w-md overflow-hidden rounded-[20px] border border-line bg-surface px-6 pb-7 pt-8 text-center shadow-float sm:px-8"
        onClick={(event) => event.stopPropagation()}
      >
        {/* An aurora wash across the top, under the confetti. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(70%_100%_at_50%_0%,rgb(52_232_160/0.2),rgb(45_140_240/0.08)_55%,transparent)]"
        />
        <Confetti />

        {/* The duck is rendered here rather than drawn, which is the opposite
            of the call made everywhere else. A GIF cannot be stopped by the
            reduced motion block, so the source below swaps it for a still
            frame when the reader asks for that, and a picture element is the
            only way to make that swap without shipping both to everyone.

            One caveat that is worth knowing rather than fixing: a picture
            element picks its source when it loads and does not pick again, so
            turning the system preference on while this tab is open leaves the
            GIF running until a reload. The preference is set before the page
            opens in every case that matters.

            The intrinsic size is stated so the dialog does not jump a frame
            after it opens, and the still is the same pixels either way. */}
        {/* Two clips, because the two endings are not the same size of news.
            A cleared level is a checkpoint with more to do, and it gets the
            duck this whole app is built around. Passing the last one is the
            end of the problem, and it gets something louder that is only ever
            seen there. Showing the loud one at every checkpoint would spend it
            long before the reader reaches the end. */}
        <div className="relative mx-auto grid h-[150px] w-[240px] place-items-center">
          {/* The brand orbit behind the clip, turning slowly, with its star. */}
          <div aria-hidden="true" className="absolute inset-x-0 top-6 bottom-2 -rotate-[8deg]">
            <svg viewBox="0 0 240 110" className="h-full w-full overflow-visible">
              <ellipse
                cx="120"
                cy="62"
                rx="112"
                ry="40"
                fill="none"
                stroke="var(--color-line-strong)"
                strokeWidth="1.5"
                pathLength={100}
                strokeDasharray="1.2 2.8"
                className="animate-dash-flow"
                style={{ '--dash-dur': '40s' } as React.CSSProperties}
              />
            </svg>
          </div>
          <Sparkle size={18} className="absolute right-5 top-3 text-brand" />
          <Sparkle size={11} delay={1.1} duration={3.2} className="absolute left-7 top-10 text-aurora-3" />
          {details.unlockedLevel ? (
            <picture>
              <source
                media="(prefers-reduced-motion: reduce)"
                srcSet="/duck-celebrate.png"
              />
              <img
                src="/duck-celebrate.gif"
                alt=""
                width={210}
                height={200}
                className="relative h-[150px] w-[158px] object-contain"
                aria-hidden
              />
            </picture>
          ) : (
            <CritterGif name="parrot-dance" alt="" width={156} className="relative" />
          )}
        </div>

        <h2 className="relative mt-2 text-[22px] font-extrabold tracking-[-0.02em] text-ink">
          {details.coreDone
            ? 'Core done'
            : details.unlockedLevel
            ? `${details.tutorial ? 'Step' : 'Level'} ${details.levelsCleared} cleared`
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
                    label: details.tutorial ? 'Steps' : 'Levels',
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
              <button type="button" onClick={onNext} className="btn-amber press h-10">
                Next problem
              </button>
            )
          )}
        </div>
      </div>
    </div>
  )
}
