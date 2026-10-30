import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { RefObject } from 'react'

/*
 * The landing page's scroll motion, without a motion library: one shared
 * IntersectionObserver for reveals, rAF throttled scroll reads for the few
 * things that track scroll position, and CSS transitions for the moving.
 * Only transform and opacity ever animate, so nothing here causes layout.
 *
 * Under prefers-reduced-motion every piece settles at its end state at once:
 * reveals are already shown (landing.css), counters print their final value,
 * and the scroll trackers never attach.
 */

const REDUCED = '(prefers-reduced-motion: reduce)'

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia(REDUCED).matches
  } catch {
    return false
  }
}

/* ---------- media queries ---------- */

function subscribeQuery(query: string) {
  return (onChange: () => void) => {
    try {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    } catch {
      return () => {}
    }
  }
}

const subscribers = new Map<string, (onChange: () => void) => () => void>()

/** True while `query` matches. One subscribe function per query, so React never resubscribes. */
export function useMediaQuery(query: string, fallback = false): boolean {
  let subscribe = subscribers.get(query)
  if (!subscribe) {
    subscribe = subscribeQuery(query)
    subscribers.set(query, subscribe)
  }
  return useSyncExternalStore(
    subscribe,
    () => {
      try {
        return window.matchMedia(query).matches
      } catch {
        return fallback
      }
    },
    () => fallback,
  )
}

/* ---------- reveals ---------- */

let revealer: IntersectionObserver | null = null

function show(node: Element) {
  node.setAttribute('data-shown', 'true')
}

function getRevealer(): IntersectionObserver | null {
  if (revealer) return revealer
  if (typeof IntersectionObserver === 'undefined') return null
  revealer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        show(entry.target)
        revealer?.unobserve(entry.target)
      }
    },
    // Fire a little before the element's top reaches the fold, so the motion
    // finishes while it is being looked at rather than after.
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
  )
  return revealer
}

/**
 * A callback ref: pass it as `ref={reveal}` to anything with `data-reveal`.
 * Each element fades and rises in once, the first time it scrolls into view.
 * A `--i` custom property on the element staggers siblings (see landing.css).
 */
export function reveal(node: HTMLElement | null): (() => void) | undefined {
  if (!node) return undefined
  const observer = getRevealer()
  if (!observer) {
    show(node)
    return undefined
  }
  observer.observe(node)
  return () => observer.unobserve(node)
}

/* ---------- in view ---------- */

/** Whether the element is at least `ratio` visible. Updates both ways. */
export function useInView<T extends Element>(ref: RefObject<T | null>, ratio = 0.35): boolean {
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio >= ratio),
      { threshold: [0, ratio, 1] },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref, ratio])
  return inView
}

/* ---------- count up ---------- */

/**
 * A number that counts up from zero the first time `ref` comes into view.
 * Eased out, so it lands softly on the real value rather than stopping.
 */
export function useCountUp<T extends Element>(ref: RefObject<T | null>, target: number, duration = 1100): number {
  const [value, setValue] = useState(target)
  const started = useRef(false)

  // A layout effect, so the drop to zero happens before the first paint and
  // a counter already on screen never flashes its final value first.
  useLayoutEffect(() => {
    const node = ref.current
    if (!node || started.current || prefersReducedMotion() || typeof IntersectionObserver === 'undefined') return
    setValue(0)
    let frame = 0
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started.current) return
        started.current = true
        observer.disconnect()
        const begin = performance.now()
        const tick = (now: number) => {
          const t = Math.min(1, (now - begin) / duration)
          const eased = 1 - Math.pow(1 - t, 3)
          setValue(Math.round(target * eased))
          if (t < 1) frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      },
      { threshold: 0.4 },
    )
    observer.observe(node)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      // Unmounted mid count: the next mount starts from the real number.
      if (!started.current) setValue(target)
    }
  }, [ref, target, duration])

  return value
}

/* ---------- scroll progress ---------- */

/**
 * Calls `onProgress` with how far the page has scrolled through `ref`, from
 * 0 (its top at `start` of the viewport) to 1 (its bottom at `end`), at most
 * once a frame. The caller writes the number to a CSS custom property, so a
 * scroll never re-renders React.
 */
export function useScrollProgress<T extends HTMLElement>(
  ref: RefObject<T | null>,
  onProgress: (progress: number) => void,
  { start = 0, end = 0, enabled = true }: { start?: number; end?: number; enabled?: boolean } = {},
): void {
  const callback = useRef(onProgress)
  useEffect(() => {
    callback.current = onProgress
  })

  useEffect(() => {
    const node = ref.current
    if (!node || !enabled || prefersReducedMotion()) return
    let frame = 0
    const measure = () => {
      frame = 0
      const box = node.getBoundingClientRect()
      const viewport = window.innerHeight
      const from = box.top - viewport * start
      const span = box.height - viewport * (end - start)
      const progress = span > 0 ? Math.min(1, Math.max(0, -from / span)) : 0
      callback.current(progress)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [ref, start, end, enabled])
}

/* ---------- pointer play ---------- */

function finePointer(): boolean {
  try {
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches && !prefersReducedMotion()
  } catch {
    return false
  }
}

/**
 * A callback ref that tilts a card a few degrees toward the cursor, as if it
 * were turning to face it. Mouse only and off with reduced motion. It writes
 * two custom properties; landing.css turns them into the transform.
 */
export function tilt(node: HTMLElement | null): (() => void) | undefined {
  if (!node || !finePointer()) return undefined
  let frame = 0
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    const box = node.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width - 0.5
    const y = (event.clientY - box.top) / box.height - 0.5
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(() => {
      node.style.setProperty('--tilt-x', `${(-y * 5).toFixed(2)}deg`)
      node.style.setProperty('--tilt-y', `${(x * 6).toFixed(2)}deg`)
    })
  }
  const leave = () => {
    cancelAnimationFrame(frame)
    node.style.setProperty('--tilt-x', '0deg')
    node.style.setProperty('--tilt-y', '0deg')
  }
  node.setAttribute('data-tilt', '')
  node.addEventListener('pointermove', move)
  node.addEventListener('pointerleave', leave)
  return () => {
    cancelAnimationFrame(frame)
    node.removeEventListener('pointermove', move)
    node.removeEventListener('pointerleave', leave)
  }
}

/**
 * A callback ref that lets a button lean a few pixels toward the cursor while
 * it is over it, and settle back when it leaves. Mouse only, reduced motion
 * off. Uses the individual translate property, so the button's own hover
 * transform still applies on top.
 */
export function magnet(node: HTMLElement | null): (() => void) | undefined {
  if (!node || !finePointer()) return undefined
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    const box = node.getBoundingClientRect()
    const dx = event.clientX - (box.left + box.width / 2)
    const dy = event.clientY - (box.top + box.height / 2)
    node.style.translate = `${Math.max(-6, Math.min(6, dx * 0.15)).toFixed(1)}px ${Math.max(-4, Math.min(4, dy * 0.2)).toFixed(1)}px`
  }
  const leave = () => {
    node.style.translate = ''
  }
  node.classList.add('l-magnet')
  node.addEventListener('pointermove', move)
  node.addEventListener('pointerleave', leave)
  return () => {
    node.removeEventListener('pointermove', move)
    node.removeEventListener('pointerleave', leave)
  }
}

/* ---------- light ---------- */

/**
 * A callback ref for the page root: the glass card under the mouse gets
 * --gx and --gy, the pointer's place inside it, and landing.css centres the
 * card's inner light there. One listener for the whole page, at most one
 * write a frame.
 */
export function cardLight(node: HTMLElement | null): (() => void) | undefined {
  if (!node || !finePointer()) return undefined
  let frame = 0
  let last: PointerEvent | null = null
  const paint = () => {
    frame = 0
    const event = last
    if (!event || !(event.target instanceof Element)) return
    const card = event.target.closest<HTMLElement>('.l-card')
    if (!card) return
    const box = card.getBoundingClientRect()
    card.style.setProperty('--gx', `${(event.clientX - box.left).toFixed(0)}px`)
    card.style.setProperty('--gy', `${(event.clientY - box.top).toFixed(0)}px`)
  }
  const move = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return
    last = event
    if (!frame) frame = requestAnimationFrame(paint)
  }
  node.addEventListener('pointermove', move, { passive: true })
  return () => {
    cancelAnimationFrame(frame)
    node.removeEventListener('pointermove', move)
  }
}

/**
 * Carries a soft light with the mouse across `ref` (the hero): writes --mx
 * and --my in px and flips data-lit while the pointer is inside. Mouse only,
 * off with reduced motion, one write a frame.
 */
export function useSpotlight<T extends HTMLElement>(ref: RefObject<T | null>): void {
  useEffect(() => {
    const node = ref.current
    if (!node || !finePointer()) return
    let frame = 0
    let x = 0
    let y = 0
    const paint = () => {
      frame = 0
      node.style.setProperty('--mx', `${x.toFixed(0)}px`)
      node.style.setProperty('--my', `${y.toFixed(0)}px`)
    }
    const move = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      const box = node.getBoundingClientRect()
      x = event.clientX - box.left
      y = event.clientY - box.top
      if (node.dataset.lit !== 'true') node.dataset.lit = 'true'
      if (!frame) frame = requestAnimationFrame(paint)
    }
    const leave = () => {
      node.dataset.lit = 'false'
    }
    node.addEventListener('pointermove', move, { passive: true })
    node.addEventListener('pointerleave', leave)
    return () => {
      cancelAnimationFrame(frame)
      node.removeEventListener('pointermove', move)
      node.removeEventListener('pointerleave', leave)
    }
  }, [ref])
}

type CallbackRef<T> = (node: T | null) => (() => void) | undefined

/**
 * Two callback refs as one, for an element that both reveals and tilts.
 * Build it once at module level, so React sees the same function every render.
 */
export function bothRefs<T>(a: CallbackRef<T>, b: CallbackRef<T>): CallbackRef<T> {
  return (node) => {
    const undoA = a(node)
    const undoB = b(node)
    return () => {
      undoA?.()
      undoB?.()
    }
  }
}
