import type { Scene } from '../landing/led/scenes'

/*
 * What plays on the banners. A scene draws on a tiny canvas, one pixel to a
 * lamp, and is a pure function of time; landing/led/matrix.ts turns the pixels
 * into lamps. Green is how bright a lamp is. Red would make it amber, and that
 * belongs to the owl's eyes, so nothing here uses it.
 *
 * The grid is 30 to 50 lamps wide and 16 high, and the banner's words lie over
 * its lower left. A closed banner shows the top of the middle.
 */

type Ink = CanvasRenderingContext2D
type Spot = [number, number]

const lit = (a: number) => `rgb(0 255 0 / ${a})`
/** Eases in and out. */
const smooth = (v: number) => {
  const c = Math.max(0, Math.min(1, v))
  return c * c * (3 - 2 * c)
}

/** 3 by 5 letters, fifteen bits each, the top row first. */
const FONT: Record<string, number> = {
  '0': 0x7b6f, '1': 0x2c97, '2': 0x73e7, '3': 0x73cf, '4': 0x5bc9, '5': 0x79cf,
  '6': 0x79ef, '7': 0x7292, '8': 0x7bef, '9': 0x7bcf, $: 0x3dde, '.': 0x0002,
}

function write(g: Ink, text: string, x: number, y: number) {
  g.fillStyle = lit(1)
  Array.from(text).forEach((letter, i) => {
    for (let bit = 0; bit < 15; bit++) {
      if ((FONT[letter] >> (14 - bit)) & 1) g.fillRect(x + i * 4 + (bit % 3), y + Math.floor(bit / 3), 1, 1)
    }
  })
}

/** Draws the way through `stops`, bright up to `gone` of it, and returns where that ends. */
function trace(g: Ink, stops: Spot[], gone: number, fade = 1): Spot {
  const legs = stops.slice(1).map(([x, y], i) => Math.max(Math.abs(x - stops[i][0]), Math.abs(y - stops[i][1])))
  let left = gone * legs.reduce((sum, leg) => sum + leg, 0)
  let head = stops[0]
  legs.forEach((leg, i) => {
    const [x0, y0] = stops[i]
    const at = (s: number): Spot => [
      Math.round(x0 + ((stops[i + 1][0] - x0) * s) / leg),
      Math.round(y0 + ((stops[i + 1][1] - y0) * s) / leg),
    ]
    for (let s = 0; s <= leg; s++) {
      g.fillStyle = lit(s <= left ? 0.85 * fade : 0.3)
      g.fillRect(...at(s), 1, 1)
    }
    if (left > 0) head = at(Math.min(leg, left))
    left -= leg
  })
  return head
}

/** A car crosses town while its fare counts up. */
export const fares: Scene = (g, t, w) => {
  const col = (n: number) => w - 4 - n * 8
  const row = (n: number) => 2 + n * 5
  g.fillStyle = lit(0.16)
  for (let n = 0; col(n) > 0; n++) g.fillRect(col(n), 0, 1, 16)
  for (let n = 0; n < 3; n++) g.fillRect(0, row(n), w, 1)

  const loop = t % 7
  const gone = smooth(loop / 5)
  const fade = 1 - smooth((loop - 6.3) / 0.6)
  const [x, y] = trace(g, [[col(3), row(2)], [col(2), row(2)], [col(2), row(1)], [col(0), row(1)], [col(0), row(0)]], gone, fade)
  g.fillStyle = lit(fade)
  g.fillRect(x - 1, y - 1, 3, 3)

  g.fillStyle = '#000'
  g.fillRect(0, 0, 25, 7)
  write(g, `$${(3 + gone * 21.4).toFixed(2)}`.padStart(6), 1, 1)
}

/** Two people on a call. The talking moves from one side to the other. */
export const voices: Scene = (g, t, w) => {
  const here = 0.5 + 0.32 * Math.sin(t * 0.9)
  for (let x = 1; x < w - 1; x += 3) {
    const near = Math.exp(-(((x / w - here) * 4) ** 2))
    const wave = Math.abs(Math.sin(t * 6 + x * 1.7) * Math.cos(t * 2.3 + x * 0.6))
    const tall = 1 + Math.round(near * (1.5 + wave * 4) + wave)
    g.fillStyle = lit(0.34 + near * 0.66)
    g.fillRect(x, 7 - tall, 2, tall * 2)
  }
}

/** The lines of one change: how far in each starts, how long it is, and whether it is new. */
const CHANGE: [number, number, boolean][] = [
  [0, 7, false],
  [2, 6, false],
  [2, 9, true],
  [4, 6, true],
  [0, 5, false],
]
/** What becomes of each pull request in turn. */
const MERGED = [true, false, true, true, false]

/** Pull requests come in one at a time, get read line by line, and go on or go back. */
export const verdicts: Scene = (g, t, w) => {
  const each = 4.4
  const merged = MERGED[Math.floor(t / each) % MERGED.length]
  const now = t % each
  const wide = 15
  const rest = Math.round(w * 0.62 - wide / 2)
  const away = smooth((now - 3.5) / 0.7)
  const from = 1 - smooth(now / 0.7)
  const x = Math.round(rest - from * (rest + wide) + away * (merged ? w - rest : -(rest + wide)))

  g.fillStyle = lit(0.4)
  g.fillRect(x, 1, wide, 1)
  g.fillRect(x, 13, wide, 1)
  g.fillRect(x, 1, 1, 13)
  g.fillRect(x + wide - 1, 1, 1, 13)
  CHANGE.forEach(([inset, long, fresh], n) => {
    const read = now - 0.9 - n * 0.42
    g.fillStyle = lit(read < 0 ? 0.3 : read < 0.42 ? 1 : fresh ? 0.9 : 0.55)
    g.fillRect(x + 2 + inset, 3 + n * 2, long, 1)
  })
}

/** The rounds of a loop, each as wide as it is long: a talk hollow, a test hatched, the rest full. */
const ROUNDS: ['hollow' | 'hatched' | 'full', number][] = [
  ['hollow', 0.13],
  ['hatched', 0.27],
  ['full', 0.2],
  ['full', 0.24],
  ['hollow', 0.16],
]

/** A light goes through a loop, and every round behind it stays lit. */
export const rounds: Scene = (g, t, w) => {
  const run = t % 7.5
  const head = smooth(run / 5.8) * w
  const fade = 1 - smooth((run - 6.6) / 0.7)
  let from = 0
  for (const [fill, share] of ROUNDS) {
    const to = from + share * w
    const [left, right] = [Math.round(from), Math.round(to) - 2]
    for (let x = left; x <= right; x++) {
      for (let y = 2; y < 8; y++) {
        const edge = x === left || x === right || y === 2 || y === 7
        if (fill === 'hollow' ? !edge : fill === 'hatched' && (x + y) % 3 !== 0) continue
        g.fillStyle = lit(x <= head ? 0.3 + (fill === 'full' ? 0.7 : 0.6) * fade : 0.3)
        g.fillRect(x, y, 1, 1)
      }
    }
    from = to
  }
  g.fillStyle = lit(fade)
  g.fillRect(Math.round(head), 0, 1, 10)
}

/** Four levels, filled one after another. */
export const levels: Scene = (g, t, w) => {
  const across = Math.floor((w - 1) / 4)
  const loop = (t * across) / 1.5
  const done = loop % (across * 5)
  for (let level = 0; level < 4; level++) {
    for (let n = 0; n < across; n++) {
      const since = done - level * across - n
      g.fillStyle = lit(since < 0 ? 0.2 : since < 2 ? 1 : 0.62)
      g.fillRect(1 + n * 4, 1 + level * 3, 3, 2)
    }
  }
}
