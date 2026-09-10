import { useEffect, useMemo, useState } from 'react'
import type { ComponentType } from 'react'
import { CODE_SNAPSHOTS } from '../lib/storage'
import type { SubmissionRecord } from '../lib/storage'
import type { SubmissionStatus } from '../lib/judge'
import { escapeHtml, highlightPython } from '../lib/highlight'

interface Tone {
  label: string
  /** Text and icon colour. */
  fg: string
  /** Tint behind the status icon. */
  bg: string
  /** The rail down the left edge of the row, and the fill of the test bar. */
  rail: string
}

const STATUS_TONE: Record<SubmissionStatus, Tone> = {
  accepted: { label: 'Accepted', fg: 'text-easy', bg: 'bg-easy/10', rail: 'bg-easy' },
  'wrong-answer': { label: 'Wrong answer', fg: 'text-hard', bg: 'bg-hard/10', rail: 'bg-hard' },
  'runtime-error': { label: 'Runtime error', fg: 'text-hard', bg: 'bg-hard/10', rail: 'bg-hard' },
  timeout: {
    label: 'Time limit exceeded',
    fg: 'text-medium',
    bg: 'bg-medium/10',
    rail: 'bg-medium',
  },
  'not-supported': {
    label: 'Not supported',
    fg: 'text-muted',
    bg: 'bg-surface-alt',
    rail: 'bg-line',
  },
}

const LANGUAGE_LABEL: Record<string, string> = {
  python: 'Python 3',
  java: 'Java 17',
  cpp: 'C++ 20',
}

/** Each language gets its own chip colour so a mixed list reads at a glance. */
const LANGUAGE_TONE: Record<string, string> = {
  python: 'bg-accent-1/10 text-accent-1 ring-accent-1/30',
  java: 'bg-accent-3/10 text-accent-3 ring-accent-3/30',
  cpp: 'bg-accent-2/10 text-accent-2 ring-accent-2/30',
}

const LANGUAGE_FALLBACK_TONE = 'bg-accent-4/15 text-accent-4 ring-accent-4/30'

function when(value: number): string {
  return new Date(value).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/* ---------- icons ---------- */

interface IconProps {
  className?: string
}

function CheckIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M3.5 8.5l3 3 6-7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CrossIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function BoltIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M9 1.5L3.5 9H7.5l-.5 5.5L12.5 7H8.5L9 1.5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ClockIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.5" />
      <path d="M8 4.5V8l2.5 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function DashIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path d="M4 8h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function ChevronIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <path
        d="M6 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CopyIcon({ className = '' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect
        x="5.75"
        y="5.75"
        width="8.5"
        height="8.5"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M10.25 3.75A2 2 0 008.25 1.75h-4.5a2 2 0 00-2 2v4.5a2 2 0 002 2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

const STATUS_ICON: Record<SubmissionStatus, ComponentType<IconProps>> = {
  accepted: CheckIcon,
  'wrong-answer': CrossIcon,
  'runtime-error': BoltIcon,
  timeout: ClockIcon,
  'not-supported': DashIcon,
}

/* ---------- pieces ---------- */

/** The share of cases that passed, tinted by how the submission went. */
function TestBar({ passed, total, tone }: { passed: number; total: number; tone: Tone }) {
  const ratio = total > 0 ? Math.max(0, Math.min(1, passed / total)) : 0
  return (
    <span className="flex items-center gap-2">
      <span className="text-[12px] font-medium tabular-nums text-ink-soft">
        {passed}/{total}
      </span>
      <span className="block h-1.5 w-10 overflow-hidden rounded-full bg-line">
        <span
          className={`animate-bar-grow block h-full rounded-full ${tone.rail}`}
          style={{ width: `${ratio * 100}%` }}
        />
      </span>
    </span>
  )
}

function Summary({ history }: { history: SubmissionRecord[] }) {
  const accepted = history.filter((entry) => entry.status === 'accepted')
  const best = accepted.reduce<number | null>(
    (fastest, entry) => (fastest === null || entry.timeMs < fastest ? entry.timeMs : fastest),
    null,
  )
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-medium">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-alt px-2.5 py-1 text-ink-soft ring-1 ring-line">
        {history.length} {history.length === 1 ? 'submission' : 'submissions'}
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-easy/10 px-2.5 py-1 text-easy ring-1 ring-easy/25">
        <CheckIcon className="h-3 w-3" />
        {accepted.length} accepted
      </span>
      {best !== null && (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-brand-dark ring-1 ring-brand-ring">
          <ClockIcon className="h-3 w-3" />
          best {best} ms
        </span>
      )}
    </div>
  )
}

function CodeViewer({
  code,
  language,
  onRestore,
}: {
  code: string
  language: string
  onRestore: (code: string) => void
}) {
  const [copied, setCopied] = useState(false)
  // Only Python has a highlighter. Anything else still has to be escaped.
  const html = useMemo(
    () => (language === 'python' ? highlightPython(code) : escapeHtml(code)),
    [code, language],
  )
  const lines = useMemo(() => code.split('\n').length, [code])

  useEffect(() => {
    if (!copied) return
    const timer = window.setTimeout(() => setCopied(false), 1400)
    return () => window.clearTimeout(timer)
  }, [copied])

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
      <div className="flex items-center gap-2 border-b border-line bg-surface-alt px-3 py-2">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-hard/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-medium/70" />
          <span className="h-2.5 w-2.5 rounded-full bg-easy/70" />
        </span>
        <span className="ml-1 text-[11px] font-semibold text-ink-soft">
          {LANGUAGE_LABEL[language] ?? language}
        </span>
        <span className="text-[11px] text-muted">
          {lines} {lines === 1 ? 'line' : 'lines'}
        </span>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(code)
            setCopied(true)
          }}
          className={`press inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors ${
            copied ? 'text-easy' : 'text-muted hover:bg-surface hover:text-ink'
          }`}
        >
          {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button
          type="button"
          onClick={() => onRestore(code)}
          className="press inline-flex items-center gap-1.5 rounded-lg bg-brand px-2.5 py-1 text-[11px] font-semibold text-white transition-colors hover:bg-brand-dark"
        >
          Load into editor
        </button>
      </div>
      <div className="max-h-80 overflow-auto">
        <div className="flex min-w-max">
          <pre
            aria-hidden="true"
            className="sticky left-0 shrink-0 select-none border-r border-line bg-surface-alt px-3 py-2.5 text-right font-mono text-[12px] leading-5 text-muted"
          >
            {Array.from({ length: lines }, (_, index) => index + 1).join('\n')}
          </pre>
          <pre
            className="px-3 py-2.5 font-mono text-[12px] leading-5 text-ink"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        </div>
      </div>
    </div>
  )
}

/* ---------- panel ---------- */

export function SubmissionsPanel({
  history,
  tiered,
  onRestore,
}: {
  history: SubmissionRecord[]
  tiered: boolean
  onRestore: (code: string) => void
}) {
  const [openAt, setOpenAt] = useState<number | null>(null)

  useEffect(() => {
    setOpenAt(null)
  }, [history.length])

  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center px-4 py-12 text-center">
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand-dark ring-1 ring-brand-ring">
          <ClockIcon className="h-6 w-6" />
        </span>
        <p className="text-sm font-medium text-ink">No submissions yet</p>
        <p className="mt-1 max-w-xs text-[13px] text-muted">
          Everything you submit is kept in this browser, including the code.
        </p>
      </div>
    )
  }

  return (
    <div className="px-4 py-3">
      <Summary history={history} />

      <div className="stagger flex flex-col gap-1.5">
        {history.map((entry, index) => {
          const tone = STATUS_TONE[entry.status]
          const Icon = STATUS_ICON[entry.status]
          const isOpen = entry.at === openAt
          // Inside the snapshot window with no code means it predates code
          // capture, which is a different thing from having been trimmed away.
          const trimmed = index >= CODE_SNAPSHOTS

          return (
            <div key={entry.at}>
              <button
                type="button"
                onClick={() => setOpenAt(isOpen ? null : entry.at)}
                aria-expanded={isOpen}
                className={`row-hover relative flex w-full items-center gap-3 overflow-hidden rounded-xl border py-2.5 pr-3 pl-4 text-left ${
                  isOpen
                    ? 'border-brand-ring bg-brand-soft/50 shadow-sm'
                    : 'border-line bg-surface hover:border-brand-ring hover:bg-surface-alt'
                }`}
              >
                <span className={`absolute inset-y-0 left-0 w-1 ${tone.rail}`} aria-hidden="true" />

                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tone.bg} ${tone.fg}`}
                >
                  <Icon className="h-4 w-4" />
                </span>

                <span className="min-w-0 flex-1">
                  <span className={`block text-[13px] font-semibold ${tone.fg}`}>{tone.label}</span>
                  <span className="block text-[11px] text-muted">{when(entry.at)}</span>
                </span>

                {tiered && (
                  <span className="hidden shrink-0 items-center gap-1 rounded-full bg-surface-alt px-2 py-0.5 text-[11px] font-medium text-ink-soft ring-1 ring-line sm:inline-flex">
                    L{entry.levelsCleared}/{entry.totalLevels}
                  </span>
                )}

                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${
                    LANGUAGE_TONE[entry.language] ?? LANGUAGE_FALLBACK_TONE
                  }`}
                >
                  {LANGUAGE_LABEL[entry.language] ?? entry.language}
                </span>

                <TestBar passed={entry.passed} total={entry.total} tone={tone} />

                <span className="w-16 shrink-0 text-right text-[12px] tabular-nums text-muted">
                  {entry.timeMs} ms
                </span>

                <ChevronIcon
                  className={`h-3.5 w-3.5 shrink-0 text-muted transition-transform duration-200 ${
                    isOpen ? 'rotate-90' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="animate-fade-up mt-2 mb-1">
                  {entry.code ? (
                    <CodeViewer code={entry.code} language={entry.language} onRestore={onRestore} />
                  ) : (
                    <p className="rounded-xl border border-dashed border-line bg-surface-alt px-3 py-3 text-[12px] text-muted">
                      {trimmed
                        ? `Only the ${CODE_SNAPSHOTS} most recent submissions per problem keep their source, so this one was trimmed.`
                        : 'This submission predates code snapshots, so there is nothing to show. Anything you submit from now on keeps its source.'}
                    </p>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
