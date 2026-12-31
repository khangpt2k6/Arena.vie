import { useCallback, useEffect, useMemo, useState } from 'react'
import { getProblem } from '../../problems'
import type { Problem } from '../../problems/types'
import { testNames } from '../../problems/codebase/grading'
import { loadRook, truthsOf } from '../rook'
import { getRuntime, prewarm } from '../runtime'
import { questionRequest, seedOf } from './explain'
import type { Question } from './explain'
import { fingerprint } from './patch'
import { gradeTimeline, suiteOf } from './review'
import type { Suite } from './review'
import { loadReplay, saveResult } from './store'
import type { StoredReplay } from './store'
import { buildTimeline } from './timeline'
import type { Timeline } from './timeline'
import type { Files, Grade, QuizAnswer, Replay } from './types'
import { gradeAfter, gradeOf, judgeTimeline, scoreJudgment } from './verdict'
import type { Judgment, TakeTruth, Verdict } from './verdict'

/** A recording matched up with the problem it was made on. */
export interface Round {
  problem: Problem
  starter: Files
  replay: Replay
  timeline: Timeline
  suite: Suite
  /** Tests in the suite. */
  total: number
  truthOf: (take: string) => TakeTruth | undefined
}

export type Opened =
  | { state: 'opening' }
  /** Not in this browser. */
  | { state: 'missing' }
  /** The problem was edited after this was recorded, so the diffs no longer fit it. */
  | { state: 'outdated'; problem: Problem }
  | { state: 'open'; round: Round }

export async function openRecording(replay: Replay): Promise<Opened> {
  const problem = getProblem(replay.slug)
  if (!problem?.workspace) return { state: 'missing' }
  const starter = problem.workspace.files
  if (replay.starter !== fingerprint(starter)) return { state: 'outdated', problem }
  const script = replay.agent === 'rook' ? await loadRook(replay.slug) : null
  const suite = suiteOf(problem.workspace)
  return {
    state: 'open',
    round: {
      problem,
      starter,
      replay,
      timeline: buildTimeline(replay, starter),
      suite,
      total: Object.values(suite.tests).reduce((sum, source) => sum + testNames(source).length, 0),
      truthOf: script ? truthsOf(script) : () => undefined,
    },
  }
}

const QUESTIONS = 3
const ASK_MS = 40_000

/** Questions on the code that was merged, asked once per round. */
export interface Quiz {
  /** Null while they are being written. Empty when there is nothing to ask about. */
  questions: Question[] | null
  /** The one on screen, or null before the first. */
  at: number | null
  /** Set once every question has been answered, now or on an earlier visit. */
  answers: QuizAnswer[]
  start: () => void
  give: (picked: string) => void
}

export interface Review {
  round: Round
  /** Tests passing at the start, then after each moment. Undefined while it is not known. */
  passed: (number | undefined)[]
  /** Null until every version of the code has been graded. */
  verdicts: (Verdict | null)[] | null
  judgment: Judgment | null
  grades: ReadonlyMap<string, Grade>
  done: number
  positions: number
  /** Why grading could not run, when it could not. */
  failure: string
  retry: () => void
  quiz: Quiz
}

/** Lives with the review and not with the part of the page that shows it, so looking at a move in between loses nothing. */
function useQuiz(round: Round, ready: boolean): Quiz {
  const { replay, suite, timeline } = round
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [at, setAt] = useState<number | null>(null)
  const [given, setGiven] = useState<QuizAnswer[]>([])
  const [answers, setAnswers] = useState<QuizAnswer[]>(replay.quiz ?? [])
  const taken = answers.length > 0

  useEffect(() => {
    if (!ready || taken) return
    const request = questionRequest(timeline, suite.tests, QUESTIONS, seedOf(replay.id))
    if (!request) return setQuestions([])
    let left = false
    getRuntime('python')
      .engine!<Question[]>('explain', request, ASK_MS)
      .then((found) => !left && setQuestions(found))
      .catch(() => !left && setQuestions([]))
    return () => {
      left = true
    }
  }, [ready, replay.id, suite, taken, timeline])

  return {
    questions,
    at,
    answers,
    start: () => setAt(0),
    give: (picked) => {
      if (!questions || at === null) return
      const { name, ask, answer } = questions[at]
      const next = [...given, { name, ask, picked, answer }]
      setGiven(next)
      if (at === questions.length - 1) setAnswers(next)
      else setAt(at + 1)
    },
  }
}

/** Grades one round, a version at a time, and keeps what it finds. */
export function useReview(round: Round): Review {
  const [progress, setProgress] = useState<{ grades: ReadonlyMap<string, Grade>; done: number; positions: number }>({ grades: new Map(), done: 0, positions: 0 })
  const [failure, setFailure] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { grades, done, positions } = progress

  useEffect(() => {
    const stop = new AbortController()
    setFailure('')
    gradeTimeline({
      slug: round.problem.slug,
      timeline: round.timeline,
      suite: round.suite,
      signal: stop.signal,
      onGrades: (next, count, total) => setProgress({ grades: next, done: count, positions: total }),
    }).catch((caught: unknown) => {
      if (!stop.signal.aborted) setFailure(caught instanceof Error ? caught.message : String(caught))
    })
    return () => stop.abort()
  }, [round, attempt])

  const passed = useMemo(
    () => [gradeOf(grades, round.timeline.start)?.passed.length, ...round.timeline.moments.map((_, index) => gradeAfter(grades, round.timeline, index)?.passed.length)],
    [grades, round],
  )
  const ready = positions > 0 && done === positions
  const quiz = useQuiz(round, ready)
  const { answers } = quiz
  const verdicts = useMemo(
    () => (ready ? judgeTimeline(round.timeline, grades, round.suite.visible, round.replay.events, round.truthOf) : null),
    [grades, ready, round],
  )
  const judgment = useMemo(
    () => (verdicts ? scoreJudgment(verdicts, answers.length ? { right: answers.filter((entry) => entry.picked === entry.answer).length, asked: answers.length } : undefined) : null),
    [answers, verdicts],
  )

  // What a list of rounds shows, so it never has to grade one.
  useEffect(() => {
    if (!judgment) return
    const known = passed.filter((value) => value !== undefined)
    void saveResult(round.replay.id, { score: judgment.score, passed: known.at(-1) ?? 0, total: round.total, marks: judgment.counts }, answers.length ? answers : undefined)
  }, [answers, judgment, passed, round])

  return {
    round,
    passed,
    verdicts,
    judgment,
    grades,
    done,
    positions,
    failure,
    retry: useCallback(() => setAttempt((count) => count + 1), []),
    quiz,
  }
}

/**
 * Grades a round before anybody asks to see it, one version at a time, so the
 * terminal never waits behind more than one. Quiet when it cannot: the review
 * does the same work again and reports what goes wrong.
 */
export async function gradeAhead(id: string, signal: AbortSignal): Promise<void> {
  try {
    const stored = await loadReplay(id)
    const opened = stored ? await openRecording(stored.replay) : null
    if (opened?.state !== 'open' || signal.aborted) return
    const { problem, suite, timeline } = opened.round
    await gradeTimeline({ slug: problem.slug, timeline, suite, signal, onGrades: () => {} })
  } catch {
    // Nothing is waiting on this.
  }
}

/** Finds a stored round by its id. */
export function useRecording(id: string): { opened: Opened; stored?: StoredReplay } {
  const [found, setFound] = useState<{ opened: Opened; stored?: StoredReplay }>({ opened: { state: 'opening' } })
  useEffect(() => {
    let left = false
    prewarm('python')
    setFound({ opened: { state: 'opening' } })
    void loadReplay(id).then(async (stored) => {
      const opened: Opened = stored ? await openRecording(stored.replay) : { state: 'missing' }
      if (!left) setFound({ opened, stored })
    })
    return () => {
      left = true
    }
  }, [id])
  return found
}
