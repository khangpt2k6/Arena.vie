import { useRef, useState } from 'react'
import { ICONS, Icon } from './codebase/assistantUi'

/** One line to paste somewhere else. The whole line is the button. */
export function CopyLine({ text, label, large = false }: { text: string; label: string; large?: boolean }) {
  const [copied, setCopied] = useState(false)
  const line = useRef<HTMLSpanElement>(null)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // No clipboard here, so the text is selected for them to copy.
      if (line.current) window.getSelection()?.selectAllChildren(line.current)
    }
  }
  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={`Copy ${label}`}
      className={`group/copy flex w-full items-start gap-2 border border-line bg-surface-alt/60 text-left transition-colors hover:border-brand-ring hover:bg-brand-soft/40 ${large ? 'rounded-xl px-4 py-3' : 'rounded-lg px-2.5 py-2'}`}
    >
      <span ref={line} className={`min-w-0 flex-1 font-mono leading-[1.5] break-all text-ink select-text ${large ? 'text-[13.5px]' : 'text-[11.5px]'}`}>
        {text}
      </span>
      <span className={`flex shrink-0 items-center gap-1 font-semibold ${large ? 'text-[13px]' : 'text-[11px]'} ${copied ? 'text-easy' : 'text-muted group-hover/copy:text-brand'}`} aria-live="polite">
        <Icon path={copied ? ICONS.check : ICONS.copy} className="h-3.5 w-3.5" />
        {copied ? 'Copied' : 'Copy'}
      </span>
    </button>
  )
}
