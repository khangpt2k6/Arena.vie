import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode, RefObject } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { highlightJavaScript } from '../../lib/highlight'
import { splitHighlighted } from '../../lib/review'
import { Lamps } from '../dashboard/Lamps'
import { PITCH } from './led/matrix'
import { FONT, amber, lit } from './led/scenes'
import type { Scene } from './led/scenes'
import { useInView } from './motion'
import { CODE, FRAMES, LAST, ROWS, TITLE, noteClock, sessionClock } from './roomScript'
import type { Frame, Seat } from './roomScript'
import './roomScene.css'

const NAMES: Record<Seat, string> = { candidate: 'Candidate', interviewer: 'Interviewer' }

/** How long the finished scene stands before it starts over. */
const HOLD_MS = 5200

const Row = memo(function Row({ html }: { html: string }) {
  return <span className="l-room-row" dangerouslySetInnerHTML={{ __html: html }} />
})

/** The room's code on the slab's own lamps, in two groups of three the way it is read out. */
function CodeLamps() {
  return (
    <svg className="l-room-lamps" viewBox={`0 0 ${27 * PITCH} ${5 * PITCH}`}>
      {Array.from(CODE).flatMap((letter, index) =>
        FONT[letter].flatMap((bits, row) =>
          [0, 1, 2]
            .filter((col) => bits & (4 >> col))
            .map((col) => (
              <circle
                key={`${index}.${row}.${col}`}
                cx={(index * 4 + (index > 2 ? 4 : 0) + col + 0.5) * PITCH}
                cy={(row + 0.5) * PITCH}
                r={3}
              />
            )),
        ),
      )}
    </svg>
  )
}

/** Who is talking, as a wave of lamps in the seat's colour. A line when nobody is. */
function voice(speaker: { current: Seat | null }): Scene {
  let level = 0
  let ink = lit
  return (g, t, w, h) => {
    level += ((speaker.current ? 1 : 0) - level) * 0.12
    if (speaker.current) ink = speaker.current === 'candidate' ? amber : lit
    const middle = (h - 1) / 2
    for (let x = 0; x < w; x++) {
      const swell = Math.sin((Math.PI * (x + 0.5)) / w)
      const wave = Math.abs(Math.sin(t * 6.4 + x * 0.83) * 0.6 + Math.sin(t * 3.7 - x * 0.31) * 0.5)
      const reach = Math.round(level * swell * wave * middle)
      for (let y = -reach; y <= reach; y++) {
        g.fillStyle = ink(reach ? 1 - (Math.abs(y) / (middle + 1)) * 0.7 : 0.3 * swell)
        g.fillRect(x, middle + y, 1, 1)
      }
    }
  }
}

/** One person's screen: the shared editor as they see it, and what only they have beside it. */
function Screen({
  seat,
  frame,
  rows,
  caret,
  children,
}: {
  seat: Seat
  frame: Frame
  rows: string[]
  caret: RefObject<HTMLElement | null>
  children?: ReactNode
}) {
  const [line, column] = frame.caret
  const place = { '--line': line, '--col': column } as CSSProperties
  return (
    <div className="l-room-screen" data-seat={seat}>
      <div className="l-room-bar">
        <span className="l-room-live">Live</span>
        <b>{TITLE}</b>
        <span className="l-room-clock">{sessionClock(frame.at)}</span>
        <span className="l-room-who">{NAMES[seat]}</span>
      </div>
      <div className="l-room-code">
        {frame.marked !== null && (
          <i
            className="l-room-marked"
            data-name={seat === 'candidate' ? NAMES.interviewer : undefined}
            style={{ '--line': frame.marked, '--from': 6, '--len': frame.lines[frame.marked].length - 6 } as CSSProperties}
          />
        )}
        {rows.map((html, index) => (
          <Row key={index} html={html} />
        ))}
        {/* Your own caret has no name on it. */}
        <i ref={caret} className="l-room-caret" data-name={seat === 'interviewer' ? NAMES.candidate : undefined} style={place} />
      </div>
      {children}
    </div>
  )
}

/** A keystroke on its way from one screen to the other: a bright dot with two behind it. */
function send(layer: HTMLElement, from: Element, to: Element, seat: Seat) {
  const box = layer.getBoundingClientRect()
  const point = (node: Element) => {
    const { left, top, height } = node.getBoundingClientRect()
    return [left - box.left, top - box.top + height / 2]
  }
  const [x0, y0] = point(from)
  const [x1, y1] = point(to)
  const lift = Math.min(90, Math.abs(x1 - x0) * 0.22)
  const path = `path("M${x0} ${y0} Q${(x0 + x1) / 2} ${Math.min(y0, y1) - lift} ${x1} ${y1}")`
  for (let tail = 0; tail < 3; tail++) {
    const dot = document.createElement('i')
    dot.dataset.seat = seat
    dot.dataset.tail = String(tail)
    dot.style.offsetPath = path
    layer.append(dot)
    const run = dot.animate(
      [
        { offsetDistance: '0%', opacity: 0 },
        { opacity: 1, offset: 0.12 },
        { opacity: 1, offset: 0.86 },
        { offsetDistance: '100%', opacity: 0 },
      ],
      { duration: 460, delay: tail * 32, easing: 'cubic-bezier(0.3, 0, 0.25, 1)', fill: 'both' },
    )
    run.onfinish = run.oncancel = () => dot.remove()
  }
}

/**
 * Both ends of a mock interview at once. What the candidate types turns up on
 * the interviewer's screen, what the interviewer selects turns up on the
 * candidate's, and the notes never cross.
 *
 * It plays only while it is on screen (roomScript.ts has the script). Under
 * reduced motion it is the last moment, still.
 */
export function RoomScene() {
  const box = useRef<HTMLDivElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  const theirs = useRef<HTMLElement>(null)
  const yours = useRef<HTMLElement>(null)
  const playing = useInView(box, 0.25)
  const reduced = useReducedMotion()
  const [index, setIndex] = useState(0)
  const frame = FRAMES[reduced ? LAST : index]
  const speaker = useRef<Seat | null>(null)
  speaker.current = frame.speaking
  const [wave] = useState(() => voice(speaker))

  useEffect(() => {
    if (reduced || !playing) return
    const timer = window.setTimeout(
      () => setIndex(index === LAST ? 0 : index + 1),
      index === LAST ? HOLD_MS : FRAMES[index + 1].at - FRAMES[index].at,
    )
    return () => window.clearTimeout(timer)
  }, [index, playing, reduced])

  useLayoutEffect(() => {
    if (reduced || !frame.sends || !layer.current || !theirs.current || !yours.current) return
    const [from, to] = frame.sends === 'candidate' ? [theirs, yours] : [yours, theirs]
    send(layer.current, from.current!, to.current!, frame.sends)
  }, [frame, reduced])

  const rows = useMemo(() => {
    const lines = splitHighlighted(highlightJavaScript(frame.lines.join('\n')))
    return Array.from({ length: ROWS }, (_, row) => lines[row] ?? '')
  }, [frame.lines])

  return (
    <div ref={box} className="l-room">
      <p className="sr-only">
        An example of a room, seen from both seats. The candidate&apos;s code appears on the interviewer&apos;s screen as
        it is typed. The interviewer selects a line, the candidate finds the mistake in it and fixes it, and the
        interviewer&apos;s notes stay on the interviewer&apos;s screen.
      </p>
      <div className="l-room-stage" aria-hidden="true">
        <CodeLamps />
        <div className="l-room-voice">
          <Lamps scene={wave} live={playing} />
        </div>
        <Screen seat="candidate" frame={frame} rows={rows} caret={theirs} />
        <Screen seat="interviewer" frame={frame} rows={rows} caret={yours}>
          <div className="l-room-side">
            <div className="l-room-call">
              {(['interviewer', 'candidate'] as const).map((seat) => (
                <span key={seat} data-seat={seat} data-speaking={frame.speaking === seat}>
                  <svg viewBox="0 0 24 24">
                    <circle cx="12" cy="9" r="4.1" />
                    <path d="M4.2 21c.5-4.6 3.6-7 7.8-7s7.3 2.4 7.8 7z" />
                  </svg>
                </span>
              ))}
            </div>
            <div className="l-room-notes">
              <p>
                Notes <span>Private</span>
              </p>
              <ol>
                {frame.notes.map((note) => (
                  <li key={note.at}>
                    <time>{noteClock(note.at)}</time>
                    {note.text}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Screen>
        <div ref={layer} className="l-room-sent" />
      </div>
    </div>
  )
}
