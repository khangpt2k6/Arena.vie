import { useEffect, useRef } from 'react'

/** Whether a key press is meant for the page, and not for a field, a dialog, a focused button or a browser shortcut. */
function isForPage({ key, target, metaKey, ctrlKey, altKey, repeat, defaultPrevented }: KeyboardEvent): boolean {
  if (metaKey || ctrlKey || altKey || repeat || defaultPrevented) return false
  // With a dialog open the page is still there behind it. M must not merge what nobody can see.
  if (document.querySelector('dialog[open], [aria-modal="true"]')) return false
  if (!(target instanceof Element)) return true
  // The same for the sign in menu, where somebody types an address before the field has the focus.
  if (target.closest('header')?.querySelector('[aria-expanded="true"]')) return false
  return !target.closest(`input, textarea, select, [contenteditable="true"], [role="dialog"]${key === 'Enter' ? ', button, a' : ''}`)
}

/** Longer than the gap in a double click or a double press. What has only just come up has not been read yet. */
export const JUST_UP_MS = 450

/** Keys that work from anywhere on the page. `onKey` says whether it had a use for the one it got. */
export function useKeys(enabled: boolean, onKey: (key: string) => boolean): void {
  const latest = useRef(onKey)
  latest.current = onKey
  useEffect(() => {
    if (!enabled) return
    const since = performance.now()
    const listen = (event: KeyboardEvent) => {
      if (performance.now() - since < JUST_UP_MS) return
      if (isForPage(event) && latest.current(event.key.toLowerCase())) event.preventDefault()
    }
    window.addEventListener('keydown', listen)
    return () => window.removeEventListener('keydown', listen)
  }, [enabled])
}
