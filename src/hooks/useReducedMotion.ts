import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function read(): boolean {
  try {
    return window.matchMedia(QUERY).matches
  } catch {
    return false
  }
}

function listen(onChange: () => void): () => void {
  try {
    const media = window.matchMedia(QUERY)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  } catch {
    return () => {}
  }
}

/** True while the system asks for less motion. For the motion CSS cannot stop, like SMIL. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(listen, read, () => false)
}
