import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

interface Props {
  direction: 'horizontal' | 'vertical'
  initial: number
  min?: number
  max?: number
  first: ReactNode
  second: ReactNode
  /**
   * Remember where this person dragged the divider, under this key.
   *
   * A layout that resets on every visit is not a layout the user owns. With a
   * key the split is theirs: someone who wants the statement tall and the
   * editor short keeps it that way, and the default only applies the first
   * time.
   */
  storageKey?: string
  /** Shown on the divider's tooltip, so the reset gesture is discoverable. */
  label?: string
  /**
   * Fold one pane away without taking it out of the tree.
   *
   * Rendering the whole SplitPane conditionally is the obvious way to collapse
   * a panel, and it remounts the other pane. In a room that other pane is
   * Monaco bound to a Yjs document: the text survives, because the document is
   * the source of truth, but the caret, the selection and the undo stack do
   * not. Hiding a pane instead keeps every child mounted.
   */
  collapse?: 'none' | 'first' | 'second'
  /**
   * With `collapse`, leave this many pixels of the folded pane on screen
   * instead of hiding it.
   *
   * For a pane whose header is also the way back in, like the console's tab
   * bar: folded down to the header it still says what it holds, and a click
   * on a tab opens it again. The divider stays hidden, so a folded pane is
   * not dragged open by accident.
   */
  collapsedSize?: number
  /**
   * Draw the divider as a gap instead of a line.
   *
   * Off by default, which is the thin rule the practice page uses. On, the
   * divider paints nothing of its own, so whatever sits behind the two panes
   * shows through it, and the gap itself is the grab area. The room turns this
   * on: its panels are tiles on a darker ground, and the ground between two
   * tiles is where you drag. The look lives in index.css under `.split-gutter`.
   */
  gutter?: boolean
  /**
   * Keep a visible two-way handle on the divider, not just a grip on hover.
   *
   * For a split the person is expected to move often, like the design page's
   * statement and board, where a hidden grip reads as a fixed layout.
   */
  handle?: boolean
  /**
   * Something in the second pane needs room: the first gets no more than this
   * many percent from now on, and its old share back once this is gone. In
   * between the divider is the person's, as always.
   */
  makeRoom?: number
}

const PREFIX = 'oop-arena.split.v1:'

/** How far a keyboard press moves the divider, in percentage points. */
const STEP = 3

function readStored(key: string | undefined, fallback: number): number {
  if (!key) return fallback
  try {
    const raw = localStorage.getItem(PREFIX + key)
    if (raw === null) return fallback
    const value = Number(raw)
    return Number.isFinite(value) ? value : fallback
  } catch {
    // Blocked storage just means the default applies every time.
    return fallback
  }
}

/**
 * Two panes with a draggable divider.
 *
 * The split is a percentage, so the layout survives a window resize without
 * extra bookkeeping. The divider is a real separator: it can be dragged, moved
 * with the arrow keys once focused, and double clicked to go back to the
 * default this pane was given.
 */
export function SplitPane({
  direction,
  initial,
  min = 20,
  max = 80,
  first,
  second,
  storageKey,
  label,
  collapse = 'none',
  collapsedSize,
  gutter = false,
  handle = false,
  makeRoom,
}: Props) {
  const [percent, setPercent] = useState(() => readStored(storageKey, initial))
  const [dragging, setDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const isRow = direction === 'horizontal'
  const size = isRow ? 'width' : 'height'
  // The folded pane, held at its sliver. Inline, so it beats the second pane's flex-1.
  const folded = collapsedSize ? { [size]: `${collapsedSize}px`, flex: 'none' } : undefined

  const clamp = useCallback(
    (value: number) => Math.min(max, Math.max(min, value)),
    [max, min],
  )

  useEffect(() => {
    if (makeRoom === undefined) return
    let before = makeRoom
    setPercent((value) => {
      before = value
      return Math.min(value, makeRoom)
    })
    return () => setPercent((value) => (value === makeRoom ? before : value))
  }, [makeRoom])

  // Written on change rather than on drag end, so a browser closed mid drag
  // still keeps the position.
  useEffect(() => {
    if (!storageKey) return
    try {
      localStorage.setItem(PREFIX + storageKey, String(Math.round(percent * 10) / 10))
    } catch {
      // Nothing to do: the layout simply will not persist.
    }
  }, [percent, storageKey])

  const onMove = useCallback(
    (event: PointerEvent) => {
      const container = containerRef.current
      if (!container) return
      const box = container.getBoundingClientRect()
      const raw = isRow
        ? ((event.clientX - box.left) / box.width) * 100
        : ((event.clientY - box.top) / box.height) * 100
      setPercent(clamp(raw))
    },
    [clamp, isRow],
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

  const onKeyDown = (event: React.KeyboardEvent) => {
    const back = isRow ? 'ArrowLeft' : 'ArrowUp'
    const forward = isRow ? 'ArrowRight' : 'ArrowDown'
    if (event.key === back) {
      setPercent((value) => clamp(value - STEP))
    } else if (event.key === forward) {
      setPercent((value) => clamp(value + STEP))
    } else if (event.key === 'Home') {
      setPercent(min)
    } else if (event.key === 'End') {
      setPercent(max)
    } else if (event.key === 'Enter' || event.key === ' ') {
      setPercent(initial)
    } else {
      return
    }
    event.preventDefault()
  }

  return (
    <div
      ref={containerRef}
      className={`flex h-full min-h-0 w-full min-w-0 ${isRow ? 'flex-row' : 'flex-col'}`}
    >
      <div
        hidden={collapse === 'first' && !folded}
        className="min-h-0 min-w-0 overflow-hidden"
        style={
          collapse === 'none'
            ? { [size]: `${percent}%` }
            : collapse === 'second'
              ? { flex: '1 1 0%' }
              : folded
        }
      >
        {first}
      </div>

      {/* A wider hit area than the visible line, because a 4px target is a
          fight. The line itself stays thin so the layout reads clean. */}
      <div
        hidden={collapse !== 'none'}
        role="separator"
        aria-orientation={isRow ? 'vertical' : 'horizontal'}
        aria-valuenow={Math.round(percent)}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-label={label ?? (isRow ? 'Resize columns' : 'Resize rows')}
        tabIndex={0}
        title={`${label ?? 'Drag to resize'} · double click to reset`}
        onPointerDown={() => setDragging(true)}
        onDoubleClick={() => setPercent(initial)}
        onKeyDown={onKeyDown}
        data-dragging={gutter ? dragging : undefined}
        data-axis={gutter ? (isRow ? 'x' : 'y') : undefined}
        className={
          gutter
            ? `split-gutter group relative shrink-0 outline-none ${
                isRow ? 'w-1.5 cursor-col-resize' : 'h-1.5 cursor-row-resize'
              }`
            : `group relative shrink-0 outline-none ${
                isRow ? 'w-1 cursor-col-resize' : 'h-1 cursor-row-resize'
              } ${dragging ? 'bg-brand' : 'bg-line hover:bg-brand-ring focus-visible:bg-brand'}`
        }
        style={gutter ? undefined : { transition: 'background-color 120ms ease' }}
      >
        {/* A gap is already a usable target, so it only borrows two pixels of
            each pane. Any more and it would sit on top of an editor's
            scrollbar. */}
        <span
          aria-hidden
          className={`absolute ${
            gutter
              ? isRow
                ? '-left-0.5 -right-0.5 top-0 bottom-0'
                : '-top-0.5 -bottom-0.5 left-0 right-0'
              : isRow
                ? '-left-1.5 -right-1.5 top-0 bottom-0'
                : '-top-1.5 -bottom-1.5 left-0 right-0'
          }`}
        />
        {/* The grip only appears on hover or while dragging, so the divider is
            discoverable without being furniture. */}
        {handle ? (
          <span
            aria-hidden
            className={`pointer-events-none absolute left-1/2 top-1/2 z-10 grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border bg-surface text-muted shadow-sm transition-colors group-hover:border-brand-ring group-hover:text-ink ${
              isRow ? 'h-9 w-[18px]' : 'h-[18px] w-9'
            } ${dragging ? 'border-brand text-brand' : 'border-line'}`}
          >
            <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 ${isRow ? '' : 'rotate-90'}`} fill="none">
              <path d="M5.5 4.5 2 8l3.5 3.5M10.5 4.5 14 8l-3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        ) : gutter ? (
          <span aria-hidden className="split-gutter-grip" />
        ) : (
          <span
            aria-hidden
            className={`pointer-events-none absolute rounded-full bg-current opacity-0 transition-opacity duration-150 group-hover:opacity-40 ${
              dragging ? 'opacity-60' : ''
            } ${
              isRow
                ? 'left-1/2 top-1/2 h-6 w-0.5 -translate-x-1/2 -translate-y-1/2'
                : 'left-1/2 top-1/2 h-0.5 w-6 -translate-x-1/2 -translate-y-1/2'
            }`}
            style={{ color: '#1f2328' }}
          />
        )}
      </div>

      <div
        hidden={collapse === 'second' && !folded}
        className="min-h-0 min-w-0 flex-1 overflow-hidden"
        style={collapse === 'second' ? folded : undefined}
      >
        {second}
      </div>
    </div>
  )
}
