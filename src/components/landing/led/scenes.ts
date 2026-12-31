/*
 * What each assessment's screen plays. A scene draws on a tiny canvas, one
 * pixel to a lamp, with the ordinary 2D calls; matrix.ts turns the pixels into
 * lamps. Green is how bright a lamp is and red is how amber, so `lit` and
 * `amber` below are the only two inks.
 *
 * Every scene loops, is a pure function of time, and fits itself to the grid
 * it is given: about 80 by 36 on a desktop, 42 by 26 on a phone.
 */

type Ink = CanvasRenderingContext2D
export type Scene = (g: Ink, t: number, w: number, h: number) => void

export const lit = (a: number) => `rgb(0 255 0 / ${a})`
export const amber = (a: number) => `rgb(255 255 0 / ${a})`

const clamp = (v: number, low = 0, high = 1) => Math.max(low, Math.min(high, v))
/** Eases in and out. */
const smooth = (v: number) => {
  const c = clamp(v)
  return c * c * (3 - 2 * c)
}
/** Lands a little past the mark and comes back. */
export const land = (v: number) => {
  const c = clamp(v) - 1
  return 1 + 2.4 * c * c * c + 1.4 * c * c
}
/** A steady random number for a whole number. */
export const dice = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return s - Math.floor(s)
}

/** 3 by 5 letters, each row three bits. */
export const FONT: Record<string, number[]> = {
  '0': [7, 5, 5, 5, 7],
  '1': [2, 6, 2, 2, 7],
  '2': [7, 1, 7, 4, 7],
  '3': [7, 1, 7, 1, 7],
  '4': [5, 5, 7, 1, 1],
  '5': [7, 4, 7, 1, 7],
  '6': [7, 4, 7, 5, 7],
  '7': [7, 1, 2, 2, 2],
  '8': [7, 5, 7, 5, 7],
  '9': [7, 5, 7, 1, 7],
  A: [7, 5, 7, 5, 5],
  B: [6, 5, 6, 5, 6],
  C: [7, 4, 4, 4, 7],
  D: [6, 5, 5, 5, 6],
  E: [7, 4, 7, 4, 7],
  F: [7, 4, 7, 4, 4],
  $: [3, 6, 7, 3, 6],
  '.': [0, 0, 0, 0, 2],
  ':': [0, 2, 0, 2, 0],
  x: [0, 5, 2, 5, 0],
}

function write(g: Ink, text: string, x: number, y: number, ink: string) {
  g.fillStyle = ink
  Array.from(text).forEach((letter, i) => {
    FONT[letter]?.forEach((bits, row) => {
      for (let col = 0; col < 3; col++) if (bits & (4 >> col)) g.fillRect(x + i * 4 + col, y + row, 1, 1)
    })
  })
}
const wide = (text: string) => text.length * 4 - 1

function box(g: Ink, x: number, y: number, w: number, h: number, ink: string) {
  g.fillStyle = ink
  g.fillRect(x, y, w, 1)
  g.fillRect(x, y + h - 1, w, 1)
  g.fillRect(x, y + 1, 1, h - 2)
  g.fillRect(x + w - 1, y + 1, 1, h - 2)
}

export function ring(g: Ink, x: number, y: number, r: number, ink: string, from = 0, to = 1, thick = 1) {
  if (r <= 0 || to <= from) return
  g.strokeStyle = ink
  g.lineWidth = thick
  g.beginPath()
  g.arc(x, y, r, (from - 0.25) * Math.PI * 2, (to - 0.25) * Math.PI * 2)
  g.stroke()
}

/** A car crosses the city grid while its fare counts up; demand pulses at the pickup. */
const rideFares: Scene = (g, t, w, h) => {
  const sx = 9
  const sy = 7
  const cols = Math.floor((w - 5) / sx)
  const rows = Math.floor((h - 4) / sy)
  const ox = Math.floor((w - cols * sx) / 2)
  const oy = Math.floor((h - rows * sy) / 2)
  g.fillStyle = lit(0.2)
  for (let c = 0; c <= cols; c++) g.fillRect(ox + c * sx, 0, 1, h)
  for (let r = 0; r <= rows; r++) g.fillRect(0, oy + r * sy, w, 1)

  const mid = Math.floor(cols / 2)
  const stops: [number, number][] = [
    [0, rows - 1],
    [Math.max(1, mid - 2), rows - 1],
    [Math.max(1, mid - 2), Math.ceil(rows / 2)],
    [mid + 1, Math.ceil(rows / 2)],
    [mid + 1, 1],
    [cols - 1, 1],
  ]
  const at = stops.map(([c, r]): [number, number] => [ox + c * sx, oy + r * sy])
  const legs = at.slice(1).map(([x, y], i) => Math.abs(x - at[i][0]) + Math.abs(y - at[i][1]))
  const total = legs.reduce((a, b) => a + b, 0)

  const loop = t % 7
  const gone = smooth(loop / 5.2) * total
  const fade = 1 - smooth((loop - 6.4) / 0.6)

  const [px, py] = at[0]
  for (let i = 0; i < 3; i++) {
    const k = (t * 0.55 + i / 3) % 1
    ring(g, px + 0.5, py + 0.5, 1 + k * 13, amber(0.75 * (1 - k)))
  }

  let left = gone
  let car = at[0]
  legs.forEach((leg, i) => {
    const [x0, y0] = at[i]
    const dx = Math.sign(at[i + 1][0] - x0)
    const dy = Math.sign(at[i + 1][1] - y0)
    for (let s = 0; s <= leg; s++) {
      g.fillStyle = lit(s <= left ? fade : 0.36 * fade)
      g.fillRect(x0 + dx * s, y0 + dy * s, 1, 1)
    }
    if (left > 0) car = [x0 + dx * Math.min(leg, left), y0 + dy * Math.min(leg, left)]
    left -= leg
  })

  const [ex, ey] = at[at.length - 1]
  const there = smooth((loop - 5) / 0.4)
  g.fillStyle = amber(1)
  g.fillRect(ex - 1, ey - 1, 3, 3)
  ring(g, ex + 0.5, ey + 0.5, 3.5 + there * 5 * (loop - 5), amber(there ? clamp(1.6 - (loop - 5)) : 0.6))

  g.fillStyle = lit(fade)
  g.fillRect(Math.round(car[0]) - 1, Math.round(car[1]) - 1, 3, 3)

  const fare = `$${(3 + (gone / total) * 21.4).toFixed(2)}`
  g.fillStyle = 'rgb(0 0 0 / 1)'
  g.fillRect(1, 1, wide('$24.40') + 3, 8)
  write(g, fare, 3, 2, lit(1))
}

/** Expenses roll up past the policy; the ones that break a rule turn amber. */
const expensePolicy: Scene = (g, t, w, h) => {
  const step = 6
  const beat = t / 0.95
  const whole = Math.floor(beat)
  const roll = (whole + land((beat - whole) / 0.55)) * step
  const gate = Math.floor(h / 2) - 2
  const first = Math.floor((roll - gate) / step) - 1
  for (let n = first; n < first + Math.ceil(h / step) + 3; n++) {
    const y = Math.round(gate + n * step - roll + step)
    if (y < -4 || y > h) continue
    const seed = ((n % 97) + 97) % 97
    const flagged = dice(seed) > 0.62
    const judged = y <= gate + 1
    const ink = judged && flagged ? amber : lit
    const bright = judged ? (flagged ? 1 : 0.62) : 0.34
    g.fillStyle = ink(bright)
    g.fillRect(4, y, 3, 3)
    g.fillRect(9, y, Math.round((w - 34) * (0.34 + dice(seed + 40) * 0.6)), 1)
    g.fillStyle = ink(bright * 0.6)
    g.fillRect(9, y + 2, Math.round((w - 34) * (0.2 + dice(seed + 80) * 0.36)), 1)
    g.fillStyle = ink(bright)
    g.fillRect(w - 21, y + 1, 3 + Math.round(dice(seed + 9) * 5), 1)
    if (!judged) continue
    if (flagged) {
      for (const [x, dy] of [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]) g.fillRect(w - 8 + x, y + dy, 1, 1)
    } else {
      for (const [x, dy] of [[0, 1], [1, 2], [2, 1], [3, 0]]) g.fillRect(w - 9 + x, y + dy, 1, 1)
    }
  }
  // The gate: a bright line with a light running along it.
  g.fillStyle = 'rgb(0 0 0 / 0.7)'
  g.fillRect(0, gate + 5, w, 1)
  g.fillStyle = lit(0.5)
  g.fillRect(0, gate + 5, w, 1)
  const run = ((t * 0.8) % 1.3) * w
  for (let i = 0; i < 14; i++) {
    g.fillStyle = lit(1 - i / 14)
    g.fillRect(Math.round(run) - i, gate + 5, 1, 1)
  }
}

/** Blocks drop into containers, and every write gives the store a new tag. */
const blobStorage: Scene = (g, t, w, h) => {
  const cell = 5
  const across = 3
  const bw = across * cell + 3
  const count = Math.max(2, Math.floor((w - 2) / (bw + 3)))
  const down = Math.max(2, Math.floor((h - 13) / cell))
  const bh = down * cell + 2
  const ox = Math.floor((w - count * bw - (count - 1) * 3) / 2)
  const top = h - bh - 1
  const slots = count * across * down
  const every = 0.17
  const cycle = slots * every + 2.4
  const loop = t % cycle
  const empty = smooth((loop - slots * every - 1.5) / 0.8)
  const landed = Math.min(slots, Math.floor(Math.max(0, loop - 0.45) / every) + 1)

  for (let c = 0; c < count; c++) {
    const x = ox + c * (bw + 3)
    box(g, x, top, bw, bh, lit(0.42))
    // The lid is open.
    g.fillStyle = 'rgb(0 0 0 / 1)'
    g.fillRect(x + 1, top, bw - 2, 1)
  }
  for (let n = 0; n < slots; n++) {
    const since = loop - n * every
    if (since < 0) break
    // Round the containers in turn, bottom row first.
    const c = n % count
    const k = Math.floor(n / count)
    const col = k % across
    const row = down - 1 - Math.floor(k / across)
    const x = ox + c * (bw + 3) + 2 + col * cell
    const goal = top + 1 + row * cell
    const y = -5 + (goal + 5) * land(since / 0.5)
    const flash = clamp(1.5 - since * 1.4)
    const hot = dice(n + 3) > 0.84
    g.fillStyle = (hot ? amber : lit)(clamp(0.5 + flash * 0.6) * (1 - empty))
    g.fillRect(x, Math.round(y), cell - 1, cell - 1)
  }

  // The tag scrambles for a moment after each write, then holds.
  const settle = (loop - 0.45) % every
  const hex = '0123456789ABCDEF'
  const tag = [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const seed = settle < every * 0.55 && loop < slots * every ? Math.floor(t * 24) * 7 + i : landed * 31 + i
      return hex[Math.floor(dice(seed) * 16)]
    })
    .join('')
  write(g, tag, w - wide(tag) - 3, 2, lit(1))
}

/** The response clock runs down on a case; it is answered, and the next one moves up. */
const casePortal: Scene = (g, t, w, h) => {
  const span = 4.2
  const n = Math.floor(t / span)
  const k = (t % span) / span
  const spent = smooth(k / 0.8)
  const late = spent > 0.68 && k < 0.86
  const done = k >= 0.86
  const r = Math.min(13, Math.floor(h / 2) - 2)
  const roomy = w > 60
  const cx = roomy ? Math.round(w * 0.24) : r + 2
  const cy = Math.floor(h / 2)
  const ink = late ? amber : lit
  ring(g, cx, cy, r, lit(0.22), 0, 1, 1.6)
  ring(g, cx, cy, r, ink(1), done ? 0 : spent, done ? smooth((k - 0.86) / 0.1) : 1, 2)
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    g.fillStyle = lit(0.3)
    g.fillRect(Math.round(cx + Math.cos(a) * (r - 3)), Math.round(cy + Math.sin(a) * (r - 3)), 1, 1)
  }
  const secs = Math.round((1 - spent) * 45)
  if (done) {
    g.fillStyle = lit(1)
    for (const [x, y] of [[-4, 0], [-3, 1], [-2, 2], [-1, 1], [0, 0], [1, -1], [2, -2], [3, -3]]) g.fillRect(cx + x, cy + y - 1, 2, 2)
  } else {
    const clock = `0:${String(secs).padStart(2, '0')}`
    write(g, clock, cx - Math.floor(wide(clock) / 2), cy - 2, ink(late && Math.floor(t * 6) % 2 ? 0.45 : 1))
  }

  // The queue. The case being timed is at the top and leaves to the right.
  const x = cx + r + (roomy ? 7 : 4)
  const cw = w - x - 3
  const ch = 9
  const lift = smooth((k - 0.9) / 0.1)
  for (let i = 0; i < Math.ceil(h / ch) + 1; i++) {
    const y = Math.round(3 + (i - lift) * (ch + 1))
    const id = n + i
    const out = i === 0 ? smooth((k - 0.84) / 0.09) * (cw + 6) : 0
    const hot = i === 0
    const line = hot ? ink : lit
    const a = hot ? 1 : clamp(0.5 - i * 0.08, 0.16)
    if (i === 0 && lift > 0.02) continue
    box(g, Math.round(x + out), y, cw, ch - 1, line(a))
    g.fillStyle = (dice(id * 3) > 0.6 ? amber : lit)(a)
    g.fillRect(Math.round(x + out) + 2, y + 2, 2, 4)
    g.fillStyle = line(a * 0.8)
    g.fillRect(Math.round(x + out) + 6, y + 2, Math.round((cw - 10) * (0.45 + dice(id) * 0.5)), 1)
    g.fillRect(Math.round(x + out) + 6, y + 5, Math.round((cw - 10) * (0.25 + dice(id + 50) * 0.4)), 1)
  }
}

/** Three racks of bins: stocked, held for an order (amber), shipped, restocked. */
const warehouse: Scene = (g, t, w, h) => {
  const cell = 5
  const gap = w > 60 ? 5 : 3
  const across = Math.max(2, Math.floor((w - 4 - gap * 2) / 3 / cell))
  const down = Math.max(3, Math.floor((h - 7) / cell))
  const rw = across * cell + 1
  const ox = Math.floor((w - rw * 3 - gap * 2) / 2)
  const beam = ((t * 0.32) % 1.25) * (w + 10) - 5
  for (let rack = 0; rack < 3; rack++) {
    const x0 = ox + rack * (rw + gap)
    for (let c = 0; c < across; c++) {
      for (let r = 0; r < down; r++) {
        const seed = rack * 100 + c * 10 + r
        const life = 5 + dice(seed) * 5
        const k = ((t + dice(seed + 7) * life) % life) / life
        const x = x0 + 1 + c * cell
        const y = 1 + r * cell
        const near = clamp(1 - Math.abs(x + 2 - beam) / 5)
        if (k < 0.5) {
          g.fillStyle = lit(0.36 + near * 0.6)
          g.fillRect(x, y, 4, 4)
        } else if (k < 0.8) {
          // Held: the bin drains as the hold runs out.
          const rest = Math.ceil(4 * (1 - (k - 0.5) / 0.3))
          g.fillStyle = amber(0.3)
          g.fillRect(x, y, 4, 4)
          g.fillStyle = amber(1)
          g.fillRect(x, y + 4 - rest, 4, rest)
        } else if (k < 0.84) {
          g.fillStyle = lit(1)
          g.fillRect(x, y, 4, 4)
        } else {
          box(g, x, y, 4, 4, lit(0.18 + near * 0.4))
        }
      }
    }
  }
  // Out the door: boxes on the belt along the foot.
  const belt = down * cell + 3
  g.fillStyle = lit(0.4)
  g.fillRect(0, belt + 3, w, 1)
  for (let i = -1; i < w / 13 + 1; i++) {
    const x = Math.round(i * 13 + ((t * 11) % 13))
    g.fillStyle = (((i - Math.floor((t * 11) / 13)) % 4) + 4) % 4 === 0 ? amber(1) : lit(0.95)
    g.fillRect(x, belt, 4, 3)
  }
}

export const SCENES = { rideFares, expensePolicy, blobStorage, casePortal, warehouse }
export type SceneName = keyof typeof SCENES
