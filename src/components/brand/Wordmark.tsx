import { useId } from 'react'
import type { CSSProperties } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { sparklePath } from './Sparkle'

/*
 * All geometry is in one 610 x 160 box, with the text laid at a fixed length
 * so the orbit fits it whatever font actually renders. Pacifico at 100 units
 * inks from x+6 to x+527, caps rise 85 above the baseline and the P tail drops
 * 11 below it, so X0 centres the ink on CX.
 */
const VB_W = 610
const VB_H = 160
const X0 = 38.5
const BASE = 128
const TEXT_LEN = 529

/*
 * The orbit, drawn level and then tilted as a group so the left end is lower.
 *
 * Seen from just below its plane, so the upper arc is the near one. That puts
 * the crossing in front over the tops of OOP, where the capitals are big
 * enough to take a cut, and tucks the far arc behind the lowercase of Arena,
 * which would not survive one. Sized so the near arc clears the A.
 */
const CX = 305
const CY = 82
const RX = 296
const RY = 52
const TILT = -8
const TURN = `rotate(${TILT} ${CX} ${CY})`

// Starts at the left end and runs over the top, the front, first.
const FRONT = `M${CX - RX} ${CY} A${RX} ${RY} 0 1 1 ${CX + RX} ${CY}`
const ORBIT = `${FRONT} A${RX} ${RY} 0 1 1 ${CX - RX} ${CY}`

const LAP = '9s'

// Bigger and brighter at the front, smaller at the back, sampled every eighth
// of a lap. The top of the arc, the front, is a quarter lap in.
const DEPTH_SCALE = '0.875;1.105;1.2;1.105;0.875;0.645;0.55;0.645;0.875'
const DEPTH_FADE = '0.8;0.94;1;0.94;0.8;0.66;0.6;0.66;0.8'

// A comet tail as three dashes that share a head, in pathLength units.
const TRAIL = [3, 6, 10]

const SIZES = {
  sm: { star: 17, traveller: 15, dot: 4.4 },
  lg: { star: 15, traveller: 11, dot: 3.4 },
} as const

// Where the static star sits: on the near arc, top right, nudged just above it.
const STAR_T = (-45 * Math.PI) / 180
const STAR_X = CX + RX * Math.cos(STAR_T)
const STAR_Y = CY + RY * Math.sin(STAR_T) - 4

// The traveller's resting spot when motion is off: under the O, clear of the ink.
const REST_T = (150 * Math.PI) / 180
const REST_X = CX + RX * Math.cos(REST_T)
const REST_Y = CY + RY * Math.sin(REST_T)

function Traveller({ orbitId, r, still }: { orbitId: string; r: number; still: boolean }) {
  const star = <path className="wm-traveller wm-flicker" d={sparklePath(r)} />

  if (still) return <g transform={`translate(${REST_X} ${REST_Y})`}>{star}</g>

  return (
    <>
      {TRAIL.map((len, index) => (
        <path
          key={len}
          className={`wm-trail wm-trail-${index + 1}`}
          d={ORBIT}
          pathLength={100}
          strokeDasharray={`${len} ${100 - len}`}
          strokeDashoffset={len}
        >
          <animate
            attributeName="stroke-dashoffset"
            from={len}
            to={len - 100}
            dur={LAP}
            repeatCount="indefinite"
          />
        </path>
      ))}
      <g>
        <animateMotion dur={LAP} repeatCount="indefinite" calcMode="paced">
          <mpath href={`#${orbitId}`} />
        </animateMotion>
        <g>
          <animateTransform
            attributeName="transform"
            type="scale"
            values={DEPTH_SCALE}
            dur={LAP}
            repeatCount="indefinite"
          />
          <animate attributeName="opacity" values={DEPTH_FADE} dur={LAP} repeatCount="indefinite" />
          {star}
        </g>
      </g>
    </>
  )
}

/**
 * "Arena.vie" in script, ringed by a tilted orbit with a star riding it.
 *
 * The ring is drawn twice, clipped at its long axis: the far half under the
 * letters and the near half over them, with a mask that cuts a gap in the
 * ink where the near half crosses. That gap is what reads as depth. The
 * traveller and its tail are drawn in both halves on the same clock, so it
 * sweeps over the start of the name and slips behind its end.
 *
 * Wrap it in an element with `wordmark-link` to lift the letters on hover.
 */
export function Wordmark({ size = 'sm', className = '' }: { size?: 'sm' | 'lg'; className?: string }) {
  const id = `wm${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const still = useReducedMotion()
  const dims = SIZES[size]

  const half = (clip: 'back' | 'front') => (
    <g transform={TURN} clipPath={`url(#${id}-${clip})`}>
      <ellipse
        className={`wm-ring ${clip === 'back' ? 'wm-ring-back' : ''}`}
        cx={CX}
        cy={CY}
        rx={RX}
        ry={RY}
        pathLength={100}
      />
      <Traveller orbitId={`${id}-orbit`} r={dims.traveller} still={still} />
    </g>
  )

  const text = (cls: string, dx: number, dy: number, filter?: string) => (
    <text
      className={`wm-text ${cls}`}
      x={X0 + dx}
      y={BASE + dy}
      textLength={TEXT_LEN}
      lengthAdjust="spacingAndGlyphs"
      filter={filter}
    >
      Arena.vie
    </text>
  )

  return (
    <svg
      viewBox={`0 0 ${VB_W} ${VB_H}`}
      role="img"
      aria-label="Arena.vie"
      className={`wordmark wm-${size} ${className}`}
    >
      <defs>
        <path id={`${id}-orbit`} d={ORBIT} />
        {/* In the tilted frame, so the split follows the ring's own axis. */}
        <clipPath id={`${id}-front`} clipPathUnits="userSpaceOnUse">
          <rect x={-40} y={-200} width={VB_W + 80} height={CY + 200} />
        </clipPath>
        <clipPath id={`${id}-back`} clipPathUnits="userSpaceOnUse">
          <rect x={-40} y={CY} width={VB_W + 80} height={200} />
        </clipPath>
        <mask id={`${id}-cut`} maskUnits="userSpaceOnUse" x={-40} y={-40} width={VB_W + 80} height={VB_H + 80}>
          <rect x={-40} y={-40} width={VB_W + 80} height={VB_H + 80} fill="#fff" />
          <path className="wm-cut" d={FRONT} transform={TURN} />
        </mask>
        <filter id={`${id}-soft`} x="-5%" y="-30%" width="110%" height="160%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {half('back')}

      <g mask={`url(#${id}-cut)`}>
        {text('wm-glow', 0, 7, `url(#${id}-soft)`)}
        {text('wm-shadow', 3.5, 5)}
        {text('wm-ink', 0, 0)}
      </g>

      {half('front')}

      <g transform={TURN}>
        {/* The CSS twinkle owns the path's transform, so the offset goes on a group. */}
        <g transform={`translate(${STAR_X} ${STAR_Y})`}>
          <path
            className="wm-star wm-twinkle"
            d={sparklePath(dims.star)}
            style={{ '--wm-tw-dur': '3.2s' } as CSSProperties}
          />
        </g>
        <circle
          className="wm-dot wm-twinkle"
          cx={STAR_X + 34}
          cy={STAR_Y + 12}
          r={dims.dot}
          style={{ '--wm-tw-dur': '2.6s', '--wm-tw-delay': '-1.3s' } as CSSProperties}
        />
      </g>
    </svg>
  )
}
