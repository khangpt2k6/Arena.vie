import { FixPanel } from './FixPanel'
import { CritterGif } from './CritterGif'
import { SEVERITY_CLASS, SEVERITY_LABEL, scoreLabel } from '../lib/analysis'
import type { AnalysisResult, FixReport } from '../lib/analysis'

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border border-line px-3 py-2">
      <div className="text-[11px] text-muted">{label}</div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums text-ink">{value}</div>
    </div>
  )
}

function scoreTone(score: number): string {
  if (score >= 85) return 'text-easy'
  if (score >= 65) return 'text-medium'
  return 'text-hard'
}

export function AnalysisPanel({
  result,
  running,
  fix,
  bugsDeclared = 0,
}: {
  result: AnalysisResult | null
  running: boolean
  /** Present only on a debug problem, where the design below was handed over. */
  fix?: FixReport
  bugsDeclared?: number
}) {
  return (
    <div className="px-4 py-3">
      {fix && (
        <div className="mb-3 space-y-2">
          <FixPanel report={fix} bugsDeclared={bugsDeclared} />
          <p className="text-[13px] text-muted">
            The design report below describes the whole file, most of which was handed to you.
          </p>
        </div>
      )}

      {!result && !running && (
        <div className="animate-fade-up flex flex-col items-center gap-1 py-6">
          <CritterGif name="giraffe-peek" alt="" width={148} />
          <p className="text-center text-sm text-muted">
            No analysis yet. Hit Analyze design to see how your classes are shaped.
          </p>
        </div>
      )}

      {running && !result && (
        <div className="space-y-2 py-6">
          <div className="mx-auto h-2 w-40 animate-pulse rounded-full bg-surface-alt" />
          <div className="mx-auto h-2 w-56 animate-pulse rounded-full bg-surface-alt" />
        </div>
      )}

      {result && !result.ok && (
        <div className="animate-fade-up rounded-lg bg-hard/10 px-3 py-2 text-[13px] text-hard">
          {result.error}
        </div>
      )}

      {result?.ok && (
        <div className="stagger space-y-4">
          <div className="flex items-center gap-4 rounded-xl border border-line bg-surface-alt px-4 py-3">
            <div className={`text-3xl font-semibold tabular-nums ${scoreTone(result.score)}`}>
              {result.score}
            </div>
            <div className="flex-1">
              <div className="text-sm font-medium text-ink">{scoreLabel(result.score)}</div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line">
                <div
                  className="animate-bar-grow h-full rounded-full bg-brand"
                  style={{ width: `${result.score}%` }}
                />
              </div>
              <div className="mt-1 text-[11px] text-muted">
                Starts at 100 and drops for every design smell found
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Metric label="Classes" value={result.metrics.classes} />
            <Metric label="Methods" value={result.metrics.methods} />
            <Metric label="Methods per class" value={result.metrics.averageMethodsPerClass} />
            <Metric label="Code lines" value={result.metrics.effectiveLines} />
            <Metric label="Inheritance depth" value={result.metrics.maxInheritanceDepth} />
            <Metric label="Loose functions" value={result.metrics.moduleFunctions} />
          </div>

          <div>
            <div className="mb-2 text-xs font-medium text-muted">
              Design smells ({result.issues.length})
            </div>
            {result.issues.length === 0 ? (
              <p className="rounded-lg bg-easy/10 px-3 py-2 text-[13px] text-easy">
                Nothing worth flagging. The structure reads clean.
              </p>
            ) : (
              <ul className="stagger space-y-2">
                {result.issues.map((issue) => (
                  <li
                    key={`${issue.rule}-${issue.line}-${issue.title}`}
                    className="rounded-lg border border-line px-3 py-2 transition-colors hover:bg-surface-alt"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${SEVERITY_CLASS[issue.severity]}`}
                      >
                        {SEVERITY_LABEL[issue.severity]}
                      </span>
                      <span className="text-[13px] font-medium text-ink">{issue.title}</span>
                      <span className="text-[11px] text-muted">line {issue.line}</span>
                    </div>
                    <p className="mt-1 text-[12px] leading-5 text-ink-soft">{issue.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {result.classes.length > 0 && (
            <div>
              <div className="mb-2 text-xs font-medium text-muted">Class map</div>
              <div className="overflow-x-auto rounded-lg border border-line">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-line bg-surface-alt text-left text-muted">
                      <th className="px-3 py-1.5 font-medium">Class</th>
                      <th className="px-3 py-1.5 font-medium">Extends</th>
                      <th className="px-3 py-1.5 font-medium">Methods</th>
                      <th className="px-3 py-1.5 font-medium">Attributes</th>
                      <th className="px-3 py-1.5 font-medium">Lines</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.classes.map((entry) => (
                      <tr
                        key={entry.name}
                        className="row-hover border-b border-line last:border-0 hover:bg-surface-alt"
                      >
                        <td className="px-3 py-1.5 font-medium text-ink">{entry.name}</td>
                        <td className="px-3 py-1.5 text-muted">
                          {entry.bases.length > 0 ? entry.bases.join(', ') : 'object'}
                        </td>
                        <td className="px-3 py-1.5 text-ink-soft">
                          {entry.methods.length}
                          <span className="text-muted"> ({entry.publicMethods.length} public)</span>
                        </td>
                        <td className="px-3 py-1.5 text-ink-soft">
                          {entry.attributes.length}
                          <span className="text-muted">
                            {' '}
                            ({entry.privateAttributes.length} internal)
                          </span>
                        </td>
                        <td className="px-3 py-1.5 tabular-nums text-ink-soft">{entry.lines}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
