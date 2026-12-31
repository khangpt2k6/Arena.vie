import type { ReactNode } from 'react'
import { Rook } from '../Rook'
import { useKeys } from './useKeys'

/** The two buttons a pull request ends in, with something to say between them. `flash` stands above them. */
export function Decide({ children, flash, onSend, onMerge }: { children: ReactNode; flash?: ReactNode; onSend: () => void; onMerge: () => void }) {
  return (
    <div className="q-foot">
      {flash}
      <div className="q-say">{children}</div>
      <button type="button" className="q-btn q-send" onClick={onSend}>
        Send back <kbd className="q-key">R</kbd>
      </button>
      <button type="button" className="q-btn q-merge" onClick={onMerge}>
        Merge <kbd className="q-key">M</kbd>
      </button>
    </div>
  )
}

/** The way on from an answer. Enter does the same. */
export function Next({ onClick, children = 'Next' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button type="button" data-next className="q-go" onClick={onClick}>
      {children} <kbd className="q-key">Enter</kbd>
    </button>
  )
}

/** A slab in the place of a pull request: the end of the queue, or the door to a shift. Rook stands on it in lamps. */
export function Slab({
  title,
  alarm = false,
  onEnter,
  children,
}: {
  title: string
  /** Red lamps. */
  alarm?: boolean
  /** What the Enter key does, from anywhere on the page. The same as the slab's one `Next`. */
  onEnter?: () => void
  children?: ReactNode
}) {
  useKeys(onEnter !== undefined, (key) => {
    if (key === 'enter') onEnter?.()
    return key === 'enter'
  })
  return (
    <div className="q-frame">
      <section className="q-slab" tabIndex={-1} aria-label={title}>
        <span className="q-lamps" />
        {alarm && <span className="q-alarm" />}
        <Rook size={320} className="q-lamp-rook" />
        <h2>{title}</h2>
        {children}
      </section>
    </div>
  )
}

/** How far the page has scrolled past the top of it: 0, or less. */
export const pastTop = (box: HTMLElement): number =>
  Math.min(0, box.getBoundingClientRect().top - parseFloat(getComputedStyle(box).scrollMarginTop))

/**
 * For the ref of whatever comes up in the place of something else. It takes
 * the focus the old one had, so a screen reader reads out what is there now.
 * On a phone the page may be far down the old one, so its top comes into view.
 */
export function arrive(box: HTMLElement | null): void {
  if (!box) return
  box.querySelector<HTMLElement>('.q-pr, .q-slab')?.focus({ preventScroll: true })
  if (pastTop(box)) box.scrollIntoView({ behavior: 'instant' })
}
