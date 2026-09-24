/**
 * Wheel angles, in degrees clockwise. Slice i covers [i, i + 1) * 360 / count
 * measured from 12 o'clock, and the pointer sits at 12 o'clock. Turning the
 * wheel by R moves every slice R degrees clockwise, so the pointer reads the
 * wheel at angle -R.
 */

export function sliceAt(rotation: number, count: number): number {
  const size = 360 / count
  const angle = (((-rotation) % 360) + 360) % 360
  return Math.min(count - 1, Math.floor(angle / size))
}

/**
 * The rotation that lands the pointer on `index`, at least `turns` full turns
 * past `from`. Jitter (-1..1) moves the stop inside the slice so it does not
 * always stop dead centre.
 */
export function spinTo(from: number, index: number, count: number, turns: number, jitter = 0): number {
  const size = 360 / count
  const center = (index + 0.5) * size + jitter * size * 0.35
  const want = (((-center) % 360) + 360) % 360
  const base = from + turns * 360
  const offset = (((want - base) % 360) + 360) % 360
  return base + offset
}

export function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3)
}
