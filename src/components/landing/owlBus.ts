/**
 * Opens the landing page's welcome chat from anywhere on the page, with an
 * optional first message. A window event rather than context, so a section
 * can open it without the chat's code being loaded yet.
 */
const EVENT = 'arena:owl-open'

export interface OwlOpen {
  prompt?: string
}

export function openOwl(prompt?: string): void {
  window.dispatchEvent(new CustomEvent<OwlOpen>(EVENT, { detail: { prompt } }))
}

export function onOwlOpen(handler: (detail: OwlOpen) => void): () => void {
  const listener = (event: Event) => handler((event as CustomEvent<OwlOpen>).detail ?? {})
  window.addEventListener(EVENT, listener)
  return () => window.removeEventListener(EVENT, listener)
}
