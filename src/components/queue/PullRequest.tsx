import { useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { culpritLine, fixHunk, scoreCall } from '../../lib/queue/call'
import type { Call, Score } from '../../lib/queue/call'
import { THEME_LABELS } from '../../problems/diffs/types'
import type { DiffPuzzle } from '../../problems/diffs/types'
import { DiffView } from '../diff/DiffView'
import type { LineNote } from '../diff/DiffView'
import { Coded } from '../replay/Coded'
import { Brief } from './Brief'
import type { Mood } from './Brief'
import { Pane } from './Pane'
import { Decide } from './parts'
import { Terminal } from './Terminal'
import { JUST_UP_MS, useKeys } from './useKeys'
import { useStopwatch } from './useStopwatch'
import './queue.css'

export interface Answer extends Call {
  score: Score
  /** How long the call took. */
  ms: number
}

/** Read it, point at the line when it goes back, watch the proof, get the answer. */
type Step = 'read' | 'point' | 'proof' | 'answer'

/** Whether the code scrolls in a pane of its own. On a phone it scrolls with the page. */
const isPane = (code: Element) => getComputedStyle(code).overflowY === 'auto'

function outcome(puzzle: DiffPuzzle, call: Call): { word: string; detail: string; tone: 'right' | 'shipped' | 'wrong'; mood: Mood } {
  const line = culpritLine(puzzle)
  if (puzzle.verdict === 'merge') {
    return call.verdict === 'merge'
      ? { word: 'Right call.', detail: 'There is nothing wrong with it.', tone: 'right', mood: 'hop' }
      : { word: 'That one was fine.', detail: 'Rook got this one right.', tone: 'wrong', mood: 'hop' }
  }
  const where = `It goes wrong on line ${line}`
  if (call.verdict === 'merge') return { word: 'That shipped a bug.', detail: `${where}.`, tone: 'shipped', mood: 'droop' }
  return scoreCall(puzzle, call) === 1
    ? { word: 'Right call.', detail: `${where}.`, tone: 'right', mood: 'topple' }
    : { word: 'Right call, wrong line.', detail: call.line ? `${where}, not ${call.line}.` : `${where}.`, tone: 'right', mood: 'topple' }
}

/** Why it is wrong, under the line where it is, with the repair. */
function Reason({ puzzle }: { puzzle: DiffPuzzle }) {
  const { before, after } = fixHunk(puzzle)
  return (
    <div className="q-note">
      <p>
        <Coded text={puzzle.why} />
      </p>
      <p className="q-note-label">The fix</p>
      <DiffView path={puzzle.path} before={before} after={after} numbers={false} className="q-fix" />
    </div>
  )
}

/**
 * One pull request, from the first look to the proof. It keeps no score and
 * stores nothing, so it can stand on any page: `<PullRequest puzzle={puzzle} />`.
 */
export function PullRequest({
  puzzle,
  answered,
  onAnswer,
  onSettled,
  keys = false,
  clock,
  folded,
  children,
}: {
  puzzle: DiffPuzzle
  /** An answer given before. Opens at the end, with nothing left to decide. */
  answered?: Call
  /** The call is made and cannot be taken back. Nothing has been shown yet. */
  onAnswer?: (answer: Answer) => void
  /** The answer is on the screen. */
  onSettled?: () => void
  /** Whether M, R and Enter work from anywhere on the page. */
  keys?: boolean
  /** A name for the clock, when the time matters enough to outlive a reload. */
  clock?: string
  /** How many unchanged lines in a row start folded away, where there is little room. */
  folded?: number | false
  /** What stands under the answer. A `data-next` button in it gets the focus and the Enter key. */
  children?: ReactNode
}) {
  const [step, setStep] = useState<Step>(answered ? 'answer' : 'read')
  const [call, setCall] = useState<Call | undefined>(answered)
  const [line, setLine] = useState<number>()
  const [hurry, setHurry] = useState(answered !== undefined)
  /** Whether the buttons name their keys. A card on its way out has lost them, but should not change on the way. */
  const [hints] = useState(keys)
  const root = useRef<HTMLDivElement>(null)
  const still = useReducedMotion()
  const time = useStopwatch(clock)

  // Every step puts something new right where the last button was: Merge where Next was, Back where Send back was,
  // Next where the proof was. The second half of a double click must not press what nobody has seen yet.
  const since = useRef(performance.now())
  const isJustUp = () => performance.now() - since.current < JUST_UP_MS
  const go = (next: Step) => {
    since.current = performance.now()
    setStep(next)
  }

  const decide = (made: Call) => {
    setCall(made)
    go('proof')
    onAnswer?.({ ...made, score: scoreCall(puzzle, made), ms: time() })
  }
  const merge = () => !isJustUp() && decide({ verdict: 'merge' })
  const send = () => !isJustUp() && go('point')
  const back = () => !isJustUp() && go('read')
  const confirm = () => line !== undefined && decide({ verdict: 'reject', line })
  const skip = () => !isJustUp() && setHurry(true)
  const settle = () => {
    if (step !== 'proof') return
    go('answer')
    onSettled?.()
  }

  /** Stops a click on something that has only just come up. */
  const tooSoon = (event: MouseEvent) => {
    if (!isJustUp()) return
    event.stopPropagation()
    event.preventDefault()
  }

  useKeys(keys, (key) => {
    if (step === 'read' && key === 'm') merge()
    else if (step === 'read' && key === 'r') send()
    else if (step === 'point' && key === 'escape') back()
    else if (step === 'point' && key === 'enter') confirm()
    else if (step === 'proof' && key === 'enter') skip()
    else if (step === 'answer' && key === 'enter') root.current?.querySelector<HTMLElement>('[data-next]')?.click()
    else return false
    return true
  })

  // The arrow keys work on the diff while it has the focus.
  useEffect(() => {
    if (step === 'point') root.current?.querySelector<HTMLElement>('.q-code [role="group"]')?.focus({ preventScroll: true })
  }, [step])

  const culprit = culpritLine(puzzle)
  useEffect(() => {
    if (step !== 'answer' || !root.current) return
    if (!answered) root.current.querySelector<HTMLElement>('[data-next]')?.focus({ preventScroll: true })
    const code = root.current.querySelector('.q-code')
    const spot = code?.querySelector(culprit === undefined ? '.q-fine' : `[data-line="${culprit}"]`)
    if (!code || !spot) return
    const behavior = still || answered ? 'auto' : 'smooth'
    const scrollPane = (how: ScrollBehavior) => {
      // A line or two above it stays in view, fewer where there is little room for the reason under it.
      const above = code.clientHeight / 10
      code.scrollTo({ top: code.scrollTop + spot.getBoundingClientRect().top - code.getBoundingClientRect().top - above, behavior: how })
    }
    let wasPane = isPane(code)
    if (wasPane) scrollPane(behavior)
    // An old answer opens at the top of the card, not in the middle of it.
    else if (!answered) spot.scrollIntoView({ block: 'start', behavior })
    // Given more room, the code gets a pane of its own, and that one starts at the top of the file.
    const room = new ResizeObserver(() => {
      if (isPane(code) === wasPane) return
      wasPane = !wasPane
      if (wasPane) scrollPane('auto')
    })
    room.observe(code)
    return () => room.disconnect()
  }, [answered, culprit, step, still])

  const notes = useMemo<LineNote[]>(() => {
    if (step !== 'answer') return []
    const pointed = call?.line !== undefined && call.line !== culprit ? [{ line: call.line, tone: 'plain' as const, body: <p className="q-pointed">You pointed here.</p> }] : []
    return culprit === undefined ? pointed : [{ line: culprit, tone: 'bad', body: <Reason puzzle={puzzle} /> }, ...pointed]
  }, [call, culprit, puzzle, step])

  const end = step === 'answer' && call ? outcome(puzzle, call) : null
  const code = line === undefined ? '' : puzzle.after.split('\n')[line - 1].trim()

  return (
    <div ref={root} className="q-frame" data-keys={hints}>
      <article className="q-pr" tabIndex={-1} data-step={step} aria-label={`Pull request: ${puzzle.title}`}>
        <Brief puzzle={puzzle} mood={end?.mood} />
        <Pane
          puzzle={puzzle}
          step={step}
          notes={notes}
          picked={step === 'point' ? line : undefined}
          onPick={step === 'point' ? setLine : undefined}
          folded={folded}
          top={
            end &&
            culprit === undefined && (
              <p className="q-fine">
                <Coded text={puzzle.why} />
              </p>
            )
          }
        />

        {step === 'read' && (
          <Decide onSend={send} onMerge={merge}>
            The tests pass. Does it do what was asked?
          </Decide>
        )}
        {step === 'point' && (
          <div className="q-foot">
            <p className="q-say" aria-live="polite">
              <b>{line === undefined ? 'Point at the line.' : `Line ${line}`}</b>
              {code && <code>{code}</code>}
            </p>
            <button type="button" className="btn-outline q-undo" onClick={back}>
              Back <kbd className="q-key">Esc</kbd>
            </button>
            <button type="button" className="q-btn q-send" disabled={line === undefined} onClick={confirm}>
              Send back <kbd className="q-key">Enter</kbd>
            </button>
          </div>
        )}
        {call && (step === 'proof' || step === 'answer') && (
          <div className="q-plate" data-lands={!answered} onClick={step === 'proof' ? skip : undefined}>
            <span className="q-lamps" />
            {end && end.tone !== 'wrong' && <span className={end.tone === 'right' ? 'q-flood' : 'q-alarm'} />}
            <span className="q-ripple" />
            <Terminal puzzle={puzzle} hurry={hurry} onDone={settle} />
            <div className="q-verdict" aria-live="polite">
              <p key={step} className="q-word" data-new={end !== null && !answered}>
                {end?.word ?? (call.verdict === 'merge' ? 'Merged.' : 'Sent back.')}
              </p>
              {end && (
                <p className="q-detail">
                  {end.detail}{' '}
                  <span>
                    Rated {puzzle.rating}. <span className="q-theme">Theme: {THEME_LABELS[puzzle.theme]}.</span>
                  </span>
                </p>
              )}
              {end && children && (
                <div className="q-after" onClickCapture={tooSoon}>
                  {children}
                </div>
              )}
            </div>
          </div>
        )}
      </article>
    </div>
  )
}
