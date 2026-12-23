/**
 * Motion for <Morph>: the timeline, the per frame path, and one shared
 * animation loop for every mounted instance.
 *
 * Each period is one step: shape k flows into shape k+1 on a spring shaped
 * curve (smooth start, a small overshoot, settles), then holds while it keeps
 * breathing. The blend runs a little ahead on one side of the outline and
 * behind on the other, so the change sweeps around the shape like liquid
 * instead of happening everywhere at once.
 */

import type { MorphShapeName } from '../Morph'
import { AREA_RADIUS, COS, N, SIN, alignShift, shapeRadii } from './shapes'

export interface MorphConfig {
  shapes: MorphShapeName[]
  /** Hole radius as a fraction of AREA_RADIUS. */
  hole: number
  /** Seconds per step. */
  period: number
  /** Degrees per second. */
  spin: number
  /** Seconds the first shape holds before the first morph; negative starts partway into the loop. */
  delay: number
  /** Per instance randomness for breathing phases and sweep directions, in [0, 1). */
  seed: number
}

export interface Frame {
  d: string
  transform: string
}

// ---------------------------------------------------------------- easing

/** Fraction of a period over which the outline lags from one side to the other. */
const LAG = 0.1
const LUT_SIZE = 1024
const LUT = new Float32Array(LUT_SIZE + 1)

// A damped spring chasing a smootherstep target: no jolt at the start, about 4% overshoot,
// settled by 0.8 of the period. The tail is faded to exactly 1 so every step ends at rest.
{
  const drive = 0.4
  const w = 18
  const zeta = 0.6
  const sub = 8
  const dt = 1 / (LUT_SIZE * sub)
  let x = 0
  let v = 0
  for (let i = 0; i <= LUT_SIZE; i++) {
    const u = i / LUT_SIZE
    const fade = 1 - smoothstep(0.76, 0.9, u)
    LUT[i] = 1 + (x - 1) * fade
    for (let s = 0; s < sub; s++) {
      const t = Math.min(1, (u + s * dt) / drive)
      const target = t * t * t * (t * (t * 6 - 15) + 10)
      v += (w * w * (target - x) - 2 * zeta * w * v) * dt
      x += v * dt
    }
  }
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function ease(u: number): number {
  if (u <= 0) return 0
  if (u >= 1) return 1
  const f = u * LUT_SIZE
  const i = f | 0
  return LUT[i] + (LUT[i + 1] - LUT[i]) * (f - i)
}

// ---------------------------------------------------------------- plan

/**
 * Index bookkeeping. Shape j+1 is read `shift[j]` samples further round than
 * shape j, so its features land on j's. That offset has to stay in force for
 * the rest of the loop (shape j+1 is then read the same way when it morphs
 * into j+2), so offsets add up step after step. Dropping it at a step
 * boundary would turn the shape by the whole alignment angle in one frame.
 */
interface Plan {
  radii: Float32Array[]
  /** Extra sample offset of shape j+1 relative to shape j. */
  shift: Int32Array
  /** Total sample offset at which shape j is read during step j, in [0, N). */
  offsetBefore: Int32Array
  /** Offset gained over one full loop of the shapes, in [0, N). */
  offsetPerLoop: number
}

const plans = new Map<string, Plan>()

function planFor(shapes: MorphShapeName[]): Plan {
  const key = shapes.join(' ')
  let plan = plans.get(key)
  if (plan) return plan
  const n = shapes.length
  const radii = shapes.map(shapeRadii)
  const shift = new Int32Array(n)
  const offsetBefore = new Int32Array(n)
  let offset = 0
  for (let j = 0; j < n; j++) {
    offsetBefore[j] = offset
    shift[j] = n > 1 ? alignShift(shapes[j], shapes[(j + 1) % n]) : 0
    offset = (((offset + shift[j]) % N) + N) % N
  }
  plan = { radii, shift, offsetBefore, offsetPerLoop: offset }
  plans.set(key, plan)
  return plan
}

/** Each morph adds this much turn (in the spin direction) on the spring curve, a small whip on top of the spin. */
const TWIST_DEG = 16

// ---------------------------------------------------------------- frame

const Q = 20 // path coordinates are integers in 1/20 of a viewBox unit: short strings, rounding well under a pixel
const SIN2 = new Float32Array(N)
const COS2 = new Float32Array(N)
const SIN3 = new Float32Array(N)
const COS3 = new Float32Array(N)
for (let i = 0; i < N; i++) {
  const a = (i / N) * Math.PI * 2
  SIN2[i] = Math.sin(2 * a)
  COS2[i] = Math.cos(2 * a)
  SIN3[i] = Math.sin(3 * a)
  COS3[i] = Math.cos(3 * a)
}
const X = new Float64Array(N)
const Y = new Float64Array(N)
const IX = new Int32Array(N)
const IY = new Int32Array(N)
const TAU = Math.PI * 2

function hash01(seed: number, k: number): number {
  let h = Math.imul((seed * 4294967296) | 0, 0x9e3779b1) ^ Math.imul(k + 0x6b43a9b5, 0x85ebca6b)
  h ^= h >>> 15
  h = Math.imul(h, 0x2c1b3c6d)
  h ^= h >>> 12
  return (h >>> 0) / 4294967296
}

/** A path number with the shortest valid separator: a minus sign separates on its own. */
function num(v: number): string {
  return v < 0 ? '' + v : ' ' + v
}

function pathFrom(r: Float32Array | Float64Array, holeR: number): string {
  for (let i = 0; i < N; i++) {
    X[i] = r[i] * COS[i] * Q
    Y[i] = r[i] * SIN[i] * Q
    IX[i] = Math.round(X[i])
    IY[i] = Math.round(Y[i])
  }
  // Closed Catmull-Rom spline through the samples, written as relative cubic Beziers between
  // rounded points (short numbers keep the string, and the browser's parse of it, cheap).
  let d = 'M' + IX[0] + num(IY[0])
  for (let i = 0; i < N; i++) {
    const a = i === 0 ? N - 1 : i - 1
    const b = i + 1 === N ? 0 : i + 1
    const c = b + 1 === N ? 0 : b + 1
    const px = IX[i]
    const py = IY[i]
    d +=
      'c' +
      (Math.round(X[i] + (X[b] - X[a]) / 6) - px) +
      num(Math.round(Y[i] + (Y[b] - Y[a]) / 6) - py) +
      num(Math.round(X[b] - (X[c] - X[i]) / 6) - px) +
      num(Math.round(Y[b] - (Y[c] - Y[i]) / 6) - py) +
      num(IX[b] - px) +
      num(IY[b] - py)
  }
  d += 'Z'
  if (holeR > 0) {
    const h = Math.round(holeR * Q)
    d += 'M' + h + ' 0A' + h + ' ' + h + ' 0 1 0 ' + -h + ' 0A' + h + ' ' + h + ' 0 1 0 ' + h + ' 0Z'
  }
  return d
}

function transformOf(turn: number, scale: number): string {
  return `translate(100 100) rotate(${(((turn % 360) + 360) % 360).toFixed(2)}) scale(${(scale / Q).toFixed(6)})`
}

const R = new Float64Array(N)

/** The resting first shape, no turn and no breathing: the reduced motion picture. */
export function stillFrame(cfg: MorphConfig): Frame {
  const plan = planFor(cfg.shapes)
  const a = plan.radii[0]
  let min = Infinity
  for (let i = 0; i < N; i++) min = Math.min(min, a[i])
  const holeR = Math.min(cfg.hole * AREA_RADIUS, min * 0.8)
  return { d: pathFrom(a, holeR), transform: transformOf(0, 1) }
}

/** The picture at `elapsed` seconds after mount. Pure apart from shared scratch buffers. */
export function frameAt(cfg: MorphConfig, elapsed: number): Frame {
  const plan = planFor(cfg.shapes)
  const n = plan.radii.length
  // The morph clock starts `delay` seconds after mount (earlier if negative); turning and breathing start at once.
  const t = elapsed - cfg.delay
  const seed = cfg.seed

  let j = 0
  let k = 0
  let u = 0
  if (t > 0 && n > 1) {
    const f = t / cfg.period
    k = Math.floor(f)
    u = f - k
    j = k % n
  }
  const a = plan.radii[j]
  const b = plan.radii[(j + 1) % n]
  // Where this step reads its two shapes: the offset carried over from every earlier step, then this step's alignment.
  const loops = Math.floor(k / n)
  const offA = ((loops % N) * plan.offsetPerLoop + plan.offsetBefore[j]) % N
  let offB = offA + plan.shift[j]
  if (offB >= N) offB -= N
  else if (offB < 0) offB += N

  // Which side of the outline leads this step: a fresh direction every step.
  const phase = hash01(seed, k) * TAU
  const lc = Math.cos(phase) * LAG * 0.5
  const ls = Math.sin(phase) * LAG * 0.5
  const lagBase = u - LAG * 0.5

  // Two slow travelling ripples keep even a resting shape alive; tiny, so the design still reads.
  const w1 = TAU * (elapsed / 6.1 + seed)
  const w2 = TAU * (elapsed / 4.7 + seed * 1.7)
  const c1 = Math.cos(w1) * 0.009
  const s1 = Math.sin(w1) * 0.009
  const c2 = Math.cos(w2) * 0.006
  const s2 = Math.sin(w2) * 0.006

  let min = Infinity
  for (let i = 0; i < N; i++) {
    let ai = i + offA
    if (ai >= N) ai -= N
    const ra = a[ai]
    let r = ra
    if (n > 1 && u > 0) {
      let bi = i + offB
      if (bi >= N) bi -= N
      r = ra + (b[bi] - ra) * ease(lagBase - SIN[i] * lc - COS[i] * ls)
    }
    r *= 1 + SIN2[i] * c1 - COS2[i] * s1 + SIN3[i] * c2 + COS3[i] * s2
    R[i] = r
    if (r < min) min = r
  }

  // Turn is a sum of continuous terms: steady spin plus one eased twist per finished or running step.
  const twist = n > 1 && t > 0 ? (k + ease(u - LAG * 0.5)) * TWIST_DEG * Math.sign(cfg.spin) : 0
  const turn = cfg.spin * elapsed + twist
  const breathe = 1 + 0.014 * Math.sin(TAU * (elapsed / 3.9 + seed * 2.3))
  const holeR =
    Math.min(cfg.hole * AREA_RADIUS, min * 0.8) * (1 + 0.025 * Math.sin(TAU * (elapsed / 4.4 + seed * 3.1)))

  return { d: pathFrom(R, holeR), transform: transformOf(turn, breathe) }
}

// ---------------------------------------------------------------- shared loop

interface Instance {
  path: SVGPathElement
  cfg: MorphConfig
  start: number
  visible: boolean
  d: string
  transform: string
}

const live = new Set<Instance>()
const byElement = new Map<Element, Instance>()
let raf = 0
let observer: IntersectionObserver | null = null
let motionQuery: MediaQueryList | null = null
let reduced = false
let hiddenSince = 0
let hiddenTotal = 0

/** Page clock that stops while the tab is hidden, so shapes resume where they were. */
function clock(): number {
  return performance.now() - hiddenTotal
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

function write(inst: Instance, f: Frame): void {
  if (f.d !== inst.d) {
    inst.d = f.d
    inst.path.setAttribute('d', f.d)
  }
  if (f.transform !== inst.transform) {
    inst.transform = f.transform
    inst.path.setAttribute('transform', f.transform)
  }
}

function tick(): void {
  raf = 0
  if (reduced || document.hidden) return
  const now = clock()
  let active = false
  for (const inst of live) {
    if (!inst.visible) continue
    active = true
    write(inst, frameAt(inst.cfg, (now - inst.start) / 1000))
  }
  if (active) raf = requestAnimationFrame(tick)
}

function wake(): void {
  if (raf || reduced || document.hidden) return
  for (const inst of live) {
    if (inst.visible) {
      raf = requestAnimationFrame(tick)
      return
    }
  }
}

function onVisibility(): void {
  if (document.hidden) {
    hiddenSince = performance.now()
  } else {
    if (hiddenSince) hiddenTotal += performance.now() - hiddenSince
    hiddenSince = 0
    wake()
  }
}

function onMotionChange(): void {
  reduced = !!motionQuery?.matches
  if (reduced) {
    for (const inst of live) write(inst, stillFrame(inst.cfg))
  } else {
    wake()
  }
}

function onIntersect(entries: IntersectionObserverEntry[]): void {
  for (const e of entries) {
    const inst = byElement.get(e.target)
    if (inst) inst.visible = e.isIntersecting
  }
  wake()
}

function setUp(): void {
  document.addEventListener('visibilitychange', onVisibility)
  if (document.hidden) hiddenSince = performance.now()
  motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)') ?? null
  motionQuery?.addEventListener('change', onMotionChange)
  reduced = !!motionQuery?.matches
  // A margin so a shape is already moving by the time it scrolls into view.
  observer =
    typeof IntersectionObserver === 'function' ? new IntersectionObserver(onIntersect, { rootMargin: '160px' }) : null
}

function tearDown(): void {
  document.removeEventListener('visibilitychange', onVisibility)
  motionQuery?.removeEventListener('change', onMotionChange)
  motionQuery = null
  observer?.disconnect()
  observer = null
  if (raf) cancelAnimationFrame(raf)
  raf = 0
}

export interface MorphHandle {
  update(cfg: MorphConfig): void
  detach(): void
}

/** Start animating `path`; the caller has already rendered frameAt(cfg, 0) (or the still frame) into it. */
export function attach(path: SVGPathElement, cfg: MorphConfig): MorphHandle {
  if (live.size === 0) setUp()
  const inst: Instance = {
    path,
    cfg,
    start: clock(),
    visible: !observer,
    d: path.getAttribute('d') ?? '',
    transform: path.getAttribute('transform') ?? '',
  }
  live.add(inst)
  const target = path.ownerSVGElement ?? path
  byElement.set(target, inst)
  observer?.observe(target)
  if (reduced) write(inst, stillFrame(cfg))
  wake()
  return {
    update(next) {
      inst.cfg = next
      if (reduced) write(inst, stillFrame(next))
    },
    detach() {
      if (!live.delete(inst)) return
      observer?.unobserve(target)
      byElement.delete(target)
      if (live.size === 0) tearDown()
    },
  }
}
