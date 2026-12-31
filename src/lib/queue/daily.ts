/**
 * One pull request a day, the same for everybody, with no server to ask.
 *
 * A day is a date on the player's own calendar, written 2026-12-30. All the
 * arithmetic is on dates and never on hours, so a month end, a clock change or
 * a flight cannot lose somebody a day.
 */
import { formatDuration } from '../clock'
import type { DiffPuzzle } from '../../problems/diffs/types'
import { cheapest, dice, openingTen } from './order'
import type { Bank } from './order'

/** Days before one may come back, as long as the bank is big enough. */
export const NO_REPEAT = 20

const DAY_MS = 86_400_000

/** The date where the player is. */
export function dayOf(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** Days since 1970 on the calendar. */
export function dayNumber(day: string): number {
  return Date.parse(`${day}T00:00:00Z`) / DAY_MS
}

export function longDate(day: string): string {
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))
}

/** The draws start here, and start over every ten years, so that a clock set to the year 9999 does not keep the page busy. */
export const BEGAN = '2026-12-30'
const TEN_YEARS = 3650

/**
 * The dailies of some days in a row. Every day draws a lot among those that
 * have not been up in the last twenty days.
 *
 * The bank grows, which is why they do not simply take turns: one more in the
 * row would move every day after it, and bring back last week's. A new one in
 * the draw leaves most days as they were.
 *
 * The first ten stay out of it while enough are left without them: the daily
 * takes a pull request out of the queue, and the first ten are what tells a
 * new player where they stand.
 */
export function dailies(bank: Bank, day: string, days: number): DiffPuzzle[] {
  const opening = openingTen(bank)
  const rest = bank.filter((puzzle) => !opening.includes(puzzle))
  const from = rest.length > NO_REPEAT ? rest : bank
  const apart = Math.min(NO_REPEAT, from.length - 1)
  const first = dayNumber(day)
  const drawn: DiffPuzzle[] = []
  for (let at = first - (Math.max(0, first - dayNumber(BEGAN)) % TEN_YEARS); at < first + days; at += 1) {
    const recent = drawn.slice(Math.max(0, drawn.length - apart))
    const next = cheapest(from.filter((puzzle) => !recent.includes(puzzle)), ({ id }) => dice(`${at} ${id}`))
    if (next) drawn.push(next)
  }
  return drawn.slice(-days)
}

/** The pull request of a date. */
export function dailyFor(bank: Bank, day: string): DiffPuzzle | null {
  return dailies(bank, day, 1)[0] ?? null
}

/** How far ahead the queue and a shift leave the dailies alone. */
export const AHEAD = 7

/**
 * What the queue and a shift draw from. They show the answer, and a daily
 * somebody knows the answer of is no daily.
 */
export function withoutDailies(bank: Bank, day: string, days = AHEAD): Bank {
  const coming = dailies(bank, day, days)
  return bank.filter((puzzle) => !coming.includes(puzzle))
}

/** The last daily somebody played, and the streak it left them with. */
export interface Streak {
  day: string
  streak: number
}

/** Days from the last one played to a date. A flight west can make it -1. */
function since(last: Streak, day: string): number {
  return dayNumber(day) - dayNumber(last.day)
}

/** The streak as it stands. One missed day is forgiven, two in a row end it. */
export function streakOn(day: string, last: Streak | null): number {
  return last && since(last, day) >= -1 && since(last, day) <= 2 ? last.streak : 0
}

/** Whether the daily of a date has been played. */
export function isPlayed(day: string, last: Streak | null): boolean {
  return last !== null && (since(last, day) === 0 || since(last, day) === -1)
}

/**
 * What the share button copies. The answer itself must not be in it, and
 * neither may anything that hints at it: "wrong line" would say there was one.
 */
export function shareText({ day, right, ms, streak, url }: { day: string; right: boolean; ms: number; streak: number; url: string }): string {
  return [
    `Arena.vie merge queue, ${longDate(day)}`,
    `${right ? 'Right call' : 'Wrong call'} in ${formatDuration(ms)}`,
    `Streak: ${streak} ${streak === 1 ? 'day' : 'days'}`,
    url,
  ].join('\n')
}
