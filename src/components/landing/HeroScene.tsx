import { useEffect, useRef, useState } from 'react'
import { ArenaStill } from './heroScene/ArenaStill'
import './heroScene/heroScene.css'

/**
 * The hero's 3D piece: an abstract arena, tiers stepping down to a floor with
 * one orb floating over it. It fills whatever box its parent gives it, so the
 * hero owns the size and this owns the picture. Decorative, hence aria-hidden.
 *
 * The drawing in ArenaStill is what you see first. three.js arrives through a
 * dynamic import and fades in over it. If WebGL is missing or the import
 * fails, the drawing simply stays.
 */
export function HeroScene({ className = '' }: { className?: string }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    let cancelled = false
    let handle: { dispose(): void } | null = null

    import('./heroScene/scene')
      .then(({ mountHeroScene }) => {
        if (cancelled) return
        handle = mountHeroScene(stage, {
          onReady: () => {
            if (!cancelled) setLive(true)
          },
          onLost: () => {
            if (!cancelled) setLive(false)
          },
        })
      })
      .catch(() => {
        // Offline chunk, blocked script, broken driver: the still stays up.
      })

    return () => {
      cancelled = true
      handle?.dispose()
      handle = null
      setLive(false)
    }
  }, [])

  return (
    <div aria-hidden="true" className={`l-scene hero-scene ${live ? 'is-live' : ''} ${className}`}>
      <ArenaStill className="hero-scene__still" />
      {/* React never renders into this node. The scene owns its one child, the canvas. */}
      <div ref={stageRef} className="hero-scene__stage" />
    </div>
  )
}
