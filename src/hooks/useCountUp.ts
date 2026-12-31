import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from './useReducedMotion'

/** A number on its way to `target`. It leaves from wherever it last stood. */
export function useCountUp(target: number, ms = 900): number {
  const still = useReducedMotion()
  const [value, setValue] = useState(still ? target : 0)
  const from = useRef(value)
  from.current = value

  useEffect(() => {
    if (still) return setValue(target)
    const start = from.current
    if (start === target) return
    let frame = 0
    let began: number | null = null
    const step = (now: number) => {
      began ??= now
      const share = Math.min(1, (now - began) / ms)
      setValue(Math.round(start + (target - start) * (1 - (1 - share) ** 3)))
      if (share < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [ms, still, target])

  return value
}
