import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'

/** Belt speed in px a second, and the space between two chips. */
const SPEED = 46
const GAP = 14
/* How much belt the turn takes up. Past about 2.2 gaps the chip going down
   would still be in the way when the next one reaches the corner. */
const TURN = GAP * 2.1
/** Straight pieces the turn is drawn with. */
const TURN_STEPS = 14

const ease = (t: number) => 1 - (1 - t) ** 3

/**
 * A conveyor belt folded into two rows. Items ride in from the left along the
 * top row, drop round the corner on the right, and ride back out along the
 * bottom one. It is one closed loop, so each item is in the page once.
 *
 * Every item runs the same looping animation from a different point in it, so
 * the browser moves them off the main thread. Script only steps in to ease the
 * belt to a stop under the mouse or the keyboard, and to bring a focused item
 * into view.
 *
 * Children are `li`s. Not for reduced motion: show a plain list instead.
 */
export function CompanyBelt({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null)

  useLayoutEffect(() => {
    const belt = ref.current
    if (!belt) return
    const items = Array.from(belt.children) as HTMLElement[]
    if (!items.length) return

    let runs: Animation[] = []
    // Where each item sits behind the first one, and the belt's length, in px.
    let slots: number[] = []
    let length = 1
    let rate = 1
    let frame = 0
    let hovered = false
    let focused = false
    let seen = false

    // How far the belt has run, in px. The first item is at the corner at 0.
    // Kept above 0, because play() rewinds an animation that is before its start.
    const travelled = () => (runs.length ? (Number(runs[0].currentTime) / 1000) * SPEED : 0)
    const moveTo = (px: number) => {
      const time = ((((px % length) + length) % length) / SPEED) * 1000
      runs.forEach((run) => {
        run.currentTime = time
      })
    }

    const build = () => {
      // Hidden, so there is nothing to lay out. The observer below builds it once it has a width.
      if (!belt.clientWidth) return
      const at = travelled() / length
      const first = !runs.length
      runs.forEach((run) => run.cancel())

      const widths = items.map((item) => item.offsetWidth)
      const widest = Math.max(...widths)
      const inset = parseFloat(getComputedStyle(belt).paddingRight) || 0
      const corner = belt.clientWidth - inset - widest / 2 - TURN / Math.PI
      const pitch = items[0].offsetHeight + GAP
      // From off the left edge to the corner, and the same back again.
      const lead = corner + widest / 2 + GAP
      // On a very wide screen the items spread out rather than leave a hole.
      const packed = widths.reduce((sum, width) => sum + width + GAP, 0)
      length = Math.max(packed, lead * 2 + TURN)
      const gap = GAP + (length - packed) / items.length
      let edge = -widths[0] / 2
      slots = widths.map((width) => {
        const middle = edge + width / 2
        edge += width + gap
        return middle
      })

      // The path by the item's middle, as [distance past the corner, x, y].
      const path: [number, number, number][] = [[-lead, corner - lead, 0]]
      for (let i = 0; i <= TURN_STEPS; i++) {
        const angle = (i / TURN_STEPS) * Math.PI
        path.push([
          (i / TURN_STEPS) * TURN,
          corner + (TURN / Math.PI) * Math.sin(angle),
          (pitch / 2) * (1 - Math.cos(angle)),
        ])
      }
      path.push([TURN + lead, corner - lead, pitch], [length - lead, corner - lead, pitch])

      const duration = (length / SPEED) * 1000
      runs = items.map((item, i) => {
        const run = item.animate(
          path.map(([past, x, y]) => ({
            offset: Math.min(1, (past + lead) / length),
            transform: `translate3d(${x - widths[i] / 2}px, ${y}px, 0)`,
          })),
          // A whole loop back, so every item is already on the belt at 0.
          { duration, iterations: Infinity, delay: ((slots[i] - lead) / SPEED) * 1000 - duration },
        )
        run.playbackRate = rate
        if (!seen) run.pause()
        return run
      })
      // Just short of the corner, so the turn is the first thing it does.
      moveTo(first ? -GAP * 4 : at * length)
    }

    /** Eases to the speed the belt should have now, and to `px` if given. */
    const settle = (px?: number) => {
      cancelAnimationFrame(frame)
      const fromRate = rate
      const toRate = hovered || focused ? 0 : 1
      const fromPx = travelled()
      const started = performance.now()
      const step = (now: number) => {
        const t = Math.max(0, Math.min(1, (now - started) / 420))
        rate = fromRate + (toRate - fromRate) * ease(t)
        runs.forEach((run) => {
          run.playbackRate = rate
        })
        if (px !== undefined) moveTo(fromPx + (px - fromPx) * ease(t))
        if (t < 1) frame = requestAnimationFrame(step)
      }
      frame = requestAnimationFrame(step)
    }

    const onEnter = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return
      hovered = true
      settle()
    }
    const onLeave = () => {
      if (!hovered) return
      hovered = false
      settle()
    }
    const onFocus = (event: FocusEvent) => {
      const target = event.target as HTMLElement
      const i = items.findIndex((item) => item.contains(target))
      if (i < 0 || !target.matches(':focus-visible')) return
      focused = true
      // To the end of the top row, clear of the fade, whichever way is shorter.
      const away = slots[i] - TURN - travelled()
      settle(travelled() + away - Math.round(away / length) * length)
    }
    const onBlur = () => {
      if (!focused) return
      focused = false
      settle()
    }

    build()

    let width = belt.clientWidth
    const resized = new ResizeObserver(() => {
      if (belt.clientWidth === width) return
      width = belt.clientWidth
      build()
    })
    resized.observe(belt)
    const watcher = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      runs.forEach((run) => (seen ? run.play() : run.pause()))
    })
    watcher.observe(belt)
    belt.addEventListener('pointerenter', onEnter)
    belt.addEventListener('pointerleave', onLeave)
    belt.addEventListener('focusin', onFocus)
    belt.addEventListener('focusout', onBlur)

    return () => {
      cancelAnimationFrame(frame)
      runs.forEach((run) => run.cancel())
      resized.disconnect()
      watcher.disconnect()
      belt.removeEventListener('pointerenter', onEnter)
      belt.removeEventListener('pointerleave', onLeave)
      belt.removeEventListener('focusin', onFocus)
      belt.removeEventListener('focusout', onBlur)
    }
  }, [children])

  return (
    <ul id={id} ref={ref} aria-label={label} className="l-belt">
      {children}
    </ul>
  )
}
