import { useCallback, useEffect, useRef, useState } from 'react'
import type { ComponentProps } from 'react'
import { elapsedMs, formatDuration, readout, remainingMs } from '../lib/clock'
import type { ClockState } from '../lib/clock'
import { minutesOf } from '../lib/loops/length'
import { isInRound, openRun, roundAt } from '../lib/loops/state'
import { useLoops } from '../lib/loops/store'
import { recordClock, setTargetMinutes } from '../lib/storage'
import { useProblemProgress } from '../hooks/useProgress'
import { AskOwl } from './coach/AskOwl'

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
    <svg viewBox="0 0 20 20" className="relative h-2.5 w-2.5" fill="currentColor" aria-hidden>
      <path d="M6 4h3v12H6V4Zm5 0h3v12h-3V4Z" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 20 20" className="relative ml-px h-2.5 w-2.5" fill="currentColor" aria-hidden>
      <path d="M6 4l10 6-10 6V4Z" />
    </svg>
  )
}

function Countdown({
  slug,
  budgetMinutes,
  solved,
  onTimeUp,
  round,
}: {
  slug: string
  /** The problem's authored budget, used whenever this solver has set none. */
  budgetMinutes: number
  /** A solved problem stops counting. Nothing is being spent on it. */
  solved: boolean
  /**
   * Fired once, the first time this sitting crosses the target. The banner it
   * raises belongs to the page rather than the toolbar, and nothing about the
   * clock changes: it keeps counting the overrun, because how far past you are
   * is the more useful number once you are past.
   */
  onTimeUp?: () => void
  /**
   * The round of an interview loop this problem is being played in. It has its
   * own length, and it is on the wall: nobody pauses an interview.
   */
  round?: { startedAt: number; minutes: number }
}) {
  const progress = useProblemProgress(slug)
  const target = round?.minutes ?? progress?.targetMinutes ?? budgetMinutes
  const sessions = progress?.sessions ?? 0

  // The sitting's own clock. Kept in a ref because the interval reads it every
  // second and a state write per second would rerender the whole page.
  const state = useRef<ClockState>({ accumulatedMs: 0, runningSince: null })
  const banked = useRef(0)
  const [, repaint] = useState(0)
  const [going, setRunning] = useState(!solved)
  const running = going || round !== undefined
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

  const elapsed = round ? Date.now() - round.startedAt : elapsedMs(state.current, Date.now())
  const { over } = readout(target, elapsed)
  const remaining = remainingMs(target, elapsed)

  // Once per crossing, not once per repaint. Editing the target back upwards
  // rearms it, which is the behaviour somebody who just gave themselves ten
  // more minutes expects.
  const announced = useRef(false)
  useEffect(() => {
    if (!over) {
      announced.current = false
      return
    }
    if (announced.current) return
    announced.current = true
    onTimeUp?.()
  }, [over, onTimeUp])

  const commitTarget = () => {
    const value = Number(draft)
    if (Number.isFinite(value) && value > 0) setTargetMinutes(slug, value)
    else if (draft.trim() === '') setTargetMinutes(slug, undefined)
    setEditing(false)
  }

  // How much of the budget this sitting has used, for the ring round the
  // toggle. Full, and red, once past it.
  const used = target > 0 ? Math.min(1, elapsed / (target * 60_000)) : 0

  return (
    <div
      className={`flex h-9 shrink-0 items-center gap-1.5 rounded-full border pr-2.5 pl-1 transition-colors duration-300 ${
        over ? 'border-hard/40 bg-hard/10' : 'border-line bg-surface'
      }`}
    >
      <button
        type="button"
        disabled={round !== undefined}
        onClick={() => setRunning((on) => !on)}
        title={round ? 'The clock of the round does not stop' : running ? 'Pause the clock' : 'Start the clock'}
        aria-label={running ? 'Pause the clock' : 'Start the clock'}
        className={`press relative grid h-7 w-7 shrink-0 place-items-center rounded-full transition-colors hover:bg-surface-alt ${
          over ? 'text-hard' : running ? 'text-ink' : 'text-muted'
        }`}
      >
        <svg viewBox="0 0 28 28" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
          <circle cx="14" cy="14" r="12" fill="none" stroke="var(--color-line)" strokeWidth="2" />
          <circle
            cx="14"
            cy="14"
            r="12"
            fill="none"
            stroke={over ? 'var(--color-hard)' : running ? 'var(--color-brand)' : 'var(--color-line-strong)'}
            strokeWidth="2"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray="100"
            strokeDashoffset={100 - used * 100}
            className="transition-[stroke-dashoffset,stroke] duration-1000 ease-linear"
          />
        </svg>
        {round ? <i className="h-2 w-2 rounded-full bg-current" /> : running ? <PauseIcon /> : <PlayIcon />}
      </button>

      <span
        className="flex items-baseline gap-1 leading-none"
        title={`${formatDuration(elapsed)} spent`}
      >
        <span
          className={`font-mono text-[14px] font-semibold tabular-nums tracking-[-0.02em] ${
            over ? 'text-hard' : running ? 'text-ink' : 'text-muted'
          }`}
        >
          {formatDuration(remaining)}
        </span>
        <span className={`text-[11px] font-semibold max-[1152px]:sr-only ${over ? 'text-hard' : 'text-muted'}`}>
          {over ? 'over' : 'left'}
        </span>
      </span>

      <span className="hidden h-4 w-px bg-line min-[1152px]:block" aria-hidden />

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
          aria-label="Target minutes"
          className="h-6 w-14 rounded-md border border-line bg-surface px-1.5 font-mono text-[11px] text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-ring/50"
        />
      ) : (
        <button
          type="button"
          disabled={round !== undefined}
          onClick={() => {
            setDraft(progress?.targetMinutes ? String(progress.targetMinutes) : '')
            setEditing(true)
          }}
          title={
            round
              ? 'The length of the round'
              : progress?.targetMinutes
                ? `Default ${budgetMinutes} min, clear to reset`
                : 'Edit target'
          }
          className="press hidden rounded-md px-1 py-1 text-[11px] font-semibold leading-none tabular-nums text-muted transition-colors hover:bg-surface-alt hover:text-ink min-[1152px]:block"
        >
          of {target}m{progress?.targetMinutes && !round ? '*' : ''}
        </button>
      )}

      {sessions > 1 && (
        <span
          className="hidden rounded-full bg-surface-alt px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-muted min-[1152px]:inline"
          title={`${sessions} sittings`}
        >
          #{sessions}
        </span>
      )}
    </div>
  )
}

/**
 * The end of every round's bar: the countdown, with Ask Owl beside it. Under
 * xl the site header has Owl, unless the page put the header away. Under
 * 1152px the clock is only its time, or it runs into Submit.
 */
export function ProblemClock(props: Omit<ComponentProps<typeof Countdown>, 'round'>) {
  const run = openRun(useLoops())
  const round = run && isInRound(run) ? run.rounds[roundAt(run)] : undefined
  return (
    <>
      <AskOwl className="max-xl:hidden max-xl:in-[[data-workspace]]:inline-flex" />
      <Countdown {...props} round={round?.slug === props.slug ? { startedAt: round.startedAt!, minutes: minutesOf(round) } : undefined} />
    </>
  )
}
