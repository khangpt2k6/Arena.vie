import { useEffect, useState, useSyncExternalStore } from 'react'
import {
  closeWalkthrough,
  isOpen,
  openIfUnseen,
  STEPS,
  subscribe,
} from '../lib/walkthrough'

/**
 * How to work a problem here, in the order a solution page walks it.
 *
 * One step at a time rather than a wall of five. A reader who is shown
 * everything at once skims it, and the point is that the order matters.
 */
function Rail({ index }: { index: number }) {
  return (
    <ol className="mt-6 space-y-0">
      {STEPS.map((step, at) => {
        const done = at < index
        const here = at === index
        return (
          <li key={step.title} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border text-[11px] font-semibold tabular-nums transition-colors ${
                  here
                    ? 'border-brand bg-brand text-white'
                    : done
                      ? 'border-brand/40 bg-brand-soft text-brand-dark'
                      : 'border-line bg-surface-alt text-muted'
                }`}
              >
                {at + 1}
              </span>
              {at < STEPS.length - 1 && (
                <span
                  className={`w-px flex-1 ${at < index ? 'bg-brand/40' : 'bg-line'}`}
                  aria-hidden
                />
              )}
            </div>

            <div className={`pb-5 ${here ? '' : 'opacity-45'}`}>
              <p
                className={`text-sm font-semibold ${here ? 'text-ink' : 'text-ink-soft'}`}
              >
                {step.title}
              </p>
              {here && (
                <>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{step.body}</p>
                  <p className="mt-2 text-xs text-muted">
                    On a solution page this is the{' '}
                    <span className="font-medium text-ink-soft">{step.section}</span> section.
                  </p>
                </>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function Walkthrough() {
  const open = useSyncExternalStore(subscribe, isOpen, () => false)
  const [index, setIndex] = useState(0)

  // First visit only. Reopening it later is the navbar button's job.
  useEffect(() => {
    openIfUnseen()
  }, [])

  useEffect(() => {
    if (open) setIndex(0)
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeWalkthrough()
      if (event.key === 'ArrowRight') setIndex((at) => Math.min(at + 1, STEPS.length - 1))
      if (event.key === 'ArrowLeft') setIndex((at) => Math.max(at - 1, 0))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null

  const last = index === STEPS.length - 1

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 grid place-items-center bg-ink/25 px-4"
      role="dialog"
      aria-modal="true"
      aria-label="How to work a problem"
      onClick={closeWalkthrough}
    >
      <div
        className="animate-pop-in relative flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div
          className="h-1 shrink-0 bg-brand transition-[width] duration-300 ease-out"
          style={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
          aria-hidden
        />

        <button
          type="button"
          onClick={closeWalkthrough}
          className="press absolute right-3 top-4 grid h-8 w-8 place-items-center rounded-lg text-muted hover:bg-surface-alt hover:text-ink"
          aria-label="Close"
        >
          <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden>
            <path
              d="M4 4l8 8M12 4l-8 8"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto px-8 pb-2 pt-7">
          <h2 className="text-xl font-semibold tracking-tight text-ink">
            How to work a problem
          </h2>
          <p className="mt-1 text-sm text-ink-soft">
            The same five steps every solution page walks, in the same order.
          </p>

          <Rail index={index} />
        </div>

        <div className="flex shrink-0 items-center gap-3 border-t border-line px-8 py-4">
          <button
            type="button"
            onClick={() => setIndex((at) => Math.max(at - 1, 0))}
            disabled={index === 0}
            className="btn-ghost press px-3 py-2 text-sm disabled:opacity-40"
          >
            Back
          </button>
          <span className="text-xs tabular-nums text-muted">
            {index + 1} of {STEPS.length}
          </span>
          <button
            type="button"
            onClick={() => (last ? closeWalkthrough() : setIndex((at) => at + 1))}
            className="btn-brand press ml-auto px-5 py-2 text-sm"
          >
            {last ? 'Start solving' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}
