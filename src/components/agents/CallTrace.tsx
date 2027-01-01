import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useInView } from '../landing/motion'

/**
 * What `pytest --calls` says about stage 1 of Ride Fares, a few lines of it,
 * and the first answer Qwen3.5 4B gave to that on a laptop. Both are copied
 * from a real run.
 */
const CALLS: readonly (readonly [number, string, string])[] = [
  [0, "build_service('config')", '<PricingService>'],
  [1, "load_rates('config/rates.json')", '{...}'],
  [2, "to_cents('2.50')", '250'],
  [2, "to_cents('1.15')", '114'],
  [2, "to_cents('0.29')", '28'],
  [0, "PricingService.quote(RideRequest(...))", 'Quote(...)'],
  [1, 'PricingService._trip_cents(...)', '(958, 588, 1796)'],
]
const FOUND = 3
const ANSWER = 'The to_cents function in money.py uses int(float(text) * 100), which truncates instead of rounding. For 1.15, this gives 114 instead of 115.'
const STEP_MS = 420

/** The calls of a failing test, read from the top until one is wrong. Plays once, when it is seen. */
export function CallTrace() {
  const box = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const seen = useInView(box, 0.4)
  const [step, setStep] = useState(0)
  const done = CALLS.length + 1
  const at = reduced ? done : step

  useEffect(() => {
    if (!seen || step >= done) return
    const timer = window.setTimeout(() => setStep(step + 1), step === CALLS.length ? 700 : STEP_MS)
    return () => window.clearTimeout(timer)
  }, [seen, step, done])

  return (
    <div ref={box} className="ag-trace" data-found={at >= done}>
      <p>
        <b>pytest --calls</b> assert (250, 958, 588) == (250, 966, 609)
      </p>
      <ol>
        {CALLS.map(([depth, call, result], index) => (
          <li key={index} data-shown={index < at} data-wrong={index === FOUND} style={{ paddingInlineStart: `${depth * 2}ch` }}>
            {call} <span>{'->'}</span> <b>{result}</b>
          </li>
        ))}
      </ol>
      <blockquote data-shown={at >= done}>
        <p>{ANSWER}</p>
        <footer>Qwen3.5 4B on a laptop, first answer</footer>
      </blockquote>
    </div>
  )
}
