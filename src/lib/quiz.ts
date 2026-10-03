/**
 * Output quizzes: "what does this code log?".
 *
 * The expected output is not authored. `scripts/gen_quiz.ts` runs every
 * snippet through the same JavaScript harness the browser worker uses and
 * stores what it printed in `src/problems/javascript/quiz/outputs.json`, and
 * `npm run verify` runs them again and fails when a stored answer no longer
 * matches a real run. The page grades against the stored answer, so grading
 * is instant and works offline.
 */
import { runJavaScript } from './runtime/jsHarness'

/**
 * Snippets run in strict mode, the way an ES module or a class body does. A
 * detached method sees `this` as undefined rather than the global object, and
 * a top-level `var` does not become a property of `globalThis`. Both differ
 * between a browser tab and Node in sloppy mode, so pinning strict mode is what
 * makes the answer the same everywhere.
 */
export const QUIZ_PRELUDE = '"use strict";\n'

/**
 * How long a run waits for timers the snippet scheduled. Snippets keep their
 * delays small, and verify reruns each one with a much longer wait to prove
 * nothing was still pending when this one ended.
 */
export const QUIZ_SETTLE_MS = 60

export interface QuizRun {
  ok: boolean
  output: string
  error: string
}

export async function runQuizSnippet(snippet: string, settleMs = QUIZ_SETTLE_MS): Promise<QuizRun> {
  const settle = `\n;await new Promise((resolve) => setTimeout(resolve, ${settleMs}));\n`
  const run = await runJavaScript({ userCode: QUIZ_PRELUDE + snippet + settle, input: '', io: true })
  return { ok: run.ok, output: run.stdout.replace(/\n$/, ''), error: run.stderr }
}

/** Lines of an answer or an output: each trimmed, trailing blank lines dropped. */
export function quizLines(text: string): string[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n').map((line) => line.trim())
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop()
  return lines
}

export interface QuizRow {
  /** 1 based line number. */
  line: number
  got: string | undefined
  expected: string | undefined
  ok: boolean
}

export interface QuizGrade {
  correct: boolean
  rows: QuizRow[]
  /** Lines the answer got right, in the right place. */
  matched: number
  /** Lines the real output has. */
  total: number
}

/** Line by line, position for position. A missing or extra line is wrong. */
export function gradeQuiz(answer: string, expected: string): QuizGrade {
  const got = quizLines(answer)
  const want = quizLines(expected)
  const rows: QuizRow[] = []
  for (let index = 0; index < Math.max(got.length, want.length); index += 1) {
    rows.push({
      line: index + 1,
      got: got[index],
      expected: want[index],
      ok: got[index] !== undefined && got[index] === want[index],
    })
  }
  const matched = rows.filter((row) => row.ok).length
  return { correct: matched === want.length && got.length === want.length, rows, matched, total: want.length }
}
