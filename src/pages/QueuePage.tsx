import { use, useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Daily, useToday } from '../components/queue/Daily'
import { Linked, RatedQueue } from '../components/queue/RatedQueue'
import { ShiftMode } from '../components/queue/Shift'
import { Record, Standing } from '../components/queue/Standing'
import { PageHeader } from '../components/ui/PageHeader'
import { Segmented } from '../components/ui/Segmented'
import { longDate, streakOn } from '../lib/queue/daily'
import { getQueue } from '../lib/queue/store'
import { prewarm } from '../lib/runtime'
import { loadDiffs } from '../problems/diffs'

const MODES = [
  { value: 'queue', label: 'Queue' },
  { value: 'daily', label: 'Daily' },
  { value: 'shift', label: 'Shift' },
] as const

const bank = loadDiffs()

/** The merge queue. Rook opens pull requests, all of them green, and more than half of them hide a bug. */
export default function QueuePage() {
  const all = use(bank)
  const [params, setParams] = useSearchParams()
  const today = useToday()
  // What the page says about the player. It runs behind the store until an answer is on screen, or it would give the answer away.
  const [shown, setShown] = useState(getQueue)
  const catchUp = useCallback(() => setShown(getQueue()), [])
  useEffect(() => prewarm('python'), [])

  const linked = params.get('pr')
  const mode = MODES.find(({ value }) => value === params.get('mode'))?.value ?? 'queue'
  const score = mode === 'daily' ? streakOn(today, shown.daily) : shown.bestShift

  return (
    <div className="q-page">
      <div className="q-wrap">
        <PageHeader
          title="Merge queue"
          className="q-head"
          actions={
            <>
              {mode === 'queue' ? (
                <Standing state={shown} />
              ) : (
                <p className="q-standing">
                  {mode === 'daily' && <span className="max-sm:hidden">{longDate(today)}</span>}
                  {score > 0 && (
                    <>
                      {mode === 'daily' ? 'Streak' : 'Best'} <b>{score}</b>
                    </>
                  )}
                </p>
              )}
              <Segmented
                label="Ways to play"
                options={MODES}
                value={mode}
                onChange={(next) => {
                  catchUp()
                  setParams(next === 'queue' ? {} : { mode: next })
                }}
              />
            </>
          }
        />
        {linked !== null ? (
          <Linked key={linked} bank={all} id={linked} onSettled={catchUp} />
        ) : mode === 'daily' ? (
          <Daily key={today} bank={all} day={today} onSettled={catchUp} />
        ) : mode === 'shift' ? (
          <ShiftMode bank={all} onSettled={catchUp} />
        ) : (
          <RatedQueue bank={all} onSettled={catchUp} />
        )}
        <Record bank={all} state={shown} />
      </div>
    </div>
  )
}
