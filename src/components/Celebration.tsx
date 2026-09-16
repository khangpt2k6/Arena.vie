import { useEffect, useMemo, useState } from 'react'
import { CritterGif } from './CritterGif'

const COLORS = ['#ffa116', '#14b8a6', '#f0a500', '#ef4743', '#6366f1', '#22c55e']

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
      className="animate-backdrop-in fixed inset-0 z-50 grid place-items-center bg-ink/25 px-4"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="animate-pop-in relative w-full max-w-md overflow-hidden rounded-2xl border border-line bg-surface p-8 text-center shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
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
        <div className="relative mx-auto grid h-[150px] place-items-center">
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
                className="h-[150px] w-[158px] object-contain"
                aria-hidden
              />
            </picture>
          ) : (
            <CritterGif name="parrot-dance" alt="" width={156} />
          )}
        </div>

        <h2 className="relative mt-1 text-xl font-semibold tracking-tight text-ink">
          {details.unlockedLevel
            ? `${details.tutorial ? 'Step' : 'Level'} ${details.levelsCleared} cleared`
            : details.firstSolve
              ? 'Solved for the first time'
              : details.tutorial
                ? 'Every step cleared'
                : 'All levels passed'}
        </h2>
        <p className="relative mt-1 text-sm text-ink-soft">{details.title}</p>

        <div
          className={`relative mt-6 grid gap-2 ${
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
            <div key={stat.label} className="rounded-xl bg-surface-alt px-3 py-2.5">
              <div className="text-[11px] text-muted">{stat.label}</div>
              <div className="mt-0.5 text-base font-semibold text-ink">{stat.value}</div>
            </div>
          ))}
        </div>

        <p className="relative mt-5 text-[13px] leading-6 text-muted">
          {details.unlockedLevel
            ? details.tutorial
              ? `Step ${details.unlockedLevel} just unlocked. It is open in the Step tab, and the method it asks for is already waiting in the editor.`
              : `Level ${details.unlockedLevel} just unlocked. Its requirements are now in the Description tab, and they build on what you already wrote.`
            : 'Passing is only half of it. Open the Analysis tab to see how your class design holds up.'}
        </p>

        <div className="relative mt-6 flex justify-center gap-2">
          <button type="button" onClick={onClose} className="btn-outline press">
            Keep editing
          </button>
          {details.unlockedLevel ? (
            <button type="button" onClick={onClose} className="btn-brand press">
              Start {details.tutorial ? 'step' : 'level'} {details.unlockedLevel}
            </button>
          ) : (
            onNext && (
              <button type="button" onClick={onNext} className="btn-brand press">
                Next problem
              </button>
            )
          )}
        </div>
      </div>
    </div>
  )
}
