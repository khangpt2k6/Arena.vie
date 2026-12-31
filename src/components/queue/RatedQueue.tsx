import { useState } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import type { Call } from '../../lib/queue/call'
import { dayOf, withoutDailies } from '../../lib/queue/daily'
import { missed, nextUp } from '../../lib/queue/order'
import type { Bank } from '../../lib/queue/order'
import type { QueueState } from '../../lib/queue/state'
import { act, getQueue } from '../../lib/queue/store'
import type { DiffPuzzle } from '../../problems/diffs/types'
import { PullRequest } from './PullRequest'
import type { Answer } from './PullRequest'
import { Stack, useStack } from './Stack'
import { Move } from './Standing'
import { Next, Slab } from './parts'

interface Answered {
  id: string
  verdict: Call['verdict']
  before: QueueState
  after: QueueState
}

/**
 * The queue itself: one after another, near the player's rating, until there
 * are none left. A drill is the same with one kind of mistake in it. Knowing
 * which kind helps, so it is not rated.
 */
export function RatedQueue({ bank, drill, onSettled }: { bank: Bank; drill: boolean; onSettled: () => void }) {
  /** The second time through the ones that went wrong. It counts for nothing. */
  const [again, setAgain] = useState(false)
  const [last, setLast] = useState<Answered | null>(null)
  const pick = (replay: boolean): DiffPuzzle | null => {
    const { met, rating } = getQueue()
    if (replay) return missed(bank, met)[0] ?? null
    // The dailies of the coming week are left for the end, and today's for the very end.
    const today = dayOf(new Date())
    return nextUp(withoutDailies(bank, today), met, rating) ?? nextUp(withoutDailies(bank, today, 1), met, rating) ?? nextUp(bank, met, rating)
  }
  const stack = useStack(() => pick(false))

  const { met } = getQueue()
  const up = stack.cards[stack.cards.length - 1].item
  const waiting = (again ? missed(bank, met) : bank.filter(({ id }) => !(id in met))).filter((puzzle) => puzzle !== up)

  const answer = ({ id, rating }: DiffPuzzle, { verdict, score }: Answer) => {
    const before = getQueue()
    const after = act({ type: 'answer', id, score, at: Date.now(), against: drill ? undefined : rating })
    track('queue_answered', { id, score, mode: drill ? 'drill' : again ? 'again' : 'queue' })
    setLast({ id, verdict, before, after })
  }

  return (
    <Stack stack={stack} behind={up ? waiting.length : 0}>
      {(puzzle, isUp) =>
        puzzle ? (
          <PullRequest puzzle={puzzle} keys={isUp} onAnswer={(made) => answer(puzzle, made)} onSettled={onSettled}>
            {last?.id === puzzle.id &&
              (drill || puzzle.id in last.before.met ? (
                <p className="q-standing">{drill ? 'A drill, so not rated' : 'Not rated the second time'}</p>
              ) : (
                <Move {...last} />
              ))}
            <Next onClick={() => stack.deal(pick(again), last?.verdict ?? 'merge')} />
          </PullRequest>
        ) : (
          <End
            bank={bank}
            met={met}
            drill={drill}
            onAgain={() => {
              setAgain(true)
              stack.deal(pick(true), 'merge')
            }}
          />
        )
      }
    </Stack>
  )
}

/** Nothing new left. Says so, and offers the ones worth another look. */
function End({ bank, met, drill, onAgain }: { bank: Bank; met: QueueState['met']; drill: boolean; onAgain: () => void }) {
  const wrong = missed(bank, met).length
  const right = bank.filter(({ id }) => met[id]?.score > 0).length
  return (
    <Slab title="That is all of them." onEnter={wrong > 0 ? onAgain : undefined}>
      <p>
        {right} of {bank.length} right the first time.
      </p>
      <div>
        {wrong > 0 && <Next onClick={onAgain}>{wrong === 1 ? 'Take the wrong one again' : `Take the ${wrong} wrong ones again`}</Next>}
        <Link to={drill ? '/queue' : '/queue?mode=daily'} className="q-link">
          {drill ? 'All kinds' : 'Play the daily'}
        </Link>
      </div>
    </Slab>
  )
}

/** One pull request somebody linked to. */
export function Linked({ bank, id, onSettled }: { bank: Bank; id: string; onSettled: () => void }) {
  const puzzle = bank.find((entry) => entry.id === id)
  return (
    <div className="q-stack">
      {puzzle ? (
        <PullRequest puzzle={puzzle} keys onAnswer={({ score }) => act({ type: 'answer', id, score, at: Date.now() })} onSettled={onSettled}>
          <p className="q-standing">Opened from a link, so not rated</p>
          <Link to="/queue" data-next className="q-go">
            Go to the queue <kbd className="q-key">Enter</kbd>
          </Link>
        </PullRequest>
      ) : (
        <Slab title="There is no such pull request.">
          <div>
            <Link to="/queue" className="q-go">
              Go to the queue
            </Link>
          </div>
        </Slab>
      )}
    </div>
  )
}
