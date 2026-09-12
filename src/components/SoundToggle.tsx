import { useSyncExternalStore } from 'react'
import { isEnabled, setEnabled, subscribe } from '../lib/sound'

/**
 * Mute and unmute the key and click sounds.
 *
 * Next to the theme toggle because it is the same kind of setting: a personal
 * preference about how the app feels, changed once and then forgotten.
 */
function Glyph({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 16 16" width="15" height="15" fill="none" aria-hidden="true">
      <path
        d="M3.2 6.1h2.1L8.4 3.4v9.2L5.3 9.9H3.2z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {on ? (
        <path
          d="M10.7 5.9a3 3 0 0 1 0 4.2M12.7 4a5.6 5.6 0 0 1 0 8"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M11 6.2l3.2 3.6M14.2 6.2L11 9.8"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}

export function SoundToggle() {
  const on = useSyncExternalStore(subscribe, isEnabled, () => true)
  const label = on ? 'Sound on. Click to mute.' : 'Sound off. Click to unmute.'

  return (
    <button
      type="button"
      onClick={() => setEnabled(!on)}
      className="press grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-surface-alt hover:text-ink"
      title={label}
      aria-label={label}
      aria-pressed={on}
    >
      <Glyph on={on} />
    </button>
  )
}
