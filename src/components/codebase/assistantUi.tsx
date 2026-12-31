import type { ReactNode, RefObject } from 'react'

/**
 * The pieces both assistant modes share, laid out like a coding agent's side
 * panel: the solver's prompts as boxed cards, the assistant's work as a
 * timeline of dotted steps, and one composer with its controls inside it.
 */

export function clockTime(at: number | undefined): string {
  return at ? new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''
}

/**
 * Content inside the panel keeps a reading width when the panel is
 * fullscreen. The panel root carries `group` and `data-full`.
 */
export const COLUMN = 'w-full group-data-[full=true]:mx-auto group-data-[full=true]:max-w-3xl'

export const ICONS = {
  spark: 'M8 1.8 9.4 6.6 14.2 8 9.4 9.4 8 14.2 6.6 9.4 1.8 8l4.8-1.4L8 1.8Z',
  plus: 'M8 3.5v9M3.5 8h9',
  sliders: 'M2.5 4.5h6M11.5 4.5h2M2.5 11.5h2M7.5 11.5h6',
  expand: 'M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9',
  collapse: 'M13.5 6.5h-4v-4M2.5 9.5h4v4M9.5 6.5l4-4M6.5 9.5l-4 4',
  search: 'M7 12A5 5 0 1 0 7 2a5 5 0 0 0 0 10ZM10.6 10.6l3 3',
  wrench: 'M10.5 2.5a3 3 0 0 0-2.8 4.1L3 11.3 4.7 13l4.7-4.7a3 3 0 0 0 4.1-2.8l-1.8 1-1.6-1.6 1-1.8a3 3 0 0 0-.6-.6Z',
  book: 'M2.5 3.5h4a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 0-1.5-1.5h-4v-8.5ZM13.5 3.5h-4A1.5 1.5 0 0 0 8 5v8.5A1.5 1.5 0 0 1 9.5 12h4v-8.5Z',
  bolt: 'M9 1.5 3.5 9H8l-1 5.5L12.5 7H8l1-5.5Z',
  hand: 'M5.5 8V3.8a1 1 0 0 1 2 0V7.5M7.5 7V3a1 1 0 0 1 2 0v4M9.5 7V3.8a1 1 0 0 1 2 0V9c0 2.8-1.6 4.5-4 4.5-1.7 0-2.6-.8-3.6-2.4L2.6 8.6a1 1 0 0 1 1.7-1l1.2 1.4',
  files: 'M4.5 2.5h4.5l3 3v8h-7.5v-11ZM9 2.5v3h3',
  copy: 'M5.5 5.5v-3h8v8h-3M2.5 5.5h8v8h-8v-8Z',
  check: 'M3 8.5l3.2 3.2L13 5',
  plug: 'M5.5 1.8v3M10.5 1.8v3M3.8 4.8h8.4v2.4a4.2 4.2 0 0 1-8.4 0V4.8ZM8 11.4v2.8',
}

export function Icon({ path, className = 'h-4 w-4', filled = false }: { path: string; className?: string; filled?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`${className} shrink-0`} fill="none" aria-hidden>
      <path d={path} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function IconButton({
  label,
  path,
  onClick,
  active = false,
  danger = false,
}: {
  label: string
  path: string
  onClick: () => void
  active?: boolean
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={`press grid h-7 w-7 shrink-0 place-items-center rounded-md transition-colors ${danger ? 'bg-hard/10 text-hard' : active ? 'bg-surface-alt text-ink' : 'text-muted hover:bg-surface-alt hover:text-ink'}`}
    >
      <Icon path={path} />
    </button>
  )
}

export interface Starter {
  icon: string
  label: string
  /** What is put in the box, often longer than the label. */
  prompt: string
}

/** The empty panel: one line of title, one of help, and a few starters. */
export function EmptyState({
  title,
  hint,
  starters,
  onPick,
  mark,
  aside,
}: {
  title: string
  hint: string
  starters: Starter[]
  onPick: (prompt: string) => void
  /** Drawn in place of the plain spark. */
  mark?: ReactNode
  /** Under the starters. */
  aside?: ReactNode
}) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-2 py-6 text-center">
      {mark ?? (
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand">
          <Icon path={ICONS.spark} className="h-5 w-5" />
        </div>
      )}
      <div>
        <h3 className="text-[15px] font-bold text-ink">{title}</h3>
        <p className="mt-1 text-[12.5px] text-muted">{hint}</p>
      </div>
      <div className="flex w-full max-w-sm flex-col gap-1.5">
        {starters.map((starter) => (
          <button
            key={starter.label}
            type="button"
            onClick={() => onPick(starter.prompt)}
            className="press group/starter flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-2 text-left text-[12.5px] font-medium text-ink-soft transition-colors hover:border-brand-ring hover:bg-brand-soft/40 hover:text-ink"
          >
            <Icon path={starter.icon} className="h-3.5 w-3.5 text-muted group-hover/starter:text-brand" />
            {starter.label}
          </button>
        ))}
      </div>
      {aside}
    </div>
  )
}

/** `gpt-5.4-mini-2026-03-17` reads as `gpt-5.4-mini`, and a router prefix goes too. */
export function shortModel(model: string): string {
  return model.replace(/^[\w-]+\//, '').replace(/-\d{4}-\d\d-\d\d$/, '').replace(/:free$/, '')
}

export function UserPrompt({ text, at }: { text: string; at?: number }) {
  return (
    <div className="mt-2 flex flex-col gap-1">
      {at && <span className="self-end font-mono text-[10.5px] text-muted">{clockTime(at)}</span>}
      <div className="rounded-lg border border-line bg-surface px-3 py-2 text-[13px] leading-[1.5] whitespace-pre-wrap text-ink shadow-[0_1px_0_rgb(0_0_0/0.03)]">
        {text}
      </div>
    </div>
  )
}

export type Dot = 'text' | 'ok' | 'fail' | 'busy' | 'ask'

const DOT: Record<Dot, string> = {
  text: 'bg-ink-soft',
  ok: 'bg-easy',
  fail: 'bg-hard',
  busy: 'bg-brand animate-pulse',
  ask: 'bg-brand',
}

export interface WayOut {
  label: string
  onClick: () => void
  mark?: ReactNode
}

/** Why there is no answer, with everything that still works as a button. */
export function Stuck({ text, ways, failed = false }: { text: string; ways: WayOut[]; failed?: boolean }) {
  return (
    <div
      role={failed ? 'alert' : undefined}
      className={`flex flex-col gap-2 rounded-xl border px-3 py-2.5 text-[12.5px] leading-snug ${failed ? 'border-hard/30 bg-hard/5 text-hard' : 'border-line bg-surface-alt/60 text-ink-soft'}`}
    >
      <p>{text}</p>
      {ways.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {ways.map((way) => (
            <button
              key={way.label}
              type="button"
              onClick={way.onClick}
              className="press inline-flex h-7 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-[12px] font-semibold text-ink hover:border-brand-ring"
            >
              {way.mark}
              {way.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** One step on the timeline: a dot in the gutter and a rail down to the next step. */
export function TimelineItem({ dot, last = false, children }: { dot: Dot; last?: boolean; children: ReactNode }) {
  return (
    <div className="relative pl-5">
      {!last && <span className="absolute top-[13px] bottom-[-10px] left-[3.5px] w-px bg-line" aria-hidden />}
      <span className={`absolute top-[7px] left-0 h-2 w-2 rounded-full ${DOT[dot]}`} aria-hidden />
      <div className="min-w-0">{children}</div>
    </div>
  )
}

export function Chip({
  children,
  onClick,
  active = false,
  title,
}: {
  children: ReactNode
  onClick?: () => void
  active?: boolean
  title?: string
}) {
  const base = `inline-flex h-6 max-w-[11rem] items-center gap-1 truncate rounded-full px-2 text-[11px] font-semibold ring-1 ring-inset ${active ? 'bg-brand-soft text-ink ring-brand-ring' : 'bg-surface-alt/70 text-muted ring-line'}`
  return onClick ? (
    <button type="button" onClick={onClick} title={title} className={`press ${base} hover:text-ink`}>
      {children}
    </button>
  ) : (
    <span className={base} title={title}>
      {children}
    </span>
  )
}

/** The prompt box: the text area with its chips and the round send button inside one border. */
export function Composer({
  value,
  onChange,
  onSubmit,
  onStop,
  busy,
  disabled = false,
  placeholder,
  chips,
  inputRef,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  onStop: () => void
  busy: boolean
  disabled?: boolean
  placeholder: string
  chips?: ReactNode
  inputRef?: RefObject<HTMLTextAreaElement | null>
}) {
  const canSend = !busy && !disabled && value.trim() !== ''
  return (
    <div className="rounded-2xl border border-line bg-surface shadow-[0_2px_10px_rgb(0_0_0/0.05)] transition-colors focus-within:border-brand-ring focus-within:shadow-[0_0_0_3px_var(--color-brand-soft)]">
      <textarea
        ref={inputRef}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault()
            if (canSend) onSubmit()
          }
        }}
        rows={2}
        placeholder={placeholder}
        className="block max-h-40 min-h-[3rem] w-full resize-none bg-transparent px-3 pt-2.5 pb-1 text-[13px] leading-[1.45] text-ink outline-none placeholder:text-muted"
      />
      <div className="flex items-center gap-1.5 px-2 pb-2">
        <div className="@container flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">{chips}</div>
        {busy ? (
          <button
            type="button"
            onClick={onStop}
            className="press grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-surface"
            title="Stop (Esc)"
            aria-label="Stop"
          >
            <span className="h-2.5 w-2.5 rounded-[2px] bg-current" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onSubmit}
            disabled={!canSend}
            className="press grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-white disabled:opacity-40"
            title="Send (Enter)"
            aria-label="Send"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
              <path d="M8 13V3.5M3.8 7.5 8 3.3l4.2 4.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
