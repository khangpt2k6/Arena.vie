import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { problems } from '../../problems/catalog'
import { encodeWorkspace } from '../../problems/codebase/grading'
import type { Problem } from '../../problems/types'
import type { FoundAgent } from '../../../desktop/src/bridge'
import { desktop } from '../../lib/desktop'
import { getRuntime, prewarm } from '../../lib/runtime'
import { judge } from '../../lib/judge'
import type { CaseResult, JudgeResult } from '../../lib/judge'
import { clearDraft, getDraft, getProgress, recordSubmission, saveDraft } from '../../lib/storage'
import { useProblemProgress } from '../../hooks/useProgress'
import { useLeaveGuard } from '../../hooks/useLeaveGuard'
import { useAuth } from '../../lib/auth'
import { useSignInWall } from '../../lib/access'
import { hasRook } from '../../lib/rook'
import { newId } from '../../lib/replay/recorder'
import { gradeAhead } from '../../lib/replay/useReview'
import { useTape } from '../../lib/replay/useTape'
import type { CallVerdict } from '../../lib/replay/verdict'
import { highlightCodeBlocks, handleCodeCopy } from '../../lib/highlight'
import { SignInPanel } from '../SignInPanel'
import { ProblemClock } from '../ProblemClock'
import { Celebration } from '../Celebration'
import type { CelebrationDetails } from '../Celebration'
import { SplitPane } from '../SplitPane'
import { DifficultyBadge } from '../badges'
import { FileTree } from './FileTree'
import { MarkdownView } from './MarkdownView'
import { ResultsPanel } from './ResultsPanel'
import { Terminal } from './Terminal'
import { AssistantPanel } from './AssistantPanel'
import type { AgentWorkspace } from './AgentPanel'
import type { AgentHosting } from './OwnAgent'
import { OfferPane } from './OfferPane'
import type { Offer } from './OfferPane'
import { ScorecardPanel } from './ScorecardPanel'
import type { Submission } from '../../lib/ai/grade'
import { saveChat } from '../../lib/ai/assistant'
import { ownChat, saveAgentChat } from '../../lib/ai/agent'
import type { TerminalRequest } from './Terminal'
import { changes, decodeDraft, encodeDraft } from './workspaceState'
import type { Files } from './workspaceState'
import { Owl } from '../Owl'

const WorkspaceEditor = lazy(() => import('./WorkspaceEditor'))
const AgentTerminal = lazy(() => import('./AgentTerminal'))

const CARD = 'h-full min-h-0 min-w-0 overflow-hidden rounded-xl border border-line bg-surface'
const GUTTERS = '[&_.split-gutter[data-axis=x]]:w-2 [&_.split-gutter[data-axis=y]]:h-2'
const SOLUTION = 'solution:'
/** The tab a waiting diff is read in. */
const OFFER = 'offer:'
/** The candidate counts as typing this long after a key, and nothing takes the editor away meanwhile. */
const TYPING_MS = 3000
const COMMAND_TIMEOUT_MS = 10000

type Panel = 'terminal' | 'agent' | 'results' | 'notes' | 'assistant' | 'scorecard'

function basename(path: string): string {
  return path.slice(path.lastIndexOf('/') + 1)
}

function Spinner() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-4 w-4 ${flip ? 'rotate-180' : ''}`} fill="none" aria-hidden>
      <path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/**
 * The practice page for a codebase problem: an explorer, tabbed files, and a
 * terminal, laid out like a small editor.
 *
 * Everything the solver changes lives in `files`. The terminal and Submit both
 * send the whole map to the Python runtime, which writes it into a fresh
 * folder for every run, so what runs is always exactly what is on screen.
 */
export function CodebasePage({ problem }: { problem: Problem }) {
  const workspace = problem.workspace!
  const starter = workspace.files
  const navigate = useNavigate()
  const location = useLocation()
  const progress = useProblemProgress(problem.slug)
  const { session } = useAuth()
  const locked = useSignInWall()
  const runtime = getRuntime('python')
  // An AI-assisted round puts the assistant beside the editor, the way the
  // interview does. In chat it reads files and answers; as an agent it can
  // edit, but only through diffs the solver accepts.
  const assisted = problem.category === 'ai'

  const [files, setFiles] = useState<Files>(() => decodeDraft(starter, getDraft(problem.slug, 'python')))
  const [tabs, setTabs] = useState<string[]>(() => workspace.open.filter((path) => path in starter))
  // The README is the task statement, so a fresh start opens on it.
  const [active, setActive] = useState<string | null>(() => workspace.open[0] ?? null)
  const [source, setSource] = useState<Set<string>>(() => new Set())
  const [panel, setPanel] = useState<Panel>('terminal')
  const [request, setRequest] = useState<TerminalRequest | null>(null)
  const [terminalBusy, setTerminalBusy] = useState(false)
  const [judging, setJudging] = useState(false)
  const [progressLabel, setProgressLabel] = useState('')
  const [result, setResult] = useState<JudgeResult | null>(null)
  const [live, setLive] = useState<CaseResult[]>([])
  const [celebration, setCelebration] = useState<CelebrationDetails | null>(null)
  const [solutionShown, setSolutionShown] = useState(false)
  const [confirming, setConfirming] = useState<'reset' | 'solution' | null>(null)
  const [notice, setNotice] = useState('')
  const [timeUp, setTimeUp] = useState(false)
  const [phone, setPhone] = useState(() => typeof window !== 'undefined' && window.innerWidth < 760)
  // With the assistant beside the editor, a tablet has no room for a third column.
  const [explorerOpen, setExplorerOpen] = useState(
    () => typeof window === 'undefined' || window.innerWidth >= (assisted ? 1024 : 760),
  )
  const [assistantOpen, setAssistantOpen] = useState(true)
  const [agentBusy, setAgentBusy] = useState(false)
  /** The candidate's own agent in a terminal here, which only the desktop app can do. */
  const [hosted, setHosted] = useState<{ agent: FoundAgent; code: string; run: number; ended: boolean } | null>(null)
  const hosting = useMemo<AgentHosting | undefined>(
    () =>
      desktop && {
        running: hosted && !hosted.ended ? hosted.agent : null,
        start: (agent, code) => {
          setHosted((last) => ({ agent, code, run: (last?.run ?? 0) + 1, ended: false }))
          setPanel('agent')
        },
        stop: () => {
          setHosted(null)
          setPanel((now) => (now === 'agent' ? 'terminal' : now))
        },
      },
    [hosted],
  )
  // The files as last submitted this sitting, so the leave warning knows what is new.
  const [submittedDraft, setSubmittedDraft] = useState<string | null>(null)
  const [offer, setOffer] = useState<Offer | null>(null)
  /** What the last submit handed in, for the scorecard and the link to the review. */
  const [submission, setSubmission] = useState<Submission | null>(null)
  /** How the calls on the agent's edits went, null when nobody can say. */
  const [calls, setCalls] = useState<CallVerdict[] | 'grading' | null>(null)
  // Bumped by Reset: remounts the assistant and the terminal so the round starts clean.
  const [round, setRound] = useState(0)
  const saveTimer = useRef<number | undefined>(undefined)
  const requestSeq = useRef(0)
  // The agent reads and runs against the files as they are this instant, not
  // as they were when its run began, so it keeps its own pointer to them.
  const filesRef = useRef(files)
  filesRef.current = files
  const typedAt = useRef(0)
  const beforeOffer = useRef<string | null>(null)
  /** Stops the grading ahead of a review that a newer submit has made stale. */
  const ahead = useRef<AbortController | null>(null)
  const tape = useTape(problem.slug, starter, files)
  // Set by a review that put the round back to one of its moments. Read once, so a reload does not repeat it.
  const [carryOn] = useState(() => Boolean((location.state as { carryOn?: boolean } | null)?.carryOn))
  useEffect(() => {
    if (carryOn) navigate('.', { replace: true, state: null })
  }, [carryOn, navigate])

  useEffect(() => {
    prewarm('python')
  }, [])

  useEffect(() => {
    const query = window.matchMedia('(max-width: 759px)')
    const sync = () => {
      setPhone(query.matches)
      if (query.matches) setExplorerOpen(false)
    }
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  // Save as you type, debounced, and only what differs from the starter.
  useEffect(() => {
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(
      () => saveDraft(problem.slug, 'python', encodeDraft(starter, files)),
      400,
    )
    return () => window.clearTimeout(saveTimer.current)
  }, [files, problem.slug, starter])

  const changed = useMemo(() => changes(starter, files), [files, starter])
  const draftNow = useMemo(() => encodeDraft(starter, files), [files, starter])
  const unsubmitted = changed.size > 0 && draftNow !== submittedDraft
  const leaveDialog = useLeaveGuard(
    agentBusy || unsubmitted,
    agentBusy ? 'The agent is still working and will stop. Your code is saved.' : 'Your code is saved, but these changes are not submitted yet.',
  )
  const paths = useMemo(() => Object.keys(files), [files])
  const index = problems.findIndex((entry) => entry.slug === problem.slug)
  const previousProblem = index > 0 ? problems[index - 1] : undefined
  const nextProblem = problems[index + 1]
  const editorial = useMemo(() => highlightCodeBlocks(problem.editorial), [problem])

  /** Brings a tab to the front because the candidate asked for it, which the recording notes. */
  const show = useCallback(
    (key: string) => {
      setActive(key)
      if (key !== OFFER && !key.startsWith(SOLUTION)) tape.note((recorder) => recorder.opened(key))
    },
    [tape],
  )

  const openFile = useCallback(
    (key: string) => {
      setTabs((current) => (current.includes(key) ? current : [...current, key]))
      show(key)
      if (window.matchMedia('(max-width: 759px)').matches) setExplorerOpen(false)
    },
    [show],
  )

  // A new diff comes to the front unless somebody is in the middle of a line,
  // and once it is answered the tab that was open before comes back.
  const onOffer = useCallback((next: Offer | null) => {
    setOffer(next)
    setActive((current) => {
      if (!next) return current === OFFER ? beforeOffer.current : current
      if (current !== OFFER) beforeOffer.current = current
      return Date.now() - typedAt.current > TYPING_MS ? OFFER : current
    })
  }, [])
  const showOffer = useCallback(() => setActive(OFFER), [])

  const closeTab = (key: string) => {
    const next = tabs.filter((entry) => entry !== key)
    if (active === key) setActive(next[Math.min(tabs.indexOf(key), next.length - 1)] ?? null)
    setTabs(next)
  }

  const createFile = useCallback(
    (path: string) => {
      setFiles((current) => (path in current ? current : { ...current, [path]: '' }))
      openFile(path)
    },
    [openFile],
  )

  const deleteFile = useCallback((path: string) => {
    setFiles((current) => {
      const next = { ...current }
      delete next[path]
      return next
    })
    setTabs((current) => current.filter((entry) => entry !== path))
    setActive((current) => (current === path ? null : current))
  }, [])

  const revertFile = useCallback(
    (path: string) => {
      setFiles((current) => ({ ...current, [path]: starter[path] }))
    },
    [starter],
  )

  const execute = useCallback(
    async (line: string) => {
      if (locked) return { output: 'Sign in to run code.\n', code: 1 }
      if (!runtime.runCommand) return { output: 'This runtime has no terminal.\n', code: 1 }
      const ran = await runtime.runCommand({ files, command: line, timeoutMs: COMMAND_TIMEOUT_MS })
      tape.note((recorder) => recorder.ran('you', line, ran.code, ran.output))
      return ran
    },
    [files, locked, runtime, tape],
  )

  const agentWorkspace = useMemo<AgentWorkspace>(
    () => ({
      paths: () => Object.keys(filesRef.current),
      read: (path) => filesRef.current[path],
      starter: (path) => starter[path],
      write: (path, content) => {
        filesRef.current = { ...filesRef.current, [path]: content }
        setFiles((current) => ({ ...current, [path]: content }))
        setTabs((current) => (current.includes(path) ? current : [...current, path]))
        setActive(path)
      },
      run: async (command, over) => {
        if (locked) return { output: 'Sign in to run code.\n', code: 1 }
        if (!runtime.runCommand) return { output: 'This runtime has no terminal.\n', code: 1 }
        return runtime.runCommand({ files: { ...filesRef.current, ...over }, command, timeoutMs: COMMAND_TIMEOUT_MS })
      },
    }),
    [locked, runtime, starter],
  )

  const runInTerminal = useCallback((line: string) => {
    setPanel('terminal')
    requestSeq.current += 1
    setRequest({ id: requestSeq.current, line })
  }, [])

  const submit = useCallback(async () => {
    if (judging) return
    if (locked) {
      setNotice('Sign in to submit.')
      return
    }
    setNotice('')
    setPanel('results')
    setJudging(true)
    setSubmittedDraft(encodeDraft(starter, files))
    setResult(null)
    setLive([])
    setProgressLabel('Booting Python')
    try {
      const wasSolved = getProgress(problem.slug)?.status === 'solved'
      await runtime.ensureReady((message) => setProgressLabel(message))
      const outcome = await judge({
        problem,
        language: 'python',
        userCode: encodeWorkspace(files),
        sampleOnly: false,
        onProgress: (done, total) => setProgressLabel(`Running test ${done}/${total}`),
        onCase: (entry) => setLive((current) => [...current, entry]),
      })
      setResult(outcome)
      tape.note((recorder) => recorder.submitted(outcome.passed, outcome.total))
      const replay = await tape.keep()
      setSubmission({ id: newId(), files, result: outcome, replay })
      ahead.current?.abort()
      const { signal } = (ahead.current = new AbortController())
      setCalls(replay ? 'grading' : null)
      if (replay) void gradeAhead(replay, signal).then((found) => !signal.aborted && setCalls(found))
      recordSubmission(problem.slug, {
        at: Date.now(),
        language: 'python',
        status: outcome.status,
        passed: outcome.passed,
        total: outcome.total,
        timeMs: outcome.totalTimeMs,
        levelsCleared: outcome.levelsCleared,
        totalLevels: 1,
        code: encodeDraft(starter, files),
      })
      if (outcome.status === 'accepted') {
        setCelebration({
          title: problem.title,
          passed: outcome.passed,
          total: outcome.total,
          timeMs: outcome.totalTimeMs,
          levelsCleared: 1,
          totalLevels: 1,
          firstSolve: !wasSolved,
        })
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : String(error))
    } finally {
      setJudging(false)
      setProgressLabel('')
    }
  }, [files, judging, locked, problem, runtime, starter, tape])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key !== 'Enter') return
      event.preventDefault()
      if (event.shiftKey) void submit()
      else runInTerminal('pytest')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [runInTerminal, submit])

  const confirm = (what: 'reset' | 'solution') => {
    if (confirming !== what) {
      setConfirming(what)
      window.setTimeout(() => setConfirming((current) => (current === what ? null : current)), 3500)
      return
    }
    setConfirming(null)
    if (what === 'reset') {
      const fresh = { ...starter }
      tape.restart(fresh)
      setFiles(fresh)
      setSubmission(null)
      setTabs(workspace.open.filter((path) => path in starter))
      setActive(workspace.open[0] ?? null)
      clearDraft(problem.slug, 'python')
      // Everything else from the round goes too: both assistant chats (the
      // remount stops a run in progress), the test results and the terminal.
      saveChat(problem.slug, [])
      saveAgentChat(problem.slug, [])
      saveAgentChat(ownChat(problem.slug), [])
      setRound((count) => count + 1)
      setResult(null)
      setLive([])
      setSubmittedDraft(null)
      setSolutionShown(false)
      setNotice('')
      setPanel('terminal')
    } else {
      setSolutionShown(true)
      tape.note((recorder) => recorder.peeked())
      const keys = Object.keys(workspace.solution).sort().map((path) => SOLUTION + path)
      setTabs((current) => [...current, ...keys.filter((key) => !current.includes(key))])
      setActive(keys[0] ?? null)
      setPanel('notes')
    }
  }

  const reviewId = submission?.replay?.id
  const showsOffer = active === OFFER && offer !== null
  const activeIsSolution = active?.startsWith(SOLUTION) ?? false
  const activePath = active && !showsOffer ? (activeIsSolution ? active.slice(SOLUTION.length) : active) : null
  const activeExists = activePath !== null && (activeIsSolution ? activePath in workspace.solution : activePath in files)
  const showMarkdown = activeExists && !activeIsSolution && activePath!.endsWith('.md') && !source.has(activePath!)
  const hasMain = 'main.py' in files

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
          {assisted && (
            <span
              className="hidden shrink-0 cursor-help items-center gap-1.5 text-[11.5px] font-medium text-muted xl:flex"
              title="Every edit and every answer you give is kept in this browser. After you submit, the review runs the tests on each one."
            >
              <span className="h-1.5 w-1.5 rounded-full bg-hard" aria-hidden />
              Recording
            </span>
          )}
        </div>
      </nav>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => runInTerminal('pytest')}
          disabled={terminalBusy || locked}
          title="Run pytest in the terminal (Ctrl+Enter)"
          className="btn-outline press h-9 whitespace-nowrap px-3 sm:px-3.5"
        >
          {terminalBusy ? (
            <Spinner />
          ) : (
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
              <path d="M5 3.4v9.2a.6.6 0 0 0 .9.5l7.3-4.6a.6.6 0 0 0 0-1L5.9 2.9a.6.6 0 0 0-.9.5Z" />
            </svg>
          )}
          Run tests
        </button>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={judging || locked}
          title="Run every test, hidden ones included (Ctrl+Shift+Enter)"
          className={`btn-amber press h-9 px-3.5 sm:min-w-[6.5rem] sm:px-4 ${judging ? 'animate-ring-pulse' : ''}`}
        >
          {judging ? (
            <>
              <Spinner />
              Judging
            </>
          ) : (
            <>
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
                <path d="M8 12.5V3.8M4.2 7.4 8 3.6l3.8 3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Submit
            </>
          )}
        </button>
      </div>

      <div className="flex items-center justify-end gap-1.5">
        {assisted && !phone && (
          <button
            type="button"
            onClick={() => setAssistantOpen((open) => !open)}
            aria-pressed={assistantOpen}
            className={`press h-8 rounded-lg px-2.5 text-[12px] font-semibold ${assistantOpen ? 'bg-brand-soft text-ink' : 'text-muted hover:bg-surface-alt hover:text-ink'}`}
            title={assistantOpen ? 'Hide the assistant' : 'Show the assistant'}
          >
            Assistant
          </button>
        )}
        <button
          type="button"
          onClick={() => confirm('reset')}
          className={`press hidden h-8 rounded-lg px-2.5 text-[12px] font-semibold md:block ${confirming === 'reset' ? 'bg-hard/10 text-hard' : 'text-muted hover:bg-surface-alt hover:text-ink'}`}
          title="Start over: files, assistant, test results"
        >
          {confirming === 'reset' ? 'Reset everything?' : 'Reset'}
        </button>
        <button
          type="button"
          onClick={() => confirm('solution')}
          disabled={solutionShown}
          className={`press hidden h-8 rounded-lg px-2.5 text-[12px] font-semibold md:block ${confirming === 'solution' ? 'bg-medium/10 text-medium' : 'text-muted hover:bg-surface-alt hover:text-ink'} disabled:opacity-50`}
          title="Open the reference solution"
        >
          {confirming === 'solution' ? 'Show solution?' : 'Solution'}
        </button>
        <ProblemClock
          slug={problem.slug}
          budgetMinutes={problem.budgetMinutes}
          solved={progress?.status === 'solved'}
          onTimeUp={() => setTimeUp(true)}
        />
      </div>
    </div>
  )

  const tabBar = (
    <div className="flex h-9 shrink-0 items-stretch overflow-x-auto border-b border-line bg-surface-alt/50">
      <button
        type="button"
        onClick={() => setExplorerOpen((open) => !open)}
        className={`press grid w-9 shrink-0 place-items-center border-r border-line ${explorerOpen ? 'text-ink' : 'text-muted'} hover:text-ink`}
        title={explorerOpen ? 'Hide the explorer' : 'Show the explorer'}
        aria-label="Toggle the explorer"
      >
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
          <path d="M2 4.2a1 1 0 0 1 1-1h3.2l1.4 1.5H13a1 1 0 0 1 1 1v6.1a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4.2Z" stroke="currentColor" strokeWidth="1.3" />
        </svg>
      </button>
      {tabs.map((key) => {
        const isSolution = key.startsWith(SOLUTION)
        const path = isSolution ? key.slice(SOLUTION.length) : key
        const selected = key === active
        return (
          <div
            key={key}
            className={`group flex shrink-0 items-center border-r border-line ${selected ? 'bg-surface text-ink shadow-[inset_0_-2px_0_var(--color-brand)]' : 'text-muted hover:text-ink'}`}
          >
            <button type="button" onClick={() => show(key)} className="flex h-full items-center gap-1.5 pr-1 pl-3 text-[12.5px]" title={isSolution ? `${path} (solution)` : path}>
              <span className={isSolution ? 'italic' : changed.has(path) ? 'text-medium' : ''}>{basename(path)}</span>
              {isSolution && <span className="text-[10.5px] font-semibold text-medium">solution</span>}
            </button>
            <button
              type="button"
              onClick={() => closeTab(key)}
              className="mr-1 grid h-6 w-6 place-items-center rounded text-muted hover:bg-surface-alt hover:text-ink"
              aria-label={`Close ${basename(path)}`}
            >
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden>
                <path d="m4.5 4.5 7 7m0-7-7 7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        )
      })}
      {offer && (
        <button
          type="button"
          onClick={showOffer}
          className={`flex shrink-0 items-center gap-1.5 border-r border-line px-3 text-[12.5px] font-semibold ${showsOffer ? 'bg-surface text-ink shadow-[inset_0_-2px_0_var(--color-brand)]' : 'text-brand-dark hover:text-ink'}`}
        >
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" aria-hidden />
          Edit to {basename(offer.change.path)}
        </button>
      )}
    </div>
  )

  const editorPane = (
    <div className={`${CARD} relative flex flex-col`}>
      {tabBar}
      {activeExists && (
        <div className="flex h-7 shrink-0 items-center gap-2 border-b border-line px-3 font-mono text-[11.5px] text-muted">
          <span className="truncate">
            {activePath!.split('/').join(' / ')}
            {activeIsSolution && ' (solution, read only)'}
          </span>
          {!activeIsSolution && activePath!.endsWith('.md') && (
            <button
              type="button"
              onClick={() =>
                setSource((current) => {
                  const next = new Set(current)
                  if (next.has(activePath!)) next.delete(activePath!)
                  else next.add(activePath!)
                  return next
                })
              }
              className="press ml-auto rounded px-1.5 py-0.5 font-sans text-[11px] font-semibold hover:bg-surface-alt hover:text-ink"
            >
              {showMarkdown ? 'Edit source' : 'Preview'}
            </button>
          )}
        </div>
      )}
      <div className="relative min-h-0 flex-1">
        {showsOffer ? (
          <OfferPane offer={offer} now={files[offer.change.path]} rook={hasRook(problem.slug) && offer.change.id.startsWith('rook:')} />
        ) : !activeExists ? (
          <div className="grid h-full place-items-center px-6 text-center text-[13px] text-muted">
            Open a file from the explorer.
          </div>
        ) : showMarkdown ? (
          <MarkdownView source={files[activePath!]} />
        ) : (
          <Suspense
            fallback={
              <div className="flex items-center gap-2 px-5 py-4 text-xs text-muted">
                <Owl mood="laptop" size={40} motion="bob" eager />
                Loading editor
              </div>
            }
          >
            <WorkspaceEditor
              modelPath={`${problem.slug}/${activeIsSolution ? 'solution' : 'workspace'}/${activePath}`}
              path={activePath!}
              value={activeIsSolution ? workspace.solution[activePath!] : files[activePath!]}
              onChange={(text) => {
                if (activeIsSolution || locked) return
                typedAt.current = Date.now()
                setFiles((current) => ({ ...current, [activePath!]: text }))
              }}
              readOnly={activeIsSolution || locked}
            />
          </Suspense>
        )}
        {locked && (
          <div className="animate-backdrop-in absolute inset-0 z-10 grid place-items-center bg-surface/70 px-4 backdrop-blur-[3px]">
            <div className="animate-pop-in relative w-full max-w-xs rounded-2xl border border-line bg-surface p-5 shadow-float">
              <Owl mood="wink" size={72} motion="pop" eager className="absolute -top-12 right-3" />
              <h2 className="mb-3 text-[15px] font-bold text-ink">Sign in to write code</h2>
              <SignInPanel compact />
            </div>
          </div>
        )}
      </div>
    </div>
  )

  const assistant = assisted ? (
    <AssistantPanel
      key={round}
      slug={problem.slug}
      title={problem.title}
      files={files}
      tabs={tabs.filter((key) => !key.startsWith(SOLUTION))}
      signedIn={Boolean(session)}
      workspace={agentWorkspace}
      tape={tape}
      carryOn={carryOn && round === 0}
      onBusyChange={setAgentBusy}
      onOffer={phone ? undefined : onOffer}
      onShowOffer={phone ? undefined : showOffer}
      hosting={hosting}
    />
  ) : null

  const panelTab = (key: Panel, label: string, extra?: string) => (
    <button
      type="button"
      onClick={() => setPanel(key)}
      className={`relative h-full px-3 text-[11.5px] font-bold uppercase tracking-[0.06em] ${panel === key ? 'text-ink shadow-[inset_0_-2px_0_var(--color-brand)]' : 'text-muted hover:text-ink'}`}
    >
      {label}
      {extra && <span className="ml-1.5 font-mono text-[10.5px] normal-case tracking-normal">{extra}</span>}
    </button>
  )

  const bottomPane = (
    <div className={`${CARD} flex flex-col`}>
      <div className="flex h-9 shrink-0 items-stretch gap-1 border-b border-line px-1.5">
        {panelTab('terminal', 'Terminal')}
        {hosted && panelTab('agent', hosted.agent.name)}
        {panelTab('results', 'Results', result ? `${result.passed}/${result.total}` : undefined)}
        {panelTab('scorecard', 'Scorecard')}
        {solutionShown && panelTab('notes', 'Solution notes')}
        {assisted && phone && panelTab('assistant', 'Assistant')}
        {panel === 'terminal' && (
          <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={() => runInTerminal('pytest')} disabled={terminalBusy || locked} className="press rounded-md px-2 py-1 font-mono text-[11.5px] text-muted hover:bg-surface-alt hover:text-ink disabled:opacity-50">
              pytest
            </button>
            {hasMain && (
              <button type="button" onClick={() => runInTerminal('python main.py')} disabled={terminalBusy || locked} className="press rounded-md px-2 py-1 font-mono text-[11.5px] text-muted hover:bg-surface-alt hover:text-ink disabled:opacity-50">
                python main.py
              </button>
            )}
          </div>
        )}
      </div>
      <div className="min-h-0 flex-1">
        <div className={panel === 'terminal' ? 'h-full' : 'hidden'}>
          <Terminal
            key={round}
            project={problem.slug}
            files={files}
            starter={starter}
            execute={execute}
            onOpen={openFile}
            onCreate={createFile}
            onDelete={deleteFile}
            request={request}
            disabled={locked}
            onBusy={setTerminalBusy}
          />
        </div>
        {hosted && (
          <div className={panel === 'agent' ? 'h-full' : 'hidden'}>
            <Suspense fallback={null}>
              <AgentTerminal key={hosted.run} agent={hosted.agent.key} code={hosted.code} shown={panel === 'agent'} onExit={() => setHosted((now) => now && { ...now, ended: true })} />
            </Suspense>
          </div>
        )}
        {panel === 'results' && (
          <ResultsPanel result={result} live={live} running={judging} progress={progressLabel} reviewHref={reviewId ? `/replay/${reviewId}` : undefined} assisted={assisted} />
        )}
        {panel === 'assistant' && assistant}
        {panel === 'scorecard' && (
          <ScorecardPanel
            problem={problem}
            submission={submission}
            calls={calls}
            spentMs={progress?.spentMs ?? 0}
            signedIn={Boolean(session)}
          />
        )}
        {panel === 'notes' && (
          <div className="h-full overflow-y-auto px-5 py-4">
            <div className="prose-problem max-w-3xl" onClick={(event) => handleCodeCopy(event.target)} dangerouslySetInnerHTML={{ __html: editorial }} />
          </div>
        )}
      </div>
    </div>
  )

  const workArea = (
    <SplitPane
      direction="vertical"
      initial={62}
      min={25}
      max={85}
      storageKey="codebase.editorPanel"
      label="Resize the editor and the terminal"
      gutter
      makeRoom={hosted ? 42 : undefined}
      first={editorPane}
      second={bottomPane}
    />
  )

  return (
    <div className={`flex h-full min-h-0 flex-col gap-2 p-2 ${GUTTERS}`}>
      {actionBar}
      {(notice || timeUp) && (
        <div className="animate-slide-in flex shrink-0 items-center gap-2 rounded-lg border border-line bg-surface-alt px-3 py-1.5 text-xs font-medium text-ink">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
          <span className="flex-1">{notice || "Time's up. Stuck? Press Solution to see the reference."}</span>
          <button
            type="button"
            onClick={() => {
              setNotice('')
              setTimeUp(false)
            }}
            className="press rounded px-1.5 text-[11px] font-semibold text-muted hover:text-ink"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="min-h-0 flex-1">
        {/* Keyed by the breakpoint: a phone split is not a desk split, and
            carrying one state across would save the phone's 45% under the
            desk's storage key. */}
        <SplitPane
          key={phone ? 'phone' : 'desk'}
          direction="horizontal"
          initial={phone ? 45 : 19}
          min={12}
          max={phone ? 70 : 40}
          storageKey={phone ? undefined : 'codebase.explorer'}
          label="Resize the explorer"
          collapse={explorerOpen ? 'none' : 'first'}
          gutter
          first={
            <div className={CARD}>
              <FileTree
                paths={paths}
                changed={changed}
                active={activeIsSolution ? null : activePath}
                onOpen={openFile}
                onCreate={createFile}
                onDelete={deleteFile}
                onRevert={revertFile}
                readOnly={locked}
              />
            </div>
          }
          second={
            assisted && !phone ? (
              <SplitPane
                direction="horizontal"
                initial={70}
                min={40}
                max={82}
                storageKey="codebase.assistant"
                label="Resize the assistant"
                collapse={assistantOpen ? 'none' : 'second'}
                gutter
                first={workArea}
                second={<div className={CARD}>{assistant}</div>}
              />
            ) : (
              workArea
            )
          }
        />
      </div>

      {leaveDialog}
      <Celebration
        details={celebration}
        onClose={() => setCelebration(null)}
        onReview={
          assisted && reviewId
            ? () => {
                setCelebration(null)
                navigate(`/replay/${reviewId}`)
              }
            : undefined
        }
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
