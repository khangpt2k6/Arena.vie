import type { CaseResult, JudgeResult } from '../../lib/judge'

interface Props {
  result: JudgeResult | null
  live: CaseResult[]
  running: boolean
  progress: string
}

const VERDICT: Record<JudgeResult['status'], { label: string; tone: string }> = {
  accepted: { label: 'Accepted', tone: 'text-easy' },
  'wrong-answer': { label: 'Some tests failed', tone: 'text-hard' },
  'runtime-error': { label: 'Some tests failed', tone: 'text-hard' },
  timeout: { label: 'Timed out', tone: 'text-hard' },
  'not-supported': { label: 'Not supported', tone: 'text-muted' },
}

function where(result: CaseResult): string {
  const path = result.test.id.split('::')[0]
  return result.test.sample ? path : 'hidden test'
}

/** What a failed grading test printed: its own report, or the crash that stopped it. */
function report(result: CaseResult): string {
  if (result.status === 'timeout') return 'Killed after the time limit. Most likely an endless loop.'
  return (result.actual || result.stderr || '').trim()
}

export function ResultsPanel({ result, live, running, progress }: Props) {
  const cases = result?.cases ?? live
  if (!running && cases.length === 0) {
    return (
      <div className="grid h-full place-items-center px-6 text-center text-[13px] text-muted">
        Submit to run every test, including the hidden ones.
      </div>
    )
  }
  const failed = cases.filter((entry) => entry.status !== 'passed')
  const passed = cases.filter((entry) => entry.status === 'passed')
  const verdict = result ? VERDICT[result.status] : null

  return (
    <div className="h-full min-h-0 overflow-y-auto px-4 py-3">
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        {verdict ? (
          <h3 className={`text-[15px] font-bold ${verdict.tone}`}>{verdict.label}</h3>
        ) : (
          <h3 className="text-[15px] font-bold text-ink">Running</h3>
        )}
        <span className="text-[12.5px] text-muted">
          {result ? `${result.passed}/${result.total} tests passed` : progress}
        </span>
      </div>

      {failed.map((entry) => (
        <div key={entry.test.id} className="mb-2.5 overflow-hidden rounded-lg border border-hard/25">
          <div className="flex items-center gap-2 bg-hard/[0.06] px-3 py-1.5 text-[12.5px]">
            <span className="font-bold text-hard" aria-label="failed">
              x
            </span>
            <span className="font-semibold text-ink">{entry.test.name}</span>
            <span className="ml-auto truncate font-mono text-[11px] text-muted">{where(entry)}</span>
          </div>
          <pre className="max-h-64 overflow-auto px-3 py-2 font-mono text-[12px] leading-[1.55] whitespace-pre-wrap text-ink-soft">
            {report(entry)}
          </pre>
        </div>
      ))}

      {passed.length > 0 && (
        <ul className="space-y-0.5">
          {passed.map((entry) => (
            <li key={entry.test.id} className="flex items-center gap-2 text-[12.5px]">
              <span className="font-bold text-easy" aria-label="passed">
                ✓
              </span>
              <span className="text-ink-soft">{entry.test.name}</span>
              <span className="ml-auto truncate font-mono text-[11px] text-muted">{where(entry)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
