import { amber, dice, land, lit, ring } from './scenes'
import type { Scene } from './scenes'

export interface Rung {
  /** Tests passing after this call. */
  passed: number
  /** Tests a merged bug still fails, counting every bug so far. */
  failing: number
}

/** What the board shows right now. The page writes it and the scene reads it on every frame. */
export interface RidgeNow {
  /** The last call that has been played, -1 before the first. */
  played: number
  /** The call being looked at. */
  picked: number
}

/** Rows kept free over a full ridge, for the marks. */
export const SKY = 6

/**
 * A round as a ridge of light. One row of lamps is one test: blue ones pass,
 * and the amber on top is what a merged bug still fails. It is exact, so a
 * finished round's ridge touches the line for all the tests.
 */
export function ridge(rungs: Rung[], start: number, total: number, now: { current: RidgeNow }, still: boolean): Scene {
  let seen = -1
  let since = 0
  return (g, t, w, h) => {
    const { played, picked } = now.current
    if (played !== seen) {
      seen = played
      since = t
    }
    const age = t - since
    const left = (i: number) => Math.round((i * w) / rungs.length)

    g.fillStyle = lit(0.26)
    for (let x = 0; x < w; x += 3) g.fillRect(x, h - total - 1, 1, 1)

    rungs.slice(0, played + 1).forEach((rung, i) => {
      const from = i ? rungs[i - 1] : { passed: start, failing: 0 }
      const k = still || i < played ? 1 : land(age / 0.8)
      const passed = from.passed + (rung.passed - from.passed) * k
      const failing = from.failing + (rung.failing - from.failing) * k
      const x = left(i)
      const wide = left(i + 1) - x - 1
      const top = h - passed

      const body = g.createLinearGradient(0, top, 0, h)
      body.addColorStop(0, lit(0.66))
      body.addColorStop(0.3, lit(0.4))
      body.addColorStop(1, lit(0.16))
      g.fillStyle = body
      g.fillRect(x, top, wide, passed)
      if (i === picked) {
        g.fillStyle = lit(0.34)
        g.fillRect(x, top, wide, passed)
      }
      g.fillStyle = lit(1)
      g.fillRect(x, top, wide, 1)
      g.fillStyle = amber(1)
      g.fillRect(x, top - failing, wide, failing)
    })

    if (still) return
    // A few lamps at a time come up and die away again.
    for (let n = 0; n < 90; n++) {
      const beat = t * (0.35 + dice(n) * 0.3) + dice(n + 400) * 9
      const spot = Math.floor(beat) * 90 + n
      const i = Math.floor(dice(spot) * (played + 1))
      if (i > played || played < 0) continue
      const height = rungs[i].passed - 2
      const x = left(i) + Math.floor(dice(spot + 0.3) * (left(i + 1) - left(i) - 1))
      g.fillStyle = lit(0.62 * Math.sin((beat % 1) * Math.PI))
      g.fillRect(x, h - Math.floor(dice(spot + 0.6) * height) - 1, 1, 1)
    }
    // The call lands: amber when it let a bug in, blue when it did not.
    if (played >= 0 && age < 1.3) {
      const bug = rungs[played].failing > (played ? rungs[played - 1].failing : 0)
      const ink = bug ? amber : lit
      const y = h - rungs[played].passed - rungs[played].failing
      for (const late of [0, 0.22]) {
        const k = (age - late) / 1
        if (k > 0 && k < 1) ring(g, (left(played) + left(played + 1)) / 2, y, 2 + k * 26, ink(0.85 * (1 - k)))
      }
    }
  }
}
