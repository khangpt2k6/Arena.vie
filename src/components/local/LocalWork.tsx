import { useEffect, useMemo, useRef } from 'react'
import { highlightPython } from '../../lib/highlight'
import { statusLine, useLocalStatus } from '../../lib/ai/local/status'
import type { Trial } from '../../lib/ai/agent'

const WENT: Record<Trial['effect'], { say: string; tone: string }> = {
  passes: { say: 'the tests pass', tone: 'bg-easy' },
  better: { say: 'helped', tone: 'bg-easy' },
  other: { say: 'fails another way', tone: 'bg-medium' },
  same: { say: 'changed nothing, taken back', tone: 'bg-line-strong' },
  worse: { say: 'broke a test, taken back', tone: 'bg-hard' },
  crashes: { say: 'stopped with an error, taken back', tone: 'bg-hard' },
}

/** The action a small model is in the middle of writing, taken apart for the eye. */
function drafted(text: string): { note: string; where: string; code: string } {
  const [head, code = ''] = text.split(/```(?:python)?\n?/)
  const where = /^EDIT\s+(\S+)(?:\s+(?:new\s+)?(\S+))?/m.exec(head)
  return {
    note: head.replace(/^(?:EDIT|READ|DONE)\b.*$/m, '').replace(/^\s*NOTE\s*/, '').trim(),
    where: where ? [where[1], where[2]].filter(Boolean).join('  ') : '',
    code: code.replace(/\s+$/, ''),
  }
}

/**
 * A model on this computer at work. It is slow enough to watch, so this shows
 * what it reads, the function it is writing, and how each try did against the
 * tests before anything is proposed.
 */
export function LocalWork({ trials }: { trials: Trial[] }) {
  const status = useLocalStatus()
  const line = statusLine(status)
  const { note, where, code } = useMemo(() => drafted(status.text), [status.text])
  const html = useMemo(() => highlightPython(code), [code])
  const pane = useRef<HTMLPreElement>(null)
  useEffect(() => {
    if (pane.current) pane.current.scrollTop = pane.current.scrollHeight
  }, [html])

  return (
    <div className="mt-2 flex flex-col gap-2">
      {status.phase !== 'write' && line && (
        <div className="flex items-center gap-2 text-[12px] text-muted">
          <span className="shrink-0 tabular-nums">{line}</span>
          {status.part !== null && (
            <span className="h-1 min-w-0 max-w-40 flex-1 overflow-hidden rounded-full bg-surface-alt" aria-hidden>
              <span className="block h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${status.part * 100}%` }} />
            </span>
          )}
        </div>
      )}
      {note && <p className="text-[12px] leading-snug text-ink-soft">{note}</p>}
      {(where || code) && (
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          <div className="flex items-center gap-2 border-b border-line bg-surface-alt/60 px-2.5 py-1">
            <span className="min-w-0 flex-1 truncate font-mono text-[11px] whitespace-pre text-ink-soft">{where}</span>
            {status.writes !== null && <span className="shrink-0 font-mono text-[10.5px] text-muted">{Math.round(status.writes)} tokens/s</span>}
          </div>
          <pre ref={pane} className="max-h-40 overflow-hidden px-2.5 py-1.5 font-mono text-[11px] leading-[1.55] text-ink" dangerouslySetInnerHTML={{ __html: `${html}<span class="local-caret"></span>` }} />
        </div>
      )}
      {trials.length > 0 && (
        <ul className="flex flex-col gap-1 text-[11.5px] text-muted" aria-label="Tried in a scratch copy">
          {trials.map((trial, at) => (
            <li key={at} className="animate-slide-in flex items-baseline gap-2">
              <span className={`h-1.5 w-1.5 shrink-0 -translate-y-px rounded-full ${WENT[trial.effect].tone}`} aria-hidden />
              <span className="min-w-0">
                <span className="font-mono text-ink-soft">{trial.place || trial.path}</span> {WENT[trial.effect].say}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
