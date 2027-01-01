import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useResolvedTheme } from '../../hooks/useTheme'
import { useInView, useNear } from './motion'

/** The clip filmed in the theme the page is in, so a dark page never holds a white screen. */
export function useClip(name: string): { src: string; poster: string } {
  const file = useResolvedTheme() === 'dark' ? `${name}-dark` : name
  return { src: `/landing/${file}.mp4`, poster: `/landing/${file}.webp` }
}

/**
 * A short screen recording that plays itself only while it is on screen.
 *
 * Muted, looped and inline so mobile browsers allow it to autoplay. The poster
 * loads when the frame is about to scroll in and the clip when it first plays,
 * and it pauses again as soon as it scrolls away or stops being the round in
 * front. With reduced motion asked for it never starts: the poster, which is
 * the clip's last picture and so its payoff, is all that shows.
 *
 * `paused` is the visitor's own choice from the play toggle on the frame,
 * which is how an autoplaying clip stays stoppable.
 */
export function LoopVideo({
  name,
  label,
  active = true,
  paused = false,
  state,
  className = '',
}: {
  /** The clip's name in rounds.ts. */
  name: string
  label: string
  active?: boolean
  paused?: boolean
  /** Its place in a stack of clips, for the crossfade in landing.css. */
  state?: string
  className?: string
}) {
  const ref = useRef<HTMLVideoElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref, 0.3)
  const near = useNear(ref)
  const { src, poster } = useClip(name)
  const play = active && inView && !reduced && !paused

  useEffect(() => {
    const video = ref.current
    if (!video) return
    if (play) {
      // A rejected play (data saver, a browser that refuses) leaves the poster up.
      video.play().catch(() => {})
    } else {
      video.pause()
    }
    // A new source, when the theme flips, starts out paused.
  }, [play, src])

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      src={near ? src : undefined}
      poster={near ? poster : undefined}
      width={1280}
      height={800}
      aria-label={label}
      aria-hidden={active ? undefined : true}
      data-state={state}
      className={className}
    />
  )
}

/** The pause and play switch drawn on whatever moves by itself. */
export function PlayToggle({
  paused,
  onToggle,
  what = 'the recordings',
  className = 'l-play',
}: {
  paused: boolean
  onToggle: () => void
  what?: string
  className?: string
}) {
  const reduced = useReducedMotion()
  // With reduced motion nothing plays, so there is nothing to pause.
  if (reduced) return null
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={paused}
      aria-label={`${paused ? 'Play' : 'Pause'} ${what}`}
      title={paused ? 'Play' : 'Pause'}
      className={className}
    >
      {paused ? (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M5 3.5v9l7.5-4.5z" fill="currentColor" />
        </svg>
      ) : (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" aria-hidden="true">
          <path d="M4.5 3.5h2.4v9H4.5zM9.1 3.5h2.4v9H9.1z" fill="currentColor" />
        </svg>
      )}
    </button>
  )
}
