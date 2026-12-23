import { useId, type ReactNode } from 'react'

/**
 * The arena as a flat drawing: what shows while three.js is on its way, and
 * what stays if WebGL never arrives.
 *
 * The numbers are the 3D scene's own circles pushed through the same camera
 * (see scene.ts), in a viewBox that frames them the way the scene frames
 * itself, so the canvas can fade in on top without the picture jumping. The
 * gates are left out: they turn in the live piece, so no still could match.
 */

type Ellipse = { cy: number; rx: number; ry: number }

/**
 * Per tier: the outer and inner edge of its top, the colour of that top, and
 * the inner wall from its shaded side to its lit side.
 */
const TIERS: { top: Ellipse; inner: Ellipse; face: string; inside: [string, string] }[] = [
  {
    top: { cy: -35.7, rx: 160.3, ry: 95.3 },
    inner: { cy: -39.8, rx: 130.8, ry: 77.5 },
    face: '#7b57f8',
    inside: ['#5631d6', '#7f60f7'],
  },
  {
    top: { cy: -27, rx: 130.8, ry: 79 },
    inner: { cy: -30.3, rx: 101.8, ry: 61.3 },
    face: '#5b78ff',
    inside: ['#3552e0', '#6480ff'],
  },
  {
    top: { cy: -17.7, rx: 102.2, ry: 62.6 },
    inner: { cy: -20.3, rx: 73.7, ry: 45.1 },
    face: '#93acff',
    inside: ['#6f8cf2', '#9fb5ff'],
  },
  {
    top: { cy: -8, rx: 74.3, ry: 46.2 },
    inner: { cy: -9.7, rx: 46.2, ry: 28.7 },
    face: '#cfd9ff',
    inside: ['#aebdf5', '#c9d4ff'],
  },
]

/** Only the rim shows its outer wall: this is its foot, and the sheen across it. */
const RIM_FOOT: Ellipse = { cy: 17.7, rx: 153.1, ry: 97.8 }
const RIM_WALL = ['#6a3df0', '#8e77f8', '#6a3df0', '#4a2bc7']

/** The outline of a wall seen from outside: foot, two sides, top. */
function wallPath(foot: Ellipse, top: Ellipse): string {
  return [
    `M${-foot.rx} ${foot.cy}`,
    `A${foot.rx} ${foot.ry} 0 0 0 ${foot.rx} ${foot.cy}`,
    `L${top.rx} ${top.cy}`,
    `A${top.rx} ${top.ry} 0 0 0 ${-top.rx} ${top.cy}`,
    'Z',
  ].join(' ')
}

export function ArenaStill({ className = '' }: { className?: string }) {
  // Gradient and clip ids are global to the page, so keep them out of anyone's way.
  const id = `hs${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  // Each tier sits inside the one before it and is clipped to that one's
  // opening, which is what hides its near side behind the wall in front.
  const nest = (i: number): ReactNode => {
    if (i >= TIERS.length) {
      return (
        <>
          <ellipse cy={-2.4} rx={50.1} ry={31.4} fill="#eceefc" />
          <ellipse cx={19.2} cy={-16.3} rx={23.3} ry={14.3} fill="#241a66" opacity={0.13} />
        </>
      )
    }
    const t = TIERS[i]
    return (
      <>
        {i === 0 && <path d={wallPath(RIM_FOOT, t.top)} fill={`url(#${id}wall)`} />}
        <ellipse cy={t.top.cy} rx={t.top.rx} ry={t.top.ry} fill={t.face} />
        <ellipse cy={t.inner.cy} rx={t.inner.rx} ry={t.inner.ry} fill={`url(#${id}i${i})`} />
        <g clipPath={`url(#${id}c${i})`}>{nest(i + 1)}</g>
      </>
    )
  }

  return (
    <svg
      className={className}
      viewBox="-200 -165 400 330"
      preserveAspectRatio="xMidYMid meet"
      overflow="visible"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${id}shadow`}>
          <stop offset="0" stopColor="#241a66" stopOpacity="0.44" />
          <stop offset="0.5" stopColor="#241a66" stopOpacity="0.36" />
          <stop offset="0.7" stopColor="#241a66" stopOpacity="0.16" />
          <stop offset="0.82" stopColor="#241a66" stopOpacity="0.05" />
          <stop offset="0.93" stopColor="#241a66" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}orb`} cx="0.36" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#ffb492" />
          <stop offset="0.45" stopColor="#ff7445" />
          <stop offset="1" stopColor="#de4f27" />
        </radialGradient>
        {TIERS.map((t, i) => (
          <linearGradient key={`i${i}`} id={`${id}i${i}`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={t.inside[0]} />
            <stop offset="1" stopColor={t.inside[1]} />
          </linearGradient>
        ))}
        <linearGradient id={`${id}wall`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={RIM_WALL[0]} />
          <stop offset="0.24" stopColor={RIM_WALL[1]} />
          <stop offset="0.58" stopColor={RIM_WALL[2]} />
          <stop offset="1" stopColor={RIM_WALL[3]} />
        </linearGradient>
        {TIERS.map((t, i) => (
          <clipPath key={`c${i}`} id={`${id}c${i}`}>
            <ellipse cy={t.inner.cy} rx={t.inner.rx} ry={t.inner.ry} />
          </clipPath>
        ))}
      </defs>

      <ellipse cx={8} cy={33} rx={200} ry={130} fill={`url(#${id}shadow)`} />
      {nest(0)}
      <circle cy={-57.6} r={29.1} fill={`url(#${id}orb)`} />
    </svg>
  )
}
