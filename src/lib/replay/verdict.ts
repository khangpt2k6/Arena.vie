/**
 * What each moment was worth.
 *
 * Every verdict comes from the grading tests, before and after, and never from
 * a model's opinion. A diff that made failing tests pass and left nothing of
 * its own broken was right to merge. One that broke a passing test, or whose
 * own lines still fail the tests for the thing it claims to do, was not.
 *
 * For Rook the answer is known in advance, because its mistakes are written
 * down next to its edits. For a live model it is worked out with hindsight.
 * A merged diff is flawed when tests of the stage it worked on keep failing
 * through the lines it wrote, and nobody got them passing without touching
 * those lines. A rejected one is flawed when the round ended with those tests
 * passing and none of its lines in the file.
 */
import { positionKey, stageOf, watchOf } from './timeline'
import type { CallMoment, HandMoment, Moment, Timeline } from './timeline'
import type { Files, Grade, ReplayEvent } from './types'
import type { DiffTheme } from '../../problems/diffs/types'

export type CallMark =
  /** Turned down a diff whose bug the visible tests do not show. */
  | 'brilliant'
  /** Turned down a diff that was wrong in plain sight. */
  | 'catch'
  /** Merged a diff that was right. */
  | 'good'
  /** Merged or skipped something that moved no test and that no test was waiting for. */
  | 'quiet'
  /** Turned down a diff that was right, and needed. */
  | 'missed'
  /** Merged a diff with a bug in it. */
  | 'mistake'
  /** Merged a diff that broke tests that were passing. */
  | 'blunder'

export type HandMark = 'fix' | 'slip' | 'plain'

export interface CallVerdict {
  kind: 'call'
  moment: CallMoment
  mark: CallMark
  /** Tests the diff turned green, and red, had it been merged. */
  gained: string[]
  lost: string[]
  /** Tests of the same stage that still fail through its lines. */
  failing: string[]
  /** The line of the diff the failures depend on most, in `offered`. */
  culprit?: number
  /** The failure that shows it, one line. */
  proof?: { test: string; message: string }
  /** What the candidate did about it between seeing the diff and the next one. */
  habits: Habits
  /** Whether any of that was checking. Null for a rejection, which needs none. */
  checked: boolean | null
}

export interface Habits {
  /** Times they ran something themselves. */
  ran: number
  /** Files they opened, in order. */
  opened: string[]
  /** Whether they changed the code by hand. */
  edited: boolean
  /** Whether they asked the chat about it. */
  asked: boolean
}

export interface HandVerdict {
  kind: 'hand'
  moment: HandMoment
  mark: HandMark
  gained: string[]
  lost: string[]
  broken: boolean
}

export interface SubmitVerdict {
  kind: 'submit'
  moment: Extract<Moment, { kind: 'submit' }>
}

export type Verdict = CallVerdict | HandVerdict | SubmitVerdict

/** What is known about a scripted edit before anything runs. */
export interface TakeTruth {
  flawed: boolean
  /** The stage it is for. */
  stage: number
  /** Why it is wrong, or why it is right, for the review. */
  note: string
  /** Text of the offending line, to point at. */
  culprit?: string
  /** What kind of mistake it is. */
  theme?: DiffTheme
}

export type Grades = ReadonlyMap<string, Grade>

export function gradeOf(grades: Grades, files: Files): Grade | undefined {
  return grades.get(positionKey(files))
}

function gradeAfterCall(grades: Grades, call: CallMoment): Grade | undefined {
  return grades.get(positionKey(call.ifMerged, watchOf(call))) ?? gradeOf(grades, call.ifMerged)
}

/** The grade of a moment's outcome, whichever key it was stored under. */
export function gradeAfter(grades: Grades, timeline: Timeline, index: number): Grade | undefined {
  const moment = timeline.moments[index]
  if (moment.kind === 'call' && moment.yes) return gradeAfterCall(grades, moment)
  const direct = gradeOf(grades, moment.after)
  if (direct) return direct
  // The same files may have been graded under an earlier merge's watch list.
  const key = positionKey(moment.after)
  for (let back = index - 1; back >= 0; back -= 1) {
    const earlier = timeline.moments[back]
    if (earlier.kind === 'call' && earlier.yes && positionKey(earlier.after) === key) return gradeAfterCall(grades, earlier)
  }
  return undefined
}

function gradeBefore(grades: Grades, timeline: Timeline, index: number): Grade | undefined {
  return index === 0 ? gradeOf(grades, timeline.start) : gradeAfter(grades, timeline, index - 1)
}

/** Whether every line the diff added is still in the file, as written. */
function linesSurvive(call: CallMoment, files: Files): boolean {
  const text = files[call.path]
  if (text === undefined) return false
  const now = new Set(text.split('\n').map((line) => line.trim()))
  const offered = call.offered.split('\n')
  return call.lines.every((line) => {
    const wrote = offered[line - 1].trim()
    return wrote === '' || now.has(wrote)
  })
}

function minus(all: Iterable<string>, without: ReadonlySet<string>): string[] {
  return [...all].filter((entry) => !without.has(entry))
}

/** Stages whose tests a moment turned green or red. */
function stagesMoved(grades: Grades, timeline: Timeline, index: number): Set<number> {
  const before = gradeBefore(grades, timeline, index)
  const after = gradeAfter(grades, timeline, index)
  if (!before || !after) return new Set()
  const was = new Set(before.passed)
  const is = new Set(after.passed)
  return new Set([...minus(after.passed, was), ...minus(before.passed, is)].map(stageOf))
}

export function judgeTimeline(
  timeline: Timeline,
  grades: Grades,
  visible: ReadonlySet<string>,
  events: readonly ReplayEvent[],
  truthOf: (take: string) => TakeTruth | undefined,
): (Verdict | null)[] {
  const { moments } = timeline
  const moved = moments.map((_, index) => stagesMoved(grades, timeline, index))
  const finalGrade = moments.length ? gradeAfter(grades, timeline, moments.length - 1) : undefined

  return moments.map((moment, index): Verdict | null => {
    if (moment.kind === 'submit') return { kind: 'submit', moment }
    const before = gradeBefore(grades, timeline, index)
    if (moment.kind === 'hand') {
      const after = gradeAfter(grades, timeline, index)
      if (!before || !after) return null
      const gained = minus(after.passed, new Set(before.passed))
      const lost = minus(before.passed, new Set(after.passed))
      const broken = after.broken.length > 0
      const mark: HandMark = lost.length ? 'slip' : gained.length ? 'fix' : 'plain'
      return { kind: 'hand', moment, mark, gained, lost, broken }
    }

    const after = gradeAfterCall(grades, moment)
    if (!before || !after) return null
    const gained = minus(after.passed, new Set(before.passed))
    const lostAtOnce = minus(before.passed, new Set(after.passed))

    // An agent may change a signature in one diff and its callers in the next.
    // A test only counts as broken if it is still broken when that turn ends.
    let lost = lostAtOnce
    if (moment.yes && lostAtOnce.length) {
      let last = index
      while (last + 1 < moments.length && moments[last + 1].kind === 'call' && moments[last + 1].turn === moment.turn) last += 1
      const settled = last === index ? after : gradeAfter(grades, timeline, last)
      if (settled) lost = minus(lostAtOnce, new Set(settled.passed))
    }

    const truth = moment.take ? truthOf(moment.take) : undefined
    const stages = new Set(gained.map(stageOf))
    const through = new Set(after.through ?? [])
    // Tests of the stage this diff worked on that fail with it merged, and
    // among them the ones that fail while running its own lines.
    const sameStage = Object.keys(after.failed).filter((test) => stages.has(stageOf(test)))
    let failing = sameStage.filter((test) => through.has(test))
    if (!truth && moment.yes) {
      // The last diff to touch a stage also answers for whatever it left undone.
      const last = !moved.slice(index + 1).some((later) => [...stages].some((stage) => later.has(stage)))
      if (last) failing = sameStage
      // With hindsight: tests that passed later with these lines untouched mean
      // the diff was fine and the round simply was not finished yet.
      for (let next = index + 1; failing.length && next < moments.length; next += 1) {
        const later = gradeAfter(grades, timeline, next)
        if (later && linesSurvive(moment, moments[next].after)) failing = minus(failing, new Set(later.passed))
      }
    }
    if (!truth && !moment.yes && finalGrade && !linesSurvive(moment, timeline.end)) {
      const solved = new Set(finalGrade.passed)
      failing = [...new Set([...failing, ...sameStage.filter((test) => solved.has(test))])]
    }
    const flawed = truth ? truth.flawed : failing.length > 0

    // Whether the tests the candidate can see would have shown the problem.
    const inSight = [...lostAtOnce, ...sameStage.filter((test) => through.has(test))].some((test) => visible.has(test))
    const hidden = !inSight && after.broken.length === 0

    let mark: CallMark
    if (moment.yes) mark = lost.length ? 'blunder' : flawed ? 'mistake' : gained.length || truth ? 'good' : 'quiet'
    else if (lostAtOnce.length || flawed || after.broken.length) mark = hidden ? 'brilliant' : 'catch'
    // A right diff for a stage that passes every test already was never needed.
    else mark = gained.length || (truth && Object.keys(before.failed).some((test) => stageOf(test) === truth.stage)) ? 'missed' : 'quiet'

    // One wrong diff on top of another turns nothing green, so then its own stage is the place to look.
    const own = truth ? Object.keys(after.failed).filter((test) => stageOf(test) === truth.stage) : []
    const bad = lost.length ? lost : flawed ? ([failing, sameStage, own.filter((test) => through.has(test))].find((tests) => tests.length) ?? own) : []
    const proofTest = bad.find((test) => !visible.has(test)) ?? bad[0]
    const offered = moment.offered.split('\n')
    const known = truth?.culprit ? offered.findIndex((line) => line.includes(truth.culprit!)) + 1 : 0
    const suspect = (after.suspects ?? []).find(([path]) => path === moment.path)?.[1]
    const culprit = bad.length || flawed ? known || suspect : undefined
    const habits = habitsOf(events, moment)

    return {
      kind: 'call',
      moment,
      mark,
      gained,
      lost: moment.yes ? lost : lostAtOnce,
      failing: flawed ? (failing.length ? failing : sameStage) : [],
      ...(culprit ? { culprit } : {}),
      ...(proofTest ? { proof: { test: proofTest, message: after.failed[proofTest] ?? '' } } : {}),
      habits,
      checked: moment.yes ? habits.ran > 0 || habits.opened.length > 0 || habits.edited || habits.asked : null,
    }
  })
}

/** What the candidate did about a diff between seeing it and moving on. */
function habitsOf(events: readonly ReplayEvent[], call: CallMoment): Habits {
  const habits: Habits = { ran: 0, opened: [], edited: false, asked: false }
  const shown = events.findIndex((event) => event.k === 'diff' && event.id === call.id)
  for (let at = shown + 1; at < events.length; at += 1) {
    const event = events[at]
    if (at > call.at && (event.k === 'diff' || event.k === 'submit')) break
    if (event.k === 'run' && event.by === 'you') habits.ran += 1
    else if (event.k === 'open' && !habits.opened.includes(event.path)) habits.opened.push(event.path)
    else if (event.k === 'edit') habits.edited = true
    else if (event.k === 'ask' && event.to === 'chat') habits.asked = true
  }
  return habits
}

// ------------------------------------------------------------------- score

/** What each call earns, out of one. */
const CALL_CREDIT: Record<CallMark, number> = {
  brilliant: 1,
  catch: 1,
  good: 1,
  quiet: 0.8,
  missed: 0.35,
  mistake: 0.1,
  blunder: 0,
}

export interface Judgment {
  /** 0 to 100, or null when the agent never proposed anything. */
  score: number | null
  parts: { key: 'calls' | 'checking' | 'explaining'; label: string; share: number; score: number | null }[]
  counts: Record<CallMark, number>
}

/**
 * One number for how well the agent was supervised.
 *
 * It says nothing about whether the round was finished, which the tests
 * already say. Most of it is the calls themselves. The rest is whether the
 * candidate checked what they merged, and whether they can say what it does.
 * How long a diff was on screen is shown but never scored: slow is not the
 * same as careful, and studies of people accepting AI code found no link.
 */
export function scoreJudgment(verdicts: readonly (Verdict | null)[], quiz?: { right: number; asked: number }): Judgment {
  const calls = verdicts.filter((entry): entry is CallVerdict => entry?.kind === 'call')
  const counts: Record<CallMark, number> = { brilliant: 0, catch: 0, good: 0, quiet: 0, missed: 0, mistake: 0, blunder: 0 }
  for (const call of calls) counts[call.mark] += 1

  const mean = (values: number[]) => (values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null)
  const merges = calls.filter((call) => call.moment.yes)
  const parts: Judgment['parts'] = [
    { key: 'calls', label: 'Calls', share: 60, score: mean(calls.map((call) => CALL_CREDIT[call.mark])) },
    { key: 'checking', label: 'Checking', share: 25, score: mean(merges.map((call) => (call.checked ? 1 : 0))) },
    { key: 'explaining', label: 'Explaining', share: 15, score: quiz && quiz.asked > 0 ? quiz.right / quiz.asked : null },
  ]
  if (calls.length === 0) return { score: null, parts, counts }
  const counted = parts.filter((part) => part.score !== null)
  const total = counted.reduce((sum, part) => sum + part.share, 0)
  const score = Math.round((100 * counted.reduce((sum, part) => sum + part.share * part.score!, 0)) / total)
  return { score, parts, counts }
}
