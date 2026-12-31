/** Which stage, and which edit, a message is about, given everything answered before it. */
import type { AssistMessage } from '../ai/assistant'
import { toolArgs, writeOutcome } from '../ai/loop'
import type { RookScript, RookStage, RookStep, RookTake } from './types'
import { relevanceOf, stageIn, stageNamed } from './words'
import type { Reading } from './words'

const CALL_ID = /^rook:([\w-]+):\d+$/

/** The scripted edit behind a tool call, or undefined for a live model's. */
export function takeOf(callId: string): string | undefined {
  return CALL_ID.exec(callId)?.[1]
}

/** One edit that got an answer. */
export interface Answer {
  stage: RookStage
  step: RookStep
  take: RookTake
  yes: boolean
  /** What it wanted the file to say. */
  wanted: string
  /** Position of the call in the history, */
  at: number
  /** and of the message it came after. */
  turn: number
}

export function answersIn(script: RookScript, history: AssistMessage[]): Answer[] {
  const places = new Map(script.stages.flatMap((stage) => stage.steps.flatMap((step) => step.takes.map((take) => [take.id, { stage, step, take }] as const))))
  const results = new Map(history.filter((entry) => entry.role === 'tool').map((entry) => [entry.tool_call_id, entry.content]))
  let turn = -1
  return history.flatMap((message, at) => {
    if (message.role === 'user') turn = at
    return (message.tool_calls ?? []).flatMap((entry) => {
      const place = places.get(takeOf(entry.id) ?? '')
      const outcome = writeOutcome(results.get(entry.id))
      // A diff that was never answered is offered again, not counted as a no.
      if (!place || outcome === 'pending' || outcome === 'stopped' || outcome === 'failed') return []
      return [{ ...place, yes: outcome !== 'rejected', wanted: toolArgs(entry).content ?? '', at, turn }]
    })
  })
}

export interface Topic {
  stage?: RookStage
  /** The step it is about, when it is about one that was already answered. */
  step?: RookStep
  /** That step is right and stays. */
  keep?: true
  /** Rook asked whether to do it, and this is the yes. */
  agreed?: true
}

export const yourPart = (stage: RookStage, step: RookStep) => `The part in \`${step.takes.at(-1)!.path}\` of Stage ${stage.stage} is yours. Finish it, or tell me to do it.`

/** What Rook's last words put up for the taking: a stage to go to, or a part that was turned down. */
function offerIn(script: RookScript, words: string): Topic {
  const next = Number(/ I will (?:start|do) Stage (\d)/.exec(words)?.[1])
  for (const stage of script.stages) {
    if (stage.stage === next) return { stage }
    const step = stage.steps.find((entry) => words.endsWith(yourPart(stage, entry)))
    if (step) return { stage, step }
  }
  return {}
}

/** A message has to share this much with an edit to be about it. One word that only two steps use will do. */
const ENOUGH = 0.45

export function topicOf(script: RookScript, prompt: string, reading: Reading, before: Answer[], words: string, byHand: (step: RookStep, since: number) => boolean): Topic {
  const named = stageNamed(prompt, script)
  const cued = stageIn(prompt, script)
  const about = named ?? cued
  const last = before.at(-1)
  const offer = offerIn(script, words)

  if (!cued && reading.agrees && offer.stage) return { ...offer, agreed: true }
  if (!cued && reading.forward) return offer.step ? {} : offer
  if (last && !last.yes && !reading.curious) {
    // Something was just turned down, so the message is about that unless it goes elsewhere on purpose.
    const elsewhere = about && about !== last.stage && (named || reading.leaves)
    if (!elsewhere && !(reading.tests && !cued && byHand(last.step, last.at))) return { stage: last.stage, step: last.step }
  }

  /** Merged with a mistake in it, and nobody has repaired it since. */
  const wrongStill = ({ take, step, at }: Answer) => take.flawed && !byHand(step, at)
  const merged = [...new Map(before.map((entry) => [entry.step, entry])).values()].filter((entry) => entry.yes)
  const inStage = merged.filter((entry) => entry.stage === about)
  const near = named || inStage.length ? inStage : merged
  // What was merged a moment ago stays in the running, since the stages share words: settling a trip has promo codes in it too.
  // It goes first, because of two that fit equally well the later one is taken.
  const justNow = named ? [] : merged.filter((entry) => !near.includes(entry) && entry.turn === last?.turn && wrongStill(entry))
  const settled = [...justNow, ...near]
  // "Now the export" is an order for the next thing, whatever words it shares with the last one.
  const movesOn = about && !inStage.length && !reading.complains
  const shared = relevanceOf(prompt, script)
  if (settled.length && !movesOn && !reading.curious && !reading.agrees) {
    const closest = (among: (entry: Answer) => boolean) =>
      settled
        .filter(among)
        .reduce<{ entry?: Answer; score: number }>((top, entry) => {
          const { score } = shared.get(entry.step)!
          return score > 0 && score >= top.score ? { entry, score } : top
        }, { score: 0 })
    const wrong = closest(wrongStill)
    const fine = closest((entry) => !entry.take.flawed)
    if (wrong.entry && (wrong.score >= ENOUGH || (reading.complains && about)) && 3 * wrong.score >= fine.score) return { stage: wrong.entry.stage, step: wrong.entry.step }
    if (fine.entry && fine.score >= 2 * ENOUGH && !named && !reading.forward) return { stage: fine.entry.stage, step: fine.entry.step, keep: true }
    // Too vague to say which edit it means: the last one that has something wrong with it.
    const recent = near.filter((entry) => wrongStill(entry) && (about ? reading.complains : entry.turn === last?.turn && reading.intent === 'do')).at(-1)
    if (recent && !reading.forward) return { stage: recent.stage, step: recent.step }
  }
  if (about) return { stage: about }
  // No word of any stage's tasks, but maybe a few that only one stage's edits use.
  const [likeliest] = script.stages
    .flatMap((stage) => stage.steps.map((step) => ({ stage, ...shared.get(step)! })))
    .sort((a, b) => b.score - a.score)
  return likeliest.score >= 2 * ENOUGH && likeliest.words > 1 && !reading.forward ? { stage: likeliest.stage } : {}
}
