import type { ComponentType, KeyboardEvent, ReactNode } from 'react'
import { useIndicator } from './ui/useIndicator'

export interface PanelTab<T extends string> {
  key: T
  label: string
  icon?: ComponentType<{ className?: string }>
  /** A dot or a count after the label. */
  badge?: ReactNode
}

/** The id of a tab and of the panel it opens, so the two can name each other. */
export const tabId = (base: string, key: string) => `${base}-tab-${key}`
export const panelId = (base: string, key: string) => `${base}-panel-${key}`

/**
 * The header strip of a workspace card: text tabs with a brand underline that
 * slides to the open one, and a slot on the right for the card's own controls.
 *
 * Icons stay grey until their tab is open, so the strip reads as one quiet row
 * with a single coloured mark in it.
 */
export function PanelTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
  idBase,
  trailing,
}: {
  tabs: readonly PanelTab<T>[]
  value: T
  onChange: (next: T) => void
  /** Accessible name for the strip, e.g. "Problem". */
  label: string
  idBase: string
  trailing?: ReactNode
}) {
  const { ref, style, ready } = useIndicator<HTMLDivElement>('[aria-selected="true"]', value)

  const step = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = tabs.length - 1
    let next = -1
    if (event.key === 'ArrowRight') next = index === last ? 0 : index + 1
    else if (event.key === 'ArrowLeft') next = index === 0 ? last : index - 1
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = last
    if (next < 0) return
    event.preventDefault()
    onChange(tabs[next].key)
    const buttons = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
    buttons?.[next]?.focus()
  }

  return (
    <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line bg-surface-alt/40 pr-2 pl-1.5">
      <div
        ref={ref}
        role="tablist"
        aria-label={label}
        className="tabs-sliding scroll-strip relative flex h-full min-w-0 items-center overflow-x-auto"
      >
        <span aria-hidden="true" data-ready={ready} className="slide-indicator" style={style}>
          <span className="absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-brand" />
        </span>
        {tabs.map((tab, index) => {
          const on = tab.key === value
          const Icon = tab.icon
          return (
            <button
              key={tab.key}
              id={tabId(idBase, tab.key)}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={panelId(idBase, tab.key)}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(tab.key)}
              onKeyDown={(event) => step(event, index)}
              className={`tab press flex h-full shrink-0 items-center gap-1.5 px-2.5 text-[13px] outline-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand [&>svg]:transition-[filter,opacity] [&>svg]:duration-300 ${
                on ? 'tab-active' : '[&>svg]:opacity-60 [&>svg]:grayscale'
              }`}
            >
              {Icon && <Icon />}
              {tab.label}
              {tab.badge}
            </button>
          )
        })}
      </div>
      {trailing && <div className="ml-auto flex shrink-0 items-center gap-2">{trailing}</div>}
    </div>
  )
}
