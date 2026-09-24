import type { KeyboardEvent, ReactNode } from 'react'
import { useIndicator } from './useIndicator'

export interface SegmentedOption<T extends string> {
  value: T
  label: ReactNode
}

/** Filter switch (All / Hosted / Joined): rounded track, sliding ink thumb. Controlled, arrow keys move it. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
  className = '',
}: {
  options: readonly SegmentedOption<T>[]
  value: T
  onChange: (next: T) => void
  /** Accessible name for the group, e.g. "Filter rooms". */
  label: string
  className?: string
}) {
  const { ref, style, ready } = useIndicator<HTMLDivElement>('[aria-checked="true"]', value)

  const step = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = options.length - 1
    let next = -1
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index === last ? 0 : index + 1
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index === 0 ? last : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    if (next < 0) return

    event.preventDefault()
    onChange(options[next].value)
    const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]')
    buttons?.[next]?.focus()
  }

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className={`relative inline-flex shrink-0 items-center rounded-full border border-line bg-surface-alt p-[3px] shadow-[inset_0_1px_2px_rgb(28_26_22/0.05)] ${className}`}
    >
      <span
        aria-hidden="true"
        data-ready={ready}
        className="slide-indicator rounded-full bg-ink shadow-[0_1px_2px_rgb(28_26_22/0.18),0_4px_10px_-4px_rgb(28_26_22/0.35)]"
        style={style}
      />
      {options.map((option, index) => {
        const on = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => step(event, index)}
            className={`press relative z-[1] inline-flex h-[30px] items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-[13px] font-semibold outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-1 focus-visible:ring-offset-surface-alt ${
              on ? 'text-surface' : 'text-ink-soft hover:text-ink'
            }`}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
