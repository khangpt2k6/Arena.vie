import { getRuntime } from './runtime'
import type { LanguageId } from './runtime/types'
import type { Problem, TestCase } from '../problems/types'

export type CaseStatus = 'passed' | 'failed' | 'error' | 'timeout'

export type SubmissionStatus =
  | 'accepted'
  | 'wrong-answer'
  | 'runtime-error'
  | 'timeout'
  | 'not-supported'

export interface CaseResult {
  test: TestCase
  status: CaseStatus
  actual: string
  /** Whatever the submission printed. Shown to the user, never compared. */
  debug: string
  stderr: string
  timeMs: number
}

export interface JudgeResult {
  status: SubmissionStatus
  cases: CaseResult[]
  passed: number
  total: number
  totalTimeMs: number
  /** Highest level where every case passed. 0 when even level 1 fails. */
  levelsCleared: number
  firstFailure?: CaseResult
}

const DEFAULT_TIMEOUT_MS = 8000

/** Trailing whitespace and blank tail lines never carry meaning here. */
export function normalize(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/, ''))
    .join('\n')
    .replace(/\n+$/, '')
}

export interface JudgeOptions {
  problem: Problem
  language: LanguageId
  userCode: string
  /** Run mode uses sample cases only; submit mode uses everything. */
  sampleOnly: boolean
  /** When set, only cases at or below this level are judged. */
  maxLevel?: number
  onProgress?: (done: number, total: number) => void
}

export function selectTests(options: JudgeOptions): TestCase[] {
  const { problem, sampleOnly, maxLevel } = options
  return problem.tests.filter((test) => {
    if (sampleOnly && !test.sample) return false
    if (maxLevel !== undefined && test.level > maxLevel) return false
    return true
  })
}

export async function judge(options: JudgeOptions): Promise<JudgeResult> {
  const { problem, language, userCode, onProgress } = options
  const runtime = getRuntime(language)
  const runnerCode = problem.runner[language]
  const tests = selectTests(options)

  if (runtime.status === 'unavailable' || !runnerCode) {
    return {
      status: 'not-supported',
      cases: [],
      passed: 0,
      total: tests.length,
      totalTimeMs: 0,
      levelsCleared: 0,
    }
  }

  const timeoutMs = problem.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const cases: CaseResult[] = []
  let totalTimeMs = 0

  for (const [index, test] of tests.entries()) {
    const result = await runtime.run({ userCode, runnerCode, input: test.input, timeoutMs })
    totalTimeMs += result.timeMs

    let status: CaseStatus
    if (result.timedOut) status = 'timeout'
    else if (!result.ok) status = 'error'
    else status = normalize(result.stdout) === normalize(test.expected) ? 'passed' : 'failed'

    cases.push({
      test,
      status,
      actual: result.stdout,
      debug: result.debug,
      stderr: result.stderr,
      timeMs: result.timeMs,
    })
    onProgress?.(index + 1, tests.length)

    // A crash or a hang means the submission is broken; stop burning time.
    if (status === 'timeout' || status === 'error') break
  }

  const passed = cases.filter((entry) => entry.status === 'passed').length
  const firstFailure = cases.find((entry) => entry.status !== 'passed')

  return {
    status: toSubmissionStatus(cases, tests.length),
    cases,
    passed,
    total: tests.length,
    totalTimeMs,
    levelsCleared: countClearedLevels(problem, cases),
    firstFailure,
  }
}

function toSubmissionStatus(cases: CaseResult[], total: number): SubmissionStatus {
  if (cases.some((entry) => entry.status === 'timeout')) return 'timeout'
  if (cases.some((entry) => entry.status === 'error')) return 'runtime-error'
  if (cases.length < total || cases.some((entry) => entry.status === 'failed')) {
    return 'wrong-answer'
  }
  return 'accepted'
}

/** Levels are cumulative, so the streak stops at the first level with a failure. */
function countClearedLevels(problem: Problem, cases: CaseResult[]): number {
  const levels = [...new Set(problem.tests.map((test) => test.level))].sort((a, b) => a - b)
  let cleared = 0
  for (const level of levels) {
    const atLevel = cases.filter((entry) => entry.test.level === level)
    const expected = problem.tests.filter((test) => test.level === level).length
    if (atLevel.length !== expected) break
    if (!atLevel.every((entry) => entry.status === 'passed')) break
    cleared = level
  }
  return cleared
}
