/**
 * Glicko, with every pull request as an opponent of known strength.
 *
 * A rating comes with a deviation, how far off it may still be. That is what
 * makes the first few answers move it a long way and the fortieth hardly at
 * all. Only the player's side ever changes: a pull request's rating is written
 * down next to it, so everybody is measured against the same one.
 *
 * The formulas are from Glickman's paper, http://www.glicko.net/glicko/glicko.pdf
 */

export interface Rating {
  rating: number
  deviation: number
}

export const START: Rating = { rating: 1200, deviation: 350 }

/** Rated answers before the number is shown at all. */
export const HIDDEN_FOR = 5

/** How far off the rating a pull request was given may be. */
const PULL_REQUEST_DEVIATION = 60
/** From here up the number is still a guess, and says so. */
const GUESS = 110

const Q = Math.log(10) / 400

/** How much a result counts, less the less is known about the opponent. */
const weight = (deviation: number) => 1 / Math.sqrt(1 + (3 * Q ** 2 * deviation ** 2) / Math.PI ** 2)

export interface Game extends Rating {
  /** 1 for a win, 0 for a loss, and anything in between. */
  score: number
}

/** Where a player stands after some games, all of them judged by the rating they came in with. */
export function rate({ rating, deviation }: Rating, games: Game[]): Rating {
  let certainty = 1 / deviation ** 2
  let pull = 0
  for (const game of games) {
    const g = weight(game.deviation)
    const expected = 1 / (1 + 10 ** ((-g * (rating - game.rating)) / 400))
    certainty += Q ** 2 * g ** 2 * expected * (1 - expected)
    pull += g * (game.score - expected)
  }
  return { rating: rating + (Q * pull) / certainty, deviation: 1 / Math.sqrt(certainty) }
}

/** One answer against one pull request. */
export function rateAnswer(player: Rating, pullRequest: number, score: number): Rating {
  return rate(player, [{ rating: pullRequest, deviation: PULL_REQUEST_DEVIATION, score }])
}

/** The number as shown, with a question mark while it is still a guess. */
export function ratingText({ rating, deviation }: Rating): string {
  return `${Math.round(rating)}${deviation < GUESS ? '' : '?'}`
}
