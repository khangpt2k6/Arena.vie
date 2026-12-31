import { CARDS, LOADERS } from './catalog.gen'
import { TOPIC_GROUPS } from './types'
import type { Problem, ProblemCard, TopicGroup } from './types'

/*
 * What the app imports: a card per problem, and one problem at a time when
 * somebody opens it.
 *
 * catalog.gen.ts is written by scripts/gen_catalog.ts from the registry in
 * index.ts, which stays the place a problem is added and ordered and what the
 * scripts import. The app must not import index.ts: it carries every
 * statement, starter and solution. vite.config.ts fails the build if it does.
 */
export const problems: readonly ProblemCard[] = CARDS

export const problemsBySlug: ReadonlyMap<string, ProblemCard> = new Map(CARDS.map((card) => [card.slug, card]))

export function getCard(slug: string): ProblemCard | undefined {
  return problemsBySlug.get(slug)
}

/** The roadmap, in reading order, with the problems that sit in each group. */
export const groupedProblems: { group: TopicGroup; problems: ProblemCard[] }[] = TOPIC_GROUPS.map((group) => ({
  group,
  problems: CARDS.filter((card) => card.group === group.id),
}))

/** Whether a problem can be opened in an interview room. See roomReady in index.ts. */
export function roomReady(card: ProblemCard): boolean {
  return (card.kind === 'code' || card.kind === 'review') && card.languages.includes('python')
}

const pending = new Map<string, Promise<Problem>>()
const ready = new Map<string, Problem>()

async function fetchProblem(slug: string): Promise<Problem> {
  const load = LOADERS[slug]
  if (!load) throw new Error(`No problem named ${slug} in this build.`)
  // A pad or HackerRank starter is generated, so it comes from its own chunk.
  const [problem, shells, dressing] = problemsBySlug.get(slug)?.format
    ? await Promise.all([load(), import('./formats.gen'), import('./dress')])
    : [await load()]
  const dressed = shells && dressing ? dressing.dress(problem, shells.FORMAT_STARTERS[slug]) : problem
  ready.set(slug, dressed)
  return dressed
}

/**
 * The whole problem. The same promise every time, so `use()` can read it and
 * a hover can start it. A failed load is forgotten, so the next ask retries.
 */
export function loadProblem(slug: string): Promise<Problem> {
  const running = pending.get(slug)
  if (running) return running
  const started = fetchProblem(slug)
  pending.set(slug, started)
  started.catch(() => pending.delete(slug))
  return started
}

/** The problem if it is already here. */
export function peekProblem(slug: string): Problem | undefined {
  return ready.get(slug)
}

export { MERGED_INTO, allCategories, allDifficulties, allGroupIds } from './shared'
