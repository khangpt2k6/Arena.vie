/**
 * One pull request from Rook, to merge or to turn down.
 *
 * The answer is never a matter of taste. The ask says what the change has to
 * do, the tests Rook ran all pass either way, and `proof` is one line of code
 * whose result settles it. scripts/check_diffs.ts runs all of them.
 */

export type DiffTheme =
  | 'boundaries'
  | 'money'
  | 'time'
  | 'state'
  | 'ordering'
  | 'caching'
  | 'errors'
  | 'security'
  | 'data'
  | 'performance'
  | 'concurrency'
  | 'scope'
  | 'library'
  | 'tests'

export const THEME_LABELS: Record<DiffTheme, string> = {
  boundaries: 'Boundaries',
  money: 'Money and rounding',
  time: 'Dates and time',
  state: 'Shared state',
  ordering: 'Ordering',
  caching: 'Caching',
  errors: 'Error handling',
  security: 'Security',
  data: 'Missing and odd data',
  performance: 'Performance',
  concurrency: 'Concurrency',
  scope: 'Doing what was asked',
  library: 'Library calls',
  tests: 'Tests that cannot fail',
}

export interface SourceFile {
  path: string
  text: string
}

export interface DiffPuzzle {
  id: string
  /** The pull request title. */
  title: string
  /** What was asked for. Everything needed to settle the answer is in here or in the code. */
  ask: string
  /** What Rook says it did. Reads the same whether the diff is right or wrong. */
  claim: string
  path: string
  before: string
  after: string
  /** Another file the change depends on, shown read only. */
  context?: SourceFile
  /** The tests Rook ran. They pass on `after`, right or wrong. */
  tests: SourceFile
  verdict: 'merge' | 'reject'
  /** For a reject: text on the line at fault, on an added line of `after`. */
  culprit?: string
  /** Other lines it is fair to point at. */
  also?: string[]
  /**
   * One line of Python that settles it. For a reject, `got` is what the diff
   * gives and `want` what the ask calls for. For a merge they are the same,
   * and the call is the case a careful reader would worry about.
   */
  proof: { setup: string; call: string; want: string; got: string }
  /** For a reject: the smallest repair, as replacements in `after`. */
  fix?: { find: string; put: string }[]
  /** Two or three sentences, read after answering. */
  why: string
  theme: DiffTheme
  /** Where it starts on the rating scale: 800 is a first week, 2000 takes a senior a while. */
  rating: number
}

/**
 * Source text written in a template: no leading newline, no shared indent, one
 * newline at the end. Backslashes are kept, except before a backtick or `${`.
 */
export function code(strings: TemplateStringsArray, ...values: string[]): string {
  const raw = String.raw(strings, ...values)
    .replace(/\r\n/g, '\n')
    .replace(/\\(`|\$\{)/g, '$1')
    .replace(/^\n+/, '')
    .replace(/\s+$/, '')
  const lines = raw.split('\n')
  const shared = Math.min(...lines.filter((line) => line.trim()).map((line) => line.length - line.trimStart().length))
  return lines.map((line) => line.slice(shared)).join('\n') + '\n'
}

export function fixedText(puzzle: DiffPuzzle): string {
  return (puzzle.fix ?? []).reduce((text, { find, put }) => text.replace(find, () => put), puzzle.after)
}

export function filesOf(puzzle: DiffPuzzle, text: string): Record<string, string> {
  return {
    [puzzle.path]: text,
    ...(puzzle.context ? { [puzzle.context.path]: puzzle.context.text } : {}),
    [puzzle.tests.path]: puzzle.tests.text,
  }
}
