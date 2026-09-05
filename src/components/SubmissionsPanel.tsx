import { useEffect, useState } from 'react'
import { CODE_SNAPSHOTS } from '../lib/storage'
import type { SubmissionRecord } from '../lib/storage'
import type { SubmissionStatus } from '../lib/judge'

const STATUS_TEXT: Record<SubmissionStatus, string> = {
  accepted: 'Accepted',
  'wrong-answer': 'Wrong answer',
  'runtime-error': 'Runtime error',
  timeout: 'Time limit exceeded',
  'not-supported': 'Not supported',
}

const STATUS_CLASS: Record<SubmissionStatus, string> = {
  accepted: 'text-easy',
  'wrong-answer': 'text-hard',
  'runtime-error': 'text-hard',
  timeout: 'text-hard',
  'not-supported': 'text-medium',
}

const LANGUAGE_LABEL: Record<string, string> = {
  python: 'Python 3',
  java: 'Java 17',
  cpp: 'C++ 20',
}

function when(value: number): string {
  return new Date(value).toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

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
      <p className="px-4 py-10 text-center text-sm text-muted">
        No submissions yet. Everything you submit is kept in this browser, including the code.
      </p>
    )
  }

  const openIndex = history.findIndex((entry) => entry.at === openAt)
  const open = openIndex >= 0 ? history[openIndex] : undefined
  // Inside the snapshot window with no code means it predates code capture,
  // which is a different thing from having been trimmed away.
  const trimmed = openIndex >= CODE_SNAPSHOTS

  return (
    <div className="px-4 py-3">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-b border-line text-left text-[11px] font-medium text-muted">
            <th className="py-1.5 pr-3">Status</th>
            <th className="py-1.5 pr-3">Language</th>
            <th className="py-1.5 pr-3">Tests</th>
            {tiered && <th className="py-1.5 pr-3">Levels</th>}
            <th className="py-1.5 pr-3 text-right">Runtime</th>
          </tr>
        </thead>
        <tbody>
          {history.map((entry) => (
            <tr
              key={entry.at}
              onClick={() => setOpenAt(entry.at === openAt ? null : entry.at)}
              className={`row-hover cursor-pointer border-b border-line last:border-0 hover:bg-surface-alt ${
                entry.at === openAt ? 'bg-surface-alt' : ''
              }`}
            >
              <td className="py-2 pr-3">
                <div className={`font-medium ${STATUS_CLASS[entry.status]}`}>
                  {STATUS_TEXT[entry.status]}
                </div>
                <div className="text-[11px] text-muted">{when(entry.at)}</div>
              </td>
              <td className="py-2 pr-3">
                <span className="chip">{LANGUAGE_LABEL[entry.language] ?? entry.language}</span>
              </td>
              <td className="py-2 pr-3 tabular-nums text-ink-soft">
                {entry.passed}/{entry.total}
              </td>
              {tiered && (
                <td className="py-2 pr-3 tabular-nums text-ink-soft">
                  {entry.levelsCleared}/{entry.totalLevels}
                </td>
              )}
              <td className="py-2 pr-3 text-right tabular-nums text-ink-soft">
                {entry.timeMs} ms
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {open && (
        <div key={open.at} className="animate-fade-up mt-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted">
              Code submitted {when(open.at)}
            </span>
            {open.code && (
              <button
                type="button"
                onClick={() => onRestore(open.code as string)}
                className="btn-outline press px-2.5 py-1 text-xs"
              >
                Load into editor
              </button>
            )}
          </div>
          {open.code ? (
            <pre className="max-h-72 overflow-auto rounded-lg bg-surface-alt px-3 py-2 font-mono text-[12px] leading-5 text-ink">
              {open.code}
            </pre>
          ) : (
            <p className="rounded-lg bg-surface-alt px-3 py-2 text-[12px] text-muted">
              {trimmed
                ? `Only the ${CODE_SNAPSHOTS} most recent submissions per problem keep their source, so this one was trimmed.`
                : 'This submission predates code snapshots, so there is nothing to show. Anything you submit from now on keeps its source.'}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
