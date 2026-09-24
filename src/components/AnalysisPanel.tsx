import type { CSSProperties } from 'react'
import { FixPanel } from './FixPanel'
import { CritterGif } from './CritterGif'
import { ConsoleEmpty } from './ConsoleEmpty'
import { SEVERITY_CLASS, SEVERITY_LABEL, scoreLabel } from '../lib/analysis'
import type { AnalysisResult, FixReport } from '../lib/analysis'

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-xl bg-surface-alt/70 px-3 py-2 ring-1 ring-inset ring-line">
      <div className="text-[11px] font-semibold text-muted">{label}</div>
      <div className="mt-0.5 text-[18px] font-extrabold tabular-nums tracking-[-0.02em] text-ink">{value}</div>
    </div>
  )
}

function scoreTone(score: number): string {
  if (score >= 85) return 'text-easy'
  if (score >= 65) return 'text-medium'
  return 'text-hard'
}

/** The design score as a ring that draws itself in. The ring takes the tone's colour through currentColor. */
function ScoreRing({ score }: { score: number }) {
  const value = Math.max(0, Math.min(100, score))
  return (
    <div className={`relative grid h-[68px] w-[68px] shrink-0 place-items-center ${scoreTone(score)}`}>
      <svg viewBox="0 0 68 68" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="34" cy="34" r="29" fill="none" stroke="var(--color-line)" strokeWidth="6" />
        <circle
          cx="34"
          cy="34"
          r="29"
          fill="none"
          stroke="currentColor"
          strokeWidth="6"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100"
          strokeDashoffset={100 - value}
          className="animate-ring-draw"
          style={{ '--ring-from': 100 } as CSSProperties}
        />
      </svg>
      <span className="text-[22px] font-extrabold tabular-nums tracking-[-0.03em]">{score}</span>
    </div>
  )
}

export function AnalysisPanel({
  result,
  running,
  fix,
  bugsDeclared = 0,
  onAnalyze,
}: {
  result: AnalysisResult | null
  running: boolean
  /** Present only on a debug problem, where the design below was handed over. */
  fix?: FixReport
  bugsDeclared?: number
  /** Offered on the empty state, so the first analysis is one press away. */
  onAnalyze?: () => void
}) {
  return (
    <div className="px-4 py-3.5">
      {fix && (
        <div className="mb-3 space-y-2">
          <FixPanel report={fix} bugsDeclared={bugsDeclared} />
        </div>
      )}

      {!result && !running && (
        <ConsoleEmpty
          title="No analysis yet"
          art={<CritterGif name="giraffe-peek" alt="" width={104} />}
          action={
            onAnalyze && (
              <button type="button" onClick={onAnalyze} className="btn-brand press">
                Analyze design
              </button>
            )
          }
        />
      )}

      {running && !result && (
        <div className="space-y-4 py-3" aria-label="Analyzing">
          <div className="flex items-center gap-4">
            <div className="skeleton h-[68px] w-[68px] rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-3 w-32" />
              <div className="skeleton h-2 w-48" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="skeleton h-[58px] rounded-xl" />
            ))}
          </div>
        </div>
      )}

      {result && !result.ok && (
        <div className="animate-fade-up rounded-xl bg-hard/[0.07] px-3 py-2 text-[13px] text-hard ring-1 ring-inset ring-hard/20">
          {result.error}
        </div>
      )}

      {result?.ok && (
        <div className="stagger space-y-4">
          <div className="flex items-center gap-4">
            <ScoreRing score={result.score} />
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Design score</div>
              <div className="mt-0.5 text-[16px] font-bold text-ink">{scoreLabel(result.score)}</div>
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
            <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">
              Design smells
              <span className="chip py-0 text-[10px]">{result.issues.length}</span>
            </div>
            {result.issues.length === 0 ? (
              <p className="rounded-xl bg-easy/[0.08] px-3 py-2 text-[13px] font-semibold text-easy ring-1 ring-inset ring-easy/25">
                No smells found.
              </p>
            ) : (
              <ul className="stagger space-y-2">
                {result.issues.map((issue) => (
                  <li
                    key={`${issue.rule}-${issue.line}-${issue.title}`}
                    className="rounded-xl px-3 py-2.5 ring-1 ring-inset ring-line transition-colors hover:bg-surface-alt/60"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${SEVERITY_CLASS[issue.severity]}`}
                      >
                        {SEVERITY_LABEL[issue.severity]}
                      </span>
                      <span className="text-[13px] font-semibold text-ink">{issue.title}</span>
                      <span className="ml-auto font-mono text-[11px] text-muted">L{issue.line}</span>
                    </div>
                    <p className="mt-1 text-[12px] leading-5 text-ink-soft">{issue.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {result.classes.length > 0 && (
            <div>
              <div className="mb-2 text-[11px] font-bold uppercase tracking-[0.08em] text-muted">Class map</div>
              <div className="overflow-x-auto rounded-xl ring-1 ring-inset ring-line">
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="border-b border-line bg-surface-alt/70 text-left text-[11px] text-muted">
                      <th className="px-3 py-2 font-semibold">Class</th>
                      <th className="px-3 py-2 font-semibold">Extends</th>
                      <th className="px-3 py-2 font-semibold">Methods</th>
                      <th className="px-3 py-2 font-semibold">Attributes</th>
                      <th className="px-3 py-2 font-semibold">Lines</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.classes.map((entry) => (
                      <tr
                        key={entry.name}
                        className="row-hover border-b border-line last:border-0 hover:bg-surface-alt/60"
                      >
                        <td className="px-3 py-1.5 font-mono font-semibold text-ink">{entry.name}</td>
                        <td className="px-3 py-1.5 font-mono text-muted">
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
