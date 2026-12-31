/*
 * One minute of a mock interview, as two people typing at their own pace.
 *
 * The problem is one from the catalog, Merge Byte Ranges. The first version of
 * line 7 really fails its tests and the second one passes them all, and
 * everything the two people do here is something a room does: the caret and the
 * selection in the colour of the seat, the ring around whoever is talking, and
 * notes with a time on every line that only the host has on screen.
 */
export type Seat = 'candidate' | 'interviewer'

export interface Frame {
  /** Milliseconds from the start. */
  at: number
  lines: readonly string[]
  /** The candidate's caret: line, column. */
  caret: readonly [number, number]
  /** The line the interviewer has selected. */
  marked: number | null
  notes: readonly { at: number; text: string }[]
  speaking: Seat | null
  /** Whose keystroke has to cross to the other screen now. */
  sends?: Seat
}

export const TITLE = 'Merge Byte Ranges'
/** Six characters, out of the alphabet the real ones are drawn from. */
export const CODE = 'E7C4A9'

const FIRST = `var merge = function(intervals) {
  intervals.sort((a, b) => a[0] - b[0])
  const merged = []
  for (const [start, end] of intervals) {
    const last = merged.at(-1)
    if (last && start <= last[1]) {
      last[1] = end
    } else merged.push([start, end])
  }
  return merged
}`.split('\n')
const WRONG = FIRST.findIndex((line) => line.endsWith('= end'))
const FIX = 'Math.max(last[1], end)'

/** The rows the editor keeps room for, so nothing moves while the code grows. */
export const ROWS = FIRST.length

/** One keystroke in every so many is drawn crossing over. */
const SEND_EVERY = 3

function direct(): Frame[] {
  const steps: { at: number; change: Partial<Omit<Frame, 'at'>> | ((now: Frame) => Partial<Frame>) }[] = []
  const add = (at: number, change: (typeof steps)[number]['change']) => steps.push({ at, change })
  const write = (at: number, text: string) => {
    for (let end = 1; end <= text.length; end++) {
      const now = at + end * 40
      add(now, ({ notes }) => ({
        notes: end === 1 ? [...notes, { at: now, text: text.slice(0, 1) }] : [...notes.slice(0, -1), { ...notes[notes.length - 1], text: text.slice(0, end) }],
      }))
    }
    return at + text.length * 40
  }

  // The candidate writes the whole function, top to bottom.
  let clock = 500
  let keys = 0
  const doneAt: number[] = []
  FIRST.forEach((text, row) => {
    const indent = text.length - text.trimStart().length
    if (row) clock += 120
    for (let end = indent; end <= text.length; end++) {
      const sends = keys++ % SEND_EVERY === 0 ? ('candidate' as const) : undefined
      add(clock, ({ lines }) => ({ lines: [...lines.slice(0, row), text.slice(0, end)], caret: [row, end], sends }))
      clock += 27
    }
    doneAt[row] = clock
  })

  // They talk while they type.
  add(700, { speaking: 'candidate' })
  add(doneAt[2], { speaking: null })
  add(doneAt[4], { speaking: 'candidate' })
  add(doneAt[WRONG], { speaking: null })

  // The interviewer notes how they started, then asks about one line.
  write(doneAt[1] + 300, 'Sorts before merging.')
  const asks = doneAt[WRONG] + 800
  add(asks, { marked: WRONG, speaking: 'interviewer', sends: 'interviewer' })
  const asked = write(asks + 500, 'Asked about a range inside another.')
  add(asks + 2300, { speaking: null })

  // The candidate thinks out loud, goes back to it and puts it right.
  clock = Math.max(clock, asked) + 500
  add(clock, { speaking: 'candidate' })
  clock += 700
  const before = FIRST[WRONG].slice(0, -'end'.length)
  add(clock, { caret: [WRONG, FIRST[WRONG].length], sends: 'candidate' })
  clock += 350
  for (const text of ['en', 'e', '', ...[...FIX].map((_, index) => FIX.slice(0, index + 1))]) {
    const line = before + text
    const sends = keys++ % SEND_EVERY === 0 ? ('candidate' as const) : undefined
    add(clock, ({ lines }) => ({ lines: lines.map((was, row) => (row === WRONG ? line : was)), caret: [WRONG, line.length], sends }))
    clock += 55
  }
  add(clock + 200, { speaking: null })
  add(clock + 500, { marked: null, sends: 'interviewer' })
  write(clock + 700, 'Fixed it without a hint.')

  let now: Frame = { at: 0, lines: [''], caret: [0, 0], marked: null, notes: [], speaking: null }
  const frames = [now]
  for (const { at, change } of steps.sort((a, b) => a.at - b.at)) {
    now = { ...now, sends: undefined, ...(typeof change === 'function' ? change(now) : change), at }
    frames.push(now)
  }
  return frames
}

export const FRAMES = direct()
export const LAST = FRAMES.length - 1

const two = (value: number) => String(value).padStart(2, '0')

/** How long the room has been open. */
export function sessionClock(at: number): string {
  const seconds = 21 * 60 + 7 + Math.floor(at / 1000)
  return `${two(Math.floor(seconds / 60))}:${two(seconds % 60)}`
}

/** The time of day beside a note. */
export function noteClock(at: number): string {
  const seconds = 14 * 3600 + 21 * 60 + 7 + Math.floor(at / 1000)
  return [seconds / 3600, (seconds / 60) % 60, seconds % 60].map((part) => two(Math.floor(part))).join(':')
}
