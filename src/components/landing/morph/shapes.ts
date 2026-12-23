/**
 * Shape geometry for <Morph>. Every shape is stored the same way: its outline
 * radius at N evenly spaced angles around the centre. One representation for
 * all shapes means any two can be blended sample by sample, so the morph
 * never needs point matching. Each shape is drawn once as a signed distance
 * field (easy to make smooth fillets with) and then measured along N rays,
 * taking the outermost edge, which is exact for these centre-star-shaped
 * outlines, convex pill and triangle included.
 */

import type { MorphShapeName } from '../Morph'

/** Samples per outline. 144 divides by 2, 3, 4, 6 and 8, so symmetric shapes sample symmetrically. */
export const N = 144

export const COS = new Float32Array(N)
export const SIN = new Float32Array(N)
for (let i = 0; i < N; i++) {
  const a = (i / N) * Math.PI * 2
  COS[i] = Math.cos(a)
  SIN[i] = Math.sin(a)
}

/** Every shape is scaled to the area of a circle this big (viewBox units), so they carry the same weight. */
export const AREA_RADIUS = 70
/** No outline point may sit further out than this, leaving room for breathing and overshoot in a 200 box. */
const MAX_RADIUS = 91

type Sdf = (x: number, y: number) => number

const len = Math.hypot

/** Polynomial smooth minimum: a union whose inside corners become round fillets of size about k. */
function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}

function capsule(x: number, y: number, ax: number, ay: number, bx: number, by: number, r: number): number {
  const pax = x - ax
  const pay = y - ay
  const bax = bx - ax
  const bay = by - ay
  const h = Math.min(1, Math.max(0, (pax * bax + pay * bay) / (bax * bax + bay * bay)))
  return len(pax - bax * h, pay - bay * h) - r
}

/** Union whose inside corners become true circular fillets, so the notch between two lobes is one clean concave arc. */
function sminArc(a: number, b: number, k: number): number {
  const kk = k / (1 - Math.SQRT1_2)
  const h = Math.max(kk - Math.abs(a - b), 0) / kk
  return Math.min(a, b) - kk * 0.5 * (1 + h - Math.sqrt(1 - h * (h - 2)))
}

/** Smooth union of circles placed evenly on a ring, the first one straight up. */
function ring(count: number, dist: number, radius: number, core: number, k: number): Sdf {
  const cx: number[] = []
  const cy: number[] = []
  for (let j = 0; j < count; j++) {
    const a = -Math.PI / 2 + (j / count) * Math.PI * 2
    cx.push(Math.cos(a) * dist)
    cy.push(Math.sin(a) * dist)
  }
  return (x, y) => {
    let d = len(x, y) - core
    for (let j = 0; j < count; j++) d = sminArc(d, len(x - cx[j], y - cy[j]) - radius, k)
    return d
  }
}

/** Smooth intersection: the outside corners of a cut become round. */
function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k)
}

/** Unit vectors every 360/count degrees, starting at `start` degrees (0 is right, 90 is down). */
function spokes(count: number, start: number): [number, number][] {
  const out: [number, number][] = []
  for (let j = 0; j < count; j++) {
    const a = ((start + (j * 360) / count) * Math.PI) / 180
    out.push([Math.cos(a), Math.sin(a)])
  }
  return out
}

const STAR_CUTS = spokes(4, 45)
const TRI_SIDES = spokes(3, 90)

const DESIGNS: Record<MorphShapeName, Sdf> = {
  circle: (x, y) => len(x, y) - 1,

  // Superellipse with exponent 4, the classic squircle: flat-ish sides, generous corners.
  squircle: (x, y) => Math.pow(Math.pow(Math.abs(x), 4) + Math.pow(Math.abs(y), 4), 0.25) - 1,

  // A disk with four round bites taken out on the diagonals: wide round lobes on the axes and
  // concave arcs between them, the plump four point star of the reference.
  star4: (x, y) => {
    let d = len(x, y) - 1
    for (const [cx, cy] of STAR_CUTS) d = smax(d, 0.6 - len(x - cx * 1.34, y - cy * 1.34), 0.34)
    return d
  },

  // Six round petals on a full core, fused softly so the notches stay round, never pinched.
  flower: ring(6, 0.66, 0.34, 0.6, 0.07),

  // Three fat lobes (top, lower right, lower left), lined up with the flower's petals and the triangle's corners.
  clover: ring(3, 0.48, 0.52, 0, 0.08),

  // Three gently bowed sides (arcs of big circles) whose corners are smoothed into generous round tips.
  triangle: (x, y) => {
    let d = -Infinity
    for (const [nx, ny] of TRI_SIDES) {
      const side = len(x + nx * 1.6, y + ny * 1.6) - 2.1
      d = d === -Infinity ? side : smax(d, side, 0.42)
    }
    return d
  },

  // Stadium about 1.65 times as long as it is wide.
  pill: (x, y) => capsule(x, y, -0.4, 0, 0.4, 0, 0.6),

  // A pebble: a few slow harmonics on a circle, asymmetric but with no wobble.
  blob: (x, y) => {
    const a = Math.atan2(y, x)
    return (
      len(x, y) - (1 + 0.1 * Math.cos(2 * a - 0.8) + 0.04 * Math.cos(3 * a + 1.2) + 0.025 * Math.cos(4 * a - 2.1))
    )
  },
}

/** Outermost edge along each ray, by stepping in from outside and then bisecting. */
function measure(sdf: Sdf, ox: number, oy: number): Float64Array {
  const r = new Float64Array(N)
  const far = 2
  const step = 0.01
  for (let i = 0; i < N; i++) {
    const c = COS[i]
    const s = SIN[i]
    let t = far
    while (t > 0 && sdf(ox + c * t, oy + s * t) > 0) t -= step
    let lo = Math.max(0, t)
    let hi = Math.min(far, t + step)
    for (let it = 0; it < 30; it++) {
      const mid = (lo + hi) / 2
      if (sdf(ox + c * mid, oy + s * mid) > 0) hi = mid
      else lo = mid
    }
    r[i] = (lo + hi) / 2
  }
  return r
}

function areaOf(r: ArrayLike<number>): number {
  const sinStep = Math.sin((Math.PI * 2) / N)
  let a = 0
  for (let i = 0; i < N; i++) a += r[i] * r[(i + 1) % N]
  return 0.5 * a * sinStep
}

function centroidOf(r: ArrayLike<number>): [number, number] {
  let a = 0
  let cx = 0
  let cy = 0
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N
    const x0 = r[i] * COS[i]
    const y0 = r[i] * SIN[i]
    const x1 = r[j] * COS[j]
    const y1 = r[j] * SIN[j]
    const cross = x0 * y1 - x1 * y0
    a += cross
    cx += (x0 + x1) * cross
    cy += (y0 + y1) * cross
  }
  return [cx / (3 * a), cy / (3 * a)]
}

function build(name: MorphShapeName): Float32Array {
  const sdf = DESIGNS[name] ?? DESIGNS.circle
  let r = measure(sdf, 0, 0)
  // Asymmetric shapes are re-measured around their own centre of mass, so the hole sits where the eye expects it.
  const [cx, cy] = centroidOf(r)
  if (Math.hypot(cx, cy) > 1e-4) r = measure(sdf, cx, cy)
  let scale = Math.sqrt((Math.PI * AREA_RADIUS * AREA_RADIUS) / areaOf(r))
  let max = 0
  for (let i = 0; i < N; i++) max = Math.max(max, r[i])
  scale = Math.min(scale, MAX_RADIUS / max)
  const out = new Float32Array(N)
  for (let i = 0; i < N; i++) out[i] = r[i] * scale
  return out
}

const cache = new Map<string, Float32Array>()

/** The shape's outline radii in viewBox units, built on first use and shared by every instance. */
export function shapeRadii(name: MorphShapeName): Float32Array {
  let r = cache.get(name)
  if (!r) {
    r = build(name in DESIGNS ? name : 'circle')
    cache.set(name, r)
  }
  return r
}

const shiftCache = new Map<string, number>()

/**
 * How many samples further round shape b should be read than shape a, so
 * that b sits on a with its features lined up (lobe onto corner, petal onto
 * lobe) and in-between frames stay tidy. Only the pairing changes: the engine
 * carries the offset forward, so nothing visibly turns.
 */
export function alignShift(a: MorphShapeName, b: MorphShapeName): number {
  const key = `${a}>${b}`
  const hit = shiftCache.get(key)
  if (hit !== undefined) return hit
  const ra = shapeRadii(a)
  const rb = shapeRadii(b)
  let best = 0
  let bestCost = Infinity
  for (let s = -N / 2 + 1; s <= N / 2; s++) {
    let cost = 0
    for (let i = 0; i < N; i++) {
      const d = ra[i] - rb[(i + s + N) % N]
      cost += d * d
    }
    // A small pull toward no offset, so symmetric ties resolve the same way every time.
    cost *= 1 + Math.abs(s) * 0.0005
    if (cost < bestCost - 1e-6) {
      bestCost = cost
      best = s
    }
  }
  shiftCache.set(key, best)
  return best
}
