/**
 * The duck that sits beside the run button.
 *
 * Rubber duck debugging is the reason this is a duck and not a generic mascot.
 * A character you explain your code to is already part of how people here work,
 * so the figure is doing a job the page was short of: reflecting the state of a
 * run back at you without adding another line of text to read.
 *
 * It is drawn rather than fetched, for the same reasons the robot on the
 * scoring page is. A fetched GIF bakes its own background, so it breaks the
 * moment the theme flips; it cannot be stopped by the reduced motion block at
 * the bottom of index.css; and it costs a couple of hundred kilobytes to say
 * what a kilobyte of path data says here.
 *
 * The parts are separate groups on purpose. The shadow stays on the ground
 * while the body lifts, the wing turns about its own shoulder, and the raised
 * foot moves on its own. One transform on the whole drawing would slide the
 * duck around; four small ones make it walk.
 *
 * Every keyframe lives in index.css with the rest of the motion. That is what
 * gets them switched off for free when the reader asks for reduced motion, and
 * it is why nothing here is animated inline.
 */

export type DuckState = 'idle' | 'running' | 'pass' | 'fail'

/** What the duck is doing, keyed off the state, for the screen reader. */
const LABEL: Record<DuckState, string> = {
  idle: 'Duck waiting',
  running: 'Duck walking while your code runs',
  pass: 'Duck celebrating a pass',
  fail: 'Duck looking disappointed',
}

export function DuckMascot({
  state = 'idle',
  size = 72,
  className = '',
}: {
  state?: DuckState
  size?: number
  className?: string
}) {
  return (
    <svg
      viewBox="0 0 124 134"
      width={size}
      height={(size * 134) / 124}
      className={`duck duck-${state} ${className}`}
      role="img"
      aria-label={LABEL[state]}
    >
      {/* Off the moving group, so it can stay flat on the floor and only
          tighten while the body is in the air. */}
      <ellipse className="duck-shade" cx="66" cy="126" rx="28" ry="5" fill="currentColor" opacity="0.25" />

      <g className="duck-body" fill="none" stroke="#111827" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M72 108 L73 119" stroke="#f0820a" />
        <path d="M73 119 C66 120 60 123 57 127 C66 129 80 129 89 126 C84 122 79 120 73 119 Z" fill="#ff7a00" strokeWidth="3.5" />
        <path d="M72 121 L70 127" strokeWidth="2.5" />

        <path
          d="M66 12 C85 9 98 23 98 42 C96 56 90 66 83 71 C90 79 93 90 91 99 C89 108 80 114 67 114 C54 114 43 109 38 100 C33 91 34 80 38 71 C42 62 49 55 47 45 C45 29 52 13 66 12 Z"
          fill="#ffffff"
        />

        <path className="duck-wing" d="M54 46 C38 50 30 62 35 72 C40 81 48 80 47 92" />

        <ellipse className="duck-eye" cx="72" cy="31" rx="4.6" ry="4.6" fill="#111827" stroke="none" />

        <path d="M88 41 L118 40 L107 56 L89 52 Z" fill="#ffd300" strokeWidth="3" />
        <path d="M92 48 L111 45" stroke="#7a8a00" strokeWidth="3" />

        <g className="duck-foot">
          <path d="M55 72 C40 75 24 82 17 92 C22 101 30 108 40 110 C49 102 54 88 55 72 Z" fill="#ff7a00" strokeWidth="4" />
          <path d="M26 87 C29 96 32 102 37 106" strokeWidth="2.5" />
        </g>
      </g>
    </svg>
  )
}
