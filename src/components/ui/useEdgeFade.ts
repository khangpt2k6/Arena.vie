import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'

/**
 * Which ends of a sideways scroller have more past them, and a mask that fades
 * those ends, so a cut item reads as more to scroll to and not as a mistake.
 * The fade runs from `clear` to `solid` pixels in from the edge.
 */
export function useEdgeFade<T extends HTMLElement>(
  ref: RefObject<T | null>,
  clear = 0,
  solid = 36,
): { more: { left: boolean; right: boolean }; onScroll: () => void; style: CSSProperties } {
  const [more, setMore] = useState({ left: false, right: false })

  const measure = useCallback(() => {
    const row = ref.current
    if (!row) return
    const left = row.scrollLeft > 2
    const right = row.scrollLeft + row.clientWidth < row.scrollWidth - 2
    setMore((was) => (was.left === left && was.right === right ? was : { left, right }))
  }, [ref])

  useEffect(() => {
    const row = ref.current
    if (!row) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(row)
    // What is inside can widen on its own, when the web font lands for one.
    for (const child of Array.from(row.children)) observer.observe(child)
    return () => observer.disconnect()
  }, [measure, ref])

  const mask = `linear-gradient(to right, ${more.left ? `transparent ${clear}px, black ${solid}px` : 'black'}, ${
    more.right ? `black calc(100% - ${solid}px), transparent calc(100% - ${clear}px)` : 'black'
  })`

  return { more, onScroll: measure, style: { maskImage: mask, WebkitMaskImage: mask } }
}
