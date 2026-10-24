/**
 * The owl. Arena.vie's official mascot, and the only character on the site.
 *
 * Each mood is one sticker cut from the owl sheet (public/owls, 256px webp
 * with the white die-cut edge kept). The edge is what lets the same file sit
 * on the light paper and the dark surface without a second copy: the sticker
 * carries its own border, so it never needs the page to frame it.
 *
 * Pick the mood for what the screen is saying, not for decoration. A search
 * with nothing in it gets the magnifier, a failed run gets the tear, a cleared
 * level gets the confetti. MOOD_LABEL doubles as the alt text when the owl is
 * the only thing saying it.
 *
 * Motion is a class, never inline, so the reduced motion block in index.css
 * stops it with everything else. Loops are slow on purpose: the owl sits next
 * to copy the reader needs and should never pull the eye off it.
 */

export type OwlMood =
  | 'neutral'
  | 'wink'
  | 'surprised'
  | 'fire'
  | 'cool'
  | 'laugh'
  | 'laptop'
  | 'reading'
  | 'thinking'
  | 'idea'
  | 'love'
  | 'thumbsup'
  | 'sleep'
  | 'coffee'
  | 'sweat'
  | 'celebrate'
  | 'flex'
  | 'sad'
  | 'graduate'
  | 'music'
  | 'search'
  | 'warrior'
  | 'checklist'
  | 'cheer'

export const MOOD_LABEL: Record<OwlMood, string> = {
  neutral: 'The owl, watching',
  wink: 'The owl, winking',
  surprised: 'The owl, surprised',
  fire: 'The owl, on fire',
  cool: 'The owl in sunglasses',
  laugh: 'The owl, laughing',
  laptop: 'The owl at a laptop',
  reading: 'The owl reading a book',
  thinking: 'The owl, thinking',
  idea: 'The owl with an idea',
  love: 'The owl hugging a heart',
  thumbsup: 'The owl giving a thumbs up',
  sleep: 'The owl, asleep',
  coffee: 'The owl with a coffee',
  sweat: 'The owl sweating at a laptop',
  celebrate: 'The owl celebrating',
  flex: 'The owl, flexing',
  sad: 'The owl, crying',
  graduate: 'The owl in a graduation cap',
  music: 'The owl coding with headphones',
  search: 'The owl with a magnifying glass',
  warrior: 'The owl with a sword and shield',
  checklist: 'The owl with a checklist',
  cheer: 'The owl cheering',
}

/**
 * idle: a slow float. bob: a quicker nod for something in progress.
 * hop: lands once, for a verdict. slump: sags once and holds. wiggle: a
 * tilt on hover, for owls inside links and buttons. pop: scales in once.
 */
export type OwlMotion = 'none' | 'idle' | 'bob' | 'hop' | 'slump' | 'wiggle' | 'pop'

export function Owl({
  mood = 'neutral',
  size = 72,
  motion = 'idle',
  alt = '',
  className = '',
  eager = false,
}: {
  mood?: OwlMood
  /** Width and height in px. Every sticker is square. */
  size?: number
  motion?: OwlMotion
  /** Empty when the copy beside it already says it, which is most places. */
  alt?: string
  className?: string
  /** Skip lazy loading, for an owl above the fold. */
  eager?: boolean
}) {
  return (
    <img
      src={`/owls/${mood}.webp`}
      alt={alt}
      width={size}
      height={size}
      draggable={false}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      aria-hidden={alt === '' ? true : undefined}
      className={`owl ${motion === 'none' ? '' : `owl-${motion}`} ${className}`}
      style={{ width: size, height: size }}
    />
  )
}

/** The owl grows up with the count: asleep at zero, a cap on at the end. */
export function progressOwl(solved: number, count: number): OwlMood {
  if (solved === 0) return 'sleep'
  if (solved >= count) return 'graduate'
  const share = solved / count
  if (share < 0.25) return 'coffee'
  if (share < 0.6) return 'flex'
  return 'fire'
}

/** A run's state, for the owl that sits by the run button. */
export type RunState = 'idle' | 'running' | 'pass' | 'fail'

const RUN: Record<RunState, { mood: OwlMood; motion: OwlMotion; label: string }> = {
  idle: { mood: 'laptop', motion: 'idle', label: 'Owl waiting at a laptop' },
  running: { mood: 'sweat', motion: 'bob', label: 'Owl typing while your code runs' },
  pass: { mood: 'celebrate', motion: 'hop', label: 'Owl celebrating a pass' },
  fail: { mood: 'sad', motion: 'slump', label: 'Owl looking disappointed' },
}

/** The run mascot: one owl per state of the judge. Key it on the run so a verdict replays. */
export function RunOwl({ state = 'idle', size = 72, className = '' }: { state?: RunState; size?: number; className?: string }) {
  const { mood, motion, label } = RUN[state]
  return <Owl mood={mood} motion={motion} size={size} alt={label} className={className} eager />
}
