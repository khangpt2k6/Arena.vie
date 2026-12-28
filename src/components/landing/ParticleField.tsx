import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { useResolvedTheme } from '../../hooks/useTheme'
import { createField } from './field/engine'
import type { Field, Palette } from './field/engine'

/** One blue family and the owl's own amber, on white, on the dark page and on the navy band. */
const PALETTES: Record<'light' | 'dark' | 'band', Palette> = {
  light: { low: '#0a1a66', mid: '#2350ff', high: '#a8bcff', amber: '#f59e0b', floor: '#2350ff', highSize: 0.56 },
  dark: { low: '#2743b8', mid: '#5b82ff', high: '#eef3ff', amber: '#ffb938', floor: '#5b82ff', highSize: 0.95 },
  band: { low: '#2743b8', mid: '#5b82ff', high: '#eef3ff', amber: '#ffb938', floor: '#7f9fff', highSize: 0.95 },
}

/**
 * The page's one moving picture: the owl from the logo made of dots of light,
 * turning a little toward the pointer, parting around it, and every so often
 * flowing into the hexagon and braces and back. A floor of dots ripples out
 * from the arena under it. `owl={false}` is the floor alone.
 *
 * The canvas fills its parent and sits behind the parent's content; `anchor`
 * is an empty box in the layout that says where the owl stands, so CSS places
 * it at every width. It draws only while on screen in a visible tab, draws a
 * single still frame when less motion is asked for, and falls back to the
 * plain logo where there is no WebGL.
 */
export function ParticleField({
  anchor,
  owl = true,
  tone,
  clearLeft = false,
}: {
  anchor: RefObject<HTMLDivElement | null>
  owl?: boolean
  /** Set for a band whose ground does not follow the theme. */
  tone?: 'band'
  clearLeft?: boolean
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fieldRef = useRef<Field | null>(null)
  const still = useReducedMotion()
  const theme = useResolvedTheme()
  const palette = PALETTES[tone ?? theme]
  const paletteRef = useRef(palette)
  const [flat, setFlat] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const box = anchor.current
    if (!canvas || !box) return
    const field = createField({ canvas, anchor: box, owl, clearLeft, palette: paletteRef.current, still })
    if (!field) {
      setFlat(true)
      return
    }
    fieldRef.current = field

    let onScreen = false
    const sync = () => field.setRunning(onScreen && !document.hidden)
    const seen = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting
      sync()
    })
    seen.observe(canvas)
    const sized = new ResizeObserver(() => field.resize())
    sized.observe(canvas)
    sized.observe(box)
    document.addEventListener('visibilitychange', sync)
    return () => {
      seen.disconnect()
      sized.disconnect()
      document.removeEventListener('visibilitychange', sync)
      field.destroy()
      fieldRef.current = null
    }
  }, [anchor, owl, clearLeft, still])

  useEffect(() => {
    paletteRef.current = palette
    fieldRef.current?.setPalette(palette)
  }, [palette])

  if (flat) return owl ? <img src="/brand/owl-512.png" alt="" aria-hidden="true" className="l-field-flat" /> : null
  return <canvas ref={canvasRef} aria-hidden="true" className="l-field" />
}
