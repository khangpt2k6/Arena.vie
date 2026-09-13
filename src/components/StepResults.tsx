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
  justCleared,
}: {
  activeLevel: number
  totalLevels: number
  cases: CaseResult[]
  running: boolean
  cleared: boolean
  /** The step a run has just cleared, while its result is still being shown. */
  justCleared: number | null
}) {
  // While a cleared step is held, `activeLevel` has already moved on, so the
  // cases to show are the ones that were just judged, not the ones waiting.
  const shownLevel = justCleared ?? activeLevel
  const mine = cases.filter((entry) => entry.test.level === shownLevel)

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-2.5">
        <span className="text-sm font-medium text-ink">
          Step {shownLevel} of {totalLevels}
        </span>
        {cleared || justCleared !== null ? (
          <span className="text-xs font-medium text-easy">Cleared</span>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {running ? <p className="px-4 py-3 text-sm text-muted">Running this step...</p> : null}

        {/*
          Three states, and the empty one is the one that was missing. A step
          whose statement says "press Run" left this column reading "nothing run
          yet" with no hint of which control does that, so the walk stopped here.
        */}
        {!running && mine.length === 0 ? (
          <div className="animate-fade-up px-4 py-3">
            <p className="text-sm text-muted">
              Write the method this step asks for, then press Run step {shownLevel} above the
              editor.
            </p>
          </div>
        ) : null}

        {!running && justCleared !== null ? (
          <div className="animate-pop-in border-b border-line border-l-2 border-l-easy bg-surface-alt px-4 py-3">
            <p className="text-sm font-medium text-easy">Step {justCleared} cleared</p>
            {/*
              No pointer at a control here. The step panel already carries the
              hand-off button and the editor's run button has moved on too, so
              naming one of them would be telling the solver the other is wrong.
            */}
            <p className="mt-1 text-xs text-muted">
              {justCleared < totalLevels
                ? `Step ${justCleared + 1} is open.`
                : 'That was the last step.'}
            </p>
          </div>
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
