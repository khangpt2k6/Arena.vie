import { useRef, useState } from 'react'
import { CODE_LENGTH, codeDraft } from '../../lib/room/invite'

/**
 * The room code as six cells, over one real input.
 *
 * Six separate inputs are the usual way to draw this, and they break the two
 * things a candidate actually does with a code: paste it, and paste the whole
 * invite link. One input takes a paste of either in a single change event, and
 * it is the one element a screen reader, a password manager and the phone
 * keyboard have to know about. The cells are only a picture of its value.
 *
 * The input sits on top of the cells at full size and zero opacity, so a tap
 * anywhere on the row focuses it and the long press paste menu opens where the
 * finger is. Its font is 16px because iOS zooms the page into anything smaller.
 */
export function CodeInput({
  id,
  value,
  onChange,
  invalid = false,
  autoFocus = false,
  describedBy,
}: {
  id: string
  value: string
  onChange: (code: string) => void
  invalid?: boolean
  autoFocus?: boolean
  describedBy?: string
}) {
  const [focused, setFocused] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  // The caret always lives at the end. A caret in the middle is invisible
  // here, so typing there would change a cell the reader is not looking at.
  const pinCaret = () => {
    const element = input.current
    if (!element || element.selectionStart !== element.selectionEnd) return
    const end = element.value.length
    if (element.selectionStart !== end) element.setSelectionRange(end, end)
  }

  const active = Math.min(value.length, CODE_LENGTH - 1)

  return (
    <div className="relative">
      <input
        ref={input}
        id={id}
        value={value}
        onChange={(event) => onChange(codeDraft(event.target.value))}
        onFocus={() => {
          setFocused(true)
          requestAnimationFrame(pinCaret)
        }}
        onBlur={() => setFocused(false)}
        onSelect={pinCaret}
        autoFocus={autoFocus}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="characters"
        spellCheck={false}
        inputMode="text"
        enterKeyHint="go"
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="absolute inset-0 z-10 h-full w-full cursor-text rounded-xl bg-transparent text-base text-transparent caret-transparent opacity-0 outline-none"
      />

      <div aria-hidden="true" className="flex items-center gap-1.5 sm:gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, index) => {
          const char = value[index] ?? ''
          const current = focused && index === active
          const tone = invalid
            ? 'border-hard/60 bg-hard/[0.04]'
            : current
              ? 'border-brand bg-surface shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brand-ring)_60%,transparent)]'
              : char
                ? 'border-line-strong bg-surface'
                : 'border-line bg-surface-alt'
          return (
            <span key={index} className="contents">
              {index === CODE_LENGTH / 2 && <span className="h-0.5 w-2 shrink-0 rounded-full bg-line-strong sm:w-2.5" />}
              <span
                className={`relative grid h-[52px] min-w-0 flex-1 place-items-center rounded-xl border font-mono text-[22px] font-bold text-ink transition-[border-color,box-shadow,background-color] duration-150 sm:h-14 sm:text-[26px] ${tone}`}
              >
                {char ? (
                  <span key={char} className="animate-pop-in">
                    {char}
                  </span>
                ) : current ? (
                  <span className="h-6 w-0.5 rounded-full bg-brand animate-[room-blink_1.1s_ease-in-out_infinite]" />
                ) : (
                  <span className="h-1 w-1 rounded-full bg-line-strong" />
                )}
              </span>
            </span>
          )
        })}
      </div>
    </div>
  )
}
