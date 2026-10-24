import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useInView } from './motion'

/**
 * A short screen recording that plays itself only while it is on screen.
 *
 * Muted, looped and inline so mobile browsers allow it to autoplay. Nothing
 * downloads until it first plays (preload none), and it pauses again as soon
 * as it scrolls away or stops being the round in front. With reduced motion
 * asked for it never starts: the poster, which is the clip's last frame and
 * so its payoff, is all that shows.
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
  /** Base name in public/landing: name.webm, name.mp4 and the name.webp poster. */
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
  }, [play])

  return (
    <video
      ref={ref}
      muted
      loop
      playsInline
      preload="none"
      poster={`/landing/${name}.webp`}
      width={1280}
      height={800}
      aria-label={label}
      data-state={state}
      className={className}
    >
      <source src={`/landing/${name}.webm`} type="video/webm" />
      <source src={`/landing/${name}.mp4`} type="video/mp4" />
    </video>
  )
}

/** The pause and play switch drawn on a frame that holds clips. */
export function PlayToggle({ paused, onToggle }: { paused: boolean; onToggle: () => void }) {
  const reduced = useReducedMotion()
  // With reduced motion nothing plays, so there is nothing to pause.
  if (reduced) return null
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={paused}
      aria-label={paused ? 'Play the recordings' : 'Pause the recordings'}
      title={paused ? 'Play' : 'Pause'}
      className="l-play"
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
