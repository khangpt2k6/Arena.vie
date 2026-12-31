import { useEffect, useRef } from 'react'
import { useReducedMotion } from '../../hooks/useReducedMotion'
import { createMatrix } from '../landing/led/matrix'
import type { Matrix } from '../landing/led/matrix'
import type { Scene } from '../landing/led/scenes'

/** A screen of lamps that plays a scene. It fills its box, which draws the unlit lamps (--slab-lamps). */
export function Lamps({ scene, open = true, live }: { scene: Scene; open?: boolean; live: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const matrixRef = useRef<Matrix | null>(null)
  const still = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const matrix = canvas && createMatrix(canvas, scene, still)
    if (!canvas || !matrix) return
    matrixRef.current = matrix
    const sized = new ResizeObserver(() => matrix.resize())
    sized.observe(canvas)
    return () => {
      sized.disconnect()
      matrix.destroy()
      matrixRef.current = null
    }
  }, [scene, still])
  // Stopped before it is closed: closing only redraws a screen at rest.
  useEffect(() => {
    matrixRef.current?.setRunning(open && live)
    matrixRef.current?.setOpen(open)
  }, [open, live, still])

  return <canvas ref={canvasRef} className="block h-full w-full" />
}
