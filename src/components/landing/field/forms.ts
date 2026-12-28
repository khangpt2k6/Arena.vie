/*
 * The two shapes the hero's particles take: the owl from the logo, and the
 * hexagon and braces of the older mark. Both are read off a small 2D canvas,
 * one particle per covered cell, so the dots keep the crisp regular pitch of
 * a display instead of looking like dust.
 *
 * Units: the owl is 2 tall and centred on 0, y up, z toward the viewer.
 */

export interface Forms {
  count: number
  /** xyz of each particle as the owl. */
  owl: Float32Array
  /** xyz of the same particle as the mark. */
  mark: Float32Array
  /** Owl tone, owl amber, mark tone, mark amber. Tone runs 0 navy, 0.5 blue, 1 white. */
  look: Float32Array
  /** Two random numbers per particle, for delays and drift. */
  seed: Float32Array
  /** Distance between two neighbouring dots. */
  pitch: number
}

interface Cell {
  x: number
  y: number
  z: number
  tone: number
  amber: number
}

const OWL_SRC = '/brand/owl-1024.webp'
/** The drawn owl inside its square file, as fractions of the side. */
const OWL_HALF = 476 / 1028

/** The same numbers every visit, so the piece never looks different by luck. */
function random(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const step = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)))
  return t * t * (3 - 2 * t)
}

function read(side: number, draw: (ctx: CanvasRenderingContext2D) => void): Uint8ClampedArray | null {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.imageSmoothingQuality = 'high'
  draw(ctx)
  return ctx.getImageData(0, 0, side, side).data
}

/** How far a point of the flat owl stands out: a rounded body, the beak and the arena in front. */
function relief(x: number, y: number, tone: number, amber: number): number {
  const body = 0.44 * Math.sqrt(Math.max(0, 1 - (x / 0.92) ** 2))
  const ears = 1 - 0.55 * step(0.5, 1, y)
  const beak = 0.14 * step(0.14, 0.02, Math.abs(x)) * step(0.02, 0.16, y) * step(0.5, 0.36, y)
  const arena = 0.12 * step(-0.42, -0.6, y)
  return body * ears + beak + arena + (tone > 0.8 ? 0.03 : 0) + amber * 0.04 - 0.24
}

function owlCells(image: HTMLImageElement, side: number): Cell[] {
  const data = read(side, (ctx) => ctx.drawImage(image, 0, 0, side, side))
  if (!data) return []
  const cells: Cell[] = []
  for (let row = 0; row < side; row++) {
    for (let col = 0; col < side; col++) {
      const at = (row * side + col) * 4
      if (data[at + 3] < 140) continue
      const [r, g, b] = [data[at], data[at + 1], data[at + 2]]
      const light = (0.3 * r + 0.59 * g + 0.11 * b) / 255
      // The iris is shaded brown at the top, so this asks for the hue, not for brightness.
      const amber = r > 84 && r - b > 36 && r > g ? 1 : 0
      // Navy sits near 0.08, the wing blue near 0.32 and white near 0.97.
      const tone = light < 0.34 ? 0.5 * step(0.05, 0.34, light) : 0.5 + 0.5 * step(0.34, 0.9, light)
      const x = ((col + 0.5) / side - 0.5) / OWL_HALF
      const y = -((row + 0.5) / side - 0.5) / OWL_HALF
      cells.push({ x, y, z: relief(x, y, tone, amber), tone, amber })
    }
  }
  return cells
}

/** The hexagon ring with the pair of braces inside it. */
function markCells(side: number): Cell[] {
  const data = read(side, (ctx) => {
    ctx.translate(side / 2, side / 2)
    ctx.scale(side / 200, side / 200)
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'
    ctx.strokeStyle = '#0000ff'
    const hexagon = (radius: number, width: number) => {
      ctx.lineWidth = width
      ctx.beginPath()
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i + Math.PI / 6
        ctx.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius)
      }
      ctx.closePath()
      ctx.stroke()
    }
    hexagon(84, 13)
    hexagon(66, 3)
    ctx.strokeStyle = '#ff0000'
    ctx.lineWidth = 9
    for (const way of [-1, 1]) {
      ctx.beginPath()
      ctx.moveTo(way * 13, -34)
      ctx.bezierCurveTo(way * 27, -34, way * 25, -24, way * 25, -14)
      ctx.bezierCurveTo(way * 25, -5, way * 28, 0, way * 36, 0)
      ctx.bezierCurveTo(way * 28, 0, way * 25, 5, way * 25, 14)
      ctx.bezierCurveTo(way * 25, 24, way * 27, 34, way * 13, 34)
      ctx.stroke()
    }
  })
  if (!data) return []
  const cells: Cell[] = []
  for (let row = 0; row < side; row++) {
    for (let col = 0; col < side; col++) {
      const at = (row * side + col) * 4
      if (data[at + 3] < 120) continue
      const amber = data[at] > 120 ? 1 : 0
      const x = ((col + 0.5) / side - 0.5) * 2
      const y = -((row + 0.5) / side - 0.5) * 2
      const inner = Math.hypot(x, y) < 0.72
      cells.push({ x, y: y + 0.06, z: amber ? 0.16 : inner ? 0.06 : -0.02, tone: inner ? 0.72 : 0.42, amber })
    }
  }
  return cells
}

/** Ordered round the middle, so a morph turns like a dial and never crosses itself. */
const byAngle = (a: Cell, b: Cell) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x)

/** `rows` is how many dots tall the owl is. */
export async function loadForms(rows: number): Promise<Forms | null> {
  const image = new Image()
  image.decoding = 'async'
  image.src = OWL_SRC
  await image.decode()

  const side = Math.round(rows / (OWL_HALF * 2))
  const owl = owlCells(image, side).sort(byAngle)
  const mark = markCells(Math.round(rows * 0.94)).sort(byAngle)
  if (owl.length === 0 || mark.length === 0) return null

  const next = random(7)
  const count = owl.length
  const pitch = 2 / rows
  const out: Forms = {
    count,
    owl: new Float32Array(count * 3),
    mark: new Float32Array(count * 3),
    look: new Float32Array(count * 4),
    seed: new Float32Array(count * 2),
    pitch,
  }
  for (let i = 0; i < count; i++) {
    const a = owl[i]
    // The mark covers fewer cells than the owl, so some dots share one and
    // stand behind each other in depth.
    const b = mark[Math.floor((i * mark.length) / count)]
    out.owl.set([a.x, a.y, a.z], i * 3)
    out.mark.set([b.x, b.y, b.z - next() * 0.12], i * 3)
    out.look.set([a.tone, a.amber, b.tone, b.amber], i * 4)
    out.seed.set([next(), next()], i * 2)
  }
  return out
}
