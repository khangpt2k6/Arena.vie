/**
 * What the merge queue remembers about a player, and how an answer changes it.
 *
 * Pure: no storage, no clock, no page. store.ts keeps the result in the
 * browser, scripts/check_queue.ts runs it under Node.
 */
import type { Call, Score } from './call'
import { dayNumber, isPlayed, streakOn } from './daily'
import { HIDDEN_FOR, START, rateAnswer } from './rating'
import type { Rating } from './rating'

/** One pull request, once a player has answered it. */
export interface Met {
  /** Of the first answer, the only one that counts anywhere. */
  score: Score
  /** Whether that answer moved the rating. The daily, a shift and a link do not. */
  rated: boolean
  /** When it was last answered. */
  at: number
  /** Of the latest replay. */
  again?: Score
}

export interface Daily extends Call {
  day: string
  id: string
  score: Score
  /** How long the call took. */
  ms: number
  streak: number
}

export interface QueueState extends Rating {
  v: 1
  met: Record<string, Met>
  /** The last one played. */
  daily: Daily | null
  bestShift: number
}

export const EMPTY: QueueState = { v: 1, ...START, met: {}, daily: null, bestShift: 0 }

export type QueueAction =
  /** `against` is the pull request's own rating. Without it the answer is not rated, and a second answer never is. */
  | { type: 'answer'; id: string; score: Score; at: number; against?: number }
  | { type: 'daily'; answer: Omit<Daily, 'streak'>; at: number }
  | { type: 'shift'; handled: number }

export function reduce(state: QueueState, action: QueueAction): QueueState {
  switch (action.type) {
    case 'answer': {
      const { id, score, at, against } = action
      const before = state.met[id]
      if (before) return { ...state, met: { ...state.met, [id]: { ...before, at, again: score } } }
      const met = { ...state.met, [id]: { score, at, rated: against !== undefined } }
      return { ...state, ...(against === undefined ? {} : rateAnswer(state, against, score)), met }
    }
    case 'daily': {
      const { answer, at } = action
      if (isPlayed(answer.day, state.daily)) return state
      const daily = { ...answer, streak: streakOn(answer.day, state.daily) + 1 }
      // An answer like any other, but not a rated one. That takes it out of the queue, so nobody meets it there again.
      return { ...reduce(state, { type: 'answer', id: answer.id, score: answer.score, at }), daily }
    }
    case 'shift':
      return { ...state, bestShift: Math.max(state.bestShift, action.handled) }
  }
}

/** Rated answers still to go before the number is shown. */
export function untilRated(state: QueueState): number {
  return Math.max(0, HIDDEN_FOR - Object.values(state.met).filter((entry) => entry.rated).length)
}

// ---------------------------------------------------------------- reading it back

type Loose = Record<string, unknown>

const isRecord = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value)
const isScore = (value: unknown): value is Score => value === 0 || value === 0.5 || value === 1
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0
const isWithin = (value: unknown, low: number, high: number): value is number => typeof value === 'number' && value >= low && value <= high

function readMet(value: unknown): Record<string, Met> {
  const met: Record<string, Met> = {}
  for (const [id, entry] of Object.entries(isRecord(value) ? value : {})) {
    if (!isRecord(entry) || !isScore(entry.score)) continue
    met[id] = {
      score: entry.score,
      rated: entry.rated === true,
      at: isCount(entry.at) ? entry.at : 0,
      ...(isScore(entry.again) ? { again: entry.again } : {}),
    }
  }
  return met
}

function readDaily(value: unknown): Daily | null {
  if (!isRecord(value)) return null
  const { day, id, score, ms, streak, verdict, line } = value
  if (typeof day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(day) || Number.isNaN(dayNumber(day))) return null
  if (typeof id !== 'string' || !isScore(score) || (verdict !== 'merge' && verdict !== 'reject')) return null
  return { day, id, score, verdict, ms: isCount(ms) ? ms : 0, streak: isCount(streak) ? Math.max(1, streak) : 1, ...(isCount(line) ? { line } : {}) }
}

/** The state from what was stored. Whatever does not hold up is dropped, and the rest is kept. */
export function parse(raw: string | null): QueueState {
  let stored: unknown
  try {
    stored = JSON.parse(raw ?? 'null')
  } catch {
    return EMPTY
  }
  if (!isRecord(stored) || stored.v !== 1) return EMPTY
  const { rating, deviation, bestShift } = stored
  const sound = isWithin(rating, -1000, 5000) && isWithin(deviation, 1, START.deviation)
  return {
    v: 1,
    ...(sound ? { rating, deviation } : START),
    met: readMet(stored.met),
    daily: readDaily(stored.daily),
    bestShift: isCount(bestShift) ? bestShift : 0,
  }
}
