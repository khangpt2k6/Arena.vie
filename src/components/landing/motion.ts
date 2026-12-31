import { useEffect, useState } from 'react'
import type { RefObject } from 'react'

/*
 * The landing page's scroll motion, without a motion library: one shared
 * IntersectionObserver for reveals, and CSS for the moving (landing.css).
 * Only transform and opacity ever animate, so nothing here causes layout.
 *
 * Under prefers-reduced-motion reveals are already shown (landing.css).
 */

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

/** True from the moment the element is within a screen of being seen. For what should load just before it is. */
export function useNear<T extends Element>(ref: RefObject<T | null>): boolean {
  const [near, setNear] = useState(false)
  useEffect(() => {
    const node = ref.current
    if (!node || near) return
    if (typeof IntersectionObserver === 'undefined') {
      setNear(true)
      return
    }
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), {
      rootMargin: '100% 0px',
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [ref, near])
  return near
}
