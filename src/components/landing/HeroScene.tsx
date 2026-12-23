import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useResolvedTheme } from '../../hooks/useTheme'

const DIR = '/landing/hero3d'
const NAME = 'owlarena'
const POSTER = `${DIR}/${NAME}-poster.webp`

/**
 * Safari, and every iOS browser since they all run on WebKit, decodes VP9 but
 * throws its alpha channel away, so the transparent WebM would sit in a black
 * square there. canPlayType answers yes either way and there is no feature
 * test for alpha short of decoding a frame, so this is one of the few honest
 * uses of the user agent. WebKit gets an H.264 copy with the page colour baked
 * in, which costs it only whatever is drawn behind the box.
 */
function pickSource(theme: 'light' | 'dark'): string {
  const ua = navigator.userAgent
  const ios = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  const webkit = ios || (/AppleWebKit/.test(ua) && !/Chrome|Chromium|Android/.test(ua))
  const vp9 = document.createElement('video').canPlayType('video/webm; codecs="vp09.00.10.08"') !== ''
  return !webkit && vp9 ? `${DIR}/${NAME}.webm` : `${DIR}/${NAME}-${theme}.mp4`
}

/**
 * The hero's 3D piece: the owl from the logo as a glazed collectible, perched
 * on the stage of a small cobalt amphitheatre with gold trim that turns
 * slowly round it. The owl breathes, sways and blinks once a loop; a gold
 * hexagon ring, a coral pill and a sky blue bead float beside it. Rendered in
 * Blender (design/hero3d/build_scene.py) as a seamless loop, so the page
 * ships a short video and no 3D engine. It fills whatever box its parent
 * gives it. Decorative, hence aria-hidden.
 *
 * The poster is the loop's first frame, so it is up at once and the video
 * takes over without a jump. With reduced motion asked for, the poster is all
 * there is. The video plays only while it is on screen and the tab is shown.
 */
export function HeroScene({ className = '' }: { className?: string }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const reduced = useReducedMotion()
  const theme = useResolvedTheme()
  const src = useMemo(() => (reduced ? null : pickSource(theme)), [reduced, theme])
  const [playing, setPlaying] = useState(false)
  const [onScreen, setOnScreen] = useState(false)
  const [tabShown, setTabShown] = useState(() => !document.hidden)

  // A video that goes away (new source, reduced motion) takes its playing
  // state with it, so the poster is back until the next one really runs.
  const attach = useCallback((node: HTMLVideoElement | null) => {
    videoRef.current = node
    if (!node) setPlaying(false)
  }, [])

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting))
    observer.observe(root)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const sync = () => setTabShown(!document.hidden)
    document.addEventListener('visibilitychange', sync)
    return () => document.removeEventListener('visibilitychange', sync)
  }, [])

  const run = src !== null && onScreen && tabShown
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (run) {
      // Set here as well as in the markup: React writes muted as a property
      // only, and a muted video is the one browsers let start by itself.
      video.muted = true
      // Refused (data saver, a strict autoplay policy): the poster stays up.
      video.play().catch(() => {})
    } else {
      video.pause()
    }
  }, [run, src])

  const showVideo = src !== null && playing

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      // aspect-square only applies if the parent gives no height, so the
      // piece never collapses to nothing.
      className={`pointer-events-none relative aspect-square h-full w-full select-none ${className}`}
    >
      <img
        src={POSTER}
        alt=""
        width={1000}
        height={1000}
        decoding="async"
        draggable={false}
        // Hidden, not removed, once the video runs: frame one would otherwise
        // show through the video wherever the piece has since moved on.
        className={`absolute inset-0 h-full w-full object-contain ${showVideo ? 'invisible' : ''}`}
      />
      {src && (
        <video
          key={src}
          ref={attach}
          src={src}
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          onError={() => setPlaying(false)}
          // The mp4s (Safari) carry a baked ground instead of alpha. Blending
          // makes that ground drop out, so the morph plate behind still shows:
          // multiply cancels white, screen cancels near black.
          className={`absolute inset-0 h-full w-full object-contain ${showVideo ? '' : 'opacity-0'} ${
            src.endsWith('-light.mp4') ? 'mix-blend-multiply' : src.endsWith('-dark.mp4') ? 'mix-blend-screen' : ''
          }`}
        />
      )}
    </div>
  )
}
