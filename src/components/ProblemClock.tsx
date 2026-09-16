import { useCallback, useEffect, useRef, useState } from 'react'
import { elapsedMs, formatDuration, readout } from '../lib/clock'
import type { ClockState } from '../lib/clock'
import { recordClock, setTargetMinutes } from '../lib/storage'
import { useProblemProgress } from '../hooks/useProgress'

/**
 * The countdown on a problem, and the only thing that writes time to progress.
 *
 * It counts down rather than up so the question it answers is the one worth
 * asking mid-problem: how much of the budget is left. Past zero it keeps going
 * and says `over`, because stopping at zero would hide the interesting half of
 * the number.
 *
 * Time is banked on an interval rather than when the clock stops, so a closed
 * tab loses at most one interval instead of the whole sitting. The interval
 * repaints; it never counts. Everything displayed is derived from `Date.now()`
 * deltas in `src/lib/clock.ts`, which is what keeps a throttled background tab
 * from under-reporting a long solve.
 */

const TICK_MS = 1000
/** How often banked time reaches storage. Every write syncs, so not every tick. */
const BANK_EVERY_MS = 15_000

function PauseIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-3 w-3" fill="currentColor" aria-hidden>
      <path d="M6 4h3v12H6V4Zm5 0h3v12h-3V4Z" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-3 w-3" fill="currentColor" aria-hidden>
      <path d="M6 4l10 6-10 6V4Z" />
    </svg>
  )
}

export function ProblemClock({
  slug,
  budgetMinutes,
  solved,
}: {
  slug: string
  /** The problem's authored budget, used whenever this solver has set none. */
  budgetMinutes: number
  /** A solved problem stops counting. Nothing is being spent on it. */
  solved: boolean
}) {
  const progress = useProblemProgress(slug)
  const target = progress?.targetMinutes ?? budgetMinutes
  const sessions = progress?.sessions ?? 0

  // The sitting's own clock. Kept in a ref because the interval reads it every
  // second and a state write per second would rerender the whole page.
  const state = useRef<ClockState>({ accumulatedMs: 0, runningSince: null })
  const banked = useRef(0)
  const [, repaint] = useState(0)
  const [running, setRunning] = useState(!solved)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')

  // Bank whatever has accrued since the last time we did. Called on a timer, on
  // pause, and on unmount, so the three paths cannot disagree about the total.
  const bank = useCallback(
    (fresh = false) => {
      const total = elapsedMs(state.current, Date.now())
      const delta = total - banked.current
      banked.current = total
      if (delta > 0 || fresh) recordClock(slug, delta, fresh)
    },
    [slug],
  )

  // One sitting per mount. Opening the same problem twice is two sittings;
  // pausing and resuming within one is still one.
  useEffect(() => {
    recordClock(slug, 0, true)
  }, [slug])

  useEffect(() => {
    if (!running) return
    state.current.runningSince = Date.now()
    const tick = window.setInterval(() => {
      repaint((n) => n + 1)
      if (elapsedMs(state.current, Date.now()) - banked.current >= BANK_EVERY_MS) bank()
    }, TICK_MS)
    return () => {
      window.clearInterval(tick)
      // Fold the open run into the banked total, then close it, so the next
      // start does not count the paused stretch.
      state.current = {
        accumulatedMs: elapsedMs(state.current, Date.now()),
        runningSince: null,
      }
      bank()
    }
  }, [running, bank])

  // A problem that goes green mid-sitting stops the clock where it is.
  useEffect(() => {
    if (solved) setRunning(false)
  }, [solved])

  const elapsed = elapsedMs(state.current, Date.now())
  const { text, over } = readout(target, elapsed)

  const commitTarget = () => {
    const value = Number(draft)
    if (Number.isFinite(value) && value > 0) setTargetMinutes(slug, value)
    else if (draft.trim() === '') setTargetMinutes(slug, undefined)
    setEditing(false)
  }

  return (
    <div className="flex items-center gap-1.5 text-[11px]">
      <button
        type="button"
        onClick={() => setRunning((on) => !on)}
        title={running ? 'Pause the clock' : 'Start the clock'}
        className="press rounded border border-line bg-surface p-1 text-muted transition-colors hover:text-ink"
      >
        {running ? <PauseIcon /> : <PlayIcon />}
      </button>

      <span
        className={`font-mono tabular-nums ${
          over ? 'text-hard' : running ? 'text-ink' : 'text-muted'
        }`}
        title={`${formatDuration(elapsed)} spent this sitting`}
      >
        {text}
      </span>

      {editing ? (
        <input
          autoFocus
          type="number"
          min={1}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commitTarget}
          onKeyDown={(event) => {
            if (event.key === 'Enter') commitTarget()
            if (event.key === 'Escape') setEditing(false)
          }}
          placeholder={String(budgetMinutes)}
          className="w-14 rounded border border-line bg-surface px-1 py-px text-[11px] outline-none focus:border-brand"
        />
      ) : (
        <button
          type="button"
          onClick={() => {
            setDraft(progress?.targetMinutes ? String(progress.targetMinutes) : '')
            setEditing(true)
          }}
          title={
            progress?.targetMinutes
              ? `Your target. The problem suggests ${budgetMinutes} min. Empty the box to go back to it.`
              : 'Edit your target for this problem'
          }
          className="press rounded px-1 py-px text-muted transition-colors hover:text-ink"
        >
          / {target}m{progress?.targetMinutes ? '*' : ''}
        </button>
      )}

      {sessions > 1 && (
        <span className="text-muted" title={`${sessions} sittings on this problem`}>
          #{sessions}
        </span>
      )}
    </div>
  )
}
