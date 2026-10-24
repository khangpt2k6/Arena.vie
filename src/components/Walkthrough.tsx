import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import {
  closeWalkthrough,
  isOpen,
  openIfUnseen,
  STEPS,
  subscribe,
} from '../lib/walkthrough'
import { Sparkle } from './brand/Sparkle'
import { Owl, type OwlMood } from './Owl'

/** One owl per step, in STEPS order, doing what the step says. */
const STEP_OWL: OwlMood[] = ['thinking', 'checklist', 'laptop', 'search', 'idea']

/**
 * How to work a problem here, in the order a solution page walks it.
 *
 * One step at a time rather than a wall of five. A reader who is shown
 * everything at once skims it, and the point is that the order matters.
 */
function Rail({ index }: { index: number }) {
  return (
    <ol className="mt-6">
      {STEPS.map((step, at) => {
        const done = at < index
        const here = at === index
        return (
          <li key={step.title} className="flex gap-3.5">
            <div className="flex flex-col items-center">
              <span
                className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[12px] font-extrabold tabular-nums transition-[background-color,color,box-shadow] duration-300 ${
                  here
                    ? 'bg-brand text-on-brand shadow-[0_0_0_4px_var(--color-brand-soft)]'
                    : done
                      ? 'bg-brand-soft text-brand-dark'
                      : 'border border-line bg-surface-alt text-muted'
                }`}
              >
                {done ? (
                  <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
                    <path d="m3.4 8.4 3 3 6.2-6.8" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  at + 1
                )}
              </span>
              {at < STEPS.length - 1 && (
                <span
                  className={`my-1 w-0.5 flex-1 rounded-full transition-colors duration-300 ${
                    done ? 'bg-brand' : 'bg-line'
                  }`}
                  aria-hidden
                />
              )}
            </div>

            <div className={`min-w-0 pb-5 pt-1.5 transition-opacity duration-300 ${here ? '' : 'opacity-50'}`}>
              <p className={`text-[14px] font-bold ${here ? 'text-ink' : 'text-ink-soft'}`}>{step.title}</p>
              {here && (
                <p key={at} className="animate-fade-up mt-1.5 text-[14px] leading-relaxed text-ink-soft">
                  {step.body}
                </p>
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
  const { pathname } = useLocation()

  // First visit only. Reopening it later is the navbar button's job. Not on
  // the interview pages: a candidate who came to join a room with a code
  // should land on the code box, not on a tour of the practice problems.
  useEffect(() => {
    if (!pathname.startsWith('/interview')) openIfUnseen()
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      className="animate-backdrop-in fixed inset-0 z-50 grid place-items-center bg-[rgb(4_10_8/0.42)] px-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="How to work a problem"
      onClick={closeWalkthrough}
    >
      <div
        className="animate-pop-in relative flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-[20px] border border-line bg-surface shadow-float"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="h-1 shrink-0 bg-surface-alt" aria-hidden>
          <div
            className="h-full rounded-r-full bg-linear-to-r from-aurora-1 via-aurora-2 to-aurora-3 transition-[width] duration-500 ease-out"
            style={{ width: `${((index + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        {/* A corner of aurora behind the title. */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-48 w-64 rounded-full bg-[radial-gradient(closest-side,var(--color-brand-soft),transparent)]"
        />

        <button
          type="button"
          onClick={closeWalkthrough}
          className="btn-icon press absolute right-4 top-5 z-[1] border-transparent bg-transparent"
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

        <div className="relative min-h-0 flex-1 overflow-y-auto px-6 pb-2 pt-7 sm:px-8">
          <h2 className="flex items-center gap-2 pr-10 text-[20px] font-extrabold tracking-[-0.02em] text-ink">
            <Owl key={index} mood={STEP_OWL[index] ?? 'wink'} size={60} motion="pop" eager className="-my-3 -ml-1" />
            How to work a problem
            <Sparkle size={14} className="text-brand" />
          </h2>

          <Rail index={index} />
        </div>

        <div className="relative flex shrink-0 items-center gap-3 border-t border-line px-6 py-4 sm:px-8">
          <button
            type="button"
            onClick={() => setIndex((at) => Math.max(at - 1, 0))}
            disabled={index === 0}
            className="btn-ghost press h-9 px-3 text-[13px]"
          >
            Back
          </button>
          <span className="flex items-center gap-1.5" aria-hidden="true">
            {STEPS.map((step, at) => (
              <span
                key={step.title}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  at === index ? 'w-5 bg-brand' : at < index ? 'w-1.5 bg-brand-ring' : 'w-1.5 bg-line-strong'
                }`}
              />
            ))}
          </span>
          <span className="sr-only">
            {index + 1} of {STEPS.length}
          </span>
          <button
            type="button"
            onClick={() => (last ? closeWalkthrough() : setIndex((at) => at + 1))}
            className={`${last ? 'btn-amber' : 'btn-brand'} press ml-auto h-10 px-5 text-[14px]`}
          >
            {last ? 'Start solving' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}
