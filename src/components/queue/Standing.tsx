import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import type { Bank } from '../../lib/queue/order'
import { HIDDEN_FOR, ratingText } from '../../lib/queue/rating'
import { untilRated } from '../../lib/queue/state'
import type { QueueState } from '../../lib/queue/state'
import { seenInQueue, spotsOf } from '../../lib/spots'

/** One dot for each answer that goes into the first rating. */
function Pips({ left }: { left: number }) {
  const filled = HIDDEN_FOR - left
  return (
    <span className="q-pips" aria-hidden="true">
      {Array.from({ length: HIDDEN_FOR }, (_, at) => (
        <i key={at} data-on={at < filled} data-new={at === filled - 1} />
      ))}
    </span>
  )
}

/** What the question mark behind a rating means. */
const GUESS = 'Still a guess. It settles as you go.'

/** The rating, or how many answers it takes to get one. */
export function Standing({ state }: { state: QueueState }) {
  const left = untilRated(state)
  if (left > 0) return <p className="q-standing">{left} more until you get a rating</p>
  const rating = ratingText(state)
  return (
    <p className="q-standing">
      Rating <b title={rating.endsWith('?') ? GUESS : undefined}>{rating}</b>
    </p>
  )
}

/** A number on its way from one value to the next. */
function useRoll(from: number, to: number, ms = 800): number {
  const still = useReducedMotion()
  const [share, setShare] = useState(0)
  useEffect(() => {
    if (still) return
    const started = performance.now()
    let frame = requestAnimationFrame(function roll(now) {
      const next = Math.min(1, Math.max(0, (now - started) / ms))
      setShare(next)
      if (next < 1) frame = requestAnimationFrame(roll)
    })
    return () => cancelAnimationFrame(frame)
  }, [ms, still])
  return still ? to : from + (to - from) * (1 - (1 - share) ** 3)
}

/** What one answer did to the rating. */
export function Move({ before, after }: { before: QueueState; after: QueueState }) {
  const left = untilRated(after)
  const rating = useRoll(before.rating, after.rating)
  if (left > 0) {
    return (
      <p className="q-standing">
        <Pips left={left} />
        {left} more until you get a rating
      </p>
    )
  }
  const change = Math.round(after.rating) - Math.round(before.rating)
  return (
    <p className="q-standing">
      Rating <b>{ratingText({ ...after, rating })}</b>
      {/* The fifth answer is the first time the number shows. There is nothing to compare it with, and a question mark to explain. */}
      {untilRated(before) === 0 ? <span className="q-delta">{change < 0 ? change : `+${change}`}</span> : <span>{GUESS}</span>}
    </p>
  )
}

/** The bugs met so far by theme, the ones that let the most through first. One bug says nothing, so a theme needs two. Each opens a drill. */
export function Record({ bank, state }: { bank: Bank; state: QueueState }) {
  const spots = spotsOf(seenInQueue(bank, state.met)).filter(({ stopped, through }) => stopped + through > 1)
  if (!spots.length) return null
  return (
    <section className="q-record">
      <h2>Where bugs get past you</h2>
      <ul>
        {spots.map(({ theme, label, stopped, through }) => (
          <li key={theme}>
            <Link to={`/queue?theme=${theme}`}>{label}</Link>
            <span>
              {stopped} of {stopped + through} caught
            </span>
            <i style={{ '--share': stopped / (stopped + through) } as CSSProperties} />
          </li>
        ))}
      </ul>
    </section>
  )
}
