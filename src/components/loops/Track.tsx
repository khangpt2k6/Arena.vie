import type { CSSProperties } from 'react'
import type { LoopRound } from '../../data/loops/types'
import { USUAL_MINUTES, lengthText, minutesOf } from '../../lib/loops/length'
import { outcomeOf } from '../../lib/loops/play'
import type { Outcome } from '../../lib/loops/play'
import type { RoundRun } from '../../lib/loops/state'
import { KINDS } from './kinds'
import './loops.css'

const MINUTE = 60_000

const WORDS: Record<Outcome, string> = { cleared: 'Cleared', part: 'Part of it', none: 'Not solved', talked: 'Answered', unplayed: 'Not played' }

/** 75 to "1:15", as a clock that started with the first round. */
const mark = (minutes: number) => `${Math.floor(minutes / 60)}:${String(Math.round(minutes % 60)).padStart(2, '0')}`

/**
 * A company's interview drawn to scale: a round twice as long is twice as
 * wide. In a run the time used fills each round, and past its end it spills
 * over in amber.
 */
export function Track({
  rounds,
  run = false,
  current,
  now = 0,
  solved,
  onPick,
}: {
  rounds: (RoundRun & Pick<LoopRound, 'times'>)[]
  /** Whether these are the rounds of a run, played or not. */
  run?: boolean
  /** The round that is on, or next. */
  current?: number
  /** For the clock of the round that is on. */
  now?: number
  /** Problems solved in each round, for its lamps. Left out in a run, where they would say nothing about it. */
  solved?: { solved: number; of: number }[]
  onPick?: (round: number) => void
}) {
  let start = 0
  const stops = rounds.map((round) => {
    const at = start
    start += minutesOf(round)
    return at
  })
  return (
    <div className="loop-scale">
      <ol className="loop-track" data-run={run}>
        {rounds.map((round, index) => {
          const { icon, label, tone } = KINDS[round.kind]
          const { startedAt, endedAt } = round
          const minutes = minutesOf(round)
          const on = startedAt !== undefined && endedAt === undefined && current === index
          const used = startedAt === undefined ? 0 : ((endedAt ?? (on ? now : startedAt)) - startedAt) / MINUTE / minutes
          const outcome = outcomeOf(round)
          const Tag = onPick ? 'button' : 'div'
          return (
            <li
              key={round.name}
              className="loop-round"
              data-tone={tone}
              data-state={run ? (on ? 'on' : outcome) : 'plan'}
              data-current={current === index}
              data-times={round.times}
              style={{ '--at': index, '--times': round.times ?? 1, '--minutes': minutes, '--used': Math.min(1, used), '--over': Math.min(0.25, Math.max(0, used - 1)) } as CSSProperties}
            >
              <Tag className="loop-block" {...(onPick && { type: 'button', onClick: () => onPick(index) })} aria-current={current === index ? 'step' : undefined}>
                <span className="loop-used" aria-hidden="true" />
                <span className="loop-top">
                  {icon}
                  <span className="loop-kind">{label}</span>
                </span>
                <span className="loop-name">{round.name}</span>
                <span className="loop-foot">
                  <span className="loop-minutes">{lengthText(round)}</span>
                  {run && !on && outcome !== 'unplayed' && <span className="loop-outcome">{WORDS[outcome]}</span>}
                  {!run && solved && solved[index].of > 0 && (
                    <span className="loop-lamps">
                      <span className="sr-only">
                        {solved[index].solved} of {solved[index].of} solved
                      </span>
                      {Array.from({ length: solved[index].of }, (_, at) => (
                        <i key={at} aria-hidden="true" data-lit={at < solved[index].solved} />
                      ))}
                    </span>
                  )}
                </span>
              </Tag>
              <span className="loop-tick" aria-hidden="true">
                {mark(stops[index])}
              </span>
            </li>
          )
        })}
      </ol>
      <span className="loop-tick loop-end" aria-hidden="true">
        {mark(start)}
      </span>
    </div>
  )
}

/** The same drawing, small and without words, for a list of loops on one scale. */
export function MiniTrack({ rounds, longest }: { rounds: LoopRound[]; longest: number }) {
  return (
    <span className="loop-mini" style={{ '--longest': longest } as CSSProperties}>
      {rounds.flatMap(({ name, kind, minutes = USUAL_MINUTES, times = 1 }) =>
        Array.from({ length: times }, (_, at) => <i key={`${name} ${at}`} data-tone={KINDS[kind].tone} style={{ '--minutes': minutes } as CSSProperties} />),
      )}
    </span>
  )
}
