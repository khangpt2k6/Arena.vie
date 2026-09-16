import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { problems, getProblem } from '../problems'
import {
  fingerprint,
  pendingBands,
  pendingStubs,
  starterUpTo,
  trimDraftTo,
} from '../problems/starter'
import { bandLines, methodBlocks, writeAnswer } from '../problems/hatch'
import type { LanguageId } from '../lib/runtime/types'
import { LANGUAGES, getRuntime, prewarm } from '../lib/runtime'
import { filterTests, judge } from '../lib/judge'
import type { CaseResult, JudgeResult } from '../lib/judge'
import type { AnalysisResult, AnalyzePayload, FixReport } from '../lib/analysis'
import { useTests } from '../lib/useTests'
import {
  clearDraft,
  getDraft,
  getDraftSeed,
  getPreferredLanguage,
  getProgress,
  recordDesignScore,
  recordReveal,
  recordSubmission,
  saveDraft,
  setDraftSeed,
  setPreferredLanguage,
} from '../lib/storage'
import { useProblemProgress } from '../hooks/useProgress'
import { useAuth } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { SignInPanel } from '../components/SignInPanel'
import { ProblemClock } from '../components/ProblemClock'
import { Celebration } from '../components/Celebration'
import type { CelebrationDetails } from '../components/Celebration'
import { ConsolePanel } from '../components/ConsolePanel'
import { DescriptionPanel } from '../components/DescriptionPanel'
import { SplitPane } from '../components/SplitPane'
import { StepResults } from '../components/StepResults'
import { TutorialPanel } from '../components/TutorialPanel'

// Monaco is a few megabytes, so it only loads once someone opens a problem.
const CodeEditor = lazy(() => import('../components/CodeEditor'))

/**
 * How many bugs the solver claims. Counted off the BUGS literal by counting
 * tuple-opening lines rather than every "(" in the block, because a
 * parenthesis inside a reason string would otherwise inflate the count. The
 * problem statement asks for one tuple per line, so this assumes that format.
 * The panel renders before a run, so this reads the source rather than
 * executing anything.
 */
function countDeclaredBugs(source: string): number {
  const block = /BUGS\s*=\s*\[([\s\S]*?)\]/.exec(source)
  if (!block) return 0
  return block[1].split('\n').filter((line) => /^\s*\(/.test(line)).length
}

/** Small inline spinner so a slow first run never looks frozen. */
function Spinner() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.5" />
      <path
        d="M14 8a6 6 0 0 0-6-6"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function ProblemPage() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const problem = getProblem(slug)
  const progress = useProblemProgress(slug)

  const [language, setLanguage] = useState<LanguageId>(() => getPreferredLanguage())
  const [code, setCode] = useState('')
  const [running, setRunning] = useState(false)
  const [progressLabel, setProgressLabel] = useState('')
  const [result, setResult] = useState<JudgeResult | null>(null)
  const [liveCases, setLiveCases] = useState<CaseResult[]>([])
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [analysisRunning, setAnalysisRunning] = useState(false)
  const [fix, setFix] = useState<FixReport | undefined>(undefined)
  const [notice, setNotice] = useState('')
  // The open draft was written against a scaffold this build no longer ships.
  const [staleSeed, setStaleSeed] = useState(false)
  const [celebration, setCelebration] = useState<CelebrationDetails | null>(null)
  /**
   * Runs on the current step that did not clear it.
   *
   * Component state on purpose. It resets on reload, and that is fine: it
   * exists to avoid offering help before somebody has actually tried, not to
   * stop anybody getting help. A reload to make the button appear sooner is not
   * a cheat, because the button is the help.
   */
  const [missedRuns, setMissedRuns] = useState(0)
  /** The hatch was pressed for the active step in this session. */
  const [revealHere, setRevealHere] = useState(false)
  /**
   * Three columns need room. Under this width the results column folds and the
   * layout falls back to the two column shape every other problem uses.
   *
   * Folded rather than unmounted: `SplitPane`'s `collapse` keeps both children
   * in the tree, which matters because one of them is Monaco.
   */
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 1100,
  )
  const saveTimer = useRef<number | undefined>(undefined)
  /** Slug, language and step the tutorial stubs were last handed over for. */
  const stubbedAt = useRef('')

  const runtime = getRuntime(language)

  // Opening a problem is the signal that a run is coming. Booting now means
  // the first Run costs four milliseconds instead of two and a half seconds.
  useEffect(() => {
    prewarm(language)
  }, [language])

  useEffect(() => {
    const query = window.matchMedia('(max-width: 1099px)')
    const sync = () => setNarrow(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  const { session } = useAuth()
  // A build with no Supabase credentials has no way to sign anyone in, so it
  // stays the local only app it has always been rather than locking everyone out.
  const locked = isSupabaseConfigured && !session
  const starter = problem?.starter[language] ?? ''
  const supported = runtime.status !== 'unavailable' && Boolean(problem?.runner[language])

  const nextProblem = useMemo(() => {
    if (!problem) return undefined
    const index = problems.findIndex((entry) => entry.slug === problem.slug)
    return problems[index + 1]
  }, [problem])

  // Load the saved draft whenever the problem or the language changes.
  //
  // The level is read here rather than taken from `activeLevel` above so that
  // clearing a level does not put this effect's dependencies out of date and
  // reset someone's editor out from under them. A fresh start on a problem
  // three levels in still opens with the three bands they have unlocked.
  useEffect(() => {
    if (!problem) return
    const source = problem.starter[language] ?? ''
    const cleared = getProgress(problem.slug)?.levelsCleared ?? 0
    const levels = Math.max(problem.levels.length, 1)
    const unlocked = Math.min(cleared + 1, levels)
    const fresh = starterUpTo(source, unlocked)
    const draft = getDraft(problem.slug, language)
    const seed = fingerprint(fresh)

    if (draft === undefined) {
      setCode(fresh)
      setDraftSeed(problem.slug, language, seed)
      setStaleSeed(false)
    } else {
      // A draft is trimmed to the unlocked bands as well, not just the
      // scaffold. Drafts are older than the progress that reads them, they
      // come back from the account through `src/lib/sync.ts`, and one written
      // when four levels were open would otherwise reopen all four on a fresh
      // start.
      const kept = trimDraftTo(source, unlocked, draft)
      const from = getDraftSeed(problem.slug, language)

      if (from === seed) {
        // Seeded from the scaffold this build ships. The ordinary path.
        setCode(kept)
        setStaleSeed(false)
      } else if (from !== undefined && fingerprint(kept) === from) {
        // Seeded from an older scaffold and never typed into. Nothing to lose,
        // so take the current one rather than making someone ask for it.
        //
        // The draft is written here rather than left to the debounce below.
        // Storage has to move from old draft plus old seed to new draft plus
        // new seed in one step: recording only the seed leaves the old draft
        // sitting behind a fingerprint that now says it is current, and the
        // next run of this effect reads it straight back in.
        saveDraft(problem.slug, language, fresh)
        setDraftSeed(problem.slug, language, seed)
        setCode(fresh)
        setStaleSeed(false)
      } else {
        // Either the scaffold moved under real work, or the draft predates
        // seeds being recorded at all. Both keep the draft and say so: a
        // buffer someone spent an hour in is never thrown away to win an
        // argument about whitespace.
        setCode(kept)
        setStaleSeed(fingerprint(kept) !== seed)
      }
    }
    setResult(null)
    setAnalysis(null)
    setFix(undefined)
    setNotice('')
  }, [language, problem])

  // Debounce drafts so typing does not hit storage on every keystroke.
  useEffect(() => {
    if (!problem || !code) return
    window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => saveDraft(problem.slug, language, code), 400)
    return () => window.clearTimeout(saveTimer.current)
  }, [code, language, problem])

  // An empty levels array means a plain single-stage problem.
  const totalLevels = Math.max(problem?.levels.length ?? 0, 1)
  const levelsCleared = progress?.levelsCleared ?? 0
  const [timeUp, setTimeUp] = useState(false)
  const activeLevel = Math.min(levelsCleared + 1, totalLevels)

  // A tutorial step IS a level, so the gate above is the whole of the gating.
  // What is added below is presentation and one escape hatch.
  const isTutorial = problem?.category === 'tutorial'
  const revealed = progress?.revealed ?? []
  // The prose stays up after a reload, not just for the session that pressed
  // the button. Losing the answer to a refresh, with the button gone because
  // the counter went with it, would be a worse place than before pressing it.
  const revealShown = revealHere || revealed.includes(activeLevel)

  /**
   * The hatch is armed per step, and disarmed by every way a step can change.
   *
   * The problem is a dependency too, because `src/App.tsx` mounts this page
   * without a key: two tutorials share one component instance, so a counter
   * carried across a slug change would arrive at the next tutorial's first step
   * already armed, and a `revealHere` carried with it would show that step's
   * answer without anybody asking. Progress landing from another tab or from a
   * sync moves the step here as well, which a reset written into the run
   * handler would miss.
   *
   * Keyed on `levelsCleared` rather than `activeLevel` because `activeLevel`
   * saturates: clearing the last step leaves it where it was, and the hatch
   * would stay armed on a step that has just been solved.
   */
  useEffect(() => {
    setMissedRuns(0)
    setRevealHere(false)
  }, [levelsCleared, problem])

  /**
   * The step a run has just cleared, held until the solver moves on.
   *
   * Clearing a step advances `levelsCleared`, which advances `activeLevel`,
   * which swaps the panel to the next step on the same render. Without this the
   * swap is the only feedback there is: the prose they were reading vanishes,
   * new prose takes its place, and nothing says they passed. Holding the step
   * number here keeps the cleared view up until they press on, so the tutorial
   * hands over rather than jump-cutting.
   */
  const [justCleared, setJustCleared] = useState<number | null>(null)

  /** Lines the page put into the editor itself, flashed once so they are seen. */
  const [highlight, setHighlight] = useState<{ from: number; to: number } | null>(null)

  // Same argument as the hatch reset: one component instance serves every
  // problem, so anything held about a step has to go when the problem does.
  useEffect(() => {
    setJustCleared(null)
    setHighlight(null)
  }, [problem])

  // What Reset hands back, and what a fresh visit opens with: the starter
  // trimmed to the bands this solver has unlocked. A locked band's signatures
  // are as much of a spoiler as its requirements are.
  const scaffold = useMemo(() => starterUpTo(starter, activeLevel), [activeLevel, starter])

  // A draft written before a level was cleared has no stub for what that level
  // added, and re-typing a signature from the statement is busywork that also
  // invites a typo the judge then reports as a missing method.
  const pending = useMemo(
    () => pendingBands(starter, activeLevel, code),
    [activeLevel, code, starter],
  )

  /**
   * A tutorial's next step arrives with its signature already in the editor.
   *
   * Every other category offers those stubs on a button, and should: someone
   * who has moved their methods around wants to say where a new one goes. A
   * tutorial is the one place that argument does not apply. The step names one
   * method, the scaffold has one shape, and asking somebody to press a button
   * to be handed the signature the step just asked for is a step backwards in a
   * guided problem.
   *
   * Once per step, tracked on a ref rather than off `code`, so a solver who
   * deletes the signature on purpose is not fought over it on the next
   * keystroke. `pendingStubs` answers with nothing once the `def` is there, so
   * nothing is ever appended twice.
   */
  useEffect(() => {
    if (!isTutorial || !problem) return
    const key = `${problem.slug}:${language}:${activeLevel}`
    if (stubbedAt.current === key) return
    stubbedAt.current = key
    setCode((current) => {
      const stubs = current ? pendingStubs(starter, activeLevel, current) : ''
      return stubs ? `${current.replace(/\s+$/, '')}\n\n${stubs}` : current
    })
  }, [activeLevel, isTutorial, language, problem, starter])

  /**
   * Where this step's band sits in the buffer right now, as a 1-based range.
   *
   * Located rather than remembered. The stubs go in the moment a step opens,
   * which is while the solver is still reading that they cleared the last one,
   * and a flash nobody is looking at is a flash nobody saw. So the range is
   * worked out at the moment it is wanted instead of being carried from the
   * append - which also keeps the append's state updater pure, and a state
   * updater that sets other state does not reliably run at all.
   */
  const findBand = useCallback(
    (level: number) => {
      const band = bandLines(starter, level).filter((line) => line.trim().length > 0)
      if (band.length === 0) return null
      const lines = code.split('\n')
      const at = lines.findIndex((line) => line.trim() === band[0].trim())
      if (at < 0) return null
      return { from: at + 1, to: at + band.length }
    },
    [code, starter],
  )

  const tests = useTests(problem)
  const samples = useMemo(
    () => filterTests(tests, { sampleOnly: true, maxLevel: activeLevel }),
    [activeLevel, tests],
  )

  const execute = useCallback(
    async (sampleOnly: boolean) => {
      if (!problem || running) return
      if (locked) {
        setNotice('Sign in to run and submit. Reading the problem needs no account.')
        return
      }
      if (!supported) {
        setNotice(runtime.note ?? 'This language cannot run yet.')
        return
      }
      setNotice('')
      setRunning(true)
      setResult(null)
      setLiveCases([])
      setProgressLabel('Booting Python')
      try {
        const wasSolved = getProgress(problem.slug)?.status === 'solved'
        await runtime.ensureReady((message) => setProgressLabel(message))
        const outcome = await judge({
          problem,
          language,
          userCode: code,
          sampleOnly,
          maxLevel: activeLevel,
          onProgress: (done, total) => setProgressLabel(`Running test ${done}/${total}`),
          onCase: (entry) => setLiveCases((current) => [...current, entry]),
        })
        setResult(outcome)
        // A run that did not go green arms the hatch one notch. Run counts as
        // well as Submit, because the statement promises a button after three
        // runs and somebody stuck on a step presses Run. There is no reset
        // here: the effect on `levelsCleared` covers every way a step can open,
        // not just the submit that happened to be in this handler.
        if (isTutorial && outcome.status !== 'accepted') {
          setMissedRuns((count) => count + 1)
        }
        if (!sampleOnly) {
          recordSubmission(problem.slug, {
            at: Date.now(),
            language,
            status: outcome.status,
            passed: outcome.passed,
            total: outcome.total,
            timeMs: outcome.totalTimeMs,
            levelsCleared: outcome.levelsCleared,
            totalLevels,
            code,
          })
          if (outcome.status === 'accepted') {
            // A modal BETWEEN two steps is a door to close, not a hand-off: it
            // covers the prose, and dismissing it drops the solver on the next
            // step with nothing saying they passed the last one. So a tutorial
            // holds the cleared view in the step panel instead, with the move
            // on as its own button. The last step is different - that is the
            // end of the walk rather than a seam in it, and it earns the modal
            // the same as any other problem.
            const midWalk = isTutorial && outcome.levelsCleared < totalLevels
            if (midWalk) {
              setJustCleared(activeLevel)
            } else {
              setCelebration({
                title: problem.title,
                passed: outcome.passed,
                total: outcome.total,
                timeMs: outcome.totalTimeMs,
                levelsCleared: outcome.levelsCleared,
                totalLevels,
                firstSolve: !wasSolved,
                tutorial: isTutorial,
                unlockedLevel:
                  outcome.levelsCleared < totalLevels ? outcome.levelsCleared + 1 : undefined,
              })
            }
          }
        }
      } catch (error) {
        setNotice(error instanceof Error ? error.message : String(error))
      } finally {
        setRunning(false)
        setProgressLabel('')
      }
    },
    [
      activeLevel,
      code,
      isTutorial,
      language,
      locked,
      problem,
      running,
      runtime,
      supported,
      totalLevels,
    ],
  )

  /**
   * Hand over this step's answer.
   *
   * The band the step introduces is written into the editor from the reference,
   * because a build up tutorial has a defined place for it to go. Only the
   * methods that are still untouched stubs are filled: a method the solver has
   * started is left exactly as they left it, and the panel's prose carries the
   * answer for that one instead.
   *
   * Either way the gate does not move. `recordReveal` writes `revealed` and
   * nothing else, so revealing is not clearing: the next step still takes a
   * green run.
   */
  const reveal = useCallback(() => {
    if (!problem) return
    const answer = problem.reference[language] ?? ''
    const names = methodBlocks(bandLines(problem.starter[language] ?? '', activeLevel)).map(
      (block) => block.name,
    )
    if (answer && names.length > 0) {
      setCode((current) => writeAnswer(current, answer, names))
      // The answer lands somewhere in a file long enough to scroll, and the
      // solver pressing this button is by definition not sure where to look.
      // Flash the band so the code they were just given is the code they see.
      setHighlight(findBand(activeLevel))
    }
    setRevealHere(true)
    recordReveal(problem.slug, activeLevel)
  }, [activeLevel, findBand, language, problem])

  const analyze = useCallback(async () => {
    if (!problem || analysisRunning) return
    if (language !== 'python') {
      setAnalysis({ ok: false, error: 'The design analyzer currently reads Python only.' })
      return
    }
    setAnalysisRunning(true)
    try {
      // A debug problem's submission is an edit of a file the solver was handed,
      // so the analyzer gets the starter too and answers a second question:
      // how much of it did they have to touch.
      const starterCode = problem.category === 'debug' ? problem.starter.python : undefined
      const raw = await runtime.analyze(code, starterCode)
      if (!raw) {
        setAnalysis({ ok: false, error: 'This runtime cannot analyze code.' })
        return
      }
      const parsed = JSON.parse(raw) as AnalyzePayload
      setAnalysis(parsed.analysis)
      setFix(parsed.fix)
      // The design score for a debug problem is mostly a score of the starter,
      // so it is not worth recording against the solver's progress.
      if (parsed.analysis.ok && problem.category !== 'debug') {
        recordDesignScore(problem.slug, parsed.analysis.score)
      }
    } catch (error) {
      setAnalysis({ ok: false, error: error instanceof Error ? error.message : String(error) })
    } finally {
      setAnalysisRunning(false)
    }
  }, [analysisRunning, code, language, problem, runtime])

  // Ctrl or Cmd plus Enter runs, adding Shift submits. A tutorial has one
  // button and therefore one action, so both spellings do the graded run there
  // rather than leaving Shift as the only way to actually clear a step.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key !== 'Enter') return
      event.preventDefault()
      void execute(isTutorial ? false : !event.shiftKey)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [execute, isTutorial])

  if (!problem) {
    return (
      <div className="grid h-full place-items-center">
        <div className="animate-fade-up text-center">
          <p className="text-sm text-ink-soft">That problem does not exist.</p>
          <Link to="/" className="btn-brand press mt-4">
            Back to problems
          </Link>
        </div>
      </div>
    )
  }

  const editorPane = (
    <div className="flex h-full min-w-0 flex-col overflow-hidden bg-surface">
      {/*
        Raised once when the budget runs out, and dismissible. It blocks
        nothing and pauses nothing: the budget is a guide, and a modal that
        interrupts somebody mid-thought costs more than running over does.
      */}
      {timeUp && (
        <div className="animate-slide-in flex shrink-0 items-center gap-3 border-b border-line bg-hard/10 px-3 py-2 text-[12px] text-hard">
          <span className="flex-1">
            Time is up on this one. Keep going if you are close, or open the Solution tab.
          </span>
          <button
            type="button"
            onClick={() => setTimeUp(false)}
            className="press shrink-0 rounded px-1.5 py-0.5 text-[11px] text-hard/80 hover:bg-hard/10"
          >
            Dismiss
          </button>
        </div>
      )}
      <div className="flex shrink-0 flex-wrap items-center gap-2 border-b border-line px-3 py-2">
        <select
          value={language}
          onChange={(event) => {
            const next = event.target.value as LanguageId
            setLanguage(next)
            setPreferredLanguage(next)
          }}
          className="press cursor-pointer rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-medium text-ink-soft outline-none hover:bg-surface-alt focus:border-brand"
        >
          {LANGUAGES.map((id) => {
            const entry = getRuntime(id)
            const usable = entry.status !== 'unavailable' && Boolean(problem.runner[id])
            return (
              <option key={id} value={id}>
                {entry.label}
                {usable ? '' : ' (coming soon)'}
              </option>
            )
          })}
        </select>

        <button
          type="button"
          onClick={() => {
            clearDraft(problem.slug, language)
            setCode(scaffold)
            setDraftSeed(problem.slug, language, fingerprint(scaffold))
            setStaleSeed(false)
            setResult(null)
          }}
          className="btn-ghost press px-2.5 py-1.5 text-xs"
        >
          Reset to starter
        </button>

        {pending.length > 0 && (
          <button
            type="button"
            onClick={() =>
              setCode((current) => {
                const stubs = pendingStubs(starter, activeLevel, current)
                return stubs ? `${current.replace(/\s+$/, '')}\n\n${stubs}` : current
              })
            }
            className="btn-outline press animate-fade-up px-2.5 py-1.5 text-xs"
          >
            {pending.length === 1
              ? `Add the level ${pending[0].level} stubs`
              : `Add the level ${pending.map((band) => band.level).join(' and ')} stubs`}
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
          {/*
            The clock sits in the toolbar rather than next to the title,
            because the title lives inside a scrolling tab panel and a
            countdown that scrolls out of view is a countdown nobody watches.
          */}
          <ProblemClock
            slug={problem.slug}
            budgetMinutes={problem.budgetMinutes}
            solved={progress?.status === 'solved'}
            onTimeUp={() => setTimeUp(true)}
          />
          <span className="hidden text-[11px] text-muted xl:block">Ctrl + Enter to run</span>
          {/*
            A tutorial gets one button, not two.
            Run and Submit are a competition-site convention: try the visible
            cases, then commit to the whole suite. A guided step has five cases
            at one level and no reason to split them, and the split actively
            misleads here - only Submit records progress, so a step whose
            statement says "press Run" cannot be cleared by pressing Run. One
            button that does the thing the step is asking for removes the trap
            rather than documenting it.
          */}
          {isTutorial ? (
            <button
              type="button"
              onClick={() => execute(false)}
              disabled={running || locked}
              title={locked ? 'Sign in to run your code' : undefined}
              className={`btn-brand press px-4 py-1.5 text-xs ${
                running ? 'animate-ring-pulse' : ''
              }`}
            >
              {running ? (
                <>
                  <Spinner />
                  Running
                </>
              ) : (
                `Run step ${activeLevel}`
              )}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => execute(true)}
                disabled={running || locked}
                title={locked ? 'Sign in to run your code' : undefined}
                className="btn-outline press px-3 py-1.5 text-xs"
              >
                Run
              </button>
              <button
                type="button"
                onClick={() => execute(false)}
                disabled={running || locked}
                title={locked ? 'Sign in to submit' : undefined}
                className={`btn-brand press px-4 py-1.5 text-xs ${
                  running ? 'animate-ring-pulse' : ''
                }`}
              >
                {running ? (
                  <>
                    <Spinner />
                    Judging
                  </>
                ) : (
                  'Submit'
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {notice && (
        <div className="animate-slide-in shrink-0 border-b border-line bg-brand-soft px-3 py-2 text-xs text-brand-dark">
          {notice}
        </div>
      )}

      {staleSeed && (
        <div className="animate-slide-in flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line bg-surface-alt px-3 py-2 text-xs text-ink">
          <span>This draft was written against an older scaffold for this problem.</span>
          <button
            type="button"
            onClick={() => {
              clearDraft(problem.slug, language)
              setCode(scaffold)
              setDraftSeed(problem.slug, language, fingerprint(scaffold))
              setStaleSeed(false)
              setResult(null)
            }}
            className="btn-outline press px-2 py-1 text-[11px]"
          >
            Load the current one
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftSeed(problem.slug, language, fingerprint(scaffold))
              setStaleSeed(false)
            }}
            className="btn-ghost press px-2 py-1 text-[11px]"
          >
            Keep mine
          </button>
        </div>
      )}

      <div className="relative grid min-h-0 min-w-0 flex-1 place-items-stretch overflow-hidden">
        <Suspense
          fallback={
            <div className="grid h-full place-items-center text-xs text-muted">
              Loading the editor
            </div>
          }
        >
          <CodeEditor
            value={code}
            language={runtime.monacoLanguage}
            onChange={setCode}
            readOnly={running || locked}
            highlight={highlight}
          />
        </Suspense>

        {locked && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-surface/70 px-4 backdrop-blur-[3px]">
            <div className="animate-fade-up w-full max-w-xs rounded-xl border border-line bg-surface p-4 shadow-lg">
              <h2 className="text-sm font-semibold text-ink">Sign in to write code</h2>
              <p className="mt-1 mb-3 text-xs leading-5 text-muted">
                The statement, hints, solution and visuals stay open without an account. The
                editor and the judge need one.
              </p>
              <SignInPanel compact />
            </div>
          </div>
        )}
      </div>
    </div>
  )

  const consolePane = (
    <ConsolePanel
      samples={samples}
      tiered={totalLevels > 1}
      result={result}
      running={running}
      liveCases={liveCases}
      progressLabel={progressLabel}
      analysis={analysis}
      analysisRunning={analysisRunning}
      fix={fix}
      bugsDeclared={countDeclaredBugs(code)}
      onAnalyze={analyze}
      history={progress?.history ?? []}
      onRestore={setCode}
    />
  )

  // Live cases while a run is in flight, the judged ones once it lands. The
  // same element is used in the third column and, when narrow, in the console
  // pane: it holds no state, so rendering it twice costs nothing.
  const stepResults = (
    <StepResults
      activeLevel={activeLevel}
      totalLevels={totalLevels}
      cases={result?.cases ?? liveCases}
      running={running}
      cleared={levelsCleared >= activeLevel}
      justCleared={justCleared}
    />
  )

  /**
   * The tutorial's console column.
   *
   * Under 1100px the results column folds, and the step results move here
   * rather than being lost. That is the call: per step feedback is the one
   * thing a guided problem cannot afford to drop, and folding the column away
   * with nowhere for it to go makes the tutorial unusable on a phone. The
   * console covering it was the alternative and it is not good enough, because
   * the console reports the whole run and the step is about one thing.
   *
   * The wrapper is rendered narrow or not, so crossing the breakpoint moves
   * `StepResults` in and out without `ConsolePanel` changing its place in the
   * tree and remounting.
   */
  const tutorialConsolePane = (
    <div className="flex h-full min-h-0 flex-col">
      {narrow ? (
        <div className="h-1/2 min-h-0 shrink-0 border-b border-line">{stepResults}</div>
      ) : null}
      <div className="min-h-0 flex-1">{consolePane}</div>
    </div>
  )

  return (
    <div className="h-full">
      {isTutorial ? (
        // Three columns: the step, the editor, and just this step's cases. Its
        // own storage keys throughout, so dragging a tutorial's dividers does
        // not move them on every ordinary problem.
        <SplitPane
          direction="horizontal"
          initial={30}
          min={20}
          max={45}
          storageKey="tutorial.columns"
          label="Resize the step and the editor"
          first={
            <div className="h-full border-r border-line">
              <TutorialPanel
                problem={problem}
                levelsCleared={levelsCleared}
                activeLevel={activeLevel}
                revealed={revealed}
                onReveal={missedRuns >= 3 ? reveal : null}
                revealShown={revealShown}
                justCleared={justCleared}
                onNextStep={() => {
                  setJustCleared(null)
                  // Now they are looking at the editor, so now the newly opened
                  // step's stubs get their flash.
                  setHighlight(findBand(activeLevel))
                }}
              />
            </div>
          }
          second={
            <SplitPane
              direction="horizontal"
              initial={64}
              min={40}
              max={80}
              storageKey="tutorial.editorResults"
              label="Resize the editor and the step results"
              collapse={narrow ? 'second' : 'none'}
              first={
                <SplitPane
                  direction="vertical"
                  initial={58}
                  min={25}
                  max={80}
                  storageKey="tutorial.editorConsole"
                  label="Resize the editor and the console"
                  first={editorPane}
                  second={tutorialConsolePane}
                />
              }
              second={<div className="h-full border-l border-line">{stepResults}</div>}
            />
          }
        />
      ) : (
        <SplitPane
          direction="horizontal"
          initial={42}
          min={25}
          max={65}
          storageKey="problem.columns"
          label="Resize the statement and the editor"
          first={
            <div className="h-full border-r border-line">
              <DescriptionPanel
                problem={problem}
                tests={tests}
                levelsCleared={levelsCleared}
                activeLevel={activeLevel}
              />
            </div>
          }
          second={
            <SplitPane
              direction="vertical"
              initial={58}
              min={25}
              max={80}
              storageKey="problem.editorConsole"
              label="Resize the editor and the console"
              first={editorPane}
              second={consolePane}
            />
          }
        />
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
