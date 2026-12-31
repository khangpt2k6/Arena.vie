import { useEffect, useState, useSyncExternalStore } from 'react'
import { useLocation } from 'react-router-dom'
import { closeWalkthrough, isOpen, subscribe, tourFor } from '../lib/walkthrough'
import type { Tour } from '../lib/walkthrough'
import { Modal } from './ui/Modal'

function Rail({ steps, index }: { steps: Tour['steps']; index: number }) {
  return (
    <ol className="mt-6" aria-live="polite">
      {steps.map((step, at) => {
        const done = at < index
        const here = at === index
        return (
          <li key={step.title} aria-current={here ? 'step' : undefined} className="flex gap-3.5">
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
              {at < steps.length - 1 && (
                <span
                  className={`my-1 w-0.5 flex-1 rounded-full transition-colors duration-300 ${
                    done ? 'bg-brand' : 'bg-line'
                  }`}
                  aria-hidden
                />
              )}
            </div>

            <div className="min-w-0 pb-5 pt-1.5">
              <p className={`text-[14px] font-bold ${here ? 'text-ink' : 'text-muted'}`}>{step.title}</p>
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

/**
 * One step at a time rather than a wall of five. A reader who is shown
 * everything at once skims it, and the point is that the order matters.
 */
function TourDialog({ title, steps }: Tour) {
  const [index, setIndex] = useState(0)
  const last = index === steps.length - 1
  const back = () => setIndex((at) => Math.max(at - 1, 0))
  const next = () => setIndex((at) => Math.min(at + 1, steps.length - 1))

  return (
    <Modal labelledBy="tour-title" onClose={closeWalkthrough} className="max-w-lg">
      <div
        className="relative px-6 pb-5 pt-7 sm:px-8"
        onKeyDown={(event) => {
          if (event.key === 'ArrowRight') next()
          if (event.key === 'ArrowLeft') back()
        }}
      >
        <h2 id="tour-title" className="pr-10 text-[20px] font-extrabold tracking-[-0.02em]">
          {title}
        </h2>

        <Rail steps={steps} index={index} />

        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={back} disabled={index === 0} className="btn-ghost press -ml-3 h-10 px-3 text-[14px]">
            Back
          </button>
          <button type="button" onClick={last ? closeWalkthrough : next} className="btn-brand press h-10 px-5 text-[14px]">
            {last ? 'Start' : 'Next'}
          </button>
        </div>

        <button
          type="button"
          onClick={closeWalkthrough}
          className="btn-icon press absolute right-4 top-5 border-transparent bg-transparent"
          aria-label="Close"
        >
          <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </Modal>
  )
}

/** How the round on screen works. Behind the navbar's button, never on its own. */
export function Walkthrough() {
  const open = useSyncExternalStore(subscribe, isOpen, () => false)
  const { pathname } = useLocation()

  // Another page can be another kind of round.
  useEffect(closeWalkthrough, [pathname])

  return open ? <TourDialog {...tourFor(pathname)} /> : null
}
