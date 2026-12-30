import type { DiffPuzzle } from './types'

export type { DiffPuzzle, DiffTheme } from './types'
export { THEME_LABELS, filesOf, fixedText } from './types'

/** The whole queue. Its own chunk, loaded by the page that needs it. */
export async function loadDiffs(): Promise<DiffPuzzle[]> {
  const { ALL_DIFFS } = await import('./all')
  return ALL_DIFFS
}
