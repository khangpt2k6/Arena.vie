import { useMemo, useState } from 'react'
import type { CaseOutcome, GradeReport } from '../../lib/room/problem'

/**
 * A graded submission, for everyone in the room.
 *
 * Run tells nobody whether the answer is right. This is the panel that does,
 * so the numbers on it have to be the numbers, including the awkward one: a
 * case the grader could not read is a case that did not run, and it is said
 * out loud rather than rounded into the pass count.
 */

interface Props {
  report: GradeReport | null
  grading: boolean
  /** Cases finished out of cases selected, while it runs. */
  step: { done: number; total: number } | null
  /** What the grader is doing before the first case, eg loading Python. */
  stage: string
  error: string | null
  /** Whether this seat can submit at all, and why not when it cannot. */
  hint: string
  /** The seat colour of whoever submitted, when they are still in the room. */
  byColour?: string
}

/** Rows drawn before the list asks to be opened. 60 cases is a scroll, not a wall. */
const ROW_CAP = 12

/** Lines of one payload drawn inside an expanded case. */
const DIFF_CAP = 40

type Filter = 'all' | 'failed'

function verdictOf(report: GradeReport): { label: string; tone: 'pass' | 'part' | 'fail' } {
  if (report.total === 0) return { label: 'No cases', tone: 'part' }
  if (report.passed === report.total) return { label: 'Accepted', tone: 'pass' }
  if (report.passed === 0) return { label: 'Wrong answer', tone: 'fail' }
  return { label: 'Partly passing', tone: 'part' }
}

function trim(line: string): string {
  return line.replace(/[ \t]+$/, '')
}

/**
 * Line by line, so a failure points at the line that differs instead of
 * handing over two blocks of text and leaving the reading to the room.
 */
function align(expected: string, actual: string) {
  const left = expected.replace(/\r\n/g, '\n').split('\n')
  const right = actual.replace(/\r\n/g, '\n').split('\n')
  const height = Math.max(left.length, right.length)
  const rows: { left: string | null; right: string | null; same: boolean }[] = []
  let first = -1
  for (let index = 0; index < height; index += 1) {
    const a = index < left.length ? left[index] : null
    const b = index < right.length ? right[index] : null
    const same = a !== null && b !== null && trim(a) === trim(b)
    if (!same && first < 0) first = index
    rows.push({ left: a, right: b, same })
  }
  return { rows, first }
}

export function ResultsView({ report, grading, step, stage, error, hint, byColour }: Props) {
  const [filter, setFilter] = useState<Filter>('all')
  const [openAll, setOpenAll] = useState(false)
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  const failures = useMemo(
    () => (report ? report.cases.filter((entry) => !entry.passed).length : 0),
    [report],
  )

  if (grading) {
    const pct = step && step.total > 0 ? Math.round((step.done / step.total) * 100) : null
    return (
      <div className="animate-fade-up space-y-2.5 px-3 py-3">
        <div className="flex items-center gap-2 text-[12px] text-ink">
          <span className="room-dot" data-state="wait" aria-hidden />
          {step ? `Judging case ${step.done} of ${step.total}` : stage || 'Grading'}
        </div>
        {pct === null ? (
          <div className="judging-bar h-[3px] overflow-hidden rounded-full bg-line" />
        ) : (
          <div
            className="h-[3px] overflow-hidden rounded-full bg-line"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-200 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
        )}
        <p className="text-[11px] leading-5 text-muted">
          Every case runs in this browser, one after another. The verdict is broadcast to every
          seat when it lands.
        </p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="animate-fade-up px-3 py-3">
        <div className="rounded-lg border-l-2 border-hard/60 bg-hard/5 px-3 py-2">
          <p className="text-[12px] font-semibold text-grade-fail">Could not grade that</p>
          <p className="mt-0.5 font-mono text-[11px] leading-5 break-words text-ink-soft">
            {error}
          </p>
        </div>
      </div>
    )
  }

  if (!report) {
    return (
      <div className="space-y-1 px-3 py-3">
        <p className="text-[12px] font-medium text-ink">Nothing has been submitted yet</p>
        <p className="max-w-[56ch] text-[11px] leading-5 text-muted">{hint}</p>
      </div>
    )
  }

  const verdict = verdictOf(report)
  const shown =
    filter === 'failed' ? report.cases.filter((entry) => !entry.passed) : report.cases
  const rows = openAll ? shown : shown.slice(0, ROW_CAP)

  return (
    <div className="animate-fade-up px-3 py-3">
      {/* The headline. The ratio is the answer to the only question anybody in
          the room is asking, so it is set at display size and nothing else on
          the panel competes with it. */}
      <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
        <div className="grade-ratio" data-tone={verdict.tone}>
          <span className="grade-ratio-passed">{report.passed}</span>
          <span className="grade-ratio-of">/{report.total}</span>
        </div>
        <div className="min-w-0 flex-1 pb-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="grade-verdict" data-tone={verdict.tone}>
              {verdict.label}
            </span>
            <span className="truncate text-[11px] text-muted">
              submitted by{' '}
              <span className="font-semibold" style={{ color: byColour }}>
                {report.by}
              </span>
            </span>
          </div>
          <p className="mt-1 truncate text-[11px] text-muted">
            {report.title} · {report.kind === 'builtin' ? 'built in suite' : 'authored cases'} ·{' '}
            <span className="tabular-nums">{report.timeMs}</span> ms total
          </p>
        </div>
      </div>

      {/* Stated, never folded into the pass count. For a candidate on an
          authored problem this is the hidden set their browser cannot read. */}
      {report.unrunnable > 0 && (
        <p className="mt-2.5 rounded-lg border-l-2 border-brand bg-brand-soft px-3 py-2 text-[11px] leading-5 text-ink-soft">
          <span className="font-semibold text-ink">
            {report.unrunnable} {report.kind === 'authored' ? 'hidden ' : ''}
            {report.unrunnable === 1 ? 'case was' : 'cases were'} not run
          </span>
          {report.kind === 'authored'
            ? '. Grading happens in the browser of whoever pressed Submit, and this seat cannot read those cases, so they were neither passed nor failed. The interviewer can run them.'
            : '. A timeout ended the run before them, so they were neither passed nor failed.'}
        </p>
      )}

      {report.cases.length === 0 ? (
        <p className="mt-3 text-[11px] leading-5 text-muted">
          There was nothing this seat could run. Every case in this problem is hidden from it.
        </p>
      ) : (
        <>
          <div className="mt-3 flex items-center gap-1.5">
            <FilterChip on={filter === 'all'} onClick={() => setFilter('all')}>
              All {report.cases.length}
            </FilterChip>
            <FilterChip
              on={filter === 'failed'}
              onClick={() => setFilter('failed')}
              disabled={failures === 0}
            >
              Failed {failures}
            </FilterChip>
            {shown.length > ROW_CAP && (
              <button
                type="button"
                onClick={() => setOpenAll((prior) => !prior)}
                className="press room-focus ml-auto rounded-lg px-2 py-0.5 text-[11px] font-medium text-muted hover:bg-surface-alt hover:text-ink"
              >
                {openAll ? `Show first ${ROW_CAP}` : `Show all ${shown.length}`}
              </button>
            )}
          </div>

          <ul className="mt-1.5">
            {rows.map((entry, index) => {
              // Keyed off the position in the report, not in the filtered
              // view, so opening a row and then filtering keeps it open.
              const key = report.cases.indexOf(entry)
              return (
                <CaseRow
                  key={`${key}-${entry.label}`}
                  entry={entry}
                  index={key}
                  open={expanded.has(key)}
                  onToggle={() =>
                    setExpanded((prior) => {
                      const next = new Set(prior)
                      if (next.has(key)) next.delete(key)
                      else next.add(key)
                      return next
                    })
                  }
                  delay={index < 10 ? index * 24 : 0}
                />
              )
            })}
          </ul>

          {!openAll && shown.length > rows.length && (
            <p className="mt-1.5 text-[11px] text-muted">
              {shown.length - rows.length} more not drawn.
            </p>
          )}
        </>
      )}
    </div>
  )
}

function FilterChip({
  on,
  onClick,
  disabled,
  children,
}: {
  on: boolean
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={on}
      className={`press room-focus rounded-lg px-2 py-0.5 text-[11px] font-medium tabular-nums disabled:opacity-40 ${
        on ? 'bg-surface-alt text-ink' : 'text-muted hover:bg-surface-alt hover:text-ink'
      }`}
    >
      {children}
    </button>
  )
}

function CaseRow({
  entry,
  index,
  open,
  onToggle,
  delay,
}: {
  entry: CaseOutcome
  index: number
  open: boolean
  onToggle: () => void
  delay: number
}) {
  return (
    <li className="grade-row" data-passed={entry.passed} style={{ animationDelay: `${delay}ms` }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="room-focus flex w-full items-center gap-2 px-2 py-1.5 text-left"
      >
        <span className="grade-mark" data-passed={entry.passed} aria-hidden>
          {entry.passed ? <TickIcon /> : entry.crashed ? <BangIcon /> : <XIcon />}
        </span>
        <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-ink">
          {entry.label}
        </span>
        {entry.crashed && (
          <span className="shrink-0 text-[10px] font-semibold tracking-wide text-grade-fail uppercase">
            crashed
          </span>
        )}
        {entry.hidden && (
          <span
            className="shrink-0 rounded border border-line bg-surface-alt px-1.5 py-px text-[10px] font-medium text-muted"
            title="Not shown to the candidate before submitting"
          >
            hidden
          </span>
        )}
        <span className="shrink-0 font-mono text-[10px] tabular-nums text-muted">
          {entry.timeMs} ms
        </span>
        <span className="room-chevron shrink-0 text-muted" data-open={open} aria-hidden>
          <ChevronIcon />
        </span>
      </button>

      {open && (
        <div className="animate-fade-up px-2 pb-2.5">
          {entry.crashed ? (
            <div>
              <div className="mb-1 text-[11px] font-medium text-muted">
                Case {index + 1} raised before it could print an answer
              </div>
              <pre className="max-h-64 overflow-auto rounded-lg border-l-2 border-hard/50 bg-hard/5 px-3 py-2 font-mono text-[11px] leading-5 whitespace-pre-wrap text-hard">
                {entry.actual.trim() || 'No error text came back.'}
              </pre>
            </div>
          ) : entry.passed ? (
            <div>
              <div className="mb-1 text-[11px] font-medium text-muted">Output, as expected</div>
              <pre className="max-h-52 overflow-auto rounded-lg bg-surface-alt px-3 py-2 font-mono text-[11px] leading-5 whitespace-pre-wrap text-ink">
                {entry.actual.length ? entry.actual : ' '}
              </pre>
            </div>
          ) : (
            <Diff expected={entry.expected} actual={entry.actual} />
          )}
        </div>
      )}
    </li>
  )
}

function Diff({ expected, actual }: { expected: string; actual: string }) {
  const { rows, first } = useMemo(() => align(expected, actual), [expected, actual])
  const drawn = rows.slice(0, DIFF_CAP)

  return (
    <div className="grade-diff-scope">
      <div className="mb-1 flex items-center gap-2">
        <span className="text-[11px] font-medium text-muted">
          {first >= 0 ? `First difference on line ${first + 1}` : 'The two differ only in spacing'}
        </span>
      </div>
      {/* Side by side on a wide console, stacked on a narrow one: two 40
          character columns squeezed into a 380px panel is not a comparison. */}
      <div className="grade-diff">
        <DiffColumn
          title="Expected"
          rows={drawn}
          side="left"
        />
        <DiffColumn
          title="Actual"
          rows={drawn}
          side="right"
        />
      </div>
      {rows.length > DIFF_CAP && (
        <p className="mt-1 text-[11px] text-muted">
          {rows.length - DIFF_CAP} further lines not drawn.
        </p>
      )}
    </div>
  )
}

function DiffColumn({
  title,
  rows,
  side,
}: {
  title: string
  rows: { left: string | null; right: string | null; same: boolean }[]
  side: 'left' | 'right'
}) {
  return (
    <div className="min-w-0">
      <div className="mb-1 text-[11px] font-medium text-muted">{title}</div>
      <div className="grade-diff-body">
        {rows.length === 0 ? (
          <div className="grade-diff-line" data-same="true">
            <span className="grade-diff-num" aria-hidden>
              1
            </span>
            <span className="grade-diff-text text-muted">(nothing)</span>
          </div>
        ) : (
          rows.map((row, index) => {
            const text = side === 'left' ? row.left : row.right
            return (
              <div
                key={index}
                className="grade-diff-line"
                data-same={row.same}
                data-missing={text === null}
              >
                <span className="grade-diff-num" aria-hidden>
                  {text === null ? '·' : index + 1}
                </span>
                <span className="grade-diff-text">
                  {text === null ? (
                    <em className="text-muted not-italic opacity-70">no line here</em>
                  ) : text.length === 0 ? (
                    <span className="text-muted opacity-70">(empty)</span>
                  ) : (
                    text
                  )}
                </span>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

function TickIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 8.5 6.4 11.4 12.5 4.8" />
    </svg>
  )
}

function XIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
    </svg>
  )
}

function BangIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M8 3.6v5.2M8 12.2h.01" />
    </svg>
  )
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 3.5 10.5 8 6 12.5" />
    </svg>
  )
}
