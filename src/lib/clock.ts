/**
 * The arithmetic behind the per problem countdown.
 *
 * Deliberately free of React and of `Date.now()`: every function here takes
 * the current time as an argument. That is what lets `scripts/check_clock.ts`
 * assert what a tab frozen for eight minutes reports without freezing a tab.
 *
 * The clock is stored as a banked total plus the instant the current run
 * started, rather than as a running count. A browser throttles a background
 * tab's timers to roughly one tick a minute, so anything that counted ticks
 * would report a forty minute solve as four. Reading the wall clock on every
 * render makes the tick rate irrelevant: it decides how often the number is
 * repainted and nothing else.
 */

/**
 * The longest single run worth believing, at four hours.
 *
 * A tab left open overnight comes back with a gap of fourteen hours, and
 * banking that would put a number on the progress page that is about the
 * laptop rather than about the problem. Capping the gap loses the tail of a
 * genuinely long sitting, which is the cheaper of the two mistakes.
 */
export const MAX_SANE_GAP_MS = 4 * 60 * 60 * 1000

export interface ClockState {
  /** Banked by every run that has already been paused. */
  accumulatedMs: number
  /** When the current run started, or null while paused. */
  runningSince: number | null
}

/** How long this sitting has lasted as of `now`. */
export function elapsedMs(state: ClockState, now: number): number {
  if (state.runningSince === null) return state.accumulatedMs
  // A clock that jumps backwards, from an NTP correction or a timezone
  // change, must not make a solve look shorter than it already was.
  const gap = Math.max(0, Math.min(now - state.runningSince, MAX_SANE_GAP_MS))
  return state.accumulatedMs + gap
}

/** Time left against the target. Negative once the target is passed. */
export function remainingMs(targetMinutes: number, elapsed: number): number {
  return targetMinutes * 60_000 - elapsed
}

/** Time owed past the target, and zero while still inside it. */
export function overrunMs(targetMinutes: number, elapsed: number): number {
  return Math.max(0, -remainingMs(targetMinutes, elapsed))
}

/**
 * `mm:ss`, growing an hours field rather than showing a minute count past 59.
 *
 * The sign is dropped. A caller showing an overrun already says `over`, and a
 * leading minus next to that word reads as less rather than more.
 */
export function formatDuration(ms: number): string {
  const total = Math.floor(Math.abs(ms) / 1000)
  const seconds = total % 60
  const minutes = Math.floor(total / 60) % 60
  const hours = Math.floor(total / 3600)
  const pad = (value: number) => String(value).padStart(2, '0')
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
}

/** What the countdown says, and whether it has gone past the target. */
export function readout(
  targetMinutes: number,
  elapsed: number,
): { text: string; over: boolean } {
  const remaining = remainingMs(targetMinutes, elapsed)
  // Exactly on the target still reads as left. Hitting zero is not yet an
  // overrun, and `00:00 over` would be a worse thing to see at that instant.
  if (remaining >= 0) return { text: `${formatDuration(remaining)} left`, over: false }
  return { text: `${formatDuration(remaining)} over`, over: true }
}

/**
 * Reconcile one number from two machines.
 *
 * The max rather than the sum. A sitting that synced to a laptop and a desktop
 * is one sitting, and adding them would say an hour where half an hour was
 * spent. The cost is a genuinely split session counting once, which understates
 * rather than invents.
 */
export function mergeSpent(mine: number | undefined, theirs: number | undefined): number {
  return Math.max(mine ?? 0, theirs ?? 0)
}

/** Same rule, for the count of sittings. */
export function mergeSessions(mine: number | undefined, theirs: number | undefined): number {
  return Math.max(mine ?? 0, theirs ?? 0)
}
