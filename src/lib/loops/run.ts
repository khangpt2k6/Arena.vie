/** What the buttons of a run do. */
import { track } from '../analytics'
import type { CompanyLoop } from '../../data/loops/types'
import { closeRound, openRound } from '../replay/store'
import { getAllProgress, getProgress } from '../storage'
import { deal, outcomeOf, resultOf } from './play'
import { isInRound, openRun, roundAt } from './state'
import { act, getLoops } from './store'

export function startRun(loop: CompanyLoop): void {
  stopRun()
  const at = Date.now()
  act({ type: 'start', id: at.toString(36), company: loop.company, rounds: deal(loop, getAllProgress(), Math.random), at })
  track('loop_started', { company: loop.company, rounds: loop.rounds.length })
}

/** A round with an AI is recorded. What was on the tape before, or comes after, is another one. */
async function cutTape(slug: string): Promise<void> {
  const tape = await openRound(slug)
  if (tape) await closeRound(tape.id)
}

/** Starts the clock of the next round. Returns where its problem is, or null for a talk. */
export async function enterRound(): Promise<string | null> {
  const before = openRun(getLoops())
  const slug = before?.rounds[roundAt(before)]?.slug
  if (slug) await cutTape(slug)
  act({ type: 'enter', at: Date.now() })
  return slug ? `/problem/${slug}` : null
}

/** Ends the round that is on, and with the last one the run. Returns the loop's page, open on the debrief when there is one. */
export function endRound(answers?: number[]): string {
  const run = openRun(getLoops())
  if (!run) return '/loops'
  const page = `/loop/${run.company}`
  if (!isInRound(run)) return page
  const at = Date.now()
  const index = roundAt(run)
  const { slug, startedAt = at } = run.rounds[index]
  const after = act({ type: 'leave', at, answers, result: slug ? resultOf(getProgress(slug), startedAt, at) : undefined })
  if (slug) void cutTape(slug)
  const ended = after.runs.find(({ id }) => id === run.id)
  if (!ended) return page
  track('loop_round_ended', { company: run.company, round: index + 1, outcome: outcomeOf(ended.rounds[index]), minutes: Math.round((at - startedAt) / 60_000) })
  if (ended.endedAt === undefined) return page
  track('loop_finished', { company: run.company })
  return `${page}?run=${run.id}`
}

export function stopRun(): void {
  const run = openRun(getLoops())
  if (!run) return
  // The round that is on counts for what it came to.
  if (isInRound(run)) endRound()
  act({ type: 'stop', at: Date.now() })
}
