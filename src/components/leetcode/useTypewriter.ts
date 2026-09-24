import { useEffect, useState } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'

/** About three and a half seconds for any length at 60 fps. */
const FRAMES = 210

export function useTypewriter(text: string, run: boolean): { shown: string; done: boolean; skip: () => void } {
  const reduced = useReducedMotion()
  const [count, setCount] = useState(0)

  useEffect(() => {
    setCount(0)
  }, [text])

  useEffect(() => {
    if (!run || reduced || count >= text.length) return
    const step = Math.max(2, Math.ceil(text.length / FRAMES))
    const frame = requestAnimationFrame(() => setCount((value) => Math.min(text.length, value + step)))
    return () => cancelAnimationFrame(frame)
  }, [run, reduced, count, text])

  const done = reduced || count >= text.length
  return { shown: done ? text : text.slice(0, count), done, skip: () => setCount(text.length) }
}
