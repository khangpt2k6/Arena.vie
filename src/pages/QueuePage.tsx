import { use, useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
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
import { THEME_LABELS } from '../problems/diffs/types'
import type { DiffTheme } from '../problems/diffs/types'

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
  /** One kind of mistake to drill, from "Where bugs get past you". */
  const asked = params.get('theme')
  const theme = asked && asked in THEME_LABELS ? (asked as DiffTheme) : null
  const some = useMemo(() => (theme ? all.filter((puzzle) => puzzle.theme === theme) : all), [all, theme])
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
              {theme ? (
                <p className="q-standing">
                  Only <b>{THEME_LABELS[theme]}</b>
                  <Link to="/queue">All kinds</Link>
                </p>
              ) : mode === 'queue' ? (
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
          <RatedQueue key={theme} bank={some} drill={theme !== null} onSettled={catchUp} />
        )}
        <Record bank={all} state={shown} />
      </div>
    </div>
  )
}
