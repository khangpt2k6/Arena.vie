import { Spark } from './icons'
import { ROUNDS } from './rounds'

/**
 * One run of the stage names, each followed by a spark. A tape prints three
 * and slides by exactly one, so the loop has no seam even on a very wide
 * screen.
 */
function Run() {
  return (
    <span className="l-tape-run">
      {ROUNDS.map((round) => (
        <span key={round.id} className="l-tape-item">
          {round.name}
          <Spark className="l-tape-spark" />
        </span>
      ))}
    </span>
  )
}

/**
 * Two tapes crossing between the hero and the first section, the interview
 * stage names running along them in opposite directions: a lime one on top,
 * a deep violet one under it. Decorative (the stages are a real list further
 * down), so the whole thing is hidden from assistive tech. Under reduced
 * motion the tapes stand still.
 */
export function StageTape() {
  return (
    <div className="l-tapes" aria-hidden="true">
      <div className="l-tape l-tape-back">
        <div className="l-tape-track">
          <Run />
          <Run />
          <Run />
        </div>
      </div>
      <div className="l-tape l-tape-front">
        <div className="l-tape-track">
          <Run />
          <Run />
          <Run />
        </div>
      </div>
    </div>
  )
}
