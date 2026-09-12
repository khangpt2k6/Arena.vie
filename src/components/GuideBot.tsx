import { useEffect, useRef, useState } from 'react'
import type { DimensionId } from '../lib/interviewGuide'

/**
 * A small robot in the corner of the scoring page that says the one thing the
 * numbers cannot.
 *
 * A weight says a row is worth thirty percent. It does not say why a panel
 * cares, and a page of prose saying so would be read by nobody. So the aside
 * goes to a character who only ever holds one sentence at a time, and only
 * about the row under the reader's pointer.
 *
 * The figure is drawn rather than fetched. It is a rounded square, two block
 * eyes and an antenna, which is a handful of primitives, and it has to take the
 * amber token and the ink token so it flips with the theme. Both of those point
 * at inline SVG. It is a terminal cursor that grew a face, not a cartoon.
 *
 * Two loops carry it, and both are slow on purpose: a float of three units, and
 * a blink that spends most of its cycle doing nothing. The keyframes live in
 * index.css with the rest of the motion, which is also what makes the reduced
 * motion block at the bottom of that file switch them off for free. The line
 * swap is the one piece of motion this file has to handle itself, because the
 * text has to still change when the fade is gone.
 *
 * The bubble gives way. `clearOf` names an element it is never allowed to sit
 * on, which on the scoring page is the paragraph saying the percentages are not
 * odds. A mascot covering the one honest sentence on the page is worse than no
 * mascot. It fades out while the two rectangles overlap and comes back when
 * they stop, so the reader never has to dismiss it to read that paragraph.
 *
 * It fades rather than unmounts, and that is load bearing. Pulling it out of
 * the flow would shrink the box being measured, the overlap would stop, and it
 * would come straight back: a loop, once a frame. Holding the layout still
 * keeps the measurement honest.
 */

const IDLE = 'Pick a row and I will tell you what a panel is actually watching for.'

const LINES: Record<DimensionId, string> = {
  clarify:
    'Two minutes of questions reads as thinking. Two minutes of silence at minute twenty reads as stuck.',
  entities:
    'Most failed designs are a right answer hung on the wrong object. This row is where that happens.',
  code: 'The biggest block of time, and not the biggest block of marks. Narrate, do not race.',
  complexity: 'One number for the whole class is the fastest way to get caught out.',
  followups:
    'You do not have to write it. You have to be able to describe it in three sentences.',
}

/** Dismissed for this tab only. A new session gets the bot back. */
const DISMISS_KEY = 'oop-arena.guide-bot'

function dismissed(): boolean {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === 'off'
  } catch {
    // Site data blocked. Showing it is the safer default of the two.
    return false
  }
}

function remember(off: boolean): void {
  try {
    if (off) sessionStorage.setItem(DISMISS_KEY, 'off')
    else sessionStorage.removeItem(DISMISS_KEY)
  } catch {
    // A forgotten preference is not worth failing the click over.
  }
}

/**
 * Read rather than assumed, because the fade is driven from state here and the
 * stylesheet cannot reach it.
 */
function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches
    } catch {
      return false
    }
  })

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  return reduced
}

/** Head only, for the button that brings the bot back. */
function BotHead({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 48 44" className={className} aria-hidden>
      <rect x="6" y="4" width="36" height="30" rx="10" className="fill-brand" />
      <rect x="15" y="15" width="5" height="9" rx="2.5" className="fill-on-brand" />
      <rect x="28" y="15" width="5" height="9" rx="2.5" className="fill-on-brand" />
    </svg>
  )
}

function Bot() {
  return (
    <svg
      viewBox="0 0 48 58"
      className="h-[52px] w-[43px] shrink-0 sm:h-[65px] sm:w-[54px]"
      aria-hidden
    >
      {/* Stays on the ground while the head lifts. That is the whole trick. */}
      <ellipse cx="24" cy="51" rx="13" ry="2.8" className="bot-shade fill-ink/15" />

      <g className="bot-float">
        <circle cx="24" cy="5" r="3" className="fill-brand" />
        <path
          d="M24 8.5v5"
          fill="none"
          strokeWidth="2.4"
          strokeLinecap="round"
          className="stroke-brand"
        />
        <rect x="6" y="13" width="36" height="30" rx="10" className="fill-brand" />
        <g className="bot-eyes fill-on-brand">
          <rect x="15" y="24" width="5" height="9" rx="2.5" />
          <rect x="28" y="24" width="5" height="9" rx="2.5" />
        </g>
      </g>
    </svg>
  )
}

const RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand'

export function GuideBot({
  active,
  clearOf,
}: {
  active: DimensionId | null
  /** Id of an element the bubble must never cover. */
  clearOf?: string
}) {
  const reduced = usePrefersReducedMotion()
  const [away, setAway] = useState(dismissed)
  const hostRef = useRef<HTMLDivElement>(null)
  const [clear, setClear] = useState(true)

  const line = active ? LINES[active] : IDLE
  const [shown, setShown] = useState(line)
  const [fading, setFading] = useState(false)

  /**
   * Two rectangles, checked on scroll and on resize and nowhere else. The line
   * is in the deps because a longer sentence is a taller bubble, which is a
   * different rectangle.
   */
  useEffect(() => {
    if (away || !clearOf) return
    let frame = 0

    const measure = () => {
      frame = 0
      const host = hostRef.current
      const guard = document.getElementById(clearOf)
      if (!host || !guard) {
        setClear(true)
        return
      }
      const bot = host.getBoundingClientRect()
      const text = guard.getBoundingClientRect()
      setClear(
        bot.right <= text.left ||
          bot.left >= text.right ||
          bot.bottom <= text.top ||
          bot.top >= text.bottom,
      )
    }

    const queue = () => {
      if (!frame) frame = window.requestAnimationFrame(measure)
    }

    measure()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      if (frame) window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
    }
  }, [away, clearOf, shown])

  /**
   * Out, swap, in. Under reduced motion it is a straight swap: the reader still
   * gets the new sentence, they just do not get it faded.
   */
  useEffect(() => {
    if (line === shown) return
    if (reduced) {
      setShown(line)
      return
    }
    setFading(true)
    const swap = window.setTimeout(() => {
      setShown(line)
      setFading(false)
    }, 150)
    return () => window.clearTimeout(swap)
  }, [line, shown, reduced])

  if (away) {
    return (
      <button
        type="button"
        onClick={() => {
          setAway(false)
          remember(false)
        }}
        aria-label="Bring the guide back"
        className={`press fixed bottom-4 right-4 z-40 grid h-11 w-11 place-items-center rounded-full border border-line bg-surface shadow-lg hover:bg-surface-alt ${RING}`}
      >
        <BotHead className="h-6 w-6" />
      </button>
    )
  }

  return (
    <div
      ref={hostRef}
      className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-2 sm:flex-row sm:items-center sm:gap-2.5"
    >
      <div
        className={`relative w-[260px] max-w-[calc(100vw-2rem)] rounded-xl border border-line bg-surface py-2.5 pl-3 pr-8 shadow-lg transition-opacity duration-200 ${
          clear ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        <p
          aria-live="polite"
          className={`text-[12px] leading-5 text-ink-soft transition-opacity duration-150 ${
            fading ? 'opacity-0' : 'opacity-100'
          }`}
        >
          {shown}
        </p>

        <button
          type="button"
          onClick={() => {
            setAway(true)
            remember(true)
          }}
          // Faded out is still in the tab order, so take it out by hand.
          tabIndex={clear ? undefined : -1}
          aria-label="Hide the guide"
          className={`press absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-md text-muted hover:bg-surface-alt hover:text-ink ${RING}`}
        >
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </button>

        {/* Points down at the bot on a phone, sideways at it once they sit in a
            row. The fill paints over the bubble border it straddles. */}
        <span
          aria-hidden
          className="absolute -bottom-1.5 right-7 h-3 w-3 rotate-45 border-b border-r border-line bg-surface sm:bottom-auto sm:right-[-0.4rem] sm:top-1/2 sm:-mt-1.5 sm:border-b-0 sm:border-t"
        />
      </div>

      <Bot />
    </div>
  )
}
