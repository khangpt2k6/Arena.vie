import { useEffect, useState } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { track } from '../../lib/analytics'
import { formatDuration } from '../../lib/clock'
import type { Call } from '../../lib/queue/call'
import { dayOf, withoutDailies } from '../../lib/queue/daily'
import type { Bank } from '../../lib/queue/order'
import { INCIDENTS, isOver, shiftDeck, startShift, take, timeLeft } from '../../lib/queue/shift'
import type { Shift } from '../../lib/queue/shift'
import { act, getQueue } from '../../lib/queue/store'
import { THEME_LABELS } from '../../problems/diffs/types'
import type { DiffPuzzle } from '../../problems/diffs/types'
import { Brief } from './Brief'
import { Pane } from './Pane'
import { PullRequest } from './PullRequest'
import { Stack, useStack } from './Stack'
import { Decide, Next, Slab, arrive } from './parts'
import { useKeys } from './useKeys'

/** How long the answer stays on a card before it leaves. */
const FLASH_MS = 480
/** From here on the clock is red. */
const LOW_MS = 15_000

/** Three minutes on call. Nothing here moves the rating. */
export function ShiftMode({ bank, onSettled }: { bank: Bank; onSettled: () => void }) {
  const [deck, setDeck] = useState<DiffPuzzle[]>()
  const [over, setOver] = useState<{ shift: Shift; best: number }>()

  const start = () => {
    setOver(undefined)
    setDeck(shiftDeck(withoutDailies(bank, dayOf(new Date())), getQueue().met, String(Date.now())))
  }
  const finish = (shift: Shift) => {
    const best = getQueue().bestShift
    act({ type: 'shift', handled: shift.handled })
    track('queue_shift_ended', { handled: shift.handled })
    setOver({ shift, best })
    onSettled()
  }

  if (deck && !over) return <OnCall deck={deck} onOver={finish} />
  if (over) return <Report bank={bank} {...over} onAgain={start} />
  return <Door onStart={start} />
}

function Door({ onStart }: { onStart: () => void }) {
  return (
    <div className="q-stack">
      <Slab title="Three minutes on call." onEnter={onStart}>
        <p>Merge or send back, as many as you can.</p>
        <p className="q-facts">
          <span>3 bugs merged and it is over</span>
          <span>A good one sent back costs 10 seconds</span>
        </p>
        <div>
          <Next onClick={onStart}>Start</Next>
        </div>
      </Slab>
    </div>
  )
}

function OnCall({ deck, onOver }: { deck: DiffPuzzle[]; onOver: (shift: Shift) => void }) {
  const still = useReducedMotion()
  const [now, setNow] = useState(() => Date.now())
  const [shift, setShift] = useState(() => startShift(now))
  /** The call just made, while its answer is on the card. */
  const [made, setMade] = useState<{ at: number; verdict: Call['verdict'] }>()
  const stack = useStack(() => 0)
  const at = stack.cards[stack.cards.length - 1].item
  const over = isOver(shift, now)

  useEffect(() => {
    arrive(stack.box.current)
    const timer = setInterval(() => setNow(Date.now()), 200)
    return () => clearInterval(timer)
  }, [stack.box])

  const decide = (verdict: Call['verdict']) => {
    if (over || made?.at === at) return
    const puzzle = deck[at]
    act({ type: 'answer', id: puzzle.id, score: verdict === puzzle.verdict ? 1 : 0, at: Date.now() })
    setShift(take(shift, puzzle, verdict))
    setMade({ at, verdict })
  }
  useKeys(true, (key) => {
    if (key === 'm') decide('merge')
    else if (key === 'r') decide('reject')
    return key === 'm' || key === 'r'
  })

  // The last answer gets its moment too, and then the shift is over.
  useEffect(() => {
    const isAnswered = made?.at === at
    if (!isAnswered && !over) return
    const timer = setTimeout(
      () => (over ? onOver(shift) : made && stack.deal((at + 1) % deck.length, made.verdict)),
      isAnswered ? FLASH_MS * (still || over ? 1.6 : 1) : 0,
    )
    return () => clearTimeout(timer)
    // The clock ticks five times a second. It must not start the wait again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [made, at, over])

  const left = timeLeft(shift, now)
  return (
    <Stack stack={stack} behind={2}>
      {(place) => {
        const puzzle = deck[place]
        return (
          <div className="q-frame">
            <article className="q-pr" tabIndex={-1} aria-label={`Pull request: ${puzzle.title}`}>
              <Brief puzzle={puzzle} />
              <Pane puzzle={puzzle} />
              <Decide
                onSend={() => decide('reject')}
                onMerge={() => decide('merge')}
                flash={made?.at === place && <Flash puzzle={puzzle} verdict={made.verdict} />}
              >
                <p className="q-hud">
                  <b data-low={left < LOW_MS}>{formatDuration(left)}</b>
                  <span role="img" aria-label={`${shift.incidents.length} of ${INCIDENTS} incidents`} className="q-incidents">
                    {Array.from({ length: INCIDENTS }, (_, spot) => (
                      <i key={spot} data-on={spot < shift.incidents.length} />
                    ))}
                  </span>
                  <span>{shift.handled} right</span>
                </p>
              </Decide>
            </article>
          </div>
        )
      }}
    </Stack>
  )
}

function Flash({ puzzle, verdict }: { puzzle: DiffPuzzle; verdict: Call['verdict'] }) {
  const right = verdict === puzzle.verdict
  return (
    <p className="q-flash" role="status" data-right={right}>
      <span className="q-lamps" />
      {!right && verdict === 'merge' && <span className="q-alarm" />}
      {right ? 'Right.' : verdict === 'merge' ? 'That shipped a bug.' : 'It was fine. 10\u00a0seconds\u00a0gone.'}
    </p>
  )
}

/** How the shift went, and the bugs that got through, each with its proof. */
function Report({ bank, shift, best, onAgain }: { bank: Bank; shift: Shift; best: number; onAgain: () => void }) {
  const [open, setOpen] = useState<DiffPuzzle>()
  /** The last one opened. The focus goes back to it. */
  const [seen, setSeen] = useState<DiffPuzzle>()
  if (open) {
    return (
      <div key={open.id} ref={arrive} className="q-stack">
        <PullRequest puzzle={open} answered={{ verdict: 'merge' }} keys>
          <Next onClick={() => setOpen(undefined)}>Back to the shift</Next>
        </PullRequest>
      </div>
    )
  }
  const { handled, incidents } = shift
  const through = [...new Set(incidents)].flatMap((id) => bank.find((puzzle) => puzzle.id === id) ?? [])
  return (
    <div ref={seen ? undefined : arrive} className="q-stack">
      <Slab title={`${handled} handled right.`} alarm={incidents.length >= INCIDENTS} onEnter={onAgain}>
        <p>
          {best > 0 && (handled > best ? 'Your best so far. ' : `Your best is ${best}. `)}
          {incidents.length >= INCIDENTS ? 'Three bugs got through, and that ends a shift.' : 'Time is up.'}
        </p>
        {through.length > 0 && (
          <ul className="q-through">
            {through.map((puzzle) => (
              <li key={puzzle.id}>
                <button
                  type="button"
                  autoFocus={puzzle === seen}
                  onClick={() => {
                    setOpen(puzzle)
                    setSeen(puzzle)
                  }}
                >
                  <b>{puzzle.title}</b>
                  <span>{THEME_LABELS[puzzle.theme]}</span>
                  <span>See the proof</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div>
          <Next onClick={onAgain}>Go again</Next>
        </div>
      </Slab>
    </div>
  )
}
