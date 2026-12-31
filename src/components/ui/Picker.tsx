import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'

export interface PickerOption<T extends string> {
  value: T
  label: string
  /** Muted second line under the label. */
  hint?: string
  /** Right hand adornment, e.g. a difficulty chip. Shown in the row and on the trigger. */
  aside?: ReactNode
  /** Extra words the search box matches on without showing them. */
  keywords?: string
}

export interface PickerGroup<T extends string> {
  /** Section heading. Leave it out for a group that needs none, like a lone "none" choice. */
  label?: string
  options: PickerOption<T>[]
}

// Tall enough for eight rows and the search box, short enough to leave the
// trigger and the button under it in sight on a laptop.
const IDEAL_PANEL = 400
const SEARCH_ROW = 52
const EDGE = 12
// Past this many choices a list is faster to search than to scroll.
const SEARCH_FROM = 8

/**
 * How the closed control looks. The open list is the same everywhere, so
 * every dropdown in the app reads as one control however its trigger sits.
 *
 * md is a form field. sm sits in a toolbar or a filter row. band is sm drawn
 * for the interview room's dark command band.
 */
export type PickerSize = 'md' | 'sm' | 'xs'
export type PickerTone = 'surface' | 'band'

function triggerClass(size: PickerSize, tone: PickerTone, open: boolean): string {
  if (tone === 'band') return `picker-band ${open ? 'picker-band-open' : ''}`
  // xs fits a slim strip, like the file bar over the room's editor.
  if (size === 'xs') {
    return `flex h-6 items-center gap-1 rounded-md border bg-surface pr-1.5 pl-2 text-left text-[11px] font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
      open ? 'border-brand text-ink' : 'border-line text-ink-soft hover:border-line-strong hover:text-ink'
    }`
  }
  if (size === 'sm') {
    return `flex h-8 items-center gap-1.5 rounded-lg border bg-surface pr-2 pl-2.5 text-left text-[12px] font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${
      open
        ? 'border-brand text-ink shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brand-ring)_45%,transparent)]'
        : 'border-line text-ink-soft hover:border-line-strong hover:text-ink'
    }`
  }
  return `input flex h-11 items-center gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50 ${
    open ? 'border-brand! shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brand-ring)_60%,transparent)]' : ''
  }`
}

/**
 * A select with a search box, drawn in the app's own tokens.
 *
 * The native select opens as the operating system's list, grey with a blue
 * highlight, in both themes, and it cannot be searched. This one is a button
 * that opens a popover: the search field in it is the combobox and owns the
 * focus, and the list is driven through aria-activedescendant so the caret
 * never leaves the field while the arrows move the highlight.
 *
 * Controlled, with the same contract as a select: a value string in, a value
 * string out.
 */
export function Picker<T extends string>({
  id,
  value,
  onChange,
  groups,
  label,
  searchPlaceholder = 'Search',
  emptyText = 'No match',
  className = '',
  size = 'md',
  tone = 'surface',
  searchable,
  align = 'start',
  disabled = false,
  title,
  placeholder,
}: {
  /** Put on the trigger, for a <label htmlFor>. */
  id: string
  value: T
  onChange: (next: T) => void
  groups: PickerGroup<T>[]
  /** Accessible name of the trigger and the open list, e.g. "Problems". */
  label: string
  searchPlaceholder?: string
  emptyText?: string
  className?: string
  size?: PickerSize
  tone?: PickerTone
  /** Defaults to on once there are more than eight choices. */
  searchable?: boolean
  /** Which trigger edge the list lines up with when it is wider than the trigger. */
  align?: 'start' | 'end'
  disabled?: boolean
  title?: string
  /**
   * Shown on the trigger when `value` matches no option. That turns the
   * control into a menu: pick something, act on it, keep the value empty.
   */
  placeholder?: string
}) {
  const base = useId()
  const listId = `${base}-list`
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [place, setPlace] = useState<{ up: boolean; max: number }>({ up: false, max: IDEAL_PANEL })

  const all = useMemo(() => groups.flatMap((group) => group.options), [groups])
  const match = all.find((option) => option.value === value)
  const chosen = match ?? (placeholder === undefined ? all[0] : undefined)
  const search = searchable ?? all.length > SEARCH_FROM
  // The band trigger is a toolbar control too, so it drops the aside and the field weight.
  const compact = size !== 'md' || tone === 'band'

  // Every word has to appear somewhere in the label or the keywords, so
  // "strat hard" finds a hard strategy drill.
  const shown = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
    if (words.length === 0) return groups
    return groups
      .map((group) => ({
        ...group,
        options: group.options.filter((option) => {
          const haystack = `${option.label} ${option.hint ?? ''} ${option.keywords ?? ''}`.toLowerCase()
          return words.every((word) => haystack.includes(word))
        }),
      }))
      .filter((group) => group.options.length > 0)
  }, [groups, query])

  const flat = useMemo(() => shown.flatMap((group) => group.options), [shown])
  const optionId = (index: number) => `${base}-opt-${index}`

  const show = (seed = '') => {
    setQuery(seed)
    setOpen(true)
  }

  const close = (refocus: boolean) => {
    setOpen(false)
    setQuery('')
    if (refocus) trigger.current?.focus()
  }

  const pick = (option: PickerOption<T>) => {
    onChange(option.value)
    close(true)
  }

  // Land on the current choice when the panel opens, and on the first hit
  // once the reader starts filtering.
  useEffect(() => {
    if (!open) return
    if (query.trim()) {
      setActive(0)
      return
    }
    const at = flat.findIndex((option) => option.value === value)
    setActive(at < 0 ? 0 : at)
    // The list only changes through the query, which the branch above covers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, query])

  useEffect(() => {
    if (!open) return
    document.getElementById(optionId(active))?.scrollIntoView({ block: 'nearest' })
    // optionId is derived from base, which never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, active])

  // Open downwards when there is room, upwards when there is clearly more
  // room above, and never under the sticky navbar.
  useLayoutEffect(() => {
    if (!open) return
    const measure = () => {
      const box = trigger.current?.getBoundingClientRect()
      if (!box) return
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 0
      const below = window.innerHeight - box.bottom - EDGE
      const above = box.top - nav - EDGE
      const up = below < Math.min(IDEAL_PANEL, 280) && above > below
      setPlace({ up, max: Math.max(180, Math.min(IDEAL_PANEL, up ? above : below)) })
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', outside, true)
    return () => document.removeEventListener('pointerdown', outside, true)
  }, [open])

  const onTriggerKey = (event: KeyboardEvent<HTMLButtonElement>) => {
    // Without a search box the trigger keeps the focus, so it drives the list.
    if (open) {
      if (!search) {
        if (event.key === ' ') {
          event.preventDefault()
          if (flat[active]) pick(flat[active])
        } else {
          onListKey(event)
        }
      }
      return
    }
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault()
      show()
    } else if (search && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      // Typing on the closed control starts a search with that letter.
      event.preventDefault()
      show(event.key)
    }
  }

  const onListKey = (event: KeyboardEvent<HTMLElement>) => {
    const last = flat.length - 1
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActive((at) => Math.min(last, at + 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((at) => Math.max(0, at - 1))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActive(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActive(Math.max(0, last))
    } else if (event.key === 'Enter') {
      event.preventDefault()
      if (flat[active]) pick(flat[active])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
    }
  }

  let index = -1

  return (
    <div
      ref={root}
      className={`relative ${className}`}
      // Tab out of the search box, or focus taken anywhere else, closes it.
      // Done on the way out rather than on the Tab key, so the browser has
      // already picked the next field before the panel unmounts.
      onBlur={(event) => {
        if (open && !root.current?.contains(event.relatedTarget as Node | null)) close(false)
      }}
    >
      <button
        ref={trigger}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        role={search ? undefined : 'combobox'}
        // A combobox reads its text out as the value. A plain button has only its name.
        aria-label={search ? `${label}: ${chosen ? chosen.label : placeholder}` : label}
        aria-activedescendant={open && !search && flat[active] ? optionId(active) : undefined}
        disabled={disabled}
        title={title}
        onClick={() => (open ? close(false) : show())}
        onKeyDown={onTriggerKey}
        className={`w-full cursor-pointer ${triggerClass(size, tone, open)}`}
      >
        <span className={`min-w-0 flex-1 truncate ${compact ? '' : 'font-medium text-ink'}`}>
          {chosen ? chosen.label : placeholder}
        </span>
        {!compact && chosen?.aside}
        <svg
          viewBox="0 0 16 16"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className={`shrink-0 transition-transform duration-200 ${tone === 'band' ? 'opacity-70' : 'text-muted'} ${open ? 'rotate-180' : ''}`}
        >
          <path d="m4.5 6.5 3.5 3.5 3.5-3.5" />
        </svg>
      </button>

      {open && (
        <div
          // At least as wide as the trigger, wider when the labels need it: a
          // toolbar trigger is narrow on purpose and the list should not be.
          className={`picker-panel animate-pop-in absolute z-40 flex w-max min-w-full max-w-[min(24rem,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-float ${
            align === 'end' ? 'right-0' : 'left-0'
          } ${place.up ? 'bottom-full mb-2 origin-bottom' : 'top-full mt-2 origin-top'}`}
          style={{ maxHeight: place.max, minWidth: compact ? 'max(100%, 14rem)' : undefined }}
        >
          {search && (
          <div className="relative shrink-0 border-b border-line">
            <svg
              viewBox="0 0 16 16"
              width="15"
              height="15"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            >
              <circle cx="7" cy="7" r="4.5" />
              <path d="m10.5 10.5 3 3" />
            </svg>
            <input
              autoFocus
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={flat[active] ? optionId(active) : undefined}
              aria-label={searchPlaceholder}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onListKey}
              placeholder={searchPlaceholder}
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-transparent py-3 pl-10 pr-3 text-base text-ink outline-none placeholder:text-muted sm:text-[14px]"
              style={{ height: SEARCH_ROW - 1 }}
            />
          </div>
          )}

          {/* tabIndex -1: Chrome puts a scrollable box in the tab order, which
              would make Tab stop inside the list instead of leaving it. */}
          <div
            id={listId}
            role="listbox"
            aria-label={label}
            tabIndex={-1}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5 outline-none"
          >
            {flat.length === 0 && <p className="px-3 py-6 text-center text-[13px] text-muted">{emptyText}</p>}
            {shown.map((group, groupIndex) => {
              const headingId = `${base}-group-${groupIndex}`
              return (
                <div
                  key={group.label ?? `group-${groupIndex}`}
                  role="group"
                  aria-labelledby={group.label ? headingId : undefined}
                  className={groupIndex > 0 ? 'mt-1 border-t border-line pt-1' : ''}
                >
                  {group.label && (
                    <div
                      id={headingId}
                      role="presentation"
                      className="px-2.5 pb-1 pt-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted"
                    >
                      {group.label}
                    </div>
                  )}
                  {group.options.map((option) => {
                    index += 1
                    const at = index
                    const selected = option.value === value
                    const current = at === active
                    return (
                      <div
                        key={option.value || 'none'}
                        id={optionId(at)}
                        role="option"
                        aria-selected={selected}
                        onPointerMove={() => {
                          if (!current) setActive(at)
                        }}
                        onPointerDown={(event) => event.preventDefault()}
                        onClick={() => pick(option)}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 transition-colors duration-100 ${
                          current ? 'bg-brand-soft' : ''
                        }`}
                      >
                        <span
                          className={`grid h-4 w-4 shrink-0 place-items-center ${selected ? 'text-brand-dark' : 'text-transparent'}`}
                          aria-hidden="true"
                        >
                          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                            <path d="m3.5 8.4 2.8 2.8 6.2-6.4" />
                          </svg>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={`block truncate text-[13.5px] leading-5 ${selected ? 'font-semibold text-ink' : 'font-medium text-ink-soft'} ${current ? 'text-ink' : ''}`}>
                            {option.label}
                          </span>
                          {option.hint && <span className="block truncate text-[11.5px] leading-4 text-muted">{option.hint}</span>}
                        </span>
                        {option.aside}
                      </div>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
