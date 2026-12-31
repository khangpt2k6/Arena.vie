import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { CaseResult, JudgeResult, SubmissionStatus } from '../lib/judge'
import type { AnalysisResult, FixReport } from '../lib/analysis'
import type { LeetCodeSpec, RoundFormat, TestCase } from '../problems/types'
import { codeBlock, handleCodeCopy, highlightPython } from '../lib/highlight'
import { LeetCodeInput } from './LeetCodeInput'
import type { CustomCase } from '../lib/judge'
import { levelSpec } from '../problems/leetcode'
import type { SubmissionRecord } from '../lib/storage'
import { AnalysisPanel } from './AnalysisPanel'
import { SubmissionsPanel } from './SubmissionsPanel'
import { StepTable, buildRows, buildReport } from './StepTable'
import { RunOwl } from './Owl'
import { ScoreRing } from './ui/ScoreRing'
import { PanelTabs, panelId, tabId } from './PanelTabs'
import type { PanelTab } from './PanelTabs'
import { AnalysisIcon, ResultIcon, SubmissionsIcon, TestcaseIcon } from './icons'

type Tab = 'cases' | 'result' | 'submissions' | 'analysis' | 'tests' | 'output'

/** What `python solution.py` printed, for a pad's Run file. */
export interface FileRun {
  output: string
  error: string
  timeMs: number
  timedOut: boolean
}

/** Block labels, in the words each editor uses. HackerRank says stdin and stdout. */
const LABELS: Record<RoundFormat, { input: string; expected: string; actual: string; debug: string }> = {
  leetcode: { input: 'Input', expected: 'Expected output', actual: 'Your output', debug: 'Stdout (not judged)' },
  coderpad: { input: 'Input', expected: 'Expected output', actual: 'Your output', debug: 'Stdout (not judged)' },
  hackerrank: {
    input: 'Input (stdin)',
    expected: 'Expected Output',
    actual: 'Your Output (stdout)',
    debug: 'Debug output (print, not judged)',
  },
}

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

/** The verdict card's tint, one per outcome. */
const STATUS_CARD: Record<SubmissionStatus, string> = {
  accepted: 'bg-easy/[0.07] ring-easy/25',
  'wrong-answer': 'bg-hard/[0.06] ring-hard/25',
  'runtime-error': 'bg-hard/[0.06] ring-hard/25',
  timeout: 'bg-hard/[0.06] ring-hard/25',
  'not-supported': 'bg-medium/[0.07] ring-medium/25',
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
      <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.06em] text-muted">{label}</div>
      <pre
        className={`overflow-x-auto whitespace-pre-wrap break-words rounded-xl px-3 py-2 font-mono text-[12px] leading-5 ${
          tone === 'bad'
            ? 'bg-hard/[0.06] text-hard shadow-[inset_2px_0_0_var(--color-hard)] ring-1 ring-inset ring-hard/20'
            : 'bg-surface-alt text-ink ring-1 ring-inset ring-line'
        }`}
      >
        {body.length > 0 ? body : ' '}
      </pre>
    </div>
  )
}

/** A case switcher pill. The open one is ink; a dot carries the verdict. */
function CasePill({
  on,
  onClick,
  tone,
  children,
}: {
  on: boolean
  onClick: () => void
  tone?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`press inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold tabular-nums ${
        on ? 'bg-brand-soft text-ink ring-1 ring-inset ring-brand-ring' : 'bg-surface-alt text-ink-soft ring-1 ring-inset ring-line hover:text-ink hover:ring-line-strong'
      }`}
    >
      {tone && <span className={`h-1.5 w-1.5 rounded-full ${tone}`} />}
      {children}
    </button>
  )
}

/** Failing pills shown before the row folds. A wall of 44 pills buries the ones that matter. */
const FOLD_CAP = 8

/** Folds the case pills down to the failures, or opens them all. */
function FoldPill({ open, onClick, children }: { open: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-expanded={open}
      className="press inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[12px] font-semibold tabular-nums text-muted border border-dashed border-line-strong hover:bg-surface-alt hover:text-ink"
    >
      {children}
      <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} fill="none" aria-hidden>
        <path d="m4.5 6.5 3.5 3.5 3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-grid h-6 min-w-6 place-items-center rounded-md border border-line border-b-2 bg-surface px-1.5 font-sans text-[11px] font-semibold text-ink-soft">
      {children}
    </kbd>
  )
}

interface Props {
  samples: TestCase[]
  /** Multi level problems label each case with its level. */
  tiered: boolean
  /** What a level is called on this problem. A classic problem has parts. */
  levelNoun?: string
  result: JudgeResult | null
  running: boolean
  /** Cases that have finished while a run is still in flight. */
  liveCases: CaseResult[]
  /** Cases the run in flight will judge, once the judge knows. 0 before that. */
  caseTotal?: number
  progressLabel: string
  analysis: AnalysisResult | null
  analysisRunning: boolean
  fix?: FixReport
  bugsDeclared?: number
  onAnalyze: () => void
  history: SubmissionRecord[]
  onRestore: (code: string) => void
  /** Set on a LeetCode format problem, so inputs show as `name = value`. */
  leetcode?: LeetCodeSpec
  /** Testcases the solver added; Run judges them against the reference. */
  custom?: CustomCase[]
  onCustom?: (next: CustomCase[]) => void
  activeLevel?: number
  /** The editor the round hands over. Python only; any other language reads as `leetcode`. */
  format?: RoundFormat
  /** A pad's test file, every visible case as an assert, shown read only with a copy button. */
  padTests?: string
  /** The last `python solution.py`, and whether one is running. */
  fileRun?: FileRun | null
  fileRunning?: boolean
  /** Folded down to the tab bar. Picking a tab opens it again. */
  collapsed?: boolean
  /** Shows the fold button. Without it the console is always open. */
  onCollapsedChange?: (next: boolean) => void
}

const NEWLINE = String.fromCharCode(10)

/** What a custom input line holds, so the editor can say which value goes where. */
function inputHint(spec: LeetCodeSpec | undefined, level: number): string {
  if (!spec) return 'Same format as the sample input.'
  const entry = levelSpec(spec, level)
  if (entry.kind === 'function') {
    return `One JSON value per line: ${entry.params.map((param) => param.name).join(', ')}.`
  }
  return 'Two JSON lines: the operations array, then the arguments array.'
}

export function ConsolePanel({
  samples,
  tiered,
  levelNoun = 'Level',
  result,
  running,
  liveCases,
  caseTotal = 0,
  progressLabel,
  analysis,
  analysisRunning,
  fix,
  bugsDeclared,
  onAnalyze,
  history,
  onRestore,
  leetcode,
  custom = [],
  onCustom,
  activeLevel = 1,
  format = 'leetcode',
  padTests,
  fileRun,
  fileRunning = false,
  collapsed = false,
  onCollapsedChange,
}: Props) {
  const labels = LABELS[format]
  const [tab, setTab] = useState<Tab>('cases')
  const [sampleIndex, setSampleIndex] = useState(0)
  const [resultIndex, setResultIndex] = useState(0)
  const [runSeq, setRunSeq] = useState(0)
  const [allCases, setAllCases] = useState(false)
  const ids = useId()
  const scroller = useRef<HTMLDivElement>(null)

  // A fresh verdict or another case starts at the top, not wherever the last
  // traceback left the scroll.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 })
  }, [result, resultIndex, sampleIndex])

  useEffect(() => {
    if (!result) return
    setTab('result')
    const firstBad = result.cases.findIndex((entry) => entry.status !== 'passed')
    setResultIndex(firstBad >= 0 ? firstBad : 0)
    setAllCases(false)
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

  useEffect(() => {
    if (fileRunning) setTab('output')
  }, [fileRunning])

  const customAt = sampleIndex - samples.length
  const editing = onCustom && customAt >= 0 && customAt < custom.length ? custom[customAt] : null
  const sample = editing ? undefined : samples[Math.min(sampleIndex, Math.max(samples.length - 1, 0))]
  const addCustom = () => {
    if (!onCustom) return
    const base = samples[Math.min(sampleIndex, Math.max(samples.length - 1, 0))]
    const seed = editing ?? (base ? { input: base.input, level: base.level } : { input: '', level: activeLevel })
    onCustom([...custom, { input: seed.input, level: seed.level }])
    setSampleIndex(samples.length + custom.length)
  }
  const removeCustom = (at: number) => {
    if (!onCustom) return
    onCustom(custom.filter((_, index) => index !== at))
    setSampleIndex((was) => (was >= samples.length + at ? Math.max(0, was - 1) : was))
  }
  const selected = result?.cases[Math.min(resultIndex, Math.max(result.cases.length - 1, 0))]

  const tabs: PanelTab<Tab>[] = [
    { key: 'cases', label: 'Testcase', icon: TestcaseIcon },
    {
      key: 'result',
      label: 'Result',
      icon: ResultIcon,
      badge: result ? (
        <span
          className={`animate-pop-in h-1.5 w-1.5 rounded-full ${
            result.status === 'accepted' ? 'bg-easy' : 'bg-hard'
          }`}
        />
      ) : undefined,
    },
    {
      key: 'submissions',
      label: 'Submissions',
      icon: SubmissionsIcon,
      badge:
        history.length > 0 ? (
          <span className="rounded-full bg-surface-alt px-1.5 text-[10px] font-bold tabular-nums text-muted ring-1 ring-inset ring-line">
            {history.length}
          </span>
        ) : undefined,
    },
    { key: 'analysis', label: 'Analysis', icon: AnalysisIcon },
  ]
  // A pad has two more things on screen: the test file it ships, and what
  // running the file printed.
  if (format === 'coderpad' && padTests) {
    tabs.splice(1, 0, { key: 'tests', label: 'test_cases.py', icon: TestcaseIcon })
    tabs.splice(3, 0, {
      key: 'output',
      label: 'Output',
      icon: ResultIcon,
      badge: fileRun ? (
        <span className={`animate-pop-in h-1.5 w-1.5 rounded-full ${fileRun.error ? 'bg-hard' : 'bg-easy'}`} />
      ) : undefined,
    })
  }

  return (
    <div className="flex h-full flex-col bg-surface">
      <PanelTabs
        tabs={tabs}
        value={tab}
        onChange={(next) => {
          setTab(next)
          if (collapsed) onCollapsedChange?.(false)
        }}
        label="Console"
        idBase={ids}
        trailing={
          <>
            {running && (
              <span className="animate-slide-in hidden items-center gap-2 text-[12px] font-medium text-muted sm:flex">
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
                {progressLabel}
              </span>
            )}
            {tab === 'analysis' && (analysis || analysisRunning) && (
              <button
                type="button"
                onClick={onAnalyze}
                disabled={analysisRunning}
                className="btn-outline press h-8 px-3 text-xs"
              >
                {analysisRunning ? 'Analyzing' : 'Analyze again'}
              </button>
            )}
            {onCollapsedChange && (
              <button
                type="button"
                onClick={() => onCollapsedChange(!collapsed)}
                aria-expanded={!collapsed}
                title={collapsed ? 'Show console' : 'Hide console'}
                aria-label={collapsed ? 'Show console' : 'Hide console'}
                className="btn-ghost press h-8 w-8 rounded-lg p-0"
              >
                <svg viewBox="0 0 16 16" className={`h-4 w-4 transition-transform ${collapsed ? 'rotate-180' : ''}`} fill="none" aria-hidden>
                  <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            )}
          </>
        }
      />

      <div
        key={tab}
        ref={scroller}
        id={panelId(ids, tab)}
        role="tabpanel"
        aria-labelledby={tabId(ids, tab)}
        className="animate-fade-up min-h-0 flex-1 overflow-y-auto"
      >
        {tab === 'cases' && (
          <div className="space-y-3 px-4 py-3.5">
            <div className="sticky top-0 z-10 -mx-4 -mt-3.5 flex flex-wrap gap-1.5 border-b border-line bg-surface px-4 pb-2.5 pt-3.5">
              {samples.map((entry, index) => (
                <CasePill key={entry.id} on={index === sampleIndex} onClick={() => setSampleIndex(index)}>
                  Case {index + 1}
                </CasePill>
              ))}
              {onCustom &&
                custom.map((_, index) => {
                  const at = samples.length + index
                  return (
                    <span key={`custom-${index}`} className="group/custom relative inline-flex">
                      <CasePill on={at === sampleIndex} onClick={() => setSampleIndex(at)}>
                        Case {at + 1}
                      </CasePill>
                      <button
                        type="button"
                        onClick={() => removeCustom(index)}
                        aria-label={`Remove case ${at + 1}`}
                        title="Remove this testcase"
                        className="press absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full bg-ink text-[10px] leading-none text-surface opacity-0 shadow-card group-hover/custom:opacity-100 focus-visible:opacity-100"
                      >
                        x
                      </button>
                    </span>
                  )
                })}
              {onCustom && (
                <button
                  type="button"
                  onClick={addCustom}
                  aria-label="Add a testcase"
                  title="Add a testcase (copies the selected one)"
                  className="press inline-grid h-7 w-7 place-items-center rounded-full bg-surface-alt text-[15px] font-semibold text-ink-soft ring-1 ring-inset ring-line hover:text-ink hover:ring-line-strong"
                >
                  +
                </button>
              )}
            </div>
            {editing && onCustom && (
              <div key={`edit-${customAt}`} className="animate-fade-up space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
                  <span className="font-medium">Your testcase</span>
                  <span>{inputHint(leetcode, editing.level)}</span>
                </div>
                <textarea
                  value={editing.input}
                  onChange={(event) =>
                    onCustom(
                      custom.map((entry, index) => (index === customAt ? { ...entry, input: event.target.value } : entry)),
                    )
                  }
                  spellCheck={false}
                  rows={Math.min(10, Math.max(3, editing.input.split(NEWLINE).length + 1))}
                  aria-label="Testcase input"
                  className="w-full resize-y rounded-xl bg-surface-alt px-3 py-2 font-mono text-[12px] leading-5 text-ink outline-none ring-1 ring-inset ring-line focus:ring-brand"
                />
                <p className="text-[12px] text-muted">
                  Run checks your answer against the reference solution on this input.
                </p>
              </div>
            )}
            {sample && (
              <div key={sample.id} className="animate-fade-up space-y-2.5">
                <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
                  {tiered && (
                    <span className="chip bg-brand-soft py-0 text-[11px] text-ink ring-1 ring-inset ring-brand-ring/70">
                      {levelNoun} {sample.level}
                    </span>
                  )}
                  <span className="font-medium">{sample.name}</span>
                </div>
                {sample.steps ? (
                  <StepTable rows={buildRows(sample.steps)} showActual={false} />
                ) : (
                  <>
                    {leetcode ? (
                      <LeetCodeInput test={sample} spec={leetcode} python={format === 'coderpad'} />
                    ) : (
                      <Block label={labels.input} body={sample.input} />
                    )}
                    <Block label={labels.expected} body={sample.expected} />
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'result' && (
          <div className="px-4 py-3.5">
            {running ? (
              <div className="animate-fade-up space-y-3 py-2">
                <div className="flex items-center gap-3">
                  <RunOwl state="running" size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold text-ink">Grading</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12px] tabular-nums text-muted">
                      <span>{progressLabel || 'Judging'}</span>
                      {liveCases.some((entry) => entry.status !== 'passed') && (
                        <span className="font-semibold text-hard">
                          {liveCases.filter((entry) => entry.status !== 'passed').length} failing so far
                        </span>
                      )}
                    </div>
                  </div>
                  <ScoreRing
                    live
                    passed={liveCases.length}
                    total={caseTotal}
                    label={caseTotal > 0 ? `${Math.round((liveCases.length / caseTotal) * 100)}%` : ''}
                    className="h-12 w-12"
                  />
                </div>
                {/* The same strip the verdict shows, filling cell by cell as
                    cases land, so a run reads as progress and not a pill wall. */}
                {caseTotal > 0 ? (
                  <div className="flex h-1.5 gap-[2px] overflow-hidden rounded-full" aria-hidden="true">
                    {Array.from({ length: caseTotal }, (_, index) => {
                      const entry = liveCases[index]
                      return (
                        <span
                          key={index}
                          className={`min-w-[2px] flex-1 transition-colors duration-200 ${
                            entry ? CASE_TONE[entry.status] : 'bg-line'
                          }`}
                        />
                      )
                    })}
                  </div>
                ) : (
                  <div className="judging-bar h-1.5 overflow-hidden rounded-full bg-surface-alt" />
                )}
              </div>
            ) : !result ? (
              <div className="animate-fade-up flex flex-col items-center gap-3 py-5">
                <RunOwl state="idle" size={72} />
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[12px] font-semibold text-muted">
                  <span className="flex items-center gap-1">
                    <Kbd>Ctrl</Kbd>
                    <Kbd>Enter</Kbd>
                    <span className="ml-1">Run</span>
                  </span>
                  <span className="flex items-center gap-1">
                    <Kbd>Ctrl</Kbd>
                    <Kbd>Shift</Kbd>
                    <Kbd>Enter</Kbd>
                    <span className="ml-1">Submit</span>
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                {/* The verdict and the case pills stay pinned while a long
                    traceback scrolls under them, so switching cases never
                    means scrolling back up first. */}
                <div className="sticky top-0 z-10 -mx-4 -mt-3.5 space-y-3 border-b border-line bg-surface px-4 pb-3 pt-3.5">
                <div
                  className={`animate-fade-up flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-3 py-2 ring-1 ring-inset ${STATUS_CARD[result.status]}`}
                >
                  <RunOwl
                    key={runSeq}
                    state={result.status === 'accepted' ? 'pass' : 'fail'}
                    size={40}
                  />
                  <div className="min-w-0">
                    <div
                      className={`text-[19px] font-extrabold leading-6 tracking-[-0.02em] ${STATUS_CLASS[result.status]}`}
                    >
                      {STATUS_TEXT[result.status]}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[12px] tabular-nums text-muted">
                      <span>
                        <span className="font-bold text-ink">{result.passed}</span>/{result.total} passed
                      </span>
                      <span>{result.totalTimeMs} ms</span>
                      {result.notRun > 0 && (
                        <span className="font-semibold text-medium">{result.notRun} not run (timeout)</span>
                      )}
                    </div>
                  </div>
                  <div className="ml-auto flex items-center gap-3">
                    {tiered && result.levelsCleared > 0 && (
                      <span className="chip animate-pop-in bg-brand text-on-brand">
                        {levelNoun} {result.levelsCleared} cleared
                      </span>
                    )}
                    {result.total > 0 && (
                      <ScoreRing
                        key={runSeq}
                        passed={result.passed}
                        total={result.total}
                        label={`${Math.round((result.passed / result.total) * 100)}%`}
                        className="h-12 w-12"
                      />
                    )}
                  </div>
                </div>

                {/* One cell per case, in order, so where the failures sit reads at a glance. */}
                {result.cases.length > 0 ? (
                  <div className="flex h-1.5 gap-[2px] overflow-hidden rounded-full" aria-hidden="true">
                    {result.cases.map((entry, index) => (
                      <span
                        key={entry.test.id}
                        className={`animate-fade-up min-w-[2px] flex-1 ${CASE_TONE[entry.status]}`}
                        style={{ animationDelay: `${Math.min(index, 30) * 12}ms` }}
                      />
                    ))}
                    {Array.from({ length: result.notRun }, (_, index) => (
                      <span key={`skip-${index}`} className="min-w-[2px] flex-1 bg-line" />
                    ))}
                  </div>
                ) : (
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-alt">
                    <div
                      className={`animate-bar-grow h-full rounded-full ${
                        result.status === 'accepted' ? 'bg-easy' : 'bg-hard'
                      }`}
                      style={{
                        width: `${result.total > 0 ? (result.passed / result.total) * 100 : 0}%`,
                      }}
                    />
                  </div>
                )}

                {result.cases.length > 0 &&
                  (() => {
                    // Folded, the row is the failures only, so 44 pills do not
                    // push the case itself off the panel. Open shows them all.
                    const bad = result.cases.flatMap((entry, index) => (entry.status === 'passed' ? [] : [index]))
                    const folded = bad.slice(0, FOLD_CAP)
                    const hidden = result.cases.length - folded.length
                    const shown = allCases ? result.cases.map((_, index) => index) : folded
                    return (
                      <div className="flex flex-wrap gap-1.5">
                        {shown.map((index) => (
                          <CasePill
                            key={result.cases[index].test.id}
                            on={index === resultIndex}
                            onClick={() => setResultIndex(index)}
                            tone={CASE_TONE[result.cases[index].status]}
                          >
                            Case {index + 1}
                          </CasePill>
                        ))}
                        {hidden > 0 && (
                          <FoldPill open={allCases} onClick={() => setAllCases((open) => !open)}>
                            {allCases
                              ? 'Show less'
                              : bad.length > 0
                                ? `+${hidden} more`
                                : `All ${hidden} passed`}
                          </FoldPill>
                        )}
                      </div>
                    )
                  })()}
                </div>

                {selected && (
                  <div key={selected.test.id} className="animate-fade-up space-y-2.5 border-t border-line pt-3">
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-muted">
                      {tiered && (
                        <span className="chip bg-brand-soft py-0 text-[11px] text-ink ring-1 ring-inset ring-brand-ring/70">
                          {levelNoun} {selected.test.level}
                        </span>
                      )}
                      <span className="font-medium text-ink-soft">{selected.test.name}</span>
                      <span className="tabular-nums">{selected.timeMs} ms</span>
                    </div>
                    {selected.stderr && <Block label="Error" body={selected.stderr} tone="bad" />}
                    {selected.debug && (
                      <Block label={labels.debug} body={selected.debug} />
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
                                <div className="rounded-xl bg-hard/[0.07] px-3 py-2 text-[12px] text-hard ring-1 ring-inset ring-hard/20">
                                  <p className="font-semibold">
                                    Stopped at command {cut.index},{' '}
                                    <span className="font-mono">{cut.cmd}</span>
                                  </p>
                                  <p className="mt-1 text-ink-soft">
                                    {worked ? (
                                      <>
                                        Last good: command {worked.index},{' '}
                                        <span className="font-mono">{worked.cmd}</span>.
                                      </>
                                    ) : (
                                      <>Nothing printed before it.</>
                                    )}
                                    {selected.stderr ? ' See the error above.' : ''}
                                  </p>
                                </div>
                              )}
                              {bad && (
                                <div className="rounded-xl bg-hard/[0.07] px-3 py-2 text-[12px] text-hard ring-1 ring-inset ring-hard/20">
                                  <p className="font-semibold">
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
                                      Rows below aren't compared.
                                      {lineDelta !== 0 && (
                                        <>
                                          {' '}
                                          <span className="font-mono">{Math.abs(lineDelta)}</span>{' '}
                                          line{Math.abs(lineDelta) === 1 ? '' : 's'} too{' '}
                                          {lineDelta > 0 ? 'many' : 'few'}.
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
                        {leetcode ? (
                          <LeetCodeInput test={selected.test} spec={leetcode} python={format === 'coderpad'} />
                        ) : (
                          <Block label={labels.input} body={selected.test.input} />
                        )}
                        <Block label={labels.expected} body={selected.test.expected} />
                        <Block label={labels.actual} body={selected.actual} />
                      </>
                    )}
                  </div>
                )}

                {result.status === 'not-supported' && (
                  <p className="text-[13px] text-ink-soft">
                    No judge for this language on this problem. Pick another one from the language menu.
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'tests' && padTests && (
          <div className="space-y-2 px-4 py-3.5">
            <p className="text-[12px] text-muted">
              The visible cases as asserts. Read them, or copy one into your <code>__main__</code> block
              to run it.
            </p>
            <div
              className="prose-problem"
              onClick={(event) => handleCodeCopy(event.target)}
              dangerouslySetInnerHTML={{ __html: codeBlock(highlightPython(padTests)) }}
            />
          </div>
        )}

        {tab === 'output' && (
          <div className="space-y-2.5 px-4 py-3.5">
            <div className="font-mono text-[12px] text-muted">$ python solution.py</div>
            {fileRunning ? (
              <div className="flex items-center gap-2 text-[12px] text-muted">
                <span className="h-2 w-2 animate-pulse rounded-full bg-brand" />
                Running
              </div>
            ) : fileRun ? (
              <>
                <Block label="Stdout" body={fileRun.output} />
                {fileRun.error && <Block label="Error" body={fileRun.error} tone="bad" />}
                <div className="text-[12px] tabular-nums text-muted">
                  {fileRun.timedOut ? 'Stopped: time limit' : `Finished in ${fileRun.timeMs} ms`}
                </div>
              </>
            ) : (
              <p className="text-[13px] text-ink-soft">
                Run file runs <code>solution.py</code> as a script, so your <code>__main__</code> block
                prints here. Run tests judges the cases.
              </p>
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
            onAnalyze={onAnalyze}
          />
        )}
      </div>
    </div>
  )
}
