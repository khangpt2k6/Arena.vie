/** Drawing the problems of a run, and what a round came to. */
import type { CompanyLoop, LoopRound } from '../../data/loops/types'
import type { ProblemProgress } from '../storage'
import type { LoopRun, RoundResult, RoundRun } from './state'

/** Drawn as this long when nobody says how long a round is. */
export const USUAL_MINUTES = 45
/** How many of the likeliest problems a round is drawn from. */
const LIKELIEST = 4

/** All of a round, so 3 interviews of 45 minutes are 135. */
export const minutesOf = ({ minutes = USUAL_MINUTES, times = 1 }: Pick<LoopRound, 'minutes' | 'times'>): number => minutes * times

/** All the minutes of a loop, and whether some of them are a guess. */
export function lengthOf(loop: CompanyLoop): { minutes: number; guessed: boolean } {
  return { minutes: loop.rounds.reduce((sum, round) => sum + minutesOf(round), 0), guessed: loop.rounds.some((round) => round.minutes === undefined) }
}

/** What a run of it takes, where a round given 3 times is played once. */
export function runLengthOf(loop: CompanyLoop): { minutes: number; guessed: boolean } {
  return lengthOf({ ...loop, rounds: loop.rounds.map((round) => ({ ...round, times: undefined })) })
}

/** "45 min", or "3 x 45 min". */
export const lengthText = ({ minutes, times }: Pick<LoopRound, 'minutes' | 'times'>): string => {
  if (minutes === undefined) return 'Length not reported'
  return times ? `${times} x ${spellMinutes(minutes)}` : spellMinutes(minutes)
}

/** 95 to "1 h 35 min". */
export function spellMinutes(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = Math.round(minutes % 60)
  return [hours && `${hours} h`, (rest || !hours) && `${rest} min`].filter(Boolean).join(' ')
}

const untouched = (progress: ProblemProgress | undefined) => !progress || (progress.attempts === 0 && progress.history.length === 0 && progress.status === 'todo')

/**
 * One problem for a round. A new one while there is one, as nobody walks into
 * a round knowing the question, and then the one last seen the longest ago.
 * Drawn from the likeliest, so two runs differ and neither is far off.
 */
export function draw(round: LoopRound, progress: Record<string, ProblemProgress>, taken: ReadonlySet<string>, random: () => number): string | undefined {
  const free = round.practice.filter((slug) => !taken.has(slug))
  const fresh = free.filter((slug) => untouched(progress[slug])).slice(0, LIKELIEST)
  if (fresh.length) return fresh[Math.floor(random() * fresh.length)]
  const lastSeen = (slug: string) => progress[slug]?.history[0]?.at ?? 0
  return [...free].sort((a, b) => lastSeen(a) - lastSeen(b))[0]
}

/** The rounds of a run, each with its problem, none twice. A talk has none, and one that is given 3 times is played once. */
export function deal(loop: CompanyLoop, progress: Record<string, ProblemProgress>, random: () => number): RoundRun[] {
  const taken = new Set<string>()
  return loop.rounds.map((round) => {
    const { name, kind, minutes } = round
    const slug = draw(round, progress, taken, random)
    if (slug) taken.add(slug)
    return { name, kind, ...(minutes !== undefined && { minutes }), ...(slug && { slug }) }
  })
}

/** The best submission between two moments, by levels first and tests second. */
export function resultOf(progress: ProblemProgress | undefined, from: number, to: number): RoundResult {
  const inside = (progress?.history ?? []).filter(({ at }) => at >= from && at <= to)
  const best = [...inside].sort((a, b) => b.levelsCleared - a.levelsCleared || b.passed / (b.total || 1) - a.passed / (a.total || 1))[0]
  return {
    submitted: inside.length,
    passed: best?.passed ?? 0,
    total: best?.total ?? 0,
    levels: best?.levelsCleared ?? 0,
    ofLevels: best?.totalLevels ?? 0,
  }
}

export const isCleared = (result: RoundResult | undefined): boolean => Boolean(result && result.ofLevels > 0 && result.levels >= result.ofLevels)

/** How a round went, for a lamp and a word. */
export type Outcome = 'cleared' | 'part' | 'none' | 'talked' | 'unplayed'

export function outcomeOf({ kind, startedAt, endedAt, result }: RoundRun): Outcome {
  if (startedAt === undefined || endedAt === undefined) return 'unplayed'
  if (kind === 'talk') return 'talked'
  if (isCleared(result)) return 'cleared'
  return result && result.passed > 0 ? 'part' : 'none'
}

/** Rounds with a problem that were cleared, out of all that have one. */
export function scoreOf(run: LoopRun): { cleared: number; of: number } {
  const coded = run.rounds.filter(({ kind }) => kind !== 'talk')
  return { cleared: coded.filter((round) => outcomeOf(round) === 'cleared').length, of: coded.length }
}

/** Milliseconds spent inside the rounds of a run. The breaks between them do not count. */
export function playedMs(run: LoopRun): number {
  return run.rounds.reduce((sum, { startedAt, endedAt }) => sum + (startedAt !== undefined && endedAt !== undefined ? endedAt - startedAt : 0), 0)
}

/** Problems of a loop somebody has solved, in all and for each round. */
export function standing(loop: CompanyLoop, progress: Record<string, ProblemProgress>): { solved: number; of: number }[] {
  return loop.rounds.map(({ practice }) => ({ solved: practice.filter((slug) => progress[slug]?.status === 'solved').length, of: practice.length }))
}

/** What to play next: the round with the smallest part solved, and its likeliest open problem. */
export function nextUp(loop: CompanyLoop, progress: Record<string, ProblemProgress>): { round: number; slug: string } | null {
  const open = standing(loop, progress)
    .map(({ solved, of }, round) => ({ round, part: of ? solved / of : 1 }))
    .filter(({ part }) => part < 1)
    .sort((a, b) => a.part - b.part)[0]
  if (!open) return null
  const slug = loop.rounds[open.round].practice.find((entry) => progress[entry]?.status !== 'solved')
  return slug ? { round: open.round, slug } : null
}
