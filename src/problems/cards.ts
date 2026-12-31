import { CARDS } from './cards.gen'
import type { ProblemCard } from './types'

/** Every problem as its card, in the order of the registry. For code that never opens one, such as the MCP server. */
export const problems: readonly ProblemCard[] = CARDS

export const problemsBySlug: ReadonlyMap<string, ProblemCard> = new Map(CARDS.map((card) => [card.slug, card]))

export function getCard(slug: string): ProblemCard | undefined {
  return problemsBySlug.get(slug)
}
