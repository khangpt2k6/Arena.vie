import * as Y from 'yjs'
import { orderAnswer, type ImportedProblem } from '../../../supabase/functions/_shared/leetcode'

/**
 * The pure pieces of the client side of an import, kept apart from the
 * runtime and Supabase imports so a tsx script can test them.
 */

export interface PreparedCase {
  name: string
  input: string
  expected: string
  hidden: boolean
}

export interface CaseProgress {
  name: string
  hidden: boolean
  status: 'kept' | 'dropped' | 'mismatch'
}

export interface PreparedSet {
  cases: PreparedCase[]
  /** False when the reference disagreed with, or crashed on, a statement example. */
  verified: boolean
  dropped: number
}

/** One reference run. `output` is already normalized the way the judge compares. */
export type ReferenceRun = (input: string) => Promise<{ ok: boolean; output: string; timeMs: number }>

/**
 * A generated case the reference itself needs longer than this for is left
 * out: the candidate gets the same per case limit, and an equally fast answer
 * would time out at random.
 */
export const SLOW_REFERENCE_MS = 3000

/**
 * Runs the reference on every input and keeps what it can stand behind.
 * Examples keep the statement's own answer (in the harness's order when the
 * answer may come in any order); generated cases take the reference's.
 */
export async function prepareCases(
  problem: ImportedProblem,
  run: ReferenceRun,
  onCase: (row: CaseProgress) => void,
  signal?: AbortSignal,
): Promise<PreparedSet> {
  const cases: PreparedCase[] = []
  let verified = true
  let dropped = 0
  const stop = () => {
    if (signal?.aborted) throw new DOMException('The import was closed.', 'AbortError')
  }

  for (const [index, example] of problem.examples.entries()) {
    stop()
    const name = `Example ${index + 1}`
    const result = await run(example.input)
    const got = result.ok ? result.output : null
    const stated = example.expected === null ? null : orderAnswer(example.expected, problem.unordered)
    const expected = stated ?? got
    if (expected === null) {
      verified = false
      dropped += 1
      onCase({ name, hidden: false, status: 'dropped' })
      continue
    }
    const agrees = stated === null || got === stated
    if (!agrees) verified = false
    cases.push({ name, input: example.input, expected, hidden: false })
    onCase({ name, hidden: false, status: agrees ? 'kept' : 'mismatch' })
  }

  for (const [index, input] of problem.generated.entries()) {
    stop()
    const name = `Case ${index + 1}`
    const result = await run(input)
    if (!result.ok || result.output === '' || result.timeMs > SLOW_REFERENCE_MS) {
      dropped += 1
      onCase({ name, hidden: true, status: 'dropped' })
      continue
    }
    cases.push({ name, input, expected: result.output, hidden: true })
    onCase({ name, hidden: true, status: 'kept' })
  }

  if (!cases.length) throw new Error('No case survived. Regenerate.')
  return { cases, verified, dropped }
}

/** Newline delimited JSON, fed network chunks that split lines anywhere. */
export function ndjsonReader<T>(): { push(chunk: string): T[]; end(): T[] } {
  let buffer = ''
  const parse = (lines: string[]) => lines.filter((line) => line.trim()).map((line) => JSON.parse(line) as T)
  return {
    push(chunk) {
      buffer += chunk
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      return parse(lines)
    },
    end() {
      const rest = buffer
      buffer = ''
      return parse([rest])
    },
  }
}

/**
 * A room document that already holds the starter, spelled the way
 * `rooms.doc_state` stores it. The room loads doc_state on open, so the
 * candidate walks into the LeetCode signature instead of a blank file.
 */
export function seedDocHex(starter: string): string {
  const doc = new Y.Doc()
  doc.getText('code').insert(0, starter)
  const bytes = Y.encodeStateAsUpdate(doc)
  doc.destroy()
  let hex = '\\x'
  for (const byte of bytes) hex += byte.toString(16).padStart(2, '0')
  return hex
}
