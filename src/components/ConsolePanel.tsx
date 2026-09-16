import { useEffect, useState } from 'react'
import type { ComponentType } from 'react'
import type { CaseResult, JudgeResult, SubmissionStatus } from '../lib/judge'
import type { AnalysisResult, FixReport } from '../lib/analysis'
import type { TestCase } from '../problems/types'
import type { SubmissionRecord } from '../lib/storage'
import { AnalysisPanel } from './AnalysisPanel'
import { SubmissionsPanel } from './SubmissionsPanel'
import { StepTable, buildRows, buildReport } from './StepTable'
import { DuckMascot } from './DuckMascot'
import { AnalysisIcon, ResultIcon, SubmissionsIcon, TestcaseIcon } from './icons'

type Tab = 'cases' | 'result' | 'submissions' | 'analysis'

const TAB_LABEL: Record<Tab, string> = {
  cases: 'Testcase',
  result: 'Result',
  submissions: 'Submissions',
  analysis: 'Analysis',
}

const TAB_ICON: Record<Tab, ComponentType<{ className?: string }>> = {
  cases: TestcaseIcon,
  result: ResultIcon,
  submissions: SubmissionsIcon,
  analysis: AnalysisIcon,
}

const STATUS_TEXT: Record<SubmissionStatus, string> = {
  accepted: 'Accepted',
  'wrong-answer': 'Wrong answer',
  'runtime-error': 'Runtime error',
  timeout: 'Time limit exceeded',
  'not-supported': 'Language not supported yet',
}

const STATUS_CLASS: Record<SubmissionStatus, string> = {
  accepted: 'text-easy',
  'wrong-answer': 'text-hard',
  'runtime-error': 'text-hard',
  timeout: 'text-hard',
  'not-supported': 'text-medium',
}

const CASE_TONE: Record<CaseResult['status'], string> = {
  passed: 'bg-easy',
  failed: 'bg-hard',
  error: 'bg-hard',
  timeout: 'bg-medium',
}

function Block({ label, body, tone }: { label: string; body: string; tone?: 'bad' }) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-medium text-muted">{label}</div>
      <pre
        className={`overflow-x-auto whitespace-pre-wrap break-words rounded-lg px-3 py-2 font-mono text-[12px] leading-5 ${
          tone === 'bad'
            ? 'border-l-2 border-hard/50 bg-hard/5 text-hard'
            : 'bg-surface-alt text-ink'
        }`}
      >
        {body.length > 0 ? body : ' '}
      </pre>
    </div>
  )
}

interface Props {
  samples: TestCase[]
  /** Multi level problems label each case with its level. */
  tiered: boolean
  result: JudgeResult | null
  running: boolean
  /** Cases that have finished while a run is still in flight. */
  liveCases: CaseResult[]
  progressLabel: string
  analysis: AnalysisResult | null
  analysisRunning: boolean
  fix?: FixReport
  bugsDeclared?: number
  onAnalyze: () => void
  history: SubmissionRecord[]
  onRestore: (code: string) => void
}

export function ConsolePanel({
  samples,
  tiered,
  result,
  running,
  liveCases,
  progressLabel,
  analysis,
  analysisRunning,
  fix,
  bugsDeclared,
  onAnalyze,
  history,
  onRestore,
}: Props) {
  const [tab, setTab] = useState<Tab>('cases')
  const [sampleIndex, setSampleIndex] = useState(0)
  const [resultIndex, setResultIndex] = useState(0)
  const [runSeq, setRunSeq] = useState(0)

  useEffect(() => {
    if (!result) return
    setTab('result')
    const firstBad = result.cases.findIndex((entry) => entry.status !== 'passed')
    setResultIndex(firstBad >= 0 ? firstBad : 0)
    // The hop and the slump both run once. Remounting the duck on a fresh
    // verdict is what lets the second run react as loudly as the first.
    setRunSeq((n) => n + 1)
  }, [result])

  useEffect(() => {
    if (analysisRunning) setTab('analysis')
  }, [analysisRunning])

  useEffect(() => {
    if (running) setTab('result')
  }, [running])

  const sample = samples[Math.min(sampleIndex, Math.max(samples.length - 1, 0))]
  const selected = result?.cases[Math.min(resultIndex, Math.max(result.cases.length - 1, 0))]

  return (
    <div className="flex h-full flex-col bg-surface">
      <div className="flex shrink-0 items-center gap-1 border-b border-line px-3">
        {(Object.keys(TAB_LABEL) as Tab[]).map((key) => {
          const Icon = TAB_ICON[key]
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`tab press flex items-center gap-1.5 ${tab === key ? 'tab-active' : ''}`}
            >
              <Icon />
              {TAB_LABEL[key]}
              {key === 'result' && result && (
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    result.status === 'accepted' ? 'bg-easy' : 'bg-hard'
                  }`}
                />
              )}
              {key === 'submissions' && history.length > 0 && (
                <span className="tabular-nums text-[11px] text-muted">{history.length}</span>
              )}
            </button>
          )
        })}

        <div className="ml-auto flex items-center gap-3 pr-1">
          {running && (
            <span className="animate-slide-in flex items-center gap-2 text-xs text-muted">
              <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
              {progressLabel}
            </span>
          )}
          {tab === 'analysis' && (
            <button
              type="button"
              onClick={onAnalyze}
              disabled={analysisRunning}
              className="btn-outline press px-2.5 py-1 text-xs"
            >
              {analysisRunning ? 'Reading your code' : 'Analyze design'}
            </button>
          )}
        </div>
      </div>

      <div key={tab} className="animate-fade-up min-h-0 flex-1 overflow-y-auto">
        {tab === 'cases' && (
          <div className="space-y-3 px-4 py-3">
            <div className="flex flex-wrap gap-1">
              {samples.map((entry, index) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => setSampleIndex(index)}
                  className={`press rounded-lg px-2.5 py-1.5 text-[12px] font-medium ${
                    index === sampleIndex
                      ? 'bg-surface-alt text-ink'
                      : 'text-muted hover:bg-surface-alt'
                  }`}
                >
                  Case {index + 1}
                </button>
              ))}
            </div>
            {sample && (
              <div key={sample.id} className="animate-fade-up space-y-2">
                <div className="text-[12px] text-muted">
                  {tiered ? `Level ${sample.level} · ${sample.name}` : sample.name}
                </div>
                {sample.steps ? (
                  <StepTable rows={buildRows(sample.steps)} showActual={false} />
                ) : (
                  <>
                    <Block label="Input" body={sample.input} />
                    <Block label="Expected output" body={sample.expected} />
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'result' && (
          <div className="px-4 py-3">
            {running ? (
              <div className="animate-fade-up space-y-3 py-4">
                <div className="flex items-center gap-3 text-sm text-ink">
                  <DuckMascot state="running" size={44} />
                  <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
                  {progressLabel || 'Judging'}
                </div>
                <div className="judging-bar h-1 overflow-hidden rounded-full bg-surface-alt" />
                {liveCases.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {liveCases.map((entry, index) => (
                      <span
                        key={entry.test.id}
                        className="animate-pop-in flex items-center gap-1.5 rounded-lg bg-surface-alt px-2.5 py-1.5 text-[12px] font-medium text-ink"
                        style={{ animationDelay: `${Math.min(index, 8) * 20}ms` }}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${CASE_TONE[entry.status]}`} />
                        Case {index + 1}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ) : !result ? (
              <div className="animate-fade-up flex flex-col items-center gap-2 py-6">
                <DuckMascot state="idle" size={78} />
                <p className="text-center text-sm text-muted">
                  Hit Run to try the sample tests, or Submit to run the full suite.
                  <br />
                  <span className="text-[12px]">
                    print() is safe here. It shows up as Stdout and never affects judging.
                  </span>
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="animate-fade-up flex flex-wrap items-center gap-3">
                  <DuckMascot
                    key={runSeq}
                    state={result.status === 'accepted' ? 'pass' : 'fail'}
                    size={40}
                  />
                  <span className={`text-base font-semibold ${STATUS_CLASS[result.status]}`}>
                    {STATUS_TEXT[result.status]}
                  </span>
                  <span className="text-[13px] tabular-nums text-muted">
                    {result.passed}/{result.total} tests passed
                  </span>
                  {result.notRun > 0 && (
                    <span className="text-[13px] text-medium">
                      {result.notRun} not run, stopped after the timeout
                    </span>
                  )}
                  <span className="text-[13px] tabular-nums text-muted">
                    {result.totalTimeMs} ms
                  </span>
                  {result.levelsCleared > 0 && (
                    <span className="chip animate-pop-in">
                      Level {result.levelsCleared} cleared
                    </span>
                  )}
                </div>

                <div className="h-1 overflow-hidden rounded-full bg-surface-alt">
                  <div
                    className={`animate-bar-grow h-full rounded-full ${
                      result.status === 'accepted' ? 'bg-easy' : 'bg-hard'
                    }`}
                    style={{
                      width: `${result.total > 0 ? (result.passed / result.total) * 100 : 0}%`,
                    }}
                  />
                </div>

                {result.cases.length > 0 && (
                  <div className="flex flex-wrap gap-1 border-b border-line pb-2">
                    {result.cases.map((entry, index) => (
                      <button
                        key={entry.test.id}
                        type="button"
                        onClick={() => setResultIndex(index)}
                        className={`press flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium ${
                          index === resultIndex
                            ? 'bg-surface-alt text-ink'
                            : 'text-muted hover:bg-surface-alt'
                        }`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${CASE_TONE[entry.status]}`} />
                        Case {index + 1}
                      </button>
                    ))}
                  </div>
                )}

                {selected && (
                  <div key={selected.test.id} className="animate-fade-up space-y-2">
                    <div className="text-[12px] text-muted">
                      {tiered ? `Level ${selected.test.level} · ` : ''}
                      {selected.test.name} · {selected.timeMs} ms
                    </div>
                    {selected.stderr && <Block label="Error" body={selected.stderr} tone="bad" />}
                    {selected.debug && (
                      <Block label="Stdout from your code, not judged" body={selected.debug} />
                    )}
                    {selected.test.steps ? (
                      <>
                        {(() => {
                          const { rows, lineDelta, stoppedAt, lastGood } = buildReport(
                            selected.test.steps,
                            selected.actual,
                          )
                          const bad = rows.find((row) => row.diverged)
                          const stopped = rows.some((row) => row.unchecked)
                          const cut = stoppedAt
                            ? rows.find((row) => row.index === stoppedAt)
                            : undefined
                          const worked = lastGood
                            ? rows.find((row) => row.index === lastGood)
                            : undefined
                          return (
                            <>
                              {/*
                                A run that stopped and a run that answered wrong
                                are different accusations, and the command left
                                without its output is usually not the broken
                                one. Naming the last command that did finish is
                                what narrows the search, so it is said first and
                                said separately.
                              */}
                              {cut && (
                                <div className="rounded-lg bg-hard/10 px-3 py-2 text-[12px] text-hard">
                                  <p>
                                    Your run stopped during command {cut.index},{' '}
                                    <span className="font-mono">{cut.cmd}</span>, which never
                                    printed.
                                  </p>
                                  <p className="mt-1 text-ink-soft">
                                    {worked ? (
                                      <>
                                        Command {worked.index},{' '}
                                        <span className="font-mono">{worked.cmd}</span>, was the
                                        last one to print what it should. The fault is at or
                                        between those two.
                                      </>
                                    ) : (
                                      <>
                                        Nothing printed before it, so no command here is confirmed
                                        working.
                                      </>
                                    )}
                                    {selected.stderr ? ' The error above says what threw.' : ''}
                                  </p>
                                </div>
                              )}
                              {bad && (
                                <div className="rounded-lg bg-hard/10 px-3 py-2 text-[12px] text-hard">
                                  <p>
                                    First mismatch at command {bad.index},{' '}
                                    <span className="font-mono">{bad.cmd}</span>
                                  </p>
                                  {/* Without this the reader sees a column of
                                      "not compared" and reads it as the judge
                                      giving up, when it is the judge refusing
                                      to accuse a command it can no longer line
                                      its output up with. */}
                                  {stopped && (
                                    <p className="mt-1 text-ink-soft">
                                      Commands below it are not compared. Steps are matched to your
                                      output by counting lines, so the first wrong line count moves
                                      every line after it into the wrong row.
                                      {lineDelta !== 0 && (
                                        <>
                                          {' '}
                                          You printed{' '}
                                          <span className="font-mono">{Math.abs(lineDelta)}</span>{' '}
                                          line{Math.abs(lineDelta) === 1 ? '' : 's'}{' '}
                                          {lineDelta > 0 ? 'more' : 'fewer'} than expected.
                                        </>
                                      )}
                                    </p>
                                  )}
                                </div>
                              )}
                              <StepTable rows={rows} showActual />
                            </>
                          )
                        })()}
                      </>
                    ) : (
                      <>
                        <Block label="Input" body={selected.test.input} />
                        <Block label="Expected output" body={selected.test.expected} />
                        <Block label="Your output" body={selected.actual} />
                      </>
                    )}
                  </div>
                )}

                {result.status === 'not-supported' && (
                  <p className="text-[13px] text-ink-soft">
                    This problem has no judge for the selected language yet. Switch to Python.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'submissions' && (
          <SubmissionsPanel history={history} tiered={tiered} onRestore={onRestore} />
        )}

        {tab === 'analysis' && (
          <AnalysisPanel
            result={analysis}
            running={analysisRunning}
            fix={fix}
            bugsDeclared={bugsDeclared}
          />
        )}
      </div>
    </div>
  )
}
