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
  recordSubmission,
  saveDraft,
  setDraftSeed,
  setPreferredLanguage,
} from '../lib/storage'
import { useProblemProgress } from '../hooks/useProgress'
import { useAuth } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { SignInPanel } from '../components/SignInPanel'
import { Celebration } from '../components/Celebration'
import type { CelebrationDetails } from '../components/Celebration'
import { ConsolePanel } from '../components/ConsolePanel'
import { DescriptionPanel } from '../components/DescriptionPanel'
import { SplitPane } from '../components/SplitPane'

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
  const saveTimer = useRef<number | undefined>(undefined)

  const runtime = getRuntime(language)

  // Opening a problem is the signal that a run is coming. Booting now means
  // the first Run costs four milliseconds instead of two and a half seconds.
  useEffect(() => {
    prewarm(language)
  }, [language])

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

  // An empty levels array means a plain single stage problem.
  const totalLevels = Math.max(problem?.levels.length ?? 0, 1)
  const levelsCleared = progress?.levelsCleared ?? 0
  const activeLevel = Math.min(levelsCleared + 1, totalLevels)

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
            setCelebration({
              title: problem.title,
              passed: outcome.passed,
              total: outcome.total,
              timeMs: outcome.totalTimeMs,
              levelsCleared: outcome.levelsCleared,
              totalLevels,
              firstSolve: !wasSolved,
              unlockedLevel:
                outcome.levelsCleared < totalLevels ? outcome.levelsCleared + 1 : undefined,
            })
          }
        }
      } catch (error) {
        setNotice(error instanceof Error ? error.message : String(error))
      } finally {
        setRunning(false)
        setProgressLabel('')
      }
    },
    [activeLevel, code, language, locked, problem, running, runtime, supported, totalLevels],
  )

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

  // Ctrl or Cmd plus Enter runs, adding Shift submits.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key !== 'Enter') return
      event.preventDefault()
      void execute(!event.shiftKey)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [execute])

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
          <span className="hidden text-[11px] text-muted xl:block">Ctrl + Enter to run</span>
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

  return (
    <div className="h-full">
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
