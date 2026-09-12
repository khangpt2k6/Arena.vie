import type { CaseResult } from '../lib/judge'

/**
 * The third column of a tutorial: just this step's cases.
 *
 * Deliberately not `ConsolePanel`. The console reports the whole run, and a
 * tutorial step is about one thing, so showing the suite here would bury the
 * two lines that matter under the twelve that do not.
 */
export function StepResults({
  activeLevel,
  totalLevels,
  cases,
  running,
  cleared,
}: {
  activeLevel: number
  totalLevels: number
  cases: CaseResult[]
  running: boolean
  cleared: boolean
}) {
  const mine = cases.filter((entry) => entry.test.level === activeLevel)

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-2.5">
        <span className="text-sm font-medium text-ink">
          Step {activeLevel} of {totalLevels}
        </span>
        {cleared ? <span className="text-xs font-medium text-easy">Cleared</span> : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {running ? <p className="px-4 py-3 text-sm text-muted">Running this step...</p> : null}

        {!running && mine.length === 0 ? (
          <p className="px-4 py-3 text-sm text-muted">
            Nothing run yet. Write the method this step asks for, then run it.
          </p>
        ) : null}

        <ul className="divide-y divide-line">
          {mine.map((entry) => (
            <li key={entry.test.id} className="px-4 py-3">
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm text-ink">{entry.test.name}</span>
                <span
                  className={
                    entry.status === 'passed'
                      ? 'shrink-0 text-xs font-medium text-easy'
                      : 'shrink-0 text-xs font-medium text-hard'
                  }
                >
                  {entry.status === 'passed' ? 'pass' : entry.status}
                </span>
              </div>
              {entry.status !== 'passed' ? (
                <div className="mt-2 space-y-1.5 text-xs">
                  <div>
                    <span className="text-muted">expected</span>
                    <pre className="mt-0.5 overflow-x-auto rounded bg-surface-alt p-2 font-mono text-ink">
                      {entry.test.expected}
                    </pre>
                  </div>
                  <div>
                    <span className="text-muted">got</span>
                    <pre className="mt-0.5 overflow-x-auto rounded bg-surface-alt p-2 font-mono text-ink">
                      {entry.actual || entry.stderr || '(nothing)'}
                    </pre>
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
