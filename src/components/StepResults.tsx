import type { CaseResult } from '../lib/judge'
import { DuckMascot } from './DuckMascot'
import { ResultIcon } from './icons'

function Mark({ passed }: { passed: boolean }) {
  return (
    <span
      className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
        passed ? 'bg-easy/15 text-easy' : 'bg-hard/15 text-hard'
      }`}
    >
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden="true">
        {passed ? (
          <path d="M3.5 8.5l3 3 6-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        ) : (
          <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        )}
      </svg>
    </span>
  )
}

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
  const passed = mine.filter((entry) => entry.status === 'passed').length

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line bg-surface-alt/40 px-4">
        <ResultIcon />
        <span className="text-[13px] font-bold text-ink">
          Step {shownLevel} of {totalLevels}
        </span>
        {mine.length > 0 && !running ? (
          <span className="text-[12px] tabular-nums text-muted">
            {passed}/{mine.length}
          </span>
        ) : null}
        {cleared || justCleared !== null ? (
          <span className="chip animate-pop-in ml-auto bg-easy/12 py-0.5 text-[11px] text-easy ring-1 ring-inset ring-easy/25">
            Cleared
          </span>
        ) : null}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {running ? (
          <div className="animate-fade-up flex items-center gap-3 px-4 py-4 text-[13px] font-semibold text-ink-soft">
            <DuckMascot state="running" size={36} />
            Running...
          </div>
        ) : null}

        {/*
          Three states, and the empty one is the one that was missing. A step
          whose statement says "press Run" left this column reading "nothing run
          yet" with no hint of which control does that, so the walk stopped here.
        */}
        {!running && mine.length === 0 ? (
          <div className="animate-fade-up flex flex-col items-center gap-3 px-4 py-8 text-center">
            <DuckMascot state="idle" size={64} />
            <p className="text-[13px] font-semibold text-muted">Write it, then hit Run step {shownLevel}.</p>
          </div>
        ) : null}

        {!running && justCleared !== null ? (
          <div className="animate-pop-in mx-3 mt-3 flex items-center gap-3 rounded-2xl bg-easy/[0.07] px-3 py-2.5 ring-1 ring-inset ring-easy/25">
            <DuckMascot state="pass" size={34} />
            <div>
              <p className="text-[13px] font-bold text-easy">Step {justCleared} cleared</p>
              {/*
                No pointer at a control here. The step panel already carries the
                hand-off button and the editor's run button has moved on too, so
                naming one of them would be telling the solver the other is wrong.
              */}
              <p className="text-[12px] text-muted">
                {justCleared < totalLevels ? `Step ${justCleared + 1} is open.` : 'All done.'}
              </p>
            </div>
          </div>
        ) : null}

        <ul className="stagger space-y-1.5 px-3 py-3">
          {mine.map((entry) => {
            const ok = entry.status === 'passed'
            return (
              <li
                key={entry.test.id}
                className={`rounded-xl px-3 py-2.5 ring-1 ring-inset ${
                  ok ? 'ring-line' : 'bg-hard/[0.04] ring-hard/25'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <Mark passed={ok} />
                  <span className="min-w-0 flex-1 text-[13px] font-medium text-ink">{entry.test.name}</span>
                  <span className={`shrink-0 text-[11px] font-bold ${ok ? 'text-easy' : 'text-hard'}`}>
                    {ok ? 'pass' : entry.status}
                  </span>
                </div>
                {!ok ? (
                  <div className="mt-2.5 space-y-2 text-xs">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-muted">expected</span>
                      <pre className="mt-1 overflow-x-auto rounded-lg bg-surface-alt p-2 font-mono text-[12px] text-ink ring-1 ring-inset ring-line">
                        {entry.test.expected}
                      </pre>
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-hard">got</span>
                      <pre className="mt-1 overflow-x-auto rounded-lg bg-hard/[0.06] p-2 font-mono text-[12px] text-ink shadow-[inset_2px_0_0_var(--color-hard)] ring-1 ring-inset ring-hard/20">
                        {entry.actual || entry.stderr || '(nothing)'}
                      </pre>
                    </div>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
