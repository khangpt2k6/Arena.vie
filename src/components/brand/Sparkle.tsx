import type { CSSProperties } from 'react'

/**
 * A four point star of radius r centred on 0,0, as an SVG path.
 *
 * The sides pull in hard towards the middle so the tips stay sharp at 8px.
 * Four fold symmetric, which is what lets a twinkle turn it 90 degrees and
 * loop without a seam.
 */
export function sparklePath(r: number): string {
  const a = +(r * 0.04).toFixed(2)
  const b = +(r * 0.22).toFixed(2)
  return [
    `M0 ${-r}`,
    `C${a} ${-b} ${b} ${-a} ${r} 0`,
    `C${b} ${a} ${a} ${b} 0 ${r}`,
    `C${-a} ${b} ${-b} ${a} ${-r} 0`,
    `C${-b} ${-a} ${-a} ${-b} 0 ${-r}`,
    'Z',
  ].join(' ')
}

const PATH = sparklePath(12)

/** Decorative twinkling star in currentColor; stagger several with `delay` (seconds). */
export function Sparkle({
  size = 14,
  delay = 0,
  duration = 2.8,
  still = false,
  className = '',
  style,
}: {
  /** Width and height in px. */
  size?: number
  delay?: number
  duration?: number
  /** No twinkle, for a spot that is already busy. */
  still?: boolean
  className?: string
  style?: CSSProperties
}) {
  return (
    <svg
      viewBox="-12 -12 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none shrink-0 overflow-visible ${className}`}
      style={style}
    >
      <path
        d={PATH}
        fill="currentColor"
        className={still ? undefined : 'animate-twinkle'}
        style={
          still
            ? undefined
            : ({ '--twinkle-delay': `${delay}s`, '--twinkle-dur': `${duration}s` } as CSSProperties)
        }
      />
    </svg>
  )
}
