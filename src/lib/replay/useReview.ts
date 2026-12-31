import { useCallback, useEffect, useMemo, useState } from 'react'
import { getProblem } from '../../problems'
import type { Problem } from '../../problems/types'
import { testNames } from '../../problems/codebase/grading'
import { loadRook, truthsOf } from '../rook'
import { getRuntime, prewarm } from '../runtime'
import { sandboxedPython } from '../runtime/pythonRuntime'
import type { EngineOp } from '../runtime/types'
import { questionRequest, seedOf } from './explain'
import type { Question } from './explain'
import { peekLink, scriptKey, unpack } from './pack'
import { fingerprint } from './patch'
import { gradeTimeline, suiteOf } from './review'
import type { Suite } from './review'
import { loadReplay, saveResult } from './store'
import type { Voice } from './story'
import { buildTimeline } from './timeline'
import type { Timeline } from './timeline'
import type { Files, Grade, QuizAnswer, Replay } from './types'
import { gradeAfter, gradeOf, judgeTimeline, scoreJudgment } from './verdict'
import type { CallVerdict, Judgment, TakeTruth, Verdict } from './verdict'

type Engine = <T>(op: EngineOp, payload: unknown, timeoutMs: number) => Promise<T>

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
  /** Set when the round came in a link: where its code may run, and what its player answered. */
  shared?: { engine: Engine; picks: string[] }
  /** Set for the sample round, which comes with its grades. */
  sample?: ReadonlyMap<string, Grade>
}

export type Opened =
  | { state: 'opening' }
  /** Not in this browser. */
  | { state: 'missing' }
  /** A link that does not hold a round, most often because it was cut short. */
  | { state: 'broken' }
  /** The problem was edited after this was recorded, so the diffs no longer fit it. */
  | { state: 'outdated'; problem: Problem }
  | { state: 'open'; round: Round }

function roundOf(problem: Problem, replay: Replay, truthOf: Round['truthOf'], from: Pick<Round, 'shared' | 'sample'> = {}): Round {
  const workspace = problem.workspace!
  const suite = suiteOf(workspace)
  return {
    problem,
    starter: workspace.files,
    replay,
    timeline: buildTimeline(replay, workspace.files),
    suite,
    total: Object.values(suite.tests).reduce((sum, source) => sum + testNames(source).length, 0),
    truthOf,
    ...from,
  }
}

export async function openRecording(replay: Replay, sample?: Round['sample']): Promise<Opened> {
  const problem = getProblem(replay.slug)
  if (!problem?.workspace) return { state: 'missing' }
  if (replay.starter !== fingerprint(problem.workspace.files)) return { state: 'outdated', problem }
  const script = replay.agent === 'rook' ? await loadRook(replay.slug) : null
  return { state: 'open', round: roundOf(problem, replay, script ? truthsOf(script) : () => undefined, sample ? { sample } : {}) }
}

async function openLink(data: string, engine: Engine): Promise<Opened> {
  try {
    const { slug, raw } = await peekLink(data)
    const problem = getProblem(slug)
    if (!problem?.workspace) return { state: 'broken' }
    const script = await loadRook(slug)
    const { replay, script: wrote, picks } = unpack(raw, problem.workspace.files, script)
    const old = replay.starter !== fingerprint(problem.workspace.files) || (replay.agent === 'rook' && wrote !== scriptKey(script))
    if (old) return { state: 'outdated', problem }
    return { state: 'open', round: roundOf(problem, replay, script && replay.agent === 'rook' ? truthsOf(script) : () => undefined, { shared: { engine, picks } }) }
  } catch {
    return { state: 'broken' }
  }
}

const QUESTIONS = 3
const ASK_MS = 40_000
const GRADE_MS = 40_000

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
  voice: Voice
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

const mine: Engine = (op, payload, timeoutMs) => getRuntime('python').engine!(op, payload, timeoutMs)

/** Lives with the review and not with the part of the page that shows it, so looking at a move in between loses nothing. */
function useQuiz(round: Round, ready: boolean): Quiz {
  const { replay, shared, suite, timeline } = round
  const [questions, setQuestions] = useState<Question[] | null>(null)
  const [at, setAt] = useState<number | null>(null)
  const [given, setGiven] = useState<QuizAnswer[]>([])
  const [answers, setAnswers] = useState<QuizAnswer[]>(replay.quiz ?? [])
  const taken = answers.length > 0

  useEffect(() => {
    if (!ready || taken || (shared && shared.picks.length === 0)) return
    const request = questionRequest(timeline, suite.tests, QUESTIONS, seedOf(replay.id))
    if (!request) return setQuestions([])
    let left = false
    ;(shared?.engine ?? mine)<Question[]>('explain', request, ASK_MS)
      .then((found) => {
        if (left) return
        // The same seed asks the same questions, so a shared round only brings what was picked.
        if (shared) setAnswers(found.slice(0, shared.picks.length).map(({ name, ask, answer }, index) => ({ name, ask, answer, picked: shared.picks[index] })))
        else setQuestions(found)
      })
      .catch(() => !left && setQuestions([]))
    return () => {
      left = true
    }
  }, [ready, replay.id, shared, suite, taken, timeline])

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

const isGrade = (value: unknown): value is Grade => {
  const grade = value as Grade | null
  return Array.isArray(grade?.passed) && Array.isArray(grade.broken) && typeof grade.failed === 'object' && grade.failed !== null
}

/** Grades one round, a version at a time, and keeps what it finds. */
export function useReview(round: Round): Review {
  const [progress, setProgress] = useState<{ grades: ReadonlyMap<string, Grade>; done: number; positions: number }>({ grades: new Map(), done: 0, positions: 0 })
  const [failure, setFailure] = useState('')
  const [attempt, setAttempt] = useState(0)
  const { grades, done, positions } = progress
  const { shared, sample } = round
  const own = !shared && !sample

  useEffect(() => {
    const stop = new AbortController()
    setFailure('')
    gradeTimeline({
      slug: round.problem.slug,
      timeline: round.timeline,
      suite: round.suite,
      signal: stop.signal,
      onGrades: (next, count, total) => setProgress({ grades: next, done: count, positions: total }),
      ...(sample ? { known: sample } : {}),
      // Somebody else's code runs apart from this site, and what it says about itself is not kept.
      ...(shared
        ? {
            known: new Map(),
            grade: async ({ files, watch }: { files: Files; watch?: Record<string, number[]> }, tests: Files) => {
              const found = await shared.engine<unknown>('grade', { files, tests, watch }, GRADE_MS)
              if (!isGrade(found)) throw new Error('The code in this round answered for the tests')
              return found
            },
          }
        : {}),
    }).catch((caught: unknown) => {
      if (!stop.signal.aborted) setFailure(caught instanceof Error ? caught.message : String(caught))
    })
    return () => stop.abort()
  }, [round, sample, shared, attempt])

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
    if (!judgment || !own) return
    const known = passed.filter((value) => value !== undefined)
    void saveResult(round.replay.id, { score: judgment.score, passed: known.at(-1) ?? 0, total: round.total, marks: judgment.counts }, answers.length ? answers : undefined)
  }, [answers, judgment, own, passed, round])

  return {
    round,
    voice: own ? 'you' : 'they',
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
 * terminal never waits behind more than one. Resolves with how each call on
 * the agent's edits went, or null when it cannot tell: the review does the
 * same work again and reports what goes wrong.
 */
export async function gradeAhead(replay: Replay, signal: AbortSignal): Promise<CallVerdict[] | null> {
  try {
    const opened = await openRecording(replay)
    if (opened.state !== 'open' || signal.aborted) return null
    const { problem, suite, timeline, truthOf } = opened.round
    let grades: ReadonlyMap<string, Grade> = new Map()
    await gradeTimeline({ slug: problem.slug, timeline, suite, signal, onGrades: (next) => (grades = next) })
    if (signal.aborted) return null
    return judgeTimeline(timeline, grades, suite.visible, replay.events, truthOf).filter((entry) => entry?.kind === 'call')
  } catch {
    return null
  }
}

/** Finds a stored round by its id. */
export function useStoredRound(id: string): Opened {
  const [opened, setOpened] = useState<Opened>({ state: 'opening' })
  useEffect(() => {
    let left = false
    prewarm('python')
    setOpened({ state: 'opening' })
    void loadReplay(id).then(async (stored) => {
      const next: Opened = stored ? await openRecording(stored.replay) : { state: 'missing' }
      if (!left) setOpened(next)
    })
    return () => {
      left = true
    }
  }, [id])
  return opened
}

/** The round behind /replay/sample. Its grades come with it, so nothing has to run first. */
export function useSampleRound(): Opened {
  const [opened, setOpened] = useState<Opened>({ state: 'opening' })
  useEffect(() => {
    let left = false
    void import('./sample.gen')
      .then(({ SAMPLE, SAMPLE_GRADES }) => openRecording(SAMPLE, new Map(SAMPLE_GRADES)))
      .then((next) => {
        if (!left) setOpened(next)
      })
    return () => {
      left = true
    }
  }, [])
  return opened
}

/** Reads a round out of a link, and keeps a sandbox to run it in for as long as the page is open. */
export function useSharedRound(data: string): Opened {
  const [opened, setOpened] = useState<Opened>({ state: 'opening' })
  useEffect(() => {
    let left = false
    const python = sandboxedPython()
    setOpened({ state: 'opening' })
    void openLink(data, (op, payload, timeoutMs) => python.engine(op, payload, timeoutMs)).then((next) => {
      if (!left) setOpened(next)
    })
    return () => {
      left = true
      python.close()
    }
  }, [data])
  return opened
}
