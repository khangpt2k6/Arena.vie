import { useState } from 'react'
import { useThemeChoice } from '../hooks/useTheme'
import { nextChoice, setChoice, THEME_LABEL } from '../lib/theme'
import type { ThemeChoice } from '../lib/theme'

/**
 * One button that cycles system, light, dark.
 *
 * A cycle rather than a menu because there are only three states and the
 * navbar is already busy. System is in the cycle rather than hidden behind a
 * reset, because it is the default and someone who overrode it by accident
 * needs a way back.
 */
function Glyph({ choice, className }: { choice: ThemeChoice; className?: string }) {
  if (choice === 'light') {
    return (
      <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true" className={className}>
        <circle cx="8" cy="8" r="3.1" stroke="currentColor" strokeWidth="1.4" />
        <path
          d="M8 1.4v1.7M8 12.9v1.7M1.4 8h1.7M12.9 8h1.7M3.3 3.3l1.2 1.2M11.5 11.5l1.2 1.2M12.7 3.3l-1.2 1.2M4.5 11.5l-1.2 1.2"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    )
  }

  if (choice === 'dark') {
    return (
      <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true" className={className}>
        <path
          d="M13.2 10.1A5.6 5.6 0 0 1 5.9 2.8a5.6 5.6 0 1 0 7.3 7.3Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    )
  }

  // System: a display, because the choice is being handed to the machine.
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true" className={className}>
      <rect
        x="1.8"
        y="2.6"
        width="12.4"
        height="8.6"
        rx="1.4"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path d="M5.6 13.8h4.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  )
}

export function ThemeToggle() {
  const choice = useThemeChoice()
  const next = nextChoice(choice)
  // Only a click turns the new glyph in, not the first paint.
  const [clicked, setClicked] = useState(false)

  return (
    <button
      type="button"
      onClick={() => {
        setClicked(true)
        setChoice(next)
      }}
      className="btn-icon press"
      // The label says what it is now and what clicking does, because the
      // glyph alone cannot distinguish "it is dark" from "make it dark".
      title={`Theme: ${THEME_LABEL[choice]}. Click for ${THEME_LABEL[next].toLowerCase()}.`}
      aria-label={`Theme: ${THEME_LABEL[choice]}. Click for ${THEME_LABEL[next].toLowerCase()}.`}
    >
      <Glyph key={choice} choice={choice} className={clicked ? 'animate-spin-in' : undefined} />
    </button>
  )
}
