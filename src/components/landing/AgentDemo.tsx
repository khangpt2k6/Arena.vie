import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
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
  /** Backticks mark inline code. */
  | { kind: 'think'; text: string }
  | { kind: 'diff'; path: string; minus: string; plus: string }
  | { kind: 'score'; verdict: string; rows: [string, number][] }

const SCRIPT: Step[] = [
  { kind: 'you', text: 'Standard fares come out a few cents low, XL is fine. Find the root cause, do not patch the caller.' },
  { kind: 'tool', name: 'read_file', arg: 'README.md', note: 'spec: amounts are whole cents' },
  { kind: 'tool', name: 'read_file', arg: 'rides/pricing.py' },
  { kind: 'tool', name: 'read_file', arg: 'rides/money.py' },
  {
    kind: 'think',
    text: '`to_cents` does `int(float("1.15") * 100)`, which is 114.999... and truncates to 114. XL rates happen to survive the float.',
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
/** Typing speed: characters per tick, and the tick. */
const TYPE_CHARS = 2
const TYPE_MS = 24

/** How many characters of a step type out: the prompt, the agent's thought, the line it writes. */
function typable(step: Step | undefined): number {
  if (!step) return 0
  if (step.kind === 'you') return step.text.length
  if (step.kind === 'think') return step.text.replace(/`/g, '').length
  if (step.kind === 'diff') return step.plus.length
  return 0
}

/** Text with `code` spans, cut after `upTo` visible characters. */
function Inline({ text, upTo }: { text: string; upTo?: number }) {
  let left = upTo ?? Number.POSITIVE_INFINITY
  return (
    <>
      {text.split('`').map((part, index) => {
        if (left <= 0) return null
        const shown = part.slice(0, left)
        left -= part.length
        return index % 2 ? <code key={index}>{shown}</code> : <span key={index}>{shown}</span>
      })}
    </>
  )
}

function Caret() {
  return <span className="l-caret" aria-hidden="true" />
}

/** One line of the log. `typed` is how much of it has typed out so far; absent, it is all there. */
function Line({ step, index, typed }: { step: Step; index: number; typed?: number }) {
  const style = { '--d': `${index * 30}ms` } as CSSProperties
  const typing = typed !== undefined
  switch (step.kind) {
    case 'you':
      return (
        <li className="l-agent-line l-agent-you" style={style}>
          <span className="l-agent-who">you</span>
          <span>{typing ? step.text.slice(0, typed) : step.text}</span>
          {typing && <Caret />}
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
          <Inline text={step.text} upTo={typed} />
          {typing && <Caret />}
        </li>
      )
    case 'diff':
      return (
        <li className="l-agent-line l-agent-diff" style={style}>
          <div className="l-agent-diff-head">
            <span className="l-agent-fn">write_file</span>
            <span className="l-agent-arg">{step.path}</span>
            {typing ? <span className="l-agent-proposed">Proposed</span> : <span className="l-agent-accept">Accepted by you</span>}
          </div>
          <code className="l-agent-minus">- {step.minus}</code>
          <code className="l-agent-plus">
            + {typing ? step.plus.slice(0, typed) : step.plus}
            {typing && <Caret />}
          </code>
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
 * scorecard. The prompt, the agent's reasoning and the line it writes type
 * out as they would live. It plays only while on screen, and under reduced
 * motion it is the finished transcript, still.
 */
export function AgentDemo() {
  const box = useRef<HTMLDivElement>(null)
  const inView = useInView(box, 0.2)
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(1)
  const [typed, setTyped] = useState(0)

  // Type the newest line out if it types, then wait a beat and add the next.
  useEffect(() => {
    if (reduced || !inView) return
    const full = typable(SCRIPT[shown - 1])
    if (typed < full) {
      const timer = window.setTimeout(() => setTyped(Math.min(full, typed + TYPE_CHARS)), TYPE_MS)
      return () => window.clearTimeout(timer)
    }
    const done = shown >= SCRIPT.length
    const timer = window.setTimeout(
      () => {
        setShown(done ? 1 : shown + 1)
        setTyped(0)
      },
      done ? HOLD_MS : full ? 650 : STEP_MS,
    )
    return () => window.clearTimeout(timer)
  }, [shown, typed, inView, reduced])

  const count = reduced ? SCRIPT.length : shown
  const typingNow = !reduced && typed < typable(SCRIPT[count - 1])
  const working = !reduced && count < SCRIPT.length && !typingNow

  // The log fills from the top and, once it outgrows the frame on a narrow
  // screen, follows the newest line, fading what scrolled off under the top.
  const log = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => {
    const node = log.current
    if (!node) return
    node.scrollTop = node.scrollHeight
    node.dataset.scrolled = String(node.scrollTop > 0)
  }, [count, working, typed])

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
            <Line key={index} step={step} index={index} typed={typingNow && index === count - 1 ? typed : undefined} />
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
