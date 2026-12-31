import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { minutesOf } from '../../lib/loops/length'
import { outcomeOf, scoreOf } from '../../lib/loops/play'
import type { LoopRun, RoundRun } from '../../lib/loops/state'
import { spell } from '../../lib/replay/story'
import { listReplays } from '../../lib/replay/store'
import type { StoredReplay } from '../../lib/replay/store'
import { getCard } from '../../problems/catalog'
import { tapeOf } from './Talk'

const MINUTE = 60_000

const many = (count: number, one: string) => `${count} ${one}${count === 1 ? '' : 's'}`

/** "All 3 levels in 31 min, 14 min to spare." Only what was measured. */
function lineOf(round: RoundRun): string {
  const { startedAt = 0, endedAt = 0, answers, result } = round
  const used = endedAt - startedAt
  const spare = minutesOf(round) * MINUTE - used
  const time = spell(used)
  switch (outcomeOf(round)) {
    case 'unplayed':
      return 'Not played.'
    case 'talked':
      return answers?.length ? `${many(answers.length, 'answer')} in ${time}, the longest ${spell(Math.max(...answers))}.` : `Ended after ${time}.`
    case 'cleared':
      return `${result!.ofLevels > 1 ? `All ${result!.ofLevels} levels` : `All ${result!.total} tests`} in ${time}${spare > MINUTE ? `, ${spell(spare)} to spare` : spare < -MINUTE ? `, ${spell(-spare)} over` : ''}.`
    case 'part':
      return `${result!.ofLevels > 1 ? `${result!.levels} of ${result!.ofLevels} levels, ` : ''}${result!.passed} of ${result!.total} tests in ${time}.`
    case 'none':
      return result?.submitted ? `No test passed in ${time}.` : `Nothing submitted in ${time}.`
  }
}

function headline(run: LoopRun): string {
  const { cleared, of } = scoreOf(run)
  const played = run.rounds.filter((round) => outcomeOf(round) !== 'unplayed').length
  if (played < run.rounds.length) return `Stopped after ${many(played, 'round')}`
  if (cleared === of) return of > 1 ? `All ${of} coding rounds cleared` : 'Coding round cleared'
  return `${cleared} of ${many(of, 'coding round')} cleared`
}

/** What a run came to, round by round. */
export function Debrief({ run }: { run: LoopRun }) {
  // The recorded rounds with an AI, for the way to their review.
  const [replays, setReplays] = useState<StoredReplay[]>([])
  useEffect(() => {
    let left = false
    void listReplays().then((found) => !left && setReplays(found))
    return () => {
      left = true
    }
  }, [run.id])
  const replayOf = ({ slug, startedAt = 0, endedAt = 0 }: RoundRun) =>
    replays.find(({ slug: of, replay }) => of === slug && replay.startedAt >= startedAt && replay.startedAt <= endedAt && replay.events.some(({ k }) => k === 'call' || k === 'submit'))

  return (
    <div className="loop-talk">
      <h2 className="font-display text-[24px] leading-tight font-semibold tracking-[-0.04em] sm:text-[28px]">{headline(run)}</h2>
      <ol className="mt-4">
        {run.rounds.map((round, index) => {
          const problem = round.slug ? getCard(round.slug) : undefined
          const outcome = outcomeOf(round)
          const replay = replayOf(round)
          const tapes = tapeOf(run.id, index)
          return (
            <li key={round.name} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-night-line py-3 first:border-t-0">
              <i className="loop-status" data-status={outcome} aria-hidden="true" />
              <span className="min-w-0 flex-1 basis-64">
                <span className="block text-[15px] font-semibold">{problem && outcome !== 'unplayed' ? problem.title : round.name}</span>
                <span className="block text-[13.5px] text-night-muted">{lineOf(round)}</span>
              </span>
              {tapes.length > 0 && (
                <span className="flex w-full flex-col gap-1.5 sm:w-auto">
                  {tapes.map((url, at) => (
                    <audio key={url} src={url} controls aria-label={`Answer ${at + 1}`} className="h-8 w-full sm:w-64" />
                  ))}
                </span>
              )}
              {replay ? (
                <Link to={`/replay/${replay.id}`} className="loop-soft">
                  Watch the review
                </Link>
              ) : (
                round.slug &&
                outcome !== 'unplayed' && (
                  <Link to={`/problem/${round.slug}`} className="loop-soft">
                    {outcome === 'cleared' ? 'Open it' : 'Finish it'}
                  </Link>
                )
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
