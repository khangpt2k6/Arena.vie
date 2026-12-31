import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { problems } from '../../problems/catalog'
import type { Problem, ReviewFile, ReviewSeverity } from '../../problems/types'
import { getDraft, getProgress, recordSubmission, saveDraft, clearDraft } from '../../lib/storage'
import { useProblemProgress } from '../../hooks/useProgress'
import { codeBlock, handleCodeCopy, highlightCodeBlocks, highlightPython } from '../../lib/highlight'
import {
  NOISE_FREE,
  PASS_SCORE,
  SEVERITIES,
  decodeComments,
  diffStat,
  encodeComments,
  foldDiff,
  fullDiff,
  gradeReview,
  normalizeSpec,
  splitHighlighted,
} from '../../lib/review'
import type { DiffRow, IssueVerdict, ReviewComment, ReviewGrade } from '../../lib/review'
import { ProblemClock } from '../ProblemClock'
import { Celebration } from '../Celebration'
import type { CelebrationDetails } from '../Celebration'
import { DifficultyBadge } from '../badges'
import { Owl } from '../Owl'

const CARD = 'min-h-0 min-w-0 rounded-xl border border-line bg-surface'

const SEVERITY_STYLE: Record<ReviewSeverity, string> = {
  critical: 'bg-hard/10 text-hard ring-hard/30',
  major: 'bg-medium/10 text-medium ring-medium/30',
  minor: 'bg-accent-1/10 text-accent-1 ring-accent-1/30',
}

function SeverityPill({ value }: { value: ReviewSeverity }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.05em] ring-1 ring-inset ${SEVERITY_STYLE[value]}`}>
      {value}
    </span>
  )
}

function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-4 w-4 ${flip ? 'rotate-180' : ''}`} fill="none" aria-hidden>
      <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

interface Spot {
  file: string
  line: number
}

/** Highlighted lines of both sides of a file, so a row can look its line up. */
function useHighlighted(file: ReviewFile) {
  return useMemo(
    () => ({
      before: splitHighlighted(highlightPython(file.before)),
      after: splitHighlighted(highlightPython(file.after)),
    }),
    [file],
  )
}

function Composer({
  line,
  initial,
  onSave,
  onCancel,
}: {
  line: number
  initial?: ReviewComment
  onSave: (body: string, severity: ReviewSeverity) => void
  onCancel: () => void
}) {
  const [body, setBody] = useState(initial?.body ?? '')
  const [severity, setSeverity] = useState<ReviewSeverity>(initial?.severity ?? 'major')
  const area = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    area.current?.focus()
  }, [])

  const save = () => {
    if (body.trim()) onSave(body.trim(), severity)
  }

  return (
    <div className="animate-slide-in mx-2 my-1.5 rounded-lg border border-line bg-surface p-2.5 font-sans shadow-card">
      <textarea
        ref={area}
        value={body}
        onChange={(event) => setBody(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onCancel()
          if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) save()
        }}
        rows={3}
        aria-label={`Comment on line ${line}`}
        placeholder="What is wrong here, and what breaks because of it?"
        className="w-full resize-y rounded-md border border-line bg-surface-alt/60 px-2.5 py-2 text-[13px] leading-[1.5] text-ink outline-none placeholder:text-muted focus:border-brand"
      />
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {SEVERITIES.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setSeverity(value)}
            aria-pressed={severity === value}
            className={`press rounded-full px-2.5 py-1 text-[11.5px] font-semibold ring-1 ring-inset ${severity === value ? SEVERITY_STYLE[value] : 'text-muted ring-line hover:text-ink'}`}
          >
            {value}
          </button>
        ))}
        <span className="ml-auto" />
        <button type="button" onClick={onCancel} className="press rounded-md px-2.5 py-1 text-[12px] font-semibold text-muted hover:text-ink">
          Cancel
        </button>
        <button type="button" onClick={save} disabled={!body.trim()} className="btn-amber press h-7 px-3 text-[12px]">
          {initial ? 'Save' : 'Comment'}
        </button>
      </div>
    </div>
  )
}

function CommentCard({
  comment,
  onEdit,
  onDelete,
  locked,
}: {
  comment: ReviewComment
  onEdit: () => void
  onDelete: () => void
  locked: boolean
}) {
  return (
    <div className="mx-2 my-1.5 rounded-lg border border-line bg-surface px-3 py-2 font-sans shadow-card">
      <div className="mb-1 flex items-center gap-2">
        <SeverityPill value={comment.severity} />
        <span className="text-[11.5px] text-muted">line {comment.line}</span>
        {!locked && (
          <span className="ml-auto flex gap-1">
            <button type="button" onClick={onEdit} className="press rounded px-1.5 text-[11.5px] font-semibold text-muted hover:text-ink">
              Edit
            </button>
            <button type="button" onClick={onDelete} className="press rounded px-1.5 text-[11.5px] font-semibold text-muted hover:text-hard">
              Delete
            </button>
          </span>
        )}
      </div>
      <p className="whitespace-pre-wrap text-[13px] leading-[1.5] text-ink">{comment.body}</p>
    </div>
  )
}

function IssueCard({ verdict }: { verdict: IssueVerdict }) {
  const caught = verdict.hits.length > 0
  const fix = useMemo(() => (verdict.issue.fix ? codeBlock(highlightPython(verdict.issue.fix.trim())) : ''), [verdict])
  const rated = verdict.hits[0]?.severity
  return (
    <div
      className={`mx-2 my-1.5 rounded-lg border px-3 py-2.5 font-sans ${caught ? 'border-easy/40 bg-easy/5' : 'border-hard/40 bg-hard/5'}`}
      onClick={(event) => handleCodeCopy(event.target)}
    >
      <div className="mb-1.5 flex flex-wrap items-center gap-2">
        <span className={`text-[12px] font-bold ${caught ? 'text-easy' : 'text-hard'}`}>{caught ? 'Caught' : 'Missed'}</span>
        <SeverityPill value={verdict.issue.severity} />
        <span className="text-[13px] font-semibold text-ink">{verdict.issue.title}</span>
      </div>
      {caught && rated && rated !== verdict.issue.severity && (
        <p className="mb-1.5 text-[12px] text-muted">You rated it {rated}.</p>
      )}
      <div className="prose-problem prose-compact" dangerouslySetInnerHTML={{ __html: highlightCodeBlocks(verdict.issue.explanation) }} />
      {fix && <div className="prose-problem prose-compact mt-2" dangerouslySetInnerHTML={{ __html: fix }} />}
    </div>
  )
}

function FileDiff({
  file,
  comments,
  composer,
  editing,
  grade,
  revealed,
  locked,
  onLine,
  onSave,
  onCancel,
  onEdit,
  onDelete,
}: {
  file: ReviewFile
  comments: ReviewComment[]
  composer: Spot | null
  editing: string | null
  grade: ReviewGrade | null
  revealed: boolean
  locked: boolean
  onLine: (spot: Spot) => void
  onSave: (spot: Spot, body: string, severity: ReviewSeverity) => void
  onCancel: () => void
  onEdit: (id: string) => void
  onDelete: (id: string) => void
}) {
  const rows = useMemo(() => fullDiff(file.before, file.after), [file])
  const [open, setOpen] = useState<Set<number>>(() => new Set())
  const [collapsed, setCollapsed] = useState(false)
  const shown = useMemo(() => foldDiff(rows, open), [rows, open])
  const stat = useMemo(() => diffStat(rows), [rows])
  const code = useHighlighted(file)

  // Graded issues in this file, and the line each one's card goes under.
  const verdicts = (grade?.verdicts ?? []).filter(
    (verdict) => verdict.issue.file === file.path && (revealed || verdict.hits.length > 0),
  )
  const tint = (line: number) => {
    const verdict = verdicts.find((entry) => line >= entry.lines[0] && line <= entry.lines[1])
    if (!verdict) return ''
    return verdict.hits.length > 0 ? 'shadow-[inset_3px_0_0_var(--color-easy)]' : 'shadow-[inset_3px_0_0_var(--color-hard)]'
  }

  const lineComments = (line: number) => comments.filter((comment) => comment.file === file.path && comment.line === line)

  // One Tab stop per file. The arrows walk its lines, so a long diff does not
  // put hundreds of stops in front of the rest of the page.
  const [stop, setStop] = useState<number | null>(null)
  const tabLine = stop ?? shown.find((row) => 'newLine' in row)?.newLine
  const diff = useRef<HTMLDivElement>(null)

  const walk = (event: KeyboardEvent<HTMLDivElement>) => {
    const lines = [...event.currentTarget.querySelectorAll<HTMLElement>('[data-line]')]
    const at = lines.indexOf(event.target as HTMLElement)
    const steps: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: lines.length - 1 }
    if (at < 0 || !(event.key in steps)) return
    event.preventDefault()
    lines[steps[event.key]]?.focus()
  }

  // A closing composer takes the focus with it, so it goes back to the line.
  const back = (line: number) => diff.current?.querySelector<HTMLElement>(`[data-line="${line}"]`)?.focus()

  const renderRow = (row: DiffRow, index: number) => {
    if (row.kind === 'gap') {
      return (
        <button
          key={`gap-${row.start}`}
          type="button"
          onClick={() => setOpen((current) => new Set(current).add(row.start))}
          className="press block w-full bg-brand-soft/50 px-3 py-1 text-left font-sans text-[11.5px] font-semibold text-brand-dark hover:bg-brand-soft"
        >
          Show {row.count} unchanged lines
        </button>
      )
    }
    const isNew = row.kind !== '-'
    const line = isNew ? row.newLine : null
    const html = isNew ? code.after[row.newLine - 1] : code.before[row.oldLine - 1]
    const bg = row.kind === '+' ? 'bg-easy/[0.07]' : row.kind === '-' ? 'bg-hard/[0.07]' : ''
    const here = line !== null && composer?.file === file.path && composer.line === line
    const mine = line !== null ? lineComments(line) : []
    const cards = line !== null ? verdicts.filter((verdict) => verdict.lines[1] === line) : []
    const name = `Comment on line ${line} of ${file.path}`
    return (
      <Fragment key={index}>
        <div className={`group grid grid-cols-[38px_38px_18px_minmax(0,1fr)] leading-6 ${bg} ${line !== null ? tint(line) : ''}`}>
          <span className="select-none pr-2 text-right text-muted">{row.kind === '+' ? '' : row.oldLine}</span>
          {line !== null && !locked ? (
            <button
              type="button"
              onClick={() => onLine({ file: file.path, line })}
              onFocus={() => setStop(line)}
              data-line={line}
              tabIndex={line === tabLine ? 0 : -1}
              title={name}
              aria-label={name}
              className="relative scroll-mt-10 self-start select-none pr-2 text-right text-muted hover:text-brand-dark"
            >
              <span
                aria-hidden
                className="absolute top-1/2 left-0.5 grid h-4 w-4 -translate-y-1/2 place-items-center rounded bg-brand text-[12px] leading-none font-bold text-on-brand opacity-0 group-hover:opacity-100 in-focus-visible:opacity-100"
              >
                +
              </span>
              {line}
            </button>
          ) : (
            <span className="select-none pr-2 text-right text-muted">{line ?? ''}</span>
          )}
          <span className={`select-none text-center ${row.kind === '+' ? 'text-easy' : row.kind === '-' ? 'text-hard' : 'text-muted'}`}>
            {row.kind === ' ' ? '' : row.kind}
          </span>
          <code className="whitespace-pre-wrap pr-3 text-ink [overflow-wrap:anywhere]" dangerouslySetInnerHTML={{ __html: html || '&nbsp;' }} />
        </div>
        {mine.map((comment) =>
          editing === comment.id ? (
            <Composer
              key={comment.id}
              line={comment.line}
              initial={comment}
              onSave={(body, severity) => {
                onSave({ file: file.path, line: comment.line }, body, severity)
                back(comment.line)
              }}
              onCancel={() => {
                onCancel()
                back(comment.line)
              }}
            />
          ) : (
            <CommentCard
              key={comment.id}
              comment={comment}
              locked={locked}
              onEdit={() => onEdit(comment.id)}
              onDelete={() => {
                onDelete(comment.id)
                back(comment.line)
              }}
            />
          ),
        )}
        {here && !editing && (
          <Composer
            line={line}
            onSave={(body, severity) => {
              onSave({ file: file.path, line }, body, severity)
              back(line)
            }}
            onCancel={() => {
              onCancel()
              back(line)
            }}
          />
        )}
        {cards.map((verdict) => (
          <IssueCard key={verdict.issue.id} verdict={verdict} />
        ))}
      </Fragment>
    )
  }

  return (
    // Clip, not hidden: hidden makes the section the thing the header sticks to.
    <section id={`file-${file.path}`} className="overflow-clip rounded-xl border border-line">
      <header className="sticky top-0 z-[1] flex items-center gap-2 border-b border-line bg-surface-alt px-3 py-2">
        <button type="button" onClick={() => setCollapsed((value) => !value)} className="press -mx-1.5 grid h-6 w-6 shrink-0 place-items-center text-muted hover:text-ink" aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${file.path}`}>
          <span className={`block transition-transform ${collapsed ? '-rotate-90' : ''}`}>
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
              <path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
        <span className="truncate font-mono text-[12.5px] font-semibold text-ink">{file.path}</span>
        {file.before === '' && <span className="rounded-full bg-easy/10 px-2 py-0.5 text-[10.5px] font-bold text-easy">new</span>}
        <span className="ml-auto font-mono text-[11.5px]">
          <span className="text-easy">+{stat.added}</span> <span className="text-hard">-{stat.removed}</span>
        </span>
      </header>
      {!collapsed && (
        <div ref={diff} onKeyDown={walk} className="overflow-x-auto py-1 font-mono text-[12.5px] leading-[1.6]">
          {shown.map(renderRow)}
        </div>
      )}
    </section>
  )
}

/**
 * The page for a pull request review: the PR, its diff, and the review the
 * candidate builds up one line comment at a time.
 *
 * Nothing runs. Submitting grades the comments against the planted issues,
 * and the answer key opens under the lines it is about, caught ones first.
 */
export function ReviewPage({ problem }: { problem: Problem }) {
  const spec = useMemo(() => normalizeSpec(problem.review!), [problem])
  const navigate = useNavigate()
  const progress = useProblemProgress(problem.slug)
  const [comments, setComments] = useState<ReviewComment[]>(() => decodeComments(getDraft(problem.slug, 'python')))
  const [composer, setComposer] = useState<Spot | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [grade, setGrade] = useState<ReviewGrade | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [celebration, setCelebration] = useState<CelebrationDetails | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const started = useRef(Date.now())

  useEffect(() => {
    saveDraft(problem.slug, 'python', encodeComments(comments))
  }, [comments, problem.slug])

  const index = problems.findIndex((entry) => entry.slug === problem.slug)
  const previousProblem = index > 0 ? problems[index - 1] : undefined
  const nextProblem = problems[index + 1]
  const description = useMemo(() => highlightCodeBlocks(spec.description), [spec])
  const editorial = useMemo(() => highlightCodeBlocks(problem.editorial), [problem])
  const locked = grade !== null

  const save = (spot: Spot, body: string, severity: ReviewSeverity) => {
    setComments((current) =>
      editing
        ? current.map((comment) => (comment.id === editing ? { ...comment, body, severity } : comment))
        : [...current, { id: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, file: spot.file, line: spot.line, severity, body }],
    )
    setComposer(null)
    setEditing(null)
  }

  const submit = () => {
    if (comments.length === 0) return
    const wasSolved = getProgress(problem.slug)?.status === 'solved'
    const outcome = gradeReview(spec, comments)
    setGrade(outcome)
    setComposer(null)
    setEditing(null)
    const spent = Date.now() - started.current
    recordSubmission(problem.slug, {
      at: Date.now(),
      language: 'python',
      status: outcome.passed ? 'accepted' : 'wrong-answer',
      passed: outcome.caught,
      total: outcome.total,
      timeMs: spent,
      levelsCleared: outcome.passed ? 1 : 0,
      totalLevels: 1,
      code: encodeComments(comments),
    })
    if (outcome.passed) {
      setCelebration({
        title: problem.title,
        passed: outcome.caught,
        total: outcome.total,
        counted: 'Issues',
        timeMs: spent,
        levelsCleared: 1,
        totalLevels: 1,
        firstSolve: !wasSolved,
      })
    }
  }

  const reset = () => {
    if (!confirmReset) {
      setConfirmReset(true)
      window.setTimeout(() => setConfirmReset(false), 3500)
      return
    }
    setConfirmReset(false)
    setComments([])
    setGrade(null)
    setRevealed(false)
    clearDraft(problem.slug, 'python')
  }

  const sorted = [...comments].sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line)
  const jump = (comment: ReviewComment) =>
    document.getElementById(`file-${comment.file}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const actionBar = (
    <div className="flex shrink-0 items-center justify-between gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr]">
      <nav aria-label="Problem navigation" className="flex min-w-0 items-center gap-1.5">
        <Link to="/problems" className="btn-icon press px-2.5" title="All problems" aria-label="All problems">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
            <path d="M5.5 4h8M5.5 8h8M5.5 12h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="2.6" cy="4" r="0.9" fill="currentColor" />
            <circle cx="2.6" cy="8" r="0.9" fill="currentColor" />
            <circle cx="2.6" cy="12" r="0.9" fill="currentColor" />
          </svg>
        </Link>
        <div className="hidden items-center sm:flex">
          {previousProblem ? (
            <Link to={`/problem/${previousProblem.slug}`} className="btn-icon press rounded-r-none" title={previousProblem.title} aria-label={`Previous: ${previousProblem.title}`}>
              <Chevron />
            </Link>
          ) : (
            <span className="btn-icon rounded-r-none opacity-40" aria-hidden>
              <Chevron />
            </span>
          )}
          {nextProblem ? (
            <Link to={`/problem/${nextProblem.slug}`} className="btn-icon press -ml-px rounded-l-none" title={nextProblem.title} aria-label={`Next: ${nextProblem.title}`}>
              <Chevron flip />
            </Link>
          ) : (
            <span className="btn-icon -ml-px rounded-l-none opacity-40" aria-hidden>
              <Chevron flip />
            </span>
          )}
        </div>
        <div className="ml-1 flex min-w-0 items-center gap-2 max-lg:sr-only">
          <h1 className="truncate text-[14px] font-bold text-ink">{problem.title}</h1>
          <DifficultyBadge value={problem.difficulty} />
        </div>
      </nav>

      <div className="flex items-center gap-2">
        {grade ? (
          <button type="button" onClick={() => setGrade(null)} className="btn-outline press h-9 px-3.5" title="Keep your comments and keep reviewing">
            Revise review
          </button>
        ) : (
          <button
            type="button"
            onClick={submit}
            disabled={comments.length === 0}
            className="btn-amber press h-9 px-4"
            title={comments.length === 0 ? 'Leave at least one comment first' : 'Grade your review'}
          >
            Submit review
            {comments.length > 0 && <span className="rounded-full bg-on-brand/15 px-1.5 text-[11px]">{comments.length}</span>}
          </button>
        )}
      </div>

      <div className="flex min-w-0 items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={reset}
          className={`press hidden h-8 rounded-lg px-2.5 text-[12px] font-semibold md:block ${confirmReset ? 'bg-hard/10 text-hard' : 'text-muted hover:bg-surface-alt hover:text-ink'}`}
        >
          {confirmReset ? 'Delete every comment?' : 'Reset'}
        </button>
        <ProblemClock slug={problem.slug} budgetMinutes={problem.budgetMinutes} solved={progress?.status === 'solved'} />
      </div>
    </div>
  )

  const summary = grade && (
    <div className="animate-slide-in rounded-xl border border-line bg-surface-alt/60 p-3.5">
      <div className="flex items-baseline gap-2">
        <span className={`text-[28px] leading-none font-extrabold ${grade.passed ? 'text-easy' : 'text-medium'}`}>{grade.score}</span>
        <span className="text-[12px] text-muted">/ 100, pass at {PASS_SCORE} with every critical issue</span>
      </div>
      <p className="mt-2 text-[13px] text-ink-soft">
        Caught <b className="text-ink">{grade.caught}</b> of {grade.total} issues.
        {grade.missedCritical > 0 && <> Missed {grade.missedCritical} critical.</>}
        {grade.noise.length > 0 && <> {grade.noise.length} comment{grade.noise.length === 1 ? '' : 's'} on lines with no planted issue.</>}
      </p>
      {grade.caught < grade.total && (
        <button
          type="button"
          onClick={() => setRevealed((value) => !value)}
          className="press mt-2.5 rounded-md px-2 py-1 text-[12px] font-semibold text-brand-dark hover:bg-brand-soft"
        >
          {revealed ? 'Hide the issues you missed' : `Show the ${grade.total - grade.caught} you missed`}
        </button>
      )}
    </div>
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-2">
      {actionBar}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:overflow-hidden">
        <section aria-label="Pull request" className={`${CARD} shrink-0 lg:shrink lg:overflow-y-auto`}>
          <div className="border-b border-line px-5 py-4">
            <div className="mb-1 flex items-center gap-2 text-[12px] text-muted">
              <span className="rounded-full bg-easy/10 px-2 py-0.5 font-bold text-easy">Open</span>
              <span>
                <b className="text-ink-soft">{spec.author}</b> wants to merge {spec.files.length} file{spec.files.length === 1 ? '' : 's'}
              </span>
            </div>
            <h2 className="text-[19px] font-bold text-ink">{spec.title}</h2>
            <div className="prose-problem mt-3" onClick={(event) => handleCodeCopy(event.target)} dangerouslySetInnerHTML={{ __html: description }} />
          </div>
          <div className="flex flex-col gap-3 p-3">
            {spec.files.map((file) => (
              <FileDiff
                key={file.path}
                file={file}
                comments={comments}
                composer={composer}
                editing={editing}
                grade={grade}
                revealed={revealed}
                locked={locked}
                onLine={(spot) => {
                  setEditing(null)
                  setComposer(spot)
                }}
                onSave={save}
                onCancel={() => {
                  setComposer(null)
                  setEditing(null)
                }}
                onEdit={(id) => {
                  setComposer(null)
                  setEditing(id)
                }}
                onDelete={(id) => setComments((current) => current.filter((comment) => comment.id !== id))}
              />
            ))}
          </div>
        </section>

        <aside className={`${CARD} flex shrink-0 flex-col lg:shrink lg:overflow-y-auto`}>
          <div className="flex flex-col gap-3 p-4">
            <div>
              <h2 className="text-[14px] font-bold text-ink">Your review</h2>
              <p className="mt-1 text-[12.5px] leading-[1.5] text-muted">
                Click a line number on the new side to comment. Rate how bad it is. Comments on lines with nothing wrong cost points after the first {NOISE_FREE}.
              </p>
            </div>
            {summary}
            {sorted.length === 0 ? (
              <div className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed border-line px-3 py-4 text-center text-[12.5px] text-muted">
                <Owl mood="reading" size={64} />
                No comments yet.
              </div>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {sorted.map((comment) => {
                  const hit = grade?.verdicts.find((verdict) => verdict.hits.some((entry) => entry.id === comment.id))
                  return (
                    <li key={comment.id}>
                      <button
                        type="button"
                        onClick={() => jump(comment)}
                        className="press w-full rounded-lg border border-line px-2.5 py-2 text-left hover:bg-surface-alt"
                      >
                        <div className="mb-0.5 flex items-center gap-1.5">
                          <SeverityPill value={comment.severity} />
                          <span className="truncate font-mono text-[11px] text-muted">
                            {comment.file}:{comment.line}
                          </span>
                          {grade && (
                            <span className={`ml-auto text-[11px] font-bold ${hit ? 'text-easy' : 'text-muted'}`}>{hit ? 'hit' : 'no issue'}</span>
                          )}
                        </div>
                        <p className="line-clamp-2 text-[12.5px] text-ink-soft">{comment.body}</p>
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
            {grade && (
              <details className="rounded-lg border border-line px-3 py-2">
                <summary className="cursor-pointer text-[12.5px] font-semibold text-ink">How a strong reviewer reads this PR</summary>
                <div className="prose-problem prose-compact mt-2" onClick={(event) => handleCodeCopy(event.target)} dangerouslySetInnerHTML={{ __html: editorial }} />
              </details>
            )}
            {problem.hints.length > 0 && !grade && (
              <details className="rounded-lg border border-line px-3 py-2">
                <summary className="cursor-pointer text-[12.5px] font-semibold text-ink">Hints</summary>
                <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[12.5px] text-ink-soft">
                  {problem.hints.map((hint) => (
                    <li key={hint}>{hint}</li>
                  ))}
                </ol>
              </details>
            )}
          </div>
        </aside>
      </div>

      <Celebration
        details={celebration}
        onClose={() => setCelebration(null)}
        onNext={
          nextProblem
            ? () => {
                setCelebration(null)
                navigate(`/problem/${nextProblem.slug}`)
              }
            : undefined
        }
      />
    </div>
  )
}
