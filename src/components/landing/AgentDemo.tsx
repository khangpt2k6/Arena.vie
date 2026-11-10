import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { BrowserFrame } from './BrowserFrame'
import { useInView } from './motion'

/*
 * Stage 1 of the AI Round: Ride Fares, played back as the agent works it.
 * Every line is true to that repository: the README, pricing.py and
 * money.py exist, to_cents really does `int(float(text) * 100)`, the fix is
 * the one in its solution, and the stage 1 tests are three of eleven. The
 * scorecard at the end is an example of the shape, not a recorded grade.
 */
type Step =
  | { kind: 'you'; text: string }
  | { kind: 'tool'; name: string; arg: string; note?: string }
  | { kind: 'think'; text: ReactNode }
  | { kind: 'diff'; path: string; minus: string; plus: string }
  | { kind: 'score'; verdict: string; rows: [string, number][] }

const SCRIPT: Step[] = [
  { kind: 'you', text: 'Standard fares come out a few cents low, XL is fine. Find the root cause, do not patch the caller.' },
  { kind: 'tool', name: 'read_file', arg: 'README.md', note: 'spec: amounts are whole cents' },
  { kind: 'tool', name: 'read_file', arg: 'rides/pricing.py' },
  { kind: 'tool', name: 'read_file', arg: 'rides/money.py' },
  {
    kind: 'think',
    text: (
      <>
        <code>to_cents</code> does <code>int(float("1.15") * 100)</code>, which is 114.999... and truncates to 114.
        XL rates happen to survive the float.
      </>
    ),
  },
  {
    kind: 'diff',
    path: 'rides/money.py',
    minus: 'return int(float(text.strip()) * 100)',
    plus: 'return round_half_up(Decimal(text.strip()) * 100)',
  },
  { kind: 'tool', name: 'run_command', arg: 'pytest -q -k stage1', note: '3 passed, 8 deselected' },
  {
    kind: 'score',
    verdict: 'Hire',
    rows: [
      ['Correctness', 4],
      ['Verification', 4],
      ['AI use', 3],
    ],
  },
]

const STEP_MS = 1150
const HOLD_MS = 5200

function Line({ step, index }: { step: Step; index: number }) {
  const style = { '--d': `${index * 30}ms` } as CSSProperties
  switch (step.kind) {
    case 'you':
      return (
        <li className="l-agent-line l-agent-you" style={style}>
          <span className="l-agent-who">you</span>
          <span>{step.text}</span>
        </li>
      )
    case 'tool':
      return (
        <li className="l-agent-line l-agent-tool" style={style}>
          <span className="l-agent-fn">{step.name}</span>
          <span className="l-agent-arg">{step.arg}</span>
          {step.note && <span className={step.name === 'run_command' ? 'l-agent-pass' : 'l-agent-note'}>{step.note}</span>}
        </li>
      )
    case 'think':
      return (
        <li className="l-agent-line l-agent-think" style={style}>
          <span className="l-agent-who">agent</span>
          <span>{step.text}</span>
        </li>
      )
    case 'diff':
      return (
        <li className="l-agent-line l-agent-diff" style={style}>
          <div className="l-agent-diff-head">
            <span className="l-agent-fn">write_file</span>
            <span className="l-agent-arg">{step.path}</span>
            <span className="l-agent-accept">Accepted by you</span>
          </div>
          <code className="l-agent-minus">- {step.minus}</code>
          <code className="l-agent-plus">+ {step.plus}</code>
        </li>
      )
    case 'score':
      return (
        <li className="l-agent-line l-agent-score" style={style}>
          <span className="l-agent-verdict">Scorecard: {step.verdict}</span>
          {step.rows.map(([label, score]) => (
            <span key={label} className="l-agent-dim">
              {label}
              <span className="l-agent-pips" aria-hidden="true">
                {[1, 2, 3, 4].map((pip) => (
                  <i key={pip} data-on={pip <= score} />
                ))}
              </span>
            </span>
          ))}
        </li>
      )
  }
}

/**
 * The hero's right side: an AI-assisted round in motion. The candidate gives
 * the agent a scoped task, the agent reads before it writes, the write waits
 * for the candidate's Accept, the tests run, and the round ends on a
 * scorecard. It plays only while on screen, and under reduced motion it is
 * the finished transcript, still.
 */
export function AgentDemo() {
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, 0.2)
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(1)

  useEffect(() => {
    if (reduced || !inView) return
    const done = shown >= SCRIPT.length
    const timer = window.setTimeout(() => setShown(done ? 1 : shown + 1), done ? HOLD_MS : STEP_MS)
    return () => window.clearTimeout(timer)
  }, [shown, inView, reduced])

  const count = reduced ? SCRIPT.length : shown
  const working = !reduced && count < SCRIPT.length

  // The log fills from the top and, once it outgrows the frame on a narrow
  // screen, follows the newest line, fading what scrolled off under the top.
  const log = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    const node = log.current
    if (!node) return
    node.scrollTop = node.scrollHeight
    node.dataset.scrolled = String(node.scrollTop > 0)
  }, [count, working])

  return (
    <BrowserFrame tone="night" title="AI Round: Ride Fares" ratio="16 / 11" className="l-stage-frame">
      <div ref={box} className="l-agent">
        <div className="l-agent-bar">
          <span className="l-agent-chip">Stage 1 of 3</span>
          <span className="l-agent-chip l-agent-chip-on">Agent mode</span>
          <span className="font-mono text-[11px] text-night-muted">41:20 left</span>
        </div>
        <p className="sr-only">
          An example AI-assisted round: the candidate asks the agent for the root cause of a fare bug, the agent
          reads the README, pricing.py and money.py, proposes a one line fix the candidate accepts, runs the stage 1
          tests, and the round ends on a scorecard.
        </p>
        <ol ref={log} className="l-agent-log" aria-hidden="true">
          {SCRIPT.slice(0, count).map((step, index) => (
            <Line key={index} step={step} index={index} />
          ))}
          {working && (
            <li className="l-agent-line l-agent-working">
              <span className="coach-typing">
                <i />
                <i />
                <i />
              </span>
            </li>
          )}
        </ol>
      </div>
    </BrowserFrame>
  )
}
