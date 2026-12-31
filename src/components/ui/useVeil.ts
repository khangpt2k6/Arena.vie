import { useLayoutEffect, useRef } from 'react'
import type { RefObject } from 'react'

/**
 * For a veil over the whole page that cannot be a <dialog>, because it has to
 * stay up while the room goes in and out of full screen. As long as it is
 * mounted, Tab and screen readers reach nothing outside it.
 */
export function useVeil(): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const behind: Element[] = []
    for (let node: Element | null = ref.current; node && node !== document.body; node = node.parentElement) {
      for (const other of node.parentElement?.children ?? []) {
        if (other === node || other.hasAttribute('inert')) continue
        other.setAttribute('inert', '')
        behind.push(other)
      }
    }
    return () => behind.forEach((other) => other.removeAttribute('inert'))
  }, [])
  return ref
}
