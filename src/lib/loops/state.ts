/**
 * What the site remembers about somebody's interview loops: runs, and the day
 * the real one is on.
 *
 * Pure: no storage, no clock, no page. store.ts keeps the result in the
 * browser, scripts/check_loops.ts runs it under Node.
 */

import type { LoopRound } from '../../data/loops/types'

/** What a round came to, written down when it ends, so that later practice on the same problem changes nothing here. */
export interface RoundResult {
  /** Submissions in the round. */
  submitted: number
  /** Of the best submission. */
  passed: number
  total: number
  levels: number
  ofLevels: number
}

export interface RoundRun extends Pick<LoopRound, 'name' | 'kind' | 'minutes'> {
  /** The problem drawn for it. A talk has none. */
  slug?: string
  startedAt?: number
  endedAt?: number
  /** For a talk: milliseconds spent on each question. */
  answers?: number[]
  result?: RoundResult
}

export interface LoopRun {
  id: string
  company: string
  startedAt: number
  /** Set once the last round is over, or when it is given up. */
  endedAt?: number
  /** The rounds as they were when it began: what we know of a loop can change, a run does not. */
  rounds: RoundRun[]
}

export interface LoopsState {
  v: 1
  /** The latest first. At most one of them is still going. */
  runs: LoopRun[]
  /** Company to the day of the real interview, 2027-01-20. */
  dates: Record<string, string>
}

export const EMPTY: LoopsState = { v: 1, runs: [], dates: {} }
/** Runs kept. The oldest go first. */
const KEEP = 30

export type LoopAction =
  | { type: 'start'; id: string; company: string; rounds: Pick<RoundRun, 'name' | 'kind' | 'minutes' | 'slug'>[]; at: number }
  /** The clock of a round starts. Its problem is shown from here on. */
  | { type: 'enter'; at: number }
  | { type: 'leave'; at: number; result?: RoundResult; answers?: number[] }
  /** Stops the run where it is. */
  | { type: 'stop'; at: number }
  | { type: 'forget'; id: string }
  | { type: 'date'; company: string; day: string | null }

/** The run that is still going, if there is one. */
export function openRun(state: LoopsState): LoopRun | undefined {
  return state.runs.find((run) => run.endedAt === undefined)
}

/** Which round of a run comes next, or is on now. All of them when it is over. */
export function roundAt(run: LoopRun): number {
  const at = run.rounds.findIndex((round) => round.endedAt === undefined)
  return at < 0 ? run.rounds.length : at
}

/** Whether somebody is inside a round, with its clock going. */
export function isInRound(run: LoopRun): boolean {
  return run.endedAt === undefined && run.rounds[roundAt(run)]?.startedAt !== undefined
}

const change = (state: LoopsState, run: LoopRun): LoopsState => ({ ...state, runs: state.runs.map((entry) => (entry.id === run.id ? run : entry)) })

const withRound = (run: LoopRun, at: number, round: RoundRun): LoopRun => ({ ...run, rounds: run.rounds.map((entry, index) => (index === at ? round : entry)) })

export function reduce(state: LoopsState, action: LoopAction): LoopsState {
  const run = openRun(state)
  switch (action.type) {
    case 'start': {
      const fresh: LoopRun = { id: action.id, company: action.company, startedAt: action.at, rounds: action.rounds }
      const before = run ? reduce(state, { type: 'stop', at: action.at }) : state
      return { ...before, runs: [fresh, ...before.runs].slice(0, KEEP) }
    }
    case 'enter': {
      if (!run || isInRound(run)) return state
      const at = roundAt(run)
      return change(state, withRound(run, at, { ...run.rounds[at], startedAt: action.at }))
    }
    case 'leave': {
      if (!run || !isInRound(run)) return state
      const at = roundAt(run)
      const { result, answers } = action
      const next = withRound(run, at, { ...run.rounds[at], endedAt: action.at, ...(result && { result }), ...(answers && { answers }) })
      return change(state, at === run.rounds.length - 1 ? { ...next, endedAt: action.at } : next)
    }
    case 'stop': {
      if (!run) return state
      // A run nobody played a round of leaves nothing to look back on.
      if (!run.rounds.some((round) => round.startedAt !== undefined)) return { ...state, runs: state.runs.filter((entry) => entry !== run) }
      return change(state, { ...run, endedAt: action.at })
    }
    case 'forget':
      return { ...state, runs: state.runs.filter(({ id }) => id !== action.id) }
    case 'date': {
      const { [action.company]: _before, ...rest } = state.dates
      return { ...state, dates: action.day ? { ...rest, [action.company]: action.day } : rest }
    }
  }
}

// ---------------------------------------------------------------- the next interview

const DAY = 86_400_000

/** Whole days from one day to another, both as 2027-01-20. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY)
}

/** The day as somebody's own calendar has it. */
export function dayOf(at: Date): string {
  const two = (value: number) => String(value).padStart(2, '0')
  return `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`
}

/** The interviews still ahead, the nearest first. */
export function ahead(state: LoopsState, today: string): { company: string; day: string; days: number }[] {
  return Object.entries(state.dates)
    .map(([company, day]) => ({ company, day, days: daysBetween(today, day) }))
    .filter(({ days }) => days >= 0)
    .sort((a, b) => a.days - b.days)
}

// ---------------------------------------------------------------- reading it back

type Loose = Record<string, unknown>

const isRecord = (value: unknown): value is Loose => typeof value === 'object' && value !== null && !Array.isArray(value)
const isCount = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0
const KINDS: ReadonlySet<unknown> = new Set<LoopRound['kind']>(['talk', 'assessment', 'coding', 'practical', 'ai', 'review', 'design', 'takehome'])
const isKind = (value: unknown): value is LoopRound['kind'] => KINDS.has(value)
const isDay = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))

function readResult(value: unknown): RoundResult | undefined {
  if (!isRecord(value)) return undefined
  const { submitted, passed, total, levels, ofLevels } = value
  if (![submitted, passed, total, levels, ofLevels].every(isCount)) return undefined
  return { submitted, passed, total, levels, ofLevels } as RoundResult
}

function readRound(value: unknown): RoundRun | null {
  if (!isRecord(value)) return null
  const { name, kind, minutes, slug, startedAt, endedAt, answers } = value
  if (typeof name !== 'string' || !isKind(kind)) return null
  const result = readResult(value.result)
  return {
    name,
    kind,
    ...(isCount(minutes) && minutes > 0 && { minutes }),
    ...(typeof slug === 'string' && { slug }),
    ...(isCount(startedAt) && { startedAt }),
    ...(isCount(startedAt) && isCount(endedAt) && endedAt >= startedAt && { endedAt }),
    ...(Array.isArray(answers) && answers.every(isCount) && { answers }),
    ...(result && { result }),
  }
}

function readRun(value: unknown): LoopRun | null {
  if (!isRecord(value) || !Array.isArray(value.rounds)) return null
  const { id, company, startedAt, endedAt } = value
  const rounds = value.rounds.map(readRound)
  if (typeof id !== 'string' || typeof company !== 'string' || !isCount(startedAt) || !rounds.length || rounds.includes(null)) return null
  const run = { id, company, startedAt, rounds: rounds as RoundRun[] }
  if (isCount(endedAt)) return { ...run, endedAt }
  return roundAt(run) < run.rounds.length ? run : { ...run, endedAt: run.rounds.at(-1)?.endedAt }
}

/** The state from what was stored. Whatever does not hold up is dropped, and the rest is kept. */
export function parse(raw: string | null): LoopsState {
  let stored: unknown
  try {
    stored = JSON.parse(raw ?? 'null')
  } catch {
    return EMPTY
  }
  if (!isRecord(stored) || stored.v !== 1) return EMPTY
  const runs = (Array.isArray(stored.runs) ? stored.runs : []).map(readRun).filter((run) => run !== null)
  let going = false
  return {
    v: 1,
    // Two that are going would leave nobody sure which one a page is about.
    runs: runs
      .map((run) => {
        if (run.endedAt !== undefined) return run
        if (going) return { ...run, endedAt: run.startedAt }
        going = true
        return run
      })
      .slice(0, KEEP),
    dates: Object.fromEntries(Object.entries(isRecord(stored.dates) ? stored.dates : {}).filter((entry): entry is [string, string] => isDay(entry[1]))),
  }
}
