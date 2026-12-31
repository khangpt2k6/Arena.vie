/** How long rounds and loops are, in minutes and in words. */
import type { CompanyLoop, LoopRound } from '../../data/loops/types'

/** Drawn as this long when nobody says how long a round is. */
export const USUAL_MINUTES = 45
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
