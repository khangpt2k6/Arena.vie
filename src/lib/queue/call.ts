/**
 * What one call on a pull request was worth, and which line it hangs on.
 *
 * A puzzle names its culprit by text. The line numbers come from here, so a
 * puzzle can be edited without anybody counting lines.
 */
import { fixedText } from '../../problems/diffs/types'
import type { DiffPuzzle } from '../../problems/diffs/types'
import { fullDiff } from '../review'

export interface Call {
  verdict: 'merge' | 'reject'
  /** For a reject: the line pointed at, on the new side. */
  line?: number
}

export type Score = 0 | 0.5 | 1

/** Pointing a line above or below still counts, as it would in a real review. */
const SLACK = 1

/** Lines that hold a text. `raise` alone on its line is meant before the `raise` inside another one. */
function linesWith(source: string, text: string): number[] {
  const lines = source.split('\n').map((line, index) => ({ line, at: index + 1 }))
  const whole = lines.filter(({ line }) => line.trim() === text)
  return (whole.length ? whole : lines.filter(({ line }) => line.includes(text))).map(({ at }) => at)
}

/** The line at fault: the culprit's text, on a line the diff added. Undefined for a diff that is fine. */
export function culpritLine({ before, after, culprit }: DiffPuzzle): number | undefined {
  if (!culprit) return undefined
  return fullDiff(before, after).flatMap((row) => (row.kind === '+' && row.text.includes(culprit) ? [row.newLine] : []))[0]
}

const STRING_OR_COMMENT = /("""|''')[\s\S]*?\1|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|#[^\n]*/g

/**
 * First and last line of the Python statement a line belongs to. A call spread
 * over five lines is one place to point at, not five. A header such as
 * `if ready:` ends at its colon: the block under it is other statements.
 */
export function statementAt(source: string, line: number): [number, number] {
  // Strings and comments are blanked, so a bracket in one counts for nothing.
  // A line break inside a string becomes \0: it ends a line, not a statement.
  const bare = source.replace(STRING_OR_COMMENT, (text) => text.replace(/\n/g, '\0').replace(/[^\0]/g, ' '))
  let first = 1
  let at = 1
  let depth = 0
  for (let index = 0; index < bare.length; index += 1) {
    const char = bare[index]
    if ('([{'.includes(char)) depth += 1
    else if (')]}'.includes(char)) depth -= 1
    else if (char === '\0') at += 1
    else if (char === '\n') {
      const ends = depth <= 0 && bare[index - 1] !== '\\'
      if (ends && line <= at) break
      at += 1
      if (ends) first = at
    }
  }
  return [first, at]
}

/** Whether a line is a fair place to point at for this puzzle's bug. */
export function isFairLine(puzzle: DiffPuzzle, line: number): boolean {
  const culprit = culpritLine(puzzle)
  if (culprit === undefined) return false
  const [first, last] = statementAt(puzzle.after, culprit)
  if (line >= first && line <= last) return true
  const fair = [culprit, ...(puzzle.also ?? []).flatMap((text) => linesWith(puzzle.after, text))]
  return fair.some((entry) => Math.abs(entry - line) <= SLACK)
}

/**
 * 1 for the right verdict, 0 for the wrong one. A bug turned down for the
 * wrong line is worth half: the candidate smelled it and did not find it.
 */
export function scoreCall(puzzle: DiffPuzzle, { verdict, line }: Call): Score {
  if (verdict !== puzzle.verdict) return 0
  return verdict === 'merge' || (line !== undefined && isFairLine(puzzle, line)) ? 1 : 0.5
}

/** The lines the fix touches, as they are and as they should be. */
export function fixHunk(puzzle: DiffPuzzle): { before: string; after: string } {
  const is = puzzle.after.split('\n')
  const should = fixedText(puzzle).split('\n')
  const least = Math.min(is.length, should.length)
  let tail = 0
  while (tail < least && is[is.length - 1 - tail] === should[should.length - 1 - tail]) tail += 1
  let head = 0
  while (head < least - tail && is[head] === should[head]) head += 1
  // Lines that are only added say nothing about where. The nearest one above with something on it does.
  while (head > 0 && !is.slice(head, is.length - tail).join('').trim()) head -= 1
  return { before: is.slice(head, is.length - tail).join('\n'), after: should.slice(head, should.length - tail).join('\n') }
}
