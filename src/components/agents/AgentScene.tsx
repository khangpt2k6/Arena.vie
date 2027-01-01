import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { highlightPython } from '../../lib/highlight'
import { PlayToggle } from '../landing/LoopVideo'
import { cross } from '../landing/crossing'
import { useInView } from '../landing/motion'
import { CODE, EDITS, FRAMES, LAST, TITLE } from './agentScript'
import type { Edit, Line } from './agentScript'

/** How long the finished scene stands before it starts over. */
const HOLD_MS = 5600
/** Lines the terminal has room for. The older ones scroll out. */
const LINES = 10

function TerminalLine({ line, typing }: { line: Line; typing: boolean }) {
  if (line.kind === 'tool')
    return (
      <li data-kind="tool">
        <b>{line.name}</b> {line.arg}
        {line.note && <span>{line.note}</span>}
      </li>
    )
  return (
    <li data-kind={line.kind} data-yes={line.kind === 'heard' ? line.yes : undefined}>
      {line.text}
      {typing && <i className="ag-caret" />}
    </li>
  )
}

function Diff({ edit, pressed }: { edit: Edit; pressed: Edit['answer'] | null }) {
  return (
    <div className="ag-edit">
      <p>
        <b>{edit.path}</b>
        <span>3 of 3 visible tests pass</span>
      </p>
      <pre>
        {edit.rows.map(([sign, text]) => (
          <code key={text} data-sign={sign} dangerouslySetInnerHTML={{ __html: highlightPython(text) }} />
        ))}
      </pre>
      <div className="ag-answers">
        <span data-down={pressed === 'reject'}>Reject</span>
        <span data-down={pressed === 'accept'} className="ag-yes">
          Accept
        </span>
      </div>
    </div>
  )
}

/**
 * The candidate's own agent in a round: a terminal on one side, the round on
 * the other, and every edit crossing over to be judged.
 *
 * It plays only while it is on screen and nobody paused it (agentScript.ts has
 * the script). Under reduced motion it is the last moment, still.
 */
export function AgentScene() {
  const box = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const terminal = useRef<HTMLOListElement>(null)
  const round = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)
  const playing = useInView(box, 0.25) && !paused && !reduced
  const [index, setIndex] = useState(0)
  const frame = FRAMES[reduced ? LAST : index]

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(
      () => setIndex(index === LAST ? 0 : index + 1),
      index === LAST ? HOLD_MS : FRAMES[index + 1].at - FRAMES[index].at,
    )
    return () => window.clearTimeout(timer)
  }, [index, playing])

  useLayoutEffect(() => {
    const line = terminal.current?.lastElementChild
    if (!playing || !frame.sends || !layer.current || !round.current || !line) return
    const at = round.current.querySelector('[data-down="true"], .ag-edit > p, .ag-code') ?? round.current
    if (frame.sends === 'agent') cross(layer.current, line, at, 'blue')
    else cross(layer.current, at, line, 'amber')
    // Only a new frame sends something, not a pause in the middle of one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frame])

  const edit = frame.edit === null ? null : EDITS[frame.edit]
  const lines = frame.lines.slice(-LINES)
  return (
    <div ref={box} className="ag-scene">
      <p className="sr-only">
        An example. In a terminal, the candidate tells their own agent to join the round with a code, and then to fix the
        first stage. Its first edit passes every visible test. In the browser the candidate turns it down, because it leaves
        the cause in place, and accepts the second one. The hidden tests agree with both answers.
      </p>
      <div className="ag-stage" aria-hidden="true">
        <div className="ag-term">
          <p>Your terminal</p>
          <ol ref={terminal}>
            {lines.map((line, at) => (
              <TerminalLine key={frame.lines.length - lines.length + at} line={line} typing={frame.typing && at === lines.length - 1} />
            ))}
          </ol>
        </div>
        <div ref={round} className="ag-round">
          <div className="ag-bar">
            <b>{TITLE}</b>
            <span data-on={frame.joined}>{frame.joined ? 'Your agent' : 'No agent yet'}</span>
          </div>
          {edit ? (
            <Diff edit={edit} pressed={frame.pressed} />
          ) : frame.graded ? (
            <ul className="ag-review">
              {EDITS.slice(0, frame.graded).map(({ path, answer, verdict }) => (
                <li key={path}>
                  <svg viewBox="0 0 20 20">
                    <circle cx="10" cy="10" r="10" />
                    <path d="M5.8 10.4l2.9 2.9 5.6-6.2" />
                  </svg>
                  <b>{answer === 'accept' ? 'Merged' : 'Turned down'}</b> {path}
                  <span>{verdict}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="ag-wait">
              {frame.joined ? <p>Its edits show up here.</p> : <p>Code for your agent</p>}
              <b className="ag-code" data-used={frame.joined}>
                {CODE}
              </b>
            </div>
          )}
        </div>
        <div ref={layer} className="crossing" />
      </div>
      <PlayToggle paused={paused} onToggle={() => setPaused((value) => !value)} what="the example" className="ag-play btn-icon press" />
    </div>
  )
}
