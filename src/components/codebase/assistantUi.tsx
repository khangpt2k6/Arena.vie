import type { ReactNode, RefObject } from 'react'

/**
 * The pieces both assistant modes share, laid out like a coding agent's side
 * panel: the solver's prompts as boxed cards, the assistant's work as a
 * timeline of dotted steps, and one composer with its controls inside it.
 */

export function clockTime(at: number | undefined): string {
  return at ? new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : ''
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
    <div className="rounded-xl border border-line bg-surface shadow-sm transition-colors focus-within:border-brand">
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
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-hidden">{chips}</div>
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
