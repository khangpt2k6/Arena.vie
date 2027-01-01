import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { track } from '../../lib/analytics'
import { formatDuration } from '../../lib/clock'
import { siteOrigin } from '../../lib/desktop'
import { dailyFor, dayOf, isPlayed, longDate, shareText } from '../../lib/queue/daily'
import type { Bank } from '../../lib/queue/order'
import type { Daily as Played } from '../../lib/queue/state'
import { act, getQueue } from '../../lib/queue/store'
import { PullRequest } from './PullRequest'
import { Slab } from './parts'

/** The date here. A tab left open overnight finds out when somebody comes back to it. */
export function useToday(): string {
  const [today, setToday] = useState(() => dayOf(new Date()))
  useEffect(() => {
    const look = () => setToday(dayOf(new Date()))
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [])
  return today
}

function Share({ played }: { played: Played }) {
  const [label, setLabel] = useState('Share')
  const copy = async () => {
    try {
      const url = `${siteOrigin()}${import.meta.env.BASE_URL}queue?mode=daily`
      await navigator.clipboard.writeText(shareText({ ...played, right: played.score > 0, url }))
      setLabel('Copied')
      track('queue_daily_shared')
    } catch {
      setLabel('Could not copy')
    }
  }
  return (
    <button type="button" data-next className="q-go" onClick={copy}>
      <span aria-live="polite">{label}</span>
    </button>
  )
}

/** One pull request a day, the same for everybody. `day` is the key, so tomorrow starts clean. */
export function Daily({ bank, day, onSettled }: { bank: Bank; day: string; onSettled: () => void }) {
  const [before] = useState(() => {
    const { daily } = getQueue()
    return isPlayed(day, daily) ? daily : null
  })
  const [played, setPlayed] = useState(before)
  /** Another tab was first. Its answer is the one that counts. */
  const [late, setLate] = useState(false)
  // The one that was played, even if the bank has changed since and today would now be another.
  const [puzzle] = useState(() => (before ? bank.find(({ id }) => id === before.id) : dailyFor(bank, day)))

  return (
    <div className="q-stack">
      {puzzle ? (
        <PullRequest
          puzzle={puzzle}
          answered={before ?? undefined}
          keys
          clock={`oop-arena.queue.clock.${day}`}
          onAnswer={(made) => {
            setLate(isPlayed(day, getQueue().daily))
            setPlayed(act({ type: 'daily', answer: { ...made, day, id: puzzle.id }, at: Date.now() }).daily)
            track('queue_answered', { id: puzzle.id, score: made.score, mode: 'daily' })
          }}
          onSettled={onSettled}
        >
          {played && (
            <>
              <p className="q-standing">{late ? 'You had played it already. The first call counts.' : `Called in ${formatDuration(played.ms)}. Next one at midnight.`}</p>
              <div className="q-ways">
                <Share played={played} />
                <Link to="/queue" className="q-link">
                  To the queue
                </Link>
              </div>
            </>
          )}
        </PullRequest>
      ) : (
        <Slab title={longDate(day)}>
          <p>You have played this one. Next one at midnight.</p>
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
