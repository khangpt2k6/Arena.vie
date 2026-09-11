import type { FixReport } from '../lib/analysis'
import { fixLabel } from '../lib/analysis'

interface Props {
  report: FixReport
  /** How many entries the solver put in BUGS. */
  bugsDeclared: number
}

/**
 * The headline for a debug submission.
 *
 * A debug problem hands over a working design, so the design report below this
 * one is mostly describing code the solver did not write. This panel is the
 * part that is about them.
 */
export function FixPanel({ report, bugsDeclared }: Props) {
  if (!report.ok) {
    return (
      <div className="card p-4">
        <p className="text-sm text-muted">{report.error}</p>
      </div>
    )
  }

  const names = [
    ...report.touched.map((name) => ({ name, kind: 'changed' as const })),
    ...report.added.map((name) => ({ name, kind: 'added' as const })),
    ...report.removed.map((name) => ({ name, kind: 'removed' as const })),
  ]

  return (
    <div className="card p-4">
      <div className="flex items-baseline gap-2">
        <h3 className="text-base font-semibold text-ink">Surgical fix</h3>
        <span className="text-sm text-muted">{fixLabel(report, bugsDeclared)}</span>
      </div>
      <p className="mt-1 text-sm text-ink-soft">
        {report.touched.length} function{report.touched.length === 1 ? '' : 's'} changed for{' '}
        {bugsDeclared} bug{bugsDeclared === 1 ? '' : 's'} declared.
      </p>
      {names.length > 0 && (
        <ul className="mt-3 space-y-1">
          {names.map((entry) => (
            <li key={`${entry.kind}-${entry.name}`} className="flex items-center gap-2 text-sm">
              <span className="chip">{entry.kind}</span>
              <code className="font-mono text-[13px] text-ink">{entry.name}</code>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
