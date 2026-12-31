import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { problems } from '../../problems/catalog'
import type { Problem } from '../../problems/types'
import { getDraft, getProgress, recordReveal, recordSubmission, saveDraft } from '../../lib/storage'
import { useProblemProgress } from '../../hooks/useProgress'
import { handleCodeCopy, highlightCodeBlocks, highlightJavaScript } from '../../lib/highlight'
import { splitHighlighted } from '../../lib/review'
import { gradeQuiz, quizLines } from '../../lib/quiz'
import type { QuizGrade } from '../../lib/quiz'
import { ProblemClock } from '../ProblemClock'
import { Celebration } from '../Celebration'
import type { CelebrationDetails } from '../Celebration'
import { DifficultyBadge } from '../badges'
import { Owl } from '../Owl'

const CARD = 'min-h-0 min-w-0 rounded-xl border border-line bg-surface'

/** Wrong submissions before the answer can be revealed. */
const REVEAL_AFTER = 2

function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-4 w-4 ${flip ? 'rotate-180' : ''}`} fill="none" aria-hidden>
      <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Mark({ ok }: { ok: boolean }) {
  return ok ? (
    <span className="font-bold text-easy" aria-label="right">
      ✓
    </span>
  ) : (
    <span className="font-bold text-hard" aria-label="wrong">
      ✗
    </span>
  )
}

/** Your lines only, marked right or wrong. Says nothing about the real output. */
function Verdict({ grade }: { grade: QuizGrade }) {
  const yours = grade.rows.filter((row) => row.got !== undefined)
  const short = grade.rows.some((row) => row.got === undefined)
  return (
    <div className="animate-slide-in rounded-lg border border-hard/40 bg-hard/5 p-3">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-hard">
        <Owl mood={grade.matched > 0 ? 'sweat' : 'sad'} size={36} motion="slump" className="-my-1" />
        Not quite: {grade.matched} of {grade.total} lines right.
      </p>
      {yours.length > 0 && (
        <ol className="mt-2 flex flex-col gap-0.5 font-mono text-[12.5px]">
          {yours.map((row) => (
            <li key={row.line} className="grid grid-cols-[22px_16px_minmax(0,1fr)] gap-1">
              <span className="text-right text-muted">{row.line}</span>
              <Mark ok={row.ok} />
              <span className="whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{row.got || ' '}</span>
            </li>
          ))}
        </ol>
      )}
      {short && <p className="mt-2 text-[12.5px] text-muted">The real output has more lines than your answer.</p>}
    </div>
  )
}

/** Line by line: what you typed next to what the code really logs. */
function Diff({ grade }: { grade: QuizGrade }) {
  return (
    <div className="overflow-hidden rounded-lg border border-line">
      <div className="grid grid-cols-[22px_minmax(0,1fr)_minmax(0,1fr)] gap-2 border-b border-line bg-surface-alt px-2 py-1.5 text-[11px] font-bold tracking-[0.04em] text-muted uppercase">
        <span />
        <span>Yours</span>
        <span>Real output</span>
      </div>
      <ol className="font-mono text-[12.5px] leading-[1.6]">
        {grade.rows.map((row) => (
          <li
            key={row.line}
            className={`grid grid-cols-[22px_minmax(0,1fr)_minmax(0,1fr)] gap-2 px-2 py-0.5 ${row.ok ? 'bg-easy/[0.07]' : 'bg-hard/[0.07]'}`}
          >
            <span className="text-right text-muted">{row.line}</span>
            <span className={`whitespace-pre-wrap [overflow-wrap:anywhere] ${row.ok ? 'text-ink' : 'text-hard'}`}>
              {row.got ?? <i className="text-muted">missing</i>}
            </span>
            <span className="whitespace-pre-wrap text-ink [overflow-wrap:anywhere]">{row.expected ?? <i className="text-muted">none</i>}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/**
 * The page for an output quiz: a read-only snippet and the question "what
 * does this log?".
 *
 * Nothing runs here. The answer was produced by running the snippet through
 * the real JavaScript harness at build time (`npm run gen-quiz`), and verify
 * reruns it, so grading is a line by line comparison against a real run.
 * There is no Run button, since running the snippet is the answer. After
 * {@link REVEAL_AFTER} wrong submissions the answer can be revealed.
 */
export function QuizPage({ problem }: { problem: Problem }) {
  const quiz = problem.quiz!
  const navigate = useNavigate()
  const progress = useProblemProgress(problem.slug)
  const [answer, setAnswer] = useState(() => getDraft(problem.slug, 'javascript') ?? '')
  const [grade, setGrade] = useState<QuizGrade | null>(null)
  const [celebration, setCelebration] = useState<CelebrationDetails | null>(null)
  const started = useRef(Date.now())

  useEffect(() => {
    saveDraft(problem.slug, 'javascript', answer)
  }, [answer, problem.slug])

  const index = problems.findIndex((entry) => entry.slug === problem.slug)
  const previousProblem = index > 0 ? problems[index - 1] : undefined
  const nextProblem = problems[index + 1]

  const description = useMemo(() => highlightCodeBlocks(problem.description), [problem])
  const explanation = useMemo(() => highlightCodeBlocks(quiz.explanation), [quiz])
  const codeLines = useMemo(() => splitHighlighted(highlightJavaScript(quiz.snippet)), [quiz])

  const solved = progress?.status === 'solved'
  const revealed = progress?.revealed?.includes(1) ?? false
  const wrong = progress?.history.filter((entry) => entry.status === 'wrong-answer').length ?? 0
  const unlocked = solved || revealed
  const canReveal = !unlocked && wrong >= REVEAL_AFTER
  const empty = quizLines(answer).length === 0

  // Once the answer is open, compare whatever is in the box, so a returning
  // solver sees the diff without submitting again.
  const shown = grade ?? (unlocked ? gradeQuiz(answer, quiz.expected) : null)

  const submit = () => {
    if (empty) return
    const wasSolved = getProgress(problem.slug)?.status === 'solved'
    const outcome = gradeQuiz(answer, quiz.expected)
    setGrade(outcome)
    const spent = Date.now() - started.current
    recordSubmission(problem.slug, {
      at: Date.now(),
      language: 'javascript',
      status: outcome.correct ? 'accepted' : 'wrong-answer',
      passed: outcome.matched,
      total: outcome.total,
      timeMs: spent,
      levelsCleared: outcome.correct ? 1 : 0,
      totalLevels: 1,
      code: answer,
    })
    if (outcome.correct) {
      setCelebration({
        title: problem.title,
        passed: outcome.matched,
        total: outcome.total,
        counted: 'Lines',
        timeMs: spent,
        levelsCleared: 1,
        totalLevels: 1,
        firstSolve: !wasSolved,
      })
    }
  }

  const reveal = () => {
    recordReveal(problem.slug, 1)
    setGrade(gradeQuiz(answer, quiz.expected))
  }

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
      </nav>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={submit}
          disabled={empty}
          className="btn-amber press h-9 px-4"
          title={empty ? 'Type the output first' : 'Check your answer (Ctrl+Enter)'}
        >
          Submit
        </button>
      </div>
      <div className="flex min-w-0 items-center justify-end gap-1.5">
        <ProblemClock slug={problem.slug} budgetMinutes={problem.budgetMinutes} solved={solved} />
      </div>
    </div>
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-2">
      {actionBar}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:overflow-hidden">
        <section aria-label="Question" className={`${CARD} shrink-0 lg:shrink lg:overflow-y-auto`}>
          <div className="px-4 py-4 sm:px-5">
            <div className="mb-1.5 flex flex-wrap items-center gap-2">
              <h1 className="text-[19px] font-bold text-ink">{problem.title}</h1>
              <DifficultyBadge value={problem.difficulty} />
              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10.5px] font-bold tracking-[0.05em] text-brand-dark uppercase ring-1 ring-inset ring-brand-ring/70">
                Quiz
              </span>
              {solved && <span className="text-[12px] font-semibold text-easy">Solved</span>}
            </div>
            <div className="prose-problem" onClick={(event) => handleCodeCopy(event.target)} dangerouslySetInnerHTML={{ __html: description }} />
            <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface-alt/70 py-3 font-mono text-[12.5px] leading-6" data-testid="quiz-snippet">
              {codeLines.map((html, line) => (
                <div key={line} className="grid grid-cols-[34px_minmax(0,1fr)] gap-3 pr-4">
                  <span className="select-none text-right text-muted">{line + 1}</span>
                  <code className="whitespace-pre text-ink" dangerouslySetInnerHTML={{ __html: html || '&nbsp;' }} />
                </div>
              ))}
            </div>
            <p className="mt-2 text-[12px] leading-[1.5] text-muted">
              The snippet runs in strict mode, as an ES module would. Objects are printed with <code>JSON.stringify</code> so their format is never the question.
            </p>
          </div>
        </section>

        <aside className={`${CARD} flex shrink-0 flex-col lg:shrink lg:overflow-y-auto`}>
          <div className="flex flex-col gap-3 p-4">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <label htmlFor="quiz-answer" className="text-[14px] font-bold text-ink">
                  Your answer
                </label>
                <p className="mt-1 text-[12.5px] leading-[1.5] text-muted">One line per log, in order. Spaces at either end of a line are ignored.</p>
              </div>
              <Owl mood={grade?.correct ? 'laugh' : 'thinking'} size={56} eager className="-mt-1" />
            </div>
            <textarea
              id="quiz-answer"
              value={answer}
              onChange={(event) => {
                setAnswer(event.target.value)
                setGrade(null)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault()
                  submit()
                }
              }}
              rows={8}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              placeholder={'first line\nsecond line'}
              className="w-full resize-y rounded-lg border border-line bg-surface-alt/60 px-3 py-2 font-mono text-[13px] leading-[1.6] text-ink outline-none placeholder:text-muted focus:border-brand"
            />
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={submit} disabled={empty} className="btn-amber press h-9 px-4">
                Submit
              </button>
              {canReveal && (
                <button type="button" onClick={reveal} className="btn-outline press h-9 px-3.5" title="Show the real output and why">
                  Reveal answer
                </button>
              )}
              {!unlocked && wrong > 0 && wrong < REVEAL_AFTER && (
                <span className="text-[12px] text-muted">Reveal opens after {REVEAL_AFTER} wrong tries.</span>
              )}
            </div>

            {grade?.correct && (
              <p className="animate-slide-in flex items-center gap-2 rounded-lg border border-easy/40 bg-easy/5 px-3 py-2 text-[13px] font-semibold text-easy">
                <Owl mood="thumbsup" size={36} motion="hop" className="-my-1" />
                Correct: all {grade.total} lines match.
              </p>
            )}
            {grade && !grade.correct && !unlocked && <Verdict grade={grade} />}
            {unlocked && shown && <Diff grade={shown} />}

            {unlocked ? (
              <section className="rounded-lg border border-line px-3 py-2.5">
                <h2 className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
                  <Owl mood="idea" size={28} motion="none" />
                  Why
                </h2>
                <div className="prose-problem prose-compact mt-1" onClick={(event) => handleCodeCopy(event.target)} dangerouslySetInnerHTML={{ __html: explanation }} />
              </section>
            ) : (
              problem.hints.length > 0 && (
                <details className="rounded-lg border border-line px-3 py-2">
                  <summary className="cursor-pointer text-[12.5px] font-semibold text-ink">
                    <Owl mood="idea" size={24} motion="none" className="-my-1 mr-1 inline-block align-middle" />
                    Hints
                  </summary>
                  <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[12.5px] text-ink-soft">
                    {problem.hints.map((hint) => (
                      <li key={hint}>{hint}</li>
                    ))}
                  </ol>
                </details>
              )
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
