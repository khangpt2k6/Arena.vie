/** What the chat gets to read about a call, once it is made. */
import { culpritLine } from '../lib/queue/call'
import type { Call, Score } from '../lib/queue/call'
import { THEME_LABELS } from '../problems/diffs/types'
import type { DiffPuzzle } from '../problems/diffs/types'

export interface Made extends Call {
  score: Score
  /** How long the call took. */
  ms: number
}

/** One that was judged earlier on the same card, down to what is still of use. */
export interface Past {
  id: string
  title: string
  rating: number
  score: Score
}

const lineOf = (puzzle: DiffPuzzle, line: number) => `line ${line} (\`${puzzle.after.split('\n')[line - 1]?.trim() ?? ''}\`)`

/** "send it back, line 12 (`return total`)" */
function said(puzzle: DiffPuzzle, { verdict, line }: Call): string {
  if (verdict === 'merge') return 'merge it'
  return line === undefined ? 'send it back' : `send it back, ${lineOf(puzzle, line)}`
}

/** The answer, for a model that has to talk about it and for a person who reads it as text. */
export function answerOf(puzzle: DiffPuzzle): string {
  const { setup, call, got, want } = puzzle.proof
  return [
    `The right call: ${said(puzzle, { verdict: puzzle.verdict, line: culpritLine(puzzle) })}.`,
    `Why: ${puzzle.why}`,
    ['The proof, in Python:', ...(setup.trim() ? [setup.trim()] : []), `>>> ${call}`, got === want ? got : `${got}    with Rook's code. The ask calls for ${want}`].join('\n'),
    `It is about ${THEME_LABELS[puzzle.theme].toLowerCase()} and rated ${puzzle.rating}, where 800 is a first week and 2000 takes a senior a while.`,
  ].join('\n\n')
}

/** What the model is told after a call on the card. All of it, as each telling takes the place of the last. */
export function contextOf(puzzle: DiffPuzzle, made: Made, past: readonly Past[]): string {
  const seconds = Math.max(1, Math.round(made.ms / 1000))
  const how = made.score === 0 ? 'That was the wrong call.' : made.score === 1 ? 'That was right.' : 'That was the right call for the wrong line.'
  return [
    `On the Arena.vie card the person has judged the pull request "${puzzle.title}" (${puzzle.path}).`,
    `The ask was: ${puzzle.ask}`,
    `Their call: ${said(puzzle, made)}. ${how} It took them ${seconds} second${seconds === 1 ? '' : 's'}.`,
    answerOf(puzzle),
    ...(past.length ? [`Before it, on the same card: ${past.map(({ title, score }) => `"${title}" ${score > 0 ? 'right' : 'wrong'}`).join(', ')}.`] : []),
  ].join('\n\n')
}

/** What "Talk it over" writes to the chat in the person's name. It has to make sense on its own. */
export function questionAbout(puzzle: DiffPuzzle, { verdict, line, score }: Made): string {
  const what = `the pull request "${puzzle.title}" on Arena.vie`
  const fault = lineOf(puzzle, culpritLine(puzzle) ?? 1)
  if (score === 0 && verdict === 'merge') return `I merged ${what}, and it had a bug on ${fault}. How could I have caught that, and what should I look for next time?`
  if (score === 0) return `I sent back ${what}${line === undefined ? '' : ` over ${lineOf(puzzle, line)}`}, but it was fine. Why is it safe, and how do I tell a real problem from one that only looks like it?`
  if (verdict === 'merge') return `I merged ${what}, and that was right. What would you have checked before saying yes?`
  return `I sent back ${what} because of ${fault}. What would have gone wrong in production, and what else would you check in a change like this?`
}
