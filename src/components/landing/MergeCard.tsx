import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { track } from '../../lib/analytics'
import type { Call } from '../../lib/queue/call'
import type { QueueState } from '../../lib/queue/state'
import { act, getQueue } from '../../lib/queue/store'
import { prewarm } from '../../lib/runtime'
import { opening } from '../../problems/diffs/opening'
import type { DiffPuzzle } from '../../problems/diffs/types'
import { PullRequest } from '../queue/PullRequest'
import type { Answer } from '../queue/PullRequest'
import { Stack, useStack } from '../queue/Stack'
import { Move } from '../queue/Standing'
import { Next, Slab } from '../queue/parts'

interface Answered {
  verdict: Call['verdict']
  before: QueueState
  after: QueueState
}

/** Somebody who looks at the card this long is reading it, so Python can start loading for the proof. */
const READING_MS = 3000

const nextOne = (): DiffPuzzle | undefined => opening.find(({ id }) => !(id in getQueue().met))

/** The opening three pull requests, with the merge queue itself after them. */
export default function MergeCard({ reading }: { reading: boolean }) {
  const navigate = useNavigate()
  const stack = useStack(nextOne)
  const [last, setLast] = useState<Answered | null>(null)

  useEffect(() => {
    if (!reading) return
    const timer = setTimeout(() => prewarm('python'), READING_MS)
    return () => clearTimeout(timer)
  }, [reading])

  const answer = ({ id, rating }: DiffPuzzle, { verdict, score }: Answer) => {
    const before = getQueue()
    setLast({ verdict, before, after: act({ type: 'answer', id, score, at: Date.now(), against: rating }) })
    track('landing_merge', { id, verdict, score })
  }
  const goOn = () => {
    const next = nextOne()
    if (next) return stack.deal(next, last?.verdict ?? 'merge')
    track('landing_cta', { cta: 'merge_queue' })
    navigate('/queue')
  }

  return (
    <Stack stack={stack} behind={2}>
      {(puzzle) =>
        puzzle ? (
          <PullRequest puzzle={puzzle} onAnswer={(made) => answer(puzzle, made)}>
            {last && <Move {...last} />}
            <Next onClick={goOn}>{nextOne() ? 'Next one' : 'Open the merge queue'}</Next>
          </PullRequest>
        ) : (
          <Slab title="Your queue is waiting.">
            <div>
              <Link to="/queue" className="q-go" onClick={() => track('landing_cta', { cta: 'merge_queue' })}>
                Open the merge queue
              </Link>
            </div>
          </Slab>
        )
      }
    </Stack>
  )
}
