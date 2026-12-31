import { Link, useLocation, useNavigate } from 'react-router-dom'
import { COMPANY_TAGS } from '../../data/companyTags'
import { useProblemProgress } from '../../hooks/useProgress'
import { formatDuration } from '../../lib/clock'
import { minutesOf } from '../../lib/loops/length'
import { isCleared, resultOf } from '../../lib/loops/play'
import { endRound } from '../../lib/loops/run'
import { isInRound, openRun, roundAt } from '../../lib/loops/state'
import type { LoopRun } from '../../lib/loops/state'
import { useLoops } from '../../lib/loops/store'
import type { CompanyTag } from '../../problems/types'
import { CompanyTagMark } from '../companies/CompanyTagMark'
import { useNow } from './useNow'
import './bar.css'

function Bar({ run }: { run: LoopRun }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const now = useNow()
  const at = roundAt(run)
  const round = run.rounds[at]
  const { slug = '', startedAt = now } = round
  const progress = useProblemProgress(slug)
  const cleared = isCleared(resultOf(progress, startedAt, now))
  const left = minutesOf(round) * 60_000 - (now - startedAt)
  const here = pathname === `/problem/${slug}`
  const company = run.company as CompanyTag

  return (
    <div className="loop-bar" data-cleared={cleared} data-late={left < 0}>
      <CompanyTagMark id={company} size={24} />
      <p className="min-w-0 flex-1 truncate">
        <Link to={`/loop/${run.company}`} className="font-bold hover:underline">
          {COMPANY_TAGS[company].name} loop
        </Link>
        <span className="max-sm:hidden">
          , round {at + 1} of {run.rounds.length}: {round.name}
        </span>
      </p>
      {/* On the problem's own page its clock shows the time, so only the news is told here. */}
      {here ? (
        <span role="status" className="shrink-0 font-semibold">
          {cleared ? 'Cleared' : left < 0 ? 'Time is up' : ''}
        </span>
      ) : (
        <span role="timer" className="shrink-0 font-mono font-semibold tabular-nums">
          {left >= 0 ? `${formatDuration(left)} left` : `${formatDuration(-left)} over`}
        </span>
      )}
      {here ? (
        <button type="button" onClick={() => navigate(endRound())}>
          End the round
        </button>
      ) : (
        <Link to={slug ? `/problem/${slug}` : `/loop/${run.company}`} data-go>
          Back to it
        </Link>
      )}
    </div>
  )
}

/**
 * Over every page while a round of a loop is on, so nobody loses the way back
 * to it. Its own page says all of this already, and a real interview room has
 * its own bar.
 */
export function LoopBar() {
  const run = openRun(useLoops())
  const { pathname } = useLocation()
  if (!run || !isInRound(run) || !(run.company in COMPANY_TAGS)) return null
  if (pathname === `/loop/${run.company}` || /^\/interview\/(?!history|join)./.test(pathname)) return null
  return <Bar run={run} />
}
