/**
 * An endlessly morphing shape: a soft star, a squircle, a blob and so on,
 * flowing from one into the next, usually with a round hole through it.
 * Decorative, hence aria-hidden. It fills its parent's width unless given a
 * size.
 *
 * The first render already draws the first shape, exactly the frame the
 * animation starts from, so nothing pops. Each instance holds that shape for
 * `delay` seconds before its first morph, which staggers instances on a page.
 * After mount one shared loop (morph/engine) writes the path directly each
 * frame, only for instances near the viewport and never while the tab is
 * hidden. With reduced motion it shows the first shape, still.
 */

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { attach, frameAt, prefersReducedMotion, stillFrame, type MorphConfig, type MorphHandle } from './morph/engine'

export type MorphShapeName =
  | 'star4'
  | 'squircle'
  | 'blob'
  | 'flower'
  | 'clover'
  | 'triangle'
  | 'pill'
  | 'circle'

export interface MorphProps {
  /** The shapes to flow through, in order, looping. Defaults to a curated set. */
  shapes?: MorphShapeName[]
  /** Hole radius as a fraction of the shape's radius; 0 for a solid shape. Default 0.42. */
  hole?: number
  /** Fill colour, any CSS colour or var(). Default var(--l-lime, #6ee04b). */
  color?: string
  /** Box size (CSS length or px number). Default: fill the parent's width, square. */
  size?: number | string
  /** Seconds per shape, morph plus hold. Default 3.2. */
  period?: number
  /** Turning speed in degrees per second, negative to turn the other way. Default 8. */
  spin?: number
  /** Seconds to offset this instance, so shapes on one page do not move in step. */
  delay?: number
  className?: string
}

/** Ordered so each neighbour pair shares structure: lobes become corners, petals become lobes. */
const DEFAULT_SHAPES: MorphShapeName[] = ['star4', 'squircle', 'pill', 'blob', 'flower', 'clover', 'triangle', 'circle']

/** Stable value in [0, 1) from React's per instance id, so default instances differ but never re-roll. */
function seedFrom(id: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193)
  h ^= h >>> 13
  h = Math.imul(h, 0x5bd1e995)
  h ^= h >>> 15
  return (h >>> 0) / 4294967296
}

export function Morph({
  shapes,
  hole = 0.42,
  color = 'var(--l-lime, #6ee04b)',
  size,
  period = 3.2,
  spin = 8,
  delay,
  className = '',
}: MorphProps) {
  const seed = seedFrom(useId())
  const shapeKey = (shapes && shapes.length > 0 ? shapes : DEFAULT_SHAPES).join(' ')
  const cfg = useMemo<MorphConfig>(() => {
    const per = Math.max(0.6, period || 3.2)
    return {
      shapes: shapeKey.split(' ') as MorphShapeName[],
      hole: Math.min(0.95, Math.max(0, hole || 0)),
      period: per,
      spin: spin || 0,
      // Without an explicit delay, hold the first shape for a seeded fraction of a step before the first morph.
      delay: delay ?? seed * per,
      seed,
    }
  }, [shapeKey, hole, period, spin, delay, seed])

  const pathRef = useRef<SVGPathElement>(null)
  const handleRef = useRef<MorphHandle | null>(null)
  const cfgRef = useRef(cfg)
  // Computed once: React must not write d or transform again, the loop owns them after mount.
  const [first] = useState(() => (prefersReducedMotion() ? stillFrame(cfg) : frameAt(cfg, 0)))

  useEffect(() => {
    cfgRef.current = cfg
    handleRef.current?.update(cfg)
  }, [cfg])

  useEffect(() => {
    const path = pathRef.current
    if (!path) return
    const handle = attach(path, cfgRef.current)
    handleRef.current = handle
    return () => {
      handle.detach()
      handleRef.current = null
    }
  }, [])

  const box = size === undefined ? '100%' : typeof size === 'number' ? `${size}px` : size
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 200 200"
      className={className}
      style={{ width: box, height: 'auto', aspectRatio: '1 / 1', display: 'block' }}
    >
      <path ref={pathRef} fillRule="evenodd" fill={color} d={first.d} transform={first.transform} />
    </svg>
  )
}
