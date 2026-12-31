import { getRuntime } from './runtime'
import type { LanguageId, LanguageRuntime } from './runtime/types'
import type { Problem, TestCase } from '../problems/types'
import { runnerFor, sameAnswer } from '../problems/leetcode'
import { sameStdout, stdinCase } from '../problems/formats'
import { PASSED, decodeWorkspace, gradingFiles } from '../problems/codebase/grading'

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
  /** How many cases were selected. Some may not have run, see `notRun`. */
  total: number
  /** Cases skipped because a timeout ended the run early. */
  notRun: number
  totalTimeMs: number
  /** Highest level where every case passed. 0 when even level 1 fails, and after a run on the samples, which clears nothing. */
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
  /** Fires as each case finishes, so the console can fill in while it runs. */
  onCase?: (result: CaseResult, done: number, total: number) => void
  /**
   * Inputs the solver typed into the console. Run mode only. Their expected
   * output comes from running the reference solution on the same input, the
   * way LeetCode fills in "Expected" for a custom testcase.
   */
  custom?: CustomCase[]
}

export interface CustomCase {
  input: string
  level: number
}

/** Id prefix that marks a case the solver wrote. */
export const CUSTOM_PREFIX = 'custom-'

/** What a mode judges, out of a suite already in hand. */
export function filterTests(
  all: TestCase[],
  options: { sampleOnly?: boolean; maxLevel?: number },
): TestCase[] {
  const { sampleOnly, maxLevel } = options
  return all.filter((test) => {
    if (sampleOnly && !test.sample) return false
    if (maxLevel !== undefined && test.level > maxLevel) return false
    return true
  })
}

/**
 * The same narrowing, fetching the suite first.
 *
 * Cases are fetched on demand rather than bundled with the problem, so this
 * is asynchronous. A caller that already holds the suite wants `filterTests`.
 */
export async function selectTests(options: JudgeOptions): Promise<TestCase[]> {
  return filterTests(await options.problem.loadTests(), options)
}

export async function judge(options: JudgeOptions): Promise<JudgeResult> {
  const { problem, language, userCode, onProgress, onCase } = options
  const runtime = getRuntime(language)
  const runnerCode = problem.runner[language]
  const tests = await selectTests(options)
  const custom = options.sampleOnly ? options.custom ?? [] : []
  const customTests: TestCase[] = custom
    .filter((entry) => entry.input.trim() !== '')
    .map((entry, index) => ({
      id: `${CUSTOM_PREFIX}${index + 1}`,
      level: entry.level,
      name: 'Your testcase',
      input: entry.input,
      expected: '',
      sample: true,
    }))
  tests.push(...customTests)

  if (runtime.status === 'unavailable' || !runnerCode) {
    return {
      status: 'not-supported',
      cases: [],
      passed: 0,
      total: tests.length,
      notRun: tests.length,
      totalTimeMs: 0,
      levelsCleared: 0,
    }
  }

  const together = problem.workspace && runtime.engine ? await judgeTogether(problem, userCode, tests, runtime) : null
  if (together) {
    for (const [index, entry] of together.cases.entries()) {
      onProgress?.(index + 1, tests.length)
      onCase?.(entry, index + 1, tests.length)
    }
    return summed(tests, together.cases, together.timeMs, options.sampleOnly)
  }

  const timeoutMs = problem.timeoutMs ?? DEFAULT_TIMEOUT_MS
  const cases: CaseResult[] = []
  let totalTimeMs = 0

  // A HackerRank file is judged as a program in Python: each stored case is
  // turned into stdin and stdout, and a typed one already is stdin.
  const stdin = problem.format === 'hackerrank' && language === 'python' ? problem.leetcode : undefined
  for (const [index, stored] of tests.entries()) {
    const custom = stored.id.startsWith(CUSTOM_PREFIX)
    const test = stdin && !custom ? stdinCase(stdin, stored) : stored
    // A perf case carries its own budget, so a solution with the wrong
    // complexity times out there without squeezing every other case.
    const budget = test.timeoutMs ?? timeoutMs
    const runner = runnerFor(problem, language, test.level) ?? runnerCode
    // A HackerRank case runs the whole file: stdin in, OUTPUT_PATH judged.
    const asProgram = Boolean(stdin) && !test.viaFunction
    const execute = (code: string) =>
      asProgram
        ? runtime.runIo({ userCode: code, input: test.input, timeoutMs: budget, outputFile: true })
        : runtime.run({ userCode: code, runnerCode: runner, input: test.input, timeoutMs: budget })
    if (custom) {
      const reference = problem.reference[language]
      const truth = reference ? await execute(reference) : null
      if (!truth || !truth.ok) {
        const entry: CaseResult = {
          test,
          status: 'error',
          actual: '',
          debug: '',
          stderr: truth
            ? `This input is not valid for the problem: the reference solution failed on it.\n${truth.stderr}`
            : 'No reference solution in this language to compute the expected output.',
          timeMs: 0,
        }
        cases.push(entry)
        onProgress?.(index + 1, tests.length)
        onCase?.(entry, index + 1, tests.length)
        continue
      }
      test.expected = truth.stdout.replace(/\n+$/, '')
    }
    // A LeetCode format problem generates a runner per level.
    const result = await execute(userCode)
    totalTimeMs += result.timeMs

    let status: CaseStatus
    if (result.timedOut) status = 'timeout'
    else if (!result.ok) status = 'error'
    else status = matches(problem, result.stdout, test.expected, asProgram) ? 'passed' : 'failed'

    const entry: CaseResult = {
      test,
      status,
      actual: result.stdout,
      debug: result.debug,
      stderr: result.stderr,
      timeMs: result.timeMs,
    }
    cases.push(entry)
    onProgress?.(index + 1, tests.length)
    onCase?.(entry, index + 1, tests.length)

    // A crash in one case says nothing about the next, so keep going and report
    // an honest count. A hang is different: every remaining case would burn the
    // full budget too, so stop there.
    if (status === 'timeout') break
  }

  return summed(tests, cases, totalTimeMs, options.sampleOnly)
}

/** Plenty for the slowest repository on a slow phone, and still an end to a hang. */
const TOGETHER_MS = 30_000

/**
 * Grades a repository in one go: the same files against every test, which is
 * about ten times faster than a fresh folder per test. Null when a test ran out
 * of time or the runtime went down, and then the caller takes them one at a
 * time, which says which test it was.
 */
async function judgeTogether(
  problem: Problem,
  userCode: string,
  tests: TestCase[],
  runtime: LanguageRuntime,
): Promise<{ cases: CaseResult[]; timeMs: number } | null> {
  const files = decodeWorkspace(userCode)
  if (!files) return null
  const started = performance.now()
  let results: Record<string, string>
  try {
    await runtime.ensureReady()
    results = await runtime.engine!('suite', { files, tests: gradingFiles(problem.workspace!) }, TOGETHER_MS)
  } catch {
    return null
  }
  const timeMs = Math.round(performance.now() - started)
  const reports = tests.map((test) => results[test.input])
  if (reports.some((report) => report === undefined || report.endsWith('Timed out'))) return null
  return {
    timeMs,
    cases: tests.map((test, index) => ({
      test,
      status: reports[index] === PASSED ? 'passed' : 'failed',
      actual: reports[index],
      debug: '',
      stderr: '',
      timeMs: Math.round(timeMs / tests.length),
    })),
  }
}

function summed(tests: TestCase[], cases: CaseResult[], totalTimeMs: number, sampleOnly: boolean): JudgeResult {
  const passed = cases.filter((entry) => entry.status === 'passed').length
  const firstFailure = cases.find((entry) => entry.status !== 'passed')

  return {
    status: toSubmissionStatus(cases, tests.length),
    cases,
    passed,
    total: tests.length,
    notRun: tests.length - cases.length,
    totalTimeMs,
    levelsCleared: sampleOnly ? 0 : countClearedLevels(tests, cases),
    firstFailure,
  }
}

/**
 * Canonical JSON for a LeetCode format problem, stdout with numbers within
 * 1e-5 for a HackerRank case run as a program, trimmed text for every other one.
 */
function matches(problem: Problem, actual: string, expected: string, asProgram: boolean): boolean {
  if (problem.leetcode && asProgram) return sameStdout(problem.leetcode, actual, expected)
  if (problem.leetcode) return sameAnswer(problem.leetcode, actual, expected)
  return normalize(actual) === normalize(expected)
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
function countClearedLevels(tests: TestCase[], cases: CaseResult[]): number {
  const levels = [...new Set(tests.map((test) => test.level))].sort((a, b) => a - b)
  let cleared = 0
  for (const level of levels) {
    const atLevel = cases.filter((entry) => entry.test.level === level)
    const expected = tests.filter((test) => test.level === level).length
    if (atLevel.length !== expected) break
    if (!atLevel.every((entry) => entry.status === 'passed')) break
    cleared = level
  }
  return cleared
}
