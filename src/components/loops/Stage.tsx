import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { CompanyLoop } from '../../data/loops/types'
import { COMPANY_TAGS } from '../../data/companyTags'
import { minutesOf, runLengthOf, spellMinutes } from '../../lib/loops/length'
import { standing } from '../../lib/loops/play'
import { endRound, enterRound, startRun, stopRun } from '../../lib/loops/run'
import { dayOf, daysBetween, isInRound, roundAt } from '../../lib/loops/state'
import type { LoopRun } from '../../lib/loops/state'
import { act, useLoops } from '../../lib/loops/store'
import { formatDuration } from '../../lib/clock'
import type { ProblemProgress } from '../../lib/storage'
import { getCard } from '../../problems/catalog'
import { CompanyTagMark } from '../companies/CompanyTagMark'
import { Debrief } from './Debrief'
import { Talk } from './Talk'
import { Track } from './Track'
import { useNow } from './useNow'

const EVIDENCE: Record<CompanyLoop['evidence'], string> = {
  strong: 'Well documented',
  some: 'A few reports',
  thin: 'Little to go on',
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const monthOf = (checked: string) => `${MONTHS[Number(checked.slice(5)) - 1]} ${checked.slice(0, 4)}`

/** The day of the real interview. */
function TheDay({ company }: { company: string }) {
  const { dates } = useLoops()
  const [today] = useState(() => dayOf(new Date()))
  const day = dates[company]
  const days = day ? daysBetween(today, day) : null
  return (
    <label className="loop-day">
      <span className="text-[13px] font-semibold text-night-muted">
        {days === null || days < 0 ? 'My interview is on' : days === 0 ? 'Today. Good luck.' : days === 1 ? 'Tomorrow' : `In ${days} days`}
      </span>
      <input type="date" min={today} value={day ?? ''} onChange={(event) => act({ type: 'date', company, day: event.target.value || null })} aria-label="The day of my interview" />
    </label>
  )
}

/** A run that is going: the round that is on, or the door to the next one. */
function Going({ loop, run, now }: { loop: CompanyLoop; run: LoopRun; now: number }) {
  const navigate = useNavigate()
  const at = roundAt(run)
  const round = run.rounds[at]
  const enter = async () => {
    const to = await enterRound()
    if (to) navigate(to)
  }

  if (isInRound(run)) {
    if (round.kind === 'talk') {
      const questions = loop.rounds.find(({ name }) => name === round.name)?.ask ?? ['Tell me about yourself.']
      return <Talk key={`${run.id}:${at}`} id={run.id} round={at} questions={questions} onDone={(answers) => void endRound(answers)} />
    }
    const left = minutesOf(round) * 60_000 - (now - (round.startedAt ?? now))
    return (
      <div className="loop-talk">
        <h2 className="loop-question">{(round.slug && getCard(round.slug)?.title) ?? round.name}</h2>
        <p className="mt-2 text-[15px] text-night-muted">
          Round {at + 1} is on. {left >= 0 ? `${formatDuration(left)} left.` : `${formatDuration(-left)} over.`}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Link to={`/problem/${round.slug}`} className="loop-go">
            Back to the round
          </Link>
          <button type="button" onClick={() => endRound()} className="loop-soft">
            End the round
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className="loop-talk">
      <h2 className="loop-question">
        Round {at + 1}: {round.name}
      </h2>
      <p className="mt-2 text-[15px] text-night-muted">
        {round.minutes ? `${spellMinutes(round.minutes)}. ` : ''}
        {round.kind === 'talk' ? 'You answer out loud, one question at a time.' : 'You see the problem when the clock starts, and the clock does not pause.'}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => void enter()} className="loop-go">
          Start round {at + 1}
        </button>
        <button type="button" onClick={stopRun} className="loop-soft">
          Stop the run
        </button>
      </div>
    </div>
  )
}

/** The top of a company's page: its interview to scale, and the run of it. */
export function Stage({
  loop,
  going,
  shown,
  other,
  progress,
  onPick,
}: {
  loop: CompanyLoop
  /** The run of this loop that is on. */
  going?: LoopRun
  /** A finished one somebody is looking back at. */
  shown?: LoopRun
  /** The company of a run that is on somewhere else. */
  other?: string
  progress: Record<string, ProblemProgress>
  onPick: (round: number) => void
}) {
  const info = COMPANY_TAGS[loop.company]
  const run = going ?? shown
  const now = useNow(going !== undefined && isInRound(going))
  const { minutes, guessed } = runLengthOf(loop)
  return (
    <header className="loop-stage">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <CompanyTagMark id={loop.company} size={48} />
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="font-display text-[24px] leading-8 font-semibold tracking-[-0.045em] sm:text-[30px] sm:leading-9">{info.name}</h1>
          <p className="text-[14px] text-night-muted">{loop.role}</p>
        </div>
        <TheDay company={loop.company} />
      </div>
      {!run && <p className="mt-4 max-w-[62ch] text-[16px] leading-6 text-pretty text-night-ink">{loop.gist}</p>}

      <div className="loop-body" data-run={going !== undefined}>
        <Track rounds={run ? run.rounds : loop.rounds} run={run !== undefined} current={going ? roundAt(going) : undefined} now={now} solved={run ? undefined : standing(loop, progress)} onPick={run ? undefined : onPick} />
        {going && <Going loop={loop} run={going} now={now} />}
      </div>

      {going ? null : shown ? (
        <>
          <Debrief run={shown} />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => startRun(loop)} className="loop-go">
              Run it again
            </button>
            <Link to={`/loop/${loop.company}`} replace className="loop-soft">
              Back to the loop
            </Link>
          </div>
        </>
      ) : (
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          <button type="button" onClick={() => startRun(loop)} className="loop-go">
            Run the loop
          </button>
          <p className="min-w-0 flex-1 basis-72 text-[14px] leading-5 text-night-muted">
            {loop.rounds.length} rounds, {guessed ? 'about ' : ''}
            {spellMinutes(minutes)}. One problem each, hidden until its clock starts. Take a break between rounds, even for a day.
            {other && ` This stops your ${other} run.`}
          </p>
        </div>
      )}

      {!run && (
        <p className="mt-5 border-t border-night-line pt-3.5 text-[13px] text-night-muted">
          {EVIDENCE[loop.evidence]}, checked {monthOf(loop.checked)}
        </p>
      )}
    </header>
  )
}
