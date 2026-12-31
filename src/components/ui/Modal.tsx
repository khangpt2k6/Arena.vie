import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'

/**
 * A dialog over the page, open for as long as it is mounted.
 *
 * The native element, because showModal() does the parts that are easy to get
 * wrong by hand: focus goes in and comes back, Tab stays inside, Escape closes
 * and nothing behind it can be reached. The first control in it takes the
 * focus, so a close button goes last. Padding goes on what is inside: a press
 * on the dialog itself is a press on the backdrop.
 */
export function Modal({
  labelledBy,
  onClose,
  busy = false,
  className = '',
  children,
}: {
  /** The id of the heading that names it. */
  labelledBy: string
  onClose: () => void
  /** Something it started is still going on, so Escape and the backdrop leave it open. */
  busy?: boolean
  className?: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const pressedOutside = useRef(false)

  // Closed in the cleanup, while it is still on the page: a dialog that is
  // only removed does not hand the focus back.
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        if (busy) event.preventDefault()
      }}
      // StrictMode closes it and opens it again on mount. That one is not the visitor's.
      onClose={(event) => {
        if (!event.currentTarget.open) onClose()
      }}
      // The press has to start outside too. Dragging over the text in a field
      // and letting go past the edge should not lose the field.
      onPointerDown={(event) => {
        pressedOutside.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (!busy && pressedOutside.current && event.target === event.currentTarget) onClose()
      }}
      className={`animate-pop-in m-auto max-h-[calc(100dvh-32px)] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain rounded-[20px] border border-line bg-surface text-ink shadow-float backdrop:bg-night/45 backdrop:backdrop-blur-[3px] backdrop:[animation:backdrop-in_180ms_ease-out] ${className}`}
    >
      {children}
    </dialog>
  )
}
