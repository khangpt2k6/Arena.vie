import { useEffect, useRef, useState } from 'react'
import type { DimensionId } from '../lib/interviewGuide'
import { Owl, type OwlMood } from './Owl'

/**
 * The owl in the corner of the scoring page, saying the one thing the numbers
 * cannot.
 *
 * A weight says a row is worth thirty percent. It does not say why a panel
 * cares, and a page of prose saying so would be read by nobody. So the aside
 * goes to a character who only ever holds one sentence at a time, and only
 * about the row under the reader's pointer.
 *
 * The owl changes mood with the row (MOOD below), so the tip and the face
 * agree. Its float is the shared owl-idle loop in index.css, which the reduced
 * motion block switches off for free. The line swap is the one piece of
 * motion this file has to handle itself, because the text has to still change
 * when the fade is gone.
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

const IDLE = 'Hover a row for a tip.'

const LINES: Record<DimensionId, string> = {
  clarify: 'Early questions read as thinking. Late silence reads as stuck.',
  entities: 'Most bad designs put the right method on the wrong object.',
  code: "Most of the time, not most of the marks. Narrate, don't race.",
  complexity: 'Give a cost per method, not one for the class.',
  followups: 'No code needed. Just describe it in a few sentences.',
}

/** Dismissed for this tab only. A new session gets the owl back. */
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

/** The owl's mood for each row, so it acts out the tip it is giving. */
const MOOD: Record<DimensionId, OwlMood> = {
  clarify: 'thinking',
  entities: 'search',
  code: 'laptop',
  complexity: 'checklist',
  followups: 'idea',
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
        aria-label="Show guide"
        className={`press fixed bottom-4 right-4 z-40 grid h-12 w-12 place-items-center rounded-full border border-line bg-surface shadow-lg hover:bg-surface-alt ${RING}`}
      >
        <Owl mood="wink" size={38} motion="wiggle" />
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
          aria-label="Hide guide"
          className={`press absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-md text-muted hover:bg-surface-alt hover:text-ink ${RING}`}
        >
          <svg viewBox="0 0 16 16" width="12" height="12" fill="none" aria-hidden>
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
        </button>

        {/* Points down at the owl on a phone, sideways at it once they sit in a
            row. The fill paints over the bubble border it straddles. */}
        <span
          aria-hidden
          className="absolute -bottom-1.5 right-7 h-3 w-3 rotate-45 border-b border-r border-line bg-surface sm:bottom-auto sm:right-[-0.4rem] sm:top-1/2 sm:-mt-1.5 sm:border-b-0 sm:border-t"
        />
      </div>

      <Owl key={active ?? 'idle'} mood={active ? MOOD[active] : 'wink'} size={76} motion="pop" eager />
    </div>
  )
}
