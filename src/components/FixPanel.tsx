import type { FixReport } from '../lib/analysis'
import { fixLabel } from '../lib/analysis'
import { Owl } from './Owl'

interface Props {
  report: FixReport
  /** How many entries the solver put in BUGS. */
  bugsDeclared: number
}

const KIND_TONE = {
  changed: 'bg-brand-soft text-ink ring-brand-ring/70',
  added: 'bg-easy/10 text-easy ring-easy/25',
  removed: 'bg-hard/10 text-hard ring-hard/25',
} as const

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
      <div className="rounded-2xl bg-surface-alt/70 px-4 py-3 ring-1 ring-inset ring-line">
        <p className="text-sm text-muted">{report.error}</p>
      </div>
    )
  }

  const names = [
    ...report.touched.map((name) => ({ name, kind: 'changed' as const })),
    ...report.added.map((name) => ({ name, kind: 'added' as const })),
    ...report.removed.map((name) => ({ name, kind: 'removed' as const })),
  ]
  const surgical = fixLabel(report, bugsDeclared) === 'Surgical'

  return (
    <div
      className={`animate-fade-up rounded-2xl px-4 py-3.5 ring-1 ring-inset ${
        surgical ? 'bg-easy/[0.06] ring-easy/25' : 'bg-surface-alt/70 ring-line'
      }`}
    >
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
        <h3 className="flex items-center gap-2 self-center text-[15px] font-bold text-ink">
          <Owl mood={surgical ? 'warrior' : 'sweat'} size={40} motion="pop" className="-my-2" />
          Surgical fix
        </h3>
        <span className={`text-[13px] font-semibold ${surgical ? 'text-easy' : 'text-muted'}`}>
          {fixLabel(report, bugsDeclared)}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-muted">
        <span>
          <span className="text-[15px] font-extrabold tabular-nums text-ink">{report.touched.length}</span>{' '}
          function{report.touched.length === 1 ? '' : 's'} changed
        </span>
        <span>
          <span className="text-[15px] font-extrabold tabular-nums text-ink">{bugsDeclared}</span>{' '}
          bug{bugsDeclared === 1 ? '' : 's'} declared
        </span>
      </div>
      {names.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {names.map((entry) => (
            <li
              key={`${entry.kind}-${entry.name}`}
              className={`inline-flex items-center gap-1.5 rounded-full py-0.5 pr-2.5 pl-1 ring-1 ring-inset ${KIND_TONE[entry.kind]}`}
            >
              <span className="rounded-full bg-surface px-1.5 text-[10px] font-bold">{entry.kind}</span>
              <code className="font-mono text-[12px]">{entry.name}</code>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
