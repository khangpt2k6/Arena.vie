import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

interface Props {
  direction: 'horizontal' | 'vertical'
  initial: number
  min?: number
  max?: number
  first: ReactNode
  second: ReactNode
}

/**
 * Two panes with a draggable divider. The split is a percentage so the layout
 * survives window resizes without extra bookkeeping.
 */
export function SplitPane({ direction, initial, min = 20, max = 80, first, second }: Props) {
  const [percent, setPercent] = useState(initial)
  const [dragging, setDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const isRow = direction === 'horizontal'

  const onMove = useCallback(
    (event: PointerEvent) => {
      const container = containerRef.current
      if (!container) return
      const box = container.getBoundingClientRect()
      const raw = isRow
        ? ((event.clientX - box.left) / box.width) * 100
        : ((event.clientY - box.top) / box.height) * 100
      setPercent(Math.min(max, Math.max(min, raw)))
    },
    [isRow, max, min],
  )

  useEffect(() => {
    if (!dragging) return
    const stop = () => setDragging(false)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', stop)
    // Stops the browser from selecting text while the divider is being dragged.
    document.body.style.userSelect = 'none'
    document.body.style.cursor = isRow ? 'col-resize' : 'row-resize'
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', stop)
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }
  }, [dragging, isRow, onMove])

  return (
    <div
      ref={containerRef}
      className={`flex h-full min-h-0 w-full min-w-0 ${isRow ? 'flex-row' : 'flex-col'}`}
    >
      <div
        className="min-h-0 min-w-0 overflow-hidden"
        style={{ [isRow ? 'width' : 'height']: `${percent}%` }}
      >
        {first}
      </div>
      <div
        role="separator"
        aria-orientation={isRow ? 'vertical' : 'horizontal'}
        onPointerDown={() => setDragging(true)}
        className={`shrink-0 bg-line transition-colors hover:bg-brand-ring ${
          isRow ? 'w-1 cursor-col-resize' : 'h-1 cursor-row-resize'
        } ${dragging ? 'bg-brand' : ''}`}
      />
      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">{second}</div>
    </div>
  )
}
