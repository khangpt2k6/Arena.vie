import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { problems } from '../../problems/catalog'
import type { DesignStage, DesignStageId, Problem, SystemDesignSpec } from '../../problems/types'
import { getDraft, getProgress, recordDesignScore, recordSubmission, saveDraft } from '../../lib/storage'
import { useProblemProgress } from '../../hooks/useProgress'
import { useAuth } from '../../lib/auth'
import { aiReadiness, loadAiSettings, saveAiSettings, streamAssist } from '../../lib/ai/assistant'
import type { AiSettings } from '../../lib/ai/assistant'
import { openSignIn } from '../../lib/signIn'
import { isSupabaseConfigured } from '../../lib/supabase'
import { ProblemClock } from '../ProblemClock'
import { Celebration } from '../Celebration'
import type { CelebrationDetails } from '../Celebration'
import { DifficultyBadge } from '../badges'
import { CompanyTagChip } from '../companies/CompanyTagMark'
import { SpoilerGate } from '../SpoilerGate'
import { Segmented } from '../ui/Segmented'
import { SplitPane } from '../SplitPane'
import { ModelSettings } from '../ai/ModelSettings'
import { Thinking } from '../ai/Thinking'
import { Answer } from '../codebase/AssistantPanel'
import { clearBoard } from './boardStore'

// Excalidraw is a large download, so the board only loads when its tab opens.
const SoloBoard = lazy(() => import('./SoloBoard'))

const CARD = 'min-h-0 min-w-0 rounded-xl border border-line bg-surface'

/** Share of rubric points ticked that counts as a pass. */
export const DESIGN_PASS = 0.8

type View = 'answer' | 'board' | 'check' | 'feedback'

const DESK = '(min-width: 1024px)'
const STATEMENT_KEY = 'oop-arena.design.statement-open.v1'

function readStatementOpen(): boolean {
  try {
    return localStorage.getItem(STATEMENT_KEY) !== '0'
  } catch {
    return true
  }
}

interface Draft {
  answers: Partial<Record<DesignStageId, string>>
  /** Rubric points ticked, as `stageId:index`. */
  ticked: string[]
  /** How many follow-ups the interviewer has asked so far. */
  followUps: number
}

const EMPTY: Draft = { answers: {}, ticked: [], followUps: 0 }

function decodeDraft(raw: string | undefined): Draft {
  if (!raw) return EMPTY
  try {
    const parsed = JSON.parse(raw) as Partial<Draft>
    return {
      answers: typeof parsed.answers === 'object' && parsed.answers ? parsed.answers : {},
      ticked: Array.isArray(parsed.ticked) ? parsed.ticked.filter((key) => typeof key === 'string') : [],
      followUps: typeof parsed.followUps === 'number' ? parsed.followUps : 0,
    }
  } catch {
    return EMPTY
  }
}

const tickKey = (stage: DesignStageId, index: number) => `${stage}:${index}`

function htmlToText(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('li').forEach((item) => item.prepend('- '))
  doc.querySelectorAll('h3, p, li, pre').forEach((block) => block.append('\n'))
  return (doc.body.textContent ?? '').replace(/\n{3,}/g, '\n\n').trim()
}

/** The files the feedback model reads: the requirements, the rubric, and the answer. */
function feedbackFiles(problem: Problem, spec: SystemDesignSpec, draft: Draft): Record<string, string> {
  const rubric = spec.stages
    .map((stage) => `## ${stage.title}\n${stage.rubric.map((point) => `- ${point}`).join('\n')}`)
    .join('\n\n')
  const answer = spec.stages
    .map((stage) => `## ${stage.title}\n${draft.answers[stage.id]?.trim() || '(left blank)'}`)
    .join('\n\n')
  const asked = spec.followUps.slice(0, draft.followUps)
  return {
    'requirements.md': `# ${problem.title}\n\n${htmlToText(spec.prompt)}`,
    'rubric.md': rubric,
    'answer.md': asked.length
      ? `${answer}\n\n## Follow-ups the interviewer asked\n${asked.map((question) => `- ${question}`).join('\n')}`
      : answer,
  }
}

function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-4 w-4 ${flip ? 'rotate-180' : ''}`} fill="none" aria-hidden>
      <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function StageEditor({ stage, number, value, onChange }: { stage: DesignStage; number: number; value: string; onChange: (next: string) => void }) {
  const id = `design-stage-${stage.id}`
  return (
    <section className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-baseline gap-2 text-[14px] font-bold text-ink">
        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-surface-alt text-[11px] text-muted ring-1 ring-inset ring-line">{number}</span>
        {stage.title}
      </label>
      <p className="text-[12.5px] leading-[1.5] text-muted">{stage.guidance}</p>
      <textarea
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={stage.id === 'requirements' || stage.id === 'high-level' ? 7 : 5}
        spellCheck
        placeholder="Write it the way you would say it out loud: short lines, numbers where they matter."
        className="w-full resize-y rounded-lg border border-line bg-surface-alt/60 px-3 py-2 text-[13.5px] leading-[1.6] text-ink outline-none placeholder:text-muted focus:border-brand"
      />
    </section>
  )
}

/**
 * The page for a system design round.
 *
 * Nothing runs and nothing can be graded automatically, so this page does what
 * the real round does instead: the requirements sit on the left the way an
 * interviewer pastes them, the answer is written stage by stage next to a
 * whiteboard, and follow-ups arrive one at a time on request. At the end the
 * solver checks their own answer against a concrete rubric, and the share of
 * points ticked is the score. Optional AI feedback reads the same rubric.
 */
export function SystemDesignPage({ problem }: { problem: Problem }) {
  const spec = problem.systemDesign!
  const navigate = useNavigate()
  const progress = useProblemProgress(problem.slug)
  const { session } = useAuth()
  const [draft, setDraft] = useState<Draft>(() => decodeDraft(getDraft(problem.slug, 'python')))
  // The round is mostly drawing, so the board is what opens first.
  const [view, setView] = useState<View>('board')
  const [desk, setDesk] = useState(() => typeof window === 'undefined' || window.matchMedia(DESK).matches)
  const [statementOpen, setStatementOpen] = useState(readStatementOpen)
  const [showReference, setShowReference] = useState(false)
  const [recorded, setRecorded] = useState<{ ticked: number; total: number } | null>(null)
  const [celebration, setCelebration] = useState<CelebrationDetails | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  /** Bumped by a reset, so an open board remounts from the cleared entry. */
  const [boardEpoch, setBoardEpoch] = useState(0)
  const started = useRef(Date.now())
  const panel = useRef<HTMLElement | null>(null)

  const [settings, setSettings] = useState<AiSettings>(loadAiSettings)
  /** Which side of the settings is up, or false. */
  const [editingSettings, setEditingSettings] = useState<AiSettings['mode'] | false>(false)
  const [feedback, setFeedback] = useState('')
  const [feedbackError, setFeedbackError] = useState<string | null>(null)
  const [streaming, setStreaming] = useState(false)
  const abort = useRef<AbortController | null>(null)

  useEffect(() => {
    saveDraft(problem.slug, 'python', JSON.stringify(draft))
  }, [draft, problem.slug])

  useEffect(() => () => abort.current?.abort(), [])

  useEffect(() => {
    const query = window.matchMedia(DESK)
    const sync = () => setDesk(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(STATEMENT_KEY, statementOpen ? '1' : '0')
    } catch {
      // Blocked storage: the statement just opens every visit.
    }
  }, [statementOpen])

  const index = problems.findIndex((entry) => entry.slug === problem.slug)
  const previousProblem = index > 0 ? problems[index - 1] : undefined
  const nextProblem = problems[index + 1]

  const total = useMemo(() => spec.stages.reduce((sum, stage) => sum + stage.rubric.length, 0), [spec])
  const ticked = draft.ticked.length
  const percent = total ? Math.round((ticked / total) * 100) : 0
  const written = spec.stages.filter((stage) => draft.answers[stage.id]?.trim()).length
  const solved = progress?.status === 'solved'
  const blocked = aiReadiness(settings, Boolean(session))
  const needsAccount = settings.mode === 'server' && !session && isSupabaseConfigured

  const setAnswer = (stage: DesignStageId, text: string) => {
    setDraft((current) => ({ ...current, answers: { ...current.answers, [stage]: text } }))
    setRecorded(null)
  }

  const toggle = (key: string) => {
    setDraft((current) => ({
      ...current,
      ticked: current.ticked.includes(key) ? current.ticked.filter((entry) => entry !== key) : [...current.ticked, key],
    }))
    setRecorded(null)
  }

  const askFollowUp = () => {
    setDraft((current) => ({ ...current, followUps: Math.min(current.followUps + 1, spec.followUps.length) }))
  }

  const record = () => {
    const wasSolved = getProgress(problem.slug)?.status === 'solved'
    const passed = total > 0 && ticked / total >= DESIGN_PASS
    const spent = Date.now() - started.current
    recordSubmission(problem.slug, {
      at: Date.now(),
      language: 'python',
      status: passed ? 'accepted' : 'wrong-answer',
      passed: ticked,
      total,
      timeMs: spent,
      levelsCleared: passed ? 1 : 0,
      totalLevels: 1,
      code: JSON.stringify(draft),
    })
    recordDesignScore(problem.slug, percent)
    setRecorded({ ticked, total })
    if (passed) {
      setCelebration({
        title: problem.title,
        passed: ticked,
        total,
        counted: 'Rubric',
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
      return
    }
    setDraft(EMPTY)
    clearBoard(problem.slug)
    setBoardEpoch((value) => value + 1)
    setRecorded(null)
    setFeedback('')
    setConfirmReset(false)
  }

  const askFeedback = async () => {
    if (blocked || streaming) return
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller
    setFeedback('')
    setFeedbackError(null)
    setStreaming(true)
    try {
      await streamAssist(
        {
          kind: 'design',
          problem: problem.title,
          files: feedbackFiles(problem, spec, draft),
          messages: [
            {
              role: 'user',
              content:
                'This is my answer to the system design round in requirements.md. Grade it against rubric.md, stage by stage, and tell me what an interviewer would push on next.',
            },
          ],
        },
        settings,
        setFeedback,
        controller.signal,
      )
    } catch (error) {
      if (!controller.signal.aborted) setFeedbackError((error as Error).message)
    } finally {
      if (abort.current === controller) setStreaming(false)
    }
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
          onClick={() => {
            setView('check')
            // On a phone the panel sits below the whole prompt, so bring it up.
            if (window.matchMedia('(max-width: 1023px)').matches) panel.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
          }}
          className="btn-amber press h-9 px-4"
          title="Tick off the rubric against your answer"
        >
          Check against rubric
        </button>
      </div>
      <div className="flex min-w-0 items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={reset}
          onBlur={() => setConfirmReset(false)}
          className={`press hidden h-8 rounded-lg px-2.5 text-[12px] font-semibold md:block ${confirmReset ? 'bg-hard/10 text-hard' : 'text-muted hover:bg-surface-alt hover:text-ink'}`}
        >
          {confirmReset ? 'Clear answers and diagram?' : 'Reset'}
        </button>
        <ProblemClock slug={problem.slug} budgetMinutes={problem.budgetMinutes} solved={solved} />
      </div>
    </div>
  )

  const followUps = (
    <section className="mt-5 rounded-xl border border-line bg-surface-alt/50 p-3.5" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[14px] font-bold text-ink">Interviewer follow-ups</h2>
        <button
          type="button"
          onClick={askFollowUp}
          disabled={draft.followUps >= spec.followUps.length}
          className="btn-outline press h-8 px-3 text-[12.5px]"
          data-testid="design-follow-up"
        >
          {draft.followUps >= spec.followUps.length
            ? 'No more follow-ups'
            : `Interviewer follow-up (${draft.followUps + 1} of ${spec.followUps.length})`}
        </button>
      </div>
      {draft.followUps === 0 ? (
        <p className="mt-2 text-[12.5px] leading-[1.5] text-muted">
          The real round spends a lot of its hour here. Ask for one once your high-level design is down, answer it in the last stage, then ask for the next.
        </p>
      ) : (
        <ol className="mt-2.5 flex flex-col gap-2">
          {spec.followUps.slice(0, draft.followUps).map((question, at) => (
            <li key={question} className="animate-slide-in flex gap-2.5 text-[13.5px] leading-[1.55] text-ink">
              <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-soft text-[11px] font-bold text-brand-dark ring-1 ring-inset ring-brand-ring/70">
                {at + 1}
              </span>
              <span>{question}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )

  const answerView = (
    <div className="flex flex-col gap-5 p-4">
      <p className="text-[12.5px] leading-[1.5] text-muted">
        Six stages, in the order an interviewer expects them. {written} of {spec.stages.length} written so far. Saved in this browser as you type.
      </p>
      {spec.stages.map((stage, at) => (
        <StageEditor key={stage.id} stage={stage} number={at + 1} value={draft.answers[stage.id] ?? ''} onChange={(text) => setAnswer(stage.id, text)} />
      ))}
    </div>
  )

  const checkView = (
    <div className="flex flex-col gap-4 p-4">
      <div className="rounded-xl border border-line bg-surface-alt/60 p-3.5">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <span className={`text-[28px] leading-none font-extrabold ${ticked / Math.max(total, 1) >= DESIGN_PASS ? 'text-easy' : 'text-ink'}`} data-testid="design-score">
            {ticked}/{total}
          </span>
          <span className="text-[12.5px] text-muted">
            {percent}% ticked. Solved at {Math.round(DESIGN_PASS * 100)}% or more.
          </span>
        </div>
        <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-line" aria-hidden>
          <div className="h-full rounded-full bg-brand transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2.5 text-[12.5px] leading-[1.5] text-muted">
          Tick a point only if your answer says it clearly enough that an interviewer would hear it. Interviewers grade what you said, not what you meant.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button type="button" onClick={record} className="btn-amber press h-9 px-4">
            Record score
          </button>
          {recorded && (
            <span className={`text-[12.5px] font-semibold ${recorded.ticked / Math.max(recorded.total, 1) >= DESIGN_PASS ? 'text-easy' : 'text-muted'}`}>
              {recorded.ticked / Math.max(recorded.total, 1) >= DESIGN_PASS ? 'Recorded as solved.' : 'Recorded as attempted.'}
            </span>
          )}
        </div>
      </div>

      {spec.stages.map((stage, at) => {
        const answer = draft.answers[stage.id]?.trim()
        return (
          <section key={stage.id} className="rounded-xl border border-line p-3.5">
            <h3 className="text-[14px] font-bold text-ink">
              {at + 1}. {stage.title}
            </h3>
            <details className="mt-1.5">
              <summary className="cursor-pointer text-[12px] font-semibold text-muted hover:text-ink">Your answer</summary>
              <p className={`mt-1.5 whitespace-pre-wrap rounded-lg bg-surface-alt/60 px-3 py-2 text-[13px] leading-[1.55] ${answer ? 'text-ink-soft' : 'italic text-muted'}`}>
                {answer || 'Left blank.'}
              </p>
            </details>
            <ul className="mt-2.5 flex flex-col gap-2">
              {stage.rubric.map((point, item) => {
                const key = tickKey(stage.id, item)
                const on = draft.ticked.includes(key)
                return (
                  <li key={key}>
                    <label className="flex cursor-pointer items-start gap-2.5 text-[13px] leading-[1.5] text-ink">
                      <input type="checkbox" checked={on} onChange={() => toggle(key)} className="mt-[3px] h-4 w-4 shrink-0 accent-[var(--color-brand)]" />
                      <span className={on ? 'text-ink' : 'text-ink-soft'}>{point}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}

      <section>
        <h3 className="mb-2 text-[14px] font-bold text-ink">Reference answer</h3>
        {showReference ? (
          <div className="prose-problem prose-compact" dangerouslySetInnerHTML={{ __html: spec.reference }} />
        ) : (
          <SpoilerGate onOpen={() => setShowReference(true)} />
        )}
      </section>
    </div>
  )

  const feedbackView = (
    <div className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12.5px] leading-[1.5] text-muted">
          Sends the requirements, the rubric and your written stages (not the diagram) to the assistant and streams back an interviewer's debrief.
        </p>
        <button
          type="button"
          onClick={() => setEditingSettings((value) => (value ? false : settings.mode))}
          className="press shrink-0 rounded-md px-2 py-1 text-[12px] font-semibold text-muted hover:bg-surface-alt hover:text-ink"
        >
          {editingSettings ? 'Close settings' : 'Settings'}
        </button>
      </div>
      {editingSettings && (
        <div className="rounded-xl border border-line">
          <ModelSettings
            key={editingSettings}
            initial={settings}
            startOn={editingSettings}
            onCancel={() => setEditingSettings(false)}
            onSave={(next) => {
              setSettings(next)
              saveAiSettings(next)
              setEditingSettings(false)
            }}
          />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {needsAccount ? (
          <button type="button" onClick={() => openSignIn('Sign in to get feedback')} className="btn-amber press h-9 px-4">
            Sign in
          </button>
        ) : (
          <button type="button" onClick={askFeedback} disabled={Boolean(blocked) || streaming || written === 0} className="btn-amber press h-9 px-4">
            {streaming ? 'Reading your answer...' : feedback ? 'Ask again' : 'Get feedback'}
          </button>
        )}
        {streaming && (
          <button type="button" onClick={() => abort.current?.abort()} className="btn-outline press h-9 px-3">
            Stop
          </button>
        )}
        {needsAccount && !editingSettings && (
          <button type="button" onClick={() => setEditingSettings('local')} className="btn-outline press h-9 px-3">
            Run a model on this computer
          </button>
        )}
        {blocked && !needsAccount && <span className="text-[12px] text-muted">{blocked}</span>}
        {streaming && !feedback && settings.mode === 'local' && <Thinking local />}
        {!blocked && written === 0 && <span className="text-[12px] text-muted">Write at least one stage first.</span>}
      </div>
      {feedbackError && <p className="rounded-lg border border-hard/40 bg-hard/5 px-3 py-2 text-[12.5px] text-hard">{feedbackError}</p>}
      {feedback && (
        <div className="rounded-xl border border-line p-3.5">
          <Answer text={feedback} />
        </div>
      )}
    </div>
  )

  const statement = (
    <section aria-label="Statement" className={`${CARD} shrink-0 lg:h-full lg:overflow-y-auto`}>
      <div className="px-4 py-4 sm:px-5">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <h1 className="text-[19px] font-bold text-ink">{problem.title}</h1>
          <DifficultyBadge value={problem.difficulty} />
          <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10.5px] font-bold tracking-[0.05em] text-brand-dark uppercase ring-1 ring-inset ring-brand-ring/70">
            System design
          </span>
          {solved && <span className="text-[12px] font-semibold text-easy">Solved</span>}
          {desk && (
            <button
              type="button"
              onClick={() => setStatementOpen(false)}
              className="btn-icon press ml-auto"
              title="Hide the statement and give the board the room"
              aria-label="Hide the statement"
              data-testid="design-statement-hide"
            >
              <Chevron />
            </button>
          )}
        </div>
        {(problem.companies?.length ?? 0) > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {problem.companies!.map((id) => (
              <CompanyTagChip key={id} id={id} />
            ))}
          </div>
        )}
        <p className="text-[12.5px] leading-[1.5] text-muted">
          {problem.budgetMinutes} minutes. The interviewer pastes the requirements below and expects you to drive: clarify, sketch the API and data, draw it, then go deep where they push.
        </p>
        <div className="prose-problem mt-1" data-testid="design-prompt" dangerouslySetInnerHTML={{ __html: spec.prompt }} />
        {followUps}
        <details className="mt-4 rounded-lg border border-line px-3 py-2">
          <summary className="cursor-pointer text-[12.5px] font-semibold text-ink">Where this comes from</summary>
          <div className="prose-problem prose-compact mt-1 text-[13px]" dangerouslySetInnerHTML={{ __html: spec.source }} />
        </details>
        {problem.hints.length > 0 && (
          <details className="mt-2 rounded-lg border border-line px-3 py-2">
            <summary className="cursor-pointer text-[12.5px] font-semibold text-ink">Hints</summary>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-[12.5px] text-ink-soft">
              {problem.hints.map((hint) => (
                <li key={hint}>{hint}</li>
              ))}
            </ol>
          </details>
        )}
      </div>
    </section>
  )

  // Folded, the statement leaves a thin strip behind so it is one click away
  // and the open follow-up count stays in sight.
  const rail = (
    <button
      type="button"
      onClick={() => setStatementOpen(true)}
      className={`${CARD} press flex w-10 shrink-0 flex-col items-center gap-3 py-2.5 text-muted hover:text-ink`}
      title="Show the statement"
      aria-label="Show the statement"
      data-testid="design-statement-show"
    >
      <Chevron flip />
      <span className="text-[12px] font-semibold tracking-[0.04em] [writing-mode:vertical-rl]">Statement</span>
      {draft.followUps > 0 && (
        <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-soft text-[10.5px] font-bold text-brand-dark ring-1 ring-inset ring-brand-ring/70" title={`${draft.followUps} follow-ups asked`}>
          {draft.followUps}
        </span>
      )}
    </button>
  )

  const workPanel = (
    <aside ref={panel} className={`${CARD} flex shrink-0 scroll-mt-2 flex-col lg:h-full lg:overflow-hidden`}>
      <div className="flex shrink-0 overflow-x-auto border-b border-line px-3 py-2">
        <Segmented<View>
          label="Answer views"
          value={view}
          onChange={setView}
          options={[
            { value: 'board', label: 'Diagram' },
            { value: 'answer', label: 'Answer' },
            { value: 'check', label: 'Rubric' },
            { value: 'feedback', label: 'AI feedback' },
          ]}
        />
      </div>
      {view === 'board' ? (
        <div className="h-[70vh] min-h-[420px] lg:h-auto lg:min-h-0 lg:flex-1" data-testid="design-board">
          <Suspense fallback={<p className="p-4 text-[13px] text-muted">Loading the whiteboard...</p>}>
            <SoloBoard key={boardEpoch} slug={problem.slug} />
          </Suspense>
        </div>
      ) : (
        <div className="min-h-0 lg:flex-1 lg:overflow-y-auto">
          {view === 'answer' && answerView}
          {view === 'check' && checkView}
          {view === 'feedback' && feedbackView}
        </div>
      )}
    </aside>
  )

  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-2">
      {actionBar}
      {desk ? (
        <div className="flex min-h-0 flex-1 gap-2">
          {!statementOpen && rail}
          <div className="min-h-0 min-w-0 flex-1">
            <SplitPane
              direction="horizontal"
              initial={30}
              min={18}
              max={55}
              storageKey="design.statement"
              label="Resize the statement and the board"
              collapse={statementOpen ? 'none' : 'first'}
              gutter
              handle
              first={statement}
              second={workPanel}
            />
          </div>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
          {statement}
          {workPanel}
        </div>
      )}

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
