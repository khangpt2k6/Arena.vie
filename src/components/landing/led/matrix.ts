import type { Scene } from './scenes'

/** Px between lamps. The unlit ones are a CSS background on the same grid. */
export const PITCH = 8
const LEVELS = 14
/** Half a sprite, with room for the brightest lamp's halo. */
const REACH = 11

/** Dim lamps are the page's pale blue, bright ones white; the accent is the owl's amber. */
const INKS: [number[], number[]][] = [
  [[120, 154, 255], [255, 255, 255]],
  [[255, 160, 40], [255, 205, 96]],
]

export interface Matrix {
  /** The open panel plays in full and wipes on; a closed one idles in the strip that shows. */
  setOpen: (open: boolean) => void
  setRunning: (running: boolean) => void
  /** Where the pointer is, in px from the canvas's corner, or null. */
  point: (at: { x: number; y: number } | null) => void
  resize: () => void
  destroy: () => void
}

/** Every lamp there is, drawn once: a row of brightnesses for each ink. */
function lamps(dpr: number): HTMLCanvasElement {
  const size = REACH * 2
  const sheet = document.createElement('canvas')
  sheet.width = Math.ceil(size * dpr) * LEVELS
  sheet.height = Math.ceil(size * dpr) * INKS.length
  const g = sheet.getContext('2d')
  if (!g) return sheet
  INKS.forEach(([dim, full], row) => {
    for (let i = 0; i < LEVELS; i++) {
      const v = (i + 1) / LEVELS
      const rgb = dim.map((c, n) => Math.round(c + (full[n] - c) * v)).join(' ')
      g.setTransform(dpr, 0, 0, dpr, i * Math.ceil(size * dpr), row * Math.ceil(size * dpr))
      if (v > 0.5) {
        const halo = g.createRadialGradient(REACH, REACH, 1, REACH, REACH, REACH)
        halo.addColorStop(0, `rgb(${rgb} / ${(v - 0.5) * 0.75})`)
        halo.addColorStop(1, `rgb(${rgb} / 0)`)
        g.fillStyle = halo
        g.fillRect(0, 0, size, size)
      }
      g.fillStyle = `rgb(${rgb} / ${0.3 + v * 0.7})`
      g.beginPath()
      g.arc(REACH, REACH, 1.3 + v * 2, 0, Math.PI * 2)
      g.fill()
    }
  })
  return sheet
}

/** Plays a scene on a wall of lamps. Null where there is no 2D canvas. */
/**
 * Somewhere in every scene with plenty on screen: the still picture, and what a
 * closed panel that does not run shows, so none of them is ever empty.
 */
const REST = 3.4

export function createMatrix(canvas: HTMLCanvasElement, scene: Scene, still: boolean): Matrix | null {
  const out = canvas.getContext('2d')
  const small = document.createElement('canvas')
  const g = small.getContext('2d', { willReadFrequently: true })
  if (!out || !g) return null

  let dpr = 1
  let cols = 0
  let rows = 0
  let sheet = lamps(1)
  let open = false
  let clock = 0
  let last = 0
  let frame = 0
  let skip = 0
  let running = false
  let pointer: { x: number; y: number } | null = null
  // The pointer's glow, eased so it swells and dies away.
  let warmth = 0
  let warmX = 0
  let warmY = 0

  const draw = () => {
    if (!cols || !rows) return
    g.globalCompositeOperation = 'source-over'
    g.fillStyle = '#000'
    g.fillRect(0, 0, cols, rows)
    scene(g, clock, cols, rows)
    const pixels = g.getImageData(0, 0, cols, rows).data

    out.setTransform(1, 0, 0, 1, 0, 0)
    out.clearRect(0, 0, canvas.width, canvas.height)
    const cell = Math.ceil(REACH * 2 * dpr)
    // A closed panel shows a strip out of the middle.
    const from = open || still ? 0 : Math.max(0, Math.floor(cols / 2) - 12)
    const to = open || still ? cols : Math.min(cols, Math.ceil(cols / 2) + 12)
    // The clock starts over when the panel opens.
    const wipe = still ? 99 : clock
    for (let y = 0; y < rows; y++) {
      // The last rows thin out into the words under them.
      // A closed panel goes dark well before that: its name stands there.
      const foot = open ? Math.min(1, (rows - y) / 4) : Math.max(0, Math.min(1, 1.55 - (y / rows) * 2.7))
      if (!foot) break
      for (let x = from; x < to; x++) {
        const i = (y * cols + x) * 4
        let v = (pixels[i + 1] / 255) * foot
        const isAmber = pixels[i] > pixels[i + 1] * 0.5
        if (open && wipe < 1.4) {
          // Switching on: a bright front sweeps out from the middle.
          const away = Math.hypot((x - cols / 2) / cols, (y - rows / 2) / rows)
          const front = wipe * 1.05 - away
          v = front < 0 ? 0 : v + Math.max(0, 0.95 - front * 9) * foot
        }
        if (warmth > 0.01) {
          const d = Math.hypot(x - warmX, y - warmY)
          if (d < 7) v += warmth * 0.62 * (1 - d / 7) ** 1.5
        }
        if (v < 0.05) continue
        const level = Math.min(LEVELS - 1, Math.floor(v * LEVELS))
        out.drawImage(
          sheet,
          level * cell,
          isAmber ? cell : 0,
          cell,
          cell,
          Math.round(((x + 0.5) * PITCH - REACH) * dpr),
          Math.round(((y + 0.5) * PITCH - REACH) * dpr),
          cell,
          cell,
        )
      }
    }
  }

  const tick = (now: number) => {
    frame = requestAnimationFrame(tick)
    // Closed panels idle at a third of the rate.
    skip = (skip + 1) % 3
    if (!open && skip) return
    const dt = Math.min((now - last) / 1000, 0.1)
    last = now
    clock += dt
    const goal = pointer ? 1 : 0
    warmth += (goal - warmth) * Math.min(1, dt * 8)
    if (pointer) {
      const k = Math.min(1, dt * 14)
      warmX += (pointer.x / PITCH - 0.5 - warmX) * k
      warmY += (pointer.y / PITCH - 0.5 - warmY) * k
    }
    draw()
  }

  const resize = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    if (ratio !== dpr) sheet = lamps(ratio)
    dpr = ratio
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
    cols = Math.floor(w / PITCH)
    rows = Math.floor(h / PITCH)
    small.width = Math.max(1, cols)
    small.height = Math.max(1, rows)
    draw()
  }

  clock = REST
  resize()

  return {
    setOpen(next) {
      if (next && !open) {
        // From the top of the scene, under the wipe.
        if (!still) clock = 0
        warmth = 0
      }
      open = next
      if (running) return
      if (!open) clock = REST
      draw()
    },
    setRunning(next) {
      if (next === running || still) return
      running = next
      cancelAnimationFrame(frame)
      if (!running) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    },
    point(at) {
      if (at && !pointer && warmth < 0.05) {
        warmX = at.x / PITCH
        warmY = at.y / PITCH
      }
      pointer = at
    },
    resize,
    destroy() {
      cancelAnimationFrame(frame)
    },
  }
}
