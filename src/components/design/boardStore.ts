/**
 * Where a system design round's whiteboard is kept: one localStorage entry per
 * problem. Kept apart from SoloBoard so the page can clear a board without
 * loading Excalidraw.
 */
const KEY_PREFIX = 'oop-arena.v1.design-board:'

/**
 * Bumped by every clear. A board loaded before a clear must not write its old
 * scene back over the cleared entry when it unmounts.
 */
const generations = new Map<string, number>()

export function boardKey(slug: string): string {
  return KEY_PREFIX + slug
}

export function boardGeneration(slug: string): number {
  return generations.get(slug) ?? 0
}

export function clearBoard(slug: string): void {
  generations.set(slug, boardGeneration(slug) + 1)
  try {
    localStorage.removeItem(boardKey(slug))
  } catch {
    /* Blocked storage has nothing to clear. */
  }
}
