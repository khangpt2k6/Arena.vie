import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'

interface Box {
  x: number
  y: number
  w: number
  h: number
}

/**
 * Measures the child of `ref` that matches `selector`, for a `.slide-indicator`
 * to slide to. Re-measures when `key` changes and when the row resizes, which
 * includes web fonts landing and changing every label's width.
 *
 * The container must be `position: relative` and hold the indicator itself.
 * The first placement lands without a transition (`ready` is false for it), so
 * the pill does not fly in from the corner on load.
 */
export function useIndicator<T extends HTMLElement>(
  selector: string,
  key: unknown,
): { ref: RefObject<T | null>; style: CSSProperties; ready: boolean } {
  const ref = useRef<T>(null)
  const [box, setBox] = useState<Box | null>(null)
  const [shown, setShown] = useState(false)
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const root = ref.current
    if (!root) return

    const measure = () => {
      const el = root.querySelector(selector)
      if (!(el instanceof HTMLElement)) {
        setShown(false)
        return
      }
      const next = { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }
      setBox((prev) =>
        prev && prev.x === next.x && prev.y === next.y && prev.w === next.w && prev.h === next.h ? prev : next,
      )
      setShown(true)
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(root)
    for (const child of Array.from(root.children)) observer.observe(child)

    let live = true
    document.fonts?.ready.then(() => {
      if (live) measure()
    })

    return () => {
      live = false
      observer.disconnect()
    }
  }, [selector, key])

  useEffect(() => {
    if (!box || ready) return
    const frame = requestAnimationFrame(() => setReady(true))
    return () => cancelAnimationFrame(frame)
  }, [box, ready])

  const style: CSSProperties = box
    ? { transform: `translate(${box.x}px, ${box.y}px)`, width: box.w, height: box.h, opacity: shown ? 1 : 0 }
    : { opacity: 0 }

  return { ref, style, ready }
}
