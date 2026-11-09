import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AccountMenu } from '../components/AccountMenu'
import { ThemeToggle } from '../components/ThemeToggle'
import { Wordmark } from '../components/brand/Wordmark'
import { problems, getProblem } from '../problems'
import {
  fingerprint,
  insertStubs,
  pendingBands,
  pendingStubs,
  resetLevel,
  resettableNames,
  rewindTo,
  starterUpTo,
  trimDraftTo,
} from '../problems/starter'
import { bandLines, methodBlocks, writeAnswer } from '../problems/hatch'
import type { LanguageId } from '../lib/runtime/types'
import { LANGUAGES, getRuntime, prewarm } from '../lib/runtime'
import { Picker } from '../components/ui/Picker'
import { filterTests, judge } from '../lib/judge'
import type { CustomCase } from '../lib/judge'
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
  setLevelsCleared,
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
import type { FileRun } from '../components/ConsolePanel'
import { FORMAT_LABEL, FORMAT_NOTE, coderpadTests, stdinCase } from '../problems/formats'
import type { RoundFormat } from '../problems/types'
import { DescriptionPanel } from '../components/DescriptionPanel'
import { SplitPane } from '../components/SplitPane'
import { StepResults } from '../components/StepResults'
import { TutorialPanel } from '../components/TutorialPanel'
import { EmptyState } from '../components/ui/EmptyState'
import { coreLevelCount } from '../lib/pacing'
import { levelNoun } from '../lib/levelNoun'
import { Owl } from '../components/Owl'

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

function PlayGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
      <path d="M5 3.4v9.2a.6.6 0 0 0 .9.5l7.3-4.6a.6.6 0 0 0 0-1L5.9 2.9a.6.6 0 0 0-.9.5Z" />
    </svg>
  )
}

function SendGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
      <path d="M8 12.5V3.8M4.2 7.4 8 3.6l3.8 3.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Chevron({ flip = false }: { flip?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-4 w-4 ${flip ? 'rotate-180' : ''}`} fill="none" aria-hidden>
      <path d="M10 4 6 8l4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** The editor card's own mark, drawn like the tab icons: a stroke and an alpha of it. */
function CodeGlyph() {
  return (
    <svg viewBox="0 0 16 16" className="h-[15px] w-[15px] shrink-0" fill="none" aria-hidden>
      <rect x="1.5" y="2.5" width="13" height="11" rx="2" fill="color-mix(in srgb, var(--color-brand) 18%, transparent)" stroke="var(--color-brand)" />
      <path d="M6.3 6.2 4.5 8l1.8 1.8M9.7 6.2 11.5 8l-1.8 1.8" stroke="var(--color-brand)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A card in the workspace. The panes are tiles on the page ground, and the ground between them is the drag seam. */
const CARD = 'h-full min-h-0 min-w-0 overflow-hidden rounded-xl border border-line bg-surface'

/** SplitPane's gutter is 6px; the workspace wants 8. */
const GUTTERS = '[&_.split-gutter[data-axis=x]]:w-2 [&_.split-gutter[data-axis=y]]:h-2'

const CONSOLE_COLLAPSED_KEY = 'oop-arena.console.collapsed.v1'
/** A folded console: the 44px tab bar, the card's two border pixels, and the 8px gap above it. */
const CONSOLE_FOLDED_PX = 54

export function ProblemPage() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const problem = getProblem(slug)
  const progress = useProblemProgress(slug)

  const [chosen, setLanguage] = useState<LanguageId>(() => getPreferredLanguage())
  // A problem that does not ship the preferred language (a JavaScript round
  // opened by somebody who works in Python) opens in one it does ship.
  const language: LanguageId =
    problem && !problem.runner[chosen] ? (LANGUAGES.find((id) => problem.runner[id]) ?? chosen) : chosen
  const [code, setCode] = useState('')
  const [running, setRunning] = useState(false)
  const [progressLabel, setProgressLabel] = useState('')
  const [result, setResult] = useState<JudgeResult | null>(null)
  const [liveCases, setLiveCases] = useState<CaseResult[]>([])
  const [caseTotal, setCaseTotal] = useState(0)
  // A pad's Run file: what `python solution.py` printed.
  const [fileRun, setFileRun] = useState<FileRun | null>(null)
  const [fileRunning, setFileRunning] = useState(false)
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null)
  const [analysisRunning, setAnalysisRunning] = useState(false)
  const [fix, setFix] = useState<FixReport | undefined>(undefined)
  const [notice, setNotice] = useState('')
  // What "go back to level N" replaced, so the banner can offer it back.
  const [undo, setUndo] = useState<{ code: string; cleared: number; message: string } | null>(null)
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
  /** A phone stacks the statement over the editor instead of beside it. */
  const [phone, setPhone] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640,
  )
  /** The console folded down to its tab bar, so the editor gets the height. Kept across problems. */
  const [consoleCollapsed, setConsoleCollapsed] = useState(() => {
    try {
      return localStorage.getItem(CONSOLE_COLLAPSED_KEY) === '1'
    } catch {
      return false
    }
  })
  const saveTimer = useRef<number | undefined>(undefined)
  /** Slug, language and step the tutorial stubs were last handed over for. */
  const stubbedAt = useRef('')

  const runtime = getRuntime(language)
  // The round's editor applies to the Python file. JavaScript keeps the LeetCode shell.
  const format: RoundFormat = language === 'python' ? (problem?.format ?? 'leetcode') : 'leetcode'

  // The coding page is a workspace, LeetCode style: the site navbar steps
  // aside and this page's own bar carries the logo, the list, Run and Submit,
  // the clock and the account, so the editor gets the height back.
  useEffect(() => {
    document.documentElement.dataset.workspace = 'true'
    return () => {
      delete document.documentElement.dataset.workspace
    }
  }, [])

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

  useEffect(() => {
    const query = window.matchMedia('(max-width: 639px)')
    const sync = () => setPhone(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(CONSOLE_COLLAPSED_KEY, consoleCollapsed ? '1' : '0')
    } catch {
      // Blocked storage only means the console opens unfolded next time.
    }
  }, [consoleCollapsed])

  // A run is asking for its verdict, so a folded console opens to show it.
  useEffect(() => {
    if (running || analysisRunning || fileRunning) setConsoleCollapsed(false)
  }, [running, analysisRunning, fileRunning])

  // One problem's script output means nothing on the next.
  useEffect(() => setFileRun(null), [slug])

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

  const previousProblem = useMemo(() => {
    if (!problem) return undefined
    const index = problems.findIndex((entry) => entry.slug === problem.slug)
    return index > 0 ? problems[index - 1] : undefined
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
    setUndo(null)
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
      return stubs ? insertStubs(current, stubs) : current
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

  // Testcases the solver typed into the console, kept per problem in this
  // browser so a refresh does not lose them.
  const customKey = `oop-arena.custom.${slug}`
  const [customCases, setCustomCases] = useState<CustomCase[]>([])
  useEffect(() => {
    try {
      const raw = localStorage.getItem(customKey)
      const parsed: unknown = raw ? JSON.parse(raw) : []
      setCustomCases(
        Array.isArray(parsed)
          ? parsed.filter((entry): entry is CustomCase => typeof entry?.input === 'string' && typeof entry?.level === 'number')
          : [],
      )
    } catch {
      setCustomCases([])
    }
  }, [customKey])
  const updateCustomCases = useCallback(
    (next: CustomCase[]) => {
      setCustomCases(next)
      try {
        if (next.length) localStorage.setItem(customKey, JSON.stringify(next))
        else localStorage.removeItem(customKey)
      } catch {
        // Blocked storage. The cases still hold for this page.
      }
    },
    [customKey],
  )
  const samples = useMemo(
    () => filterTests(tests, { sampleOnly: true, maxLevel: activeLevel }),
    [activeLevel, tests],
  )
  // HackerRank shows a case as the stdin it feeds and the stdout it wants.
  const consoleSamples = useMemo(() => {
    const spec = problem?.leetcode
    return format === 'hackerrank' && spec ? samples.map((test) => stdinCase(spec, test)) : samples
  }, [format, problem, samples])
  const padTests = useMemo(() => {
    const spec = problem?.leetcode
    return format === 'coderpad' && spec && tests.length ? coderpadTests(spec, tests, activeLevel, problem?.padClass) : undefined
  }, [activeLevel, format, problem, tests])

  // A pad's Run file: the file runs as a script, the way `python solution.py` does.
  const runFile = useCallback(async () => {
    if (fileRunning) return
    if (locked) {
      setNotice('Sign in to run code.')
      return
    }
    setNotice('')
    setFileRunning(true)
    try {
      await runtime.ensureReady()
      const outcome = await runtime.runIo({ userCode: code, input: '', timeoutMs: 8000 })
      setFileRun({
        output: outcome.stdout,
        error: [outcome.debug, outcome.stderr].filter(Boolean).join('\n'),
        timeMs: outcome.timeMs,
        timedOut: outcome.timedOut,
      })
    } finally {
      setFileRunning(false)
    }
  }, [code, fileRunning, locked, runtime])

  const execute = useCallback(
    async (sampleOnly: boolean) => {
      if (!problem || running) return
      if (locked) {
        setNotice('Sign in to run code.')
        return
      }
      if (!supported) {
        setNotice(runtime.note ?? "Can't run this language yet.")
        return
      }
      setNotice('')
      setRunning(true)
      setResult(null)
      setLiveCases([])
      setCaseTotal(0)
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
          custom: customCases.filter((entry) => entry.level <= activeLevel),
          onProgress: (done, total) => {
            setProgressLabel(`Running test ${done}/${total}`)
            setCaseTotal(total)
          },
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
                levelNoun: levelNoun(problem.category),
                coreDone:
                  outcome.levelsCleared < totalLevels &&
                  outcome.levelsCleared === coreLevelCount(problem),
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
      customCases,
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
      setAnalysis({ ok: false, error: 'Analyzer is Python only.' })
      return
    }
    setAnalysisRunning(true)
    try {
      // A debug problem's submission is an edit of a file the solver was handed,
      // so the analyzer gets the starter too and answers a second question:
      // how much of it did they have to touch.
      const starterCode = problem.category === 'debug' ? problem.starter.python : undefined
      const raw = await runtime.analyze(code, starterCode, problem.functional)
      if (!raw) {
        setAnalysis({ ok: false, error: 'Analysis not available here.' })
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
      <div className="grid h-full place-items-center px-4">
        <EmptyState
          owl="surprised"
          title="Problem not found"
          action={
            <Link to="/problems" className="btn-brand press">
              Back to problems
            </Link>
          }
        />
      </div>
    )
  }

  const resetEditor = () => {
    clearDraft(problem.slug, language)
    setCode(scaffold)
    setDraftSeed(problem.slug, language, fingerprint(scaffold))
    setStaleSeed(false)
    setResult(null)
    setNotice('')
    setUndo(null)
  }

  // "Go back to level N", offered once a second level is open. The current
  // level resets its own methods. An earlier one rewinds everything: the
  // progress, so the statement and the tests close the later levels again,
  // and the code, which loses the later bands and has level N as stubs.
  const noun = levelNoun(problem.category)
  const lower = noun.toLowerCase()
  const levelChoices = Array.from({ length: activeLevel }, (_, index) => {
    const level = index + 1
    const names = resettableNames(starter, level)
    const dropped = level + 1 === activeLevel ? `${lower} ${activeLevel}` : `${lower}s ${level + 1} to ${activeLevel}`
    return {
      value: String(level),
      label: level === activeLevel ? `${noun} ${level} (current)` : `${noun} ${level}`,
      hint:
        level === activeLevel
          ? names.length > 0 ? `${names.join(', ')} back to the stub` : 'Its methods back to the stubs'
          : `Restart here, drops ${dropped}`,
    }
  })

  const resetCurrent = () => {
    const { code: next, reset } = resetLevel(starter, activeLevel, code)
    setUndo(null)
    if (reset.length === 0) {
      setNotice(`Nothing to reset in ${lower} ${activeLevel}: its methods are not in the file.`)
      return
    }
    setCode(next)
    setResult(null)
    const names = [...new Set(reset)]
    setNotice(`${noun} ${activeLevel} reset: ${names.join(', ')} back to the stub${names.length === 1 ? '' : 's'}.`)
  }

  const goBackTo = (level: number) => {
    if (level >= activeLevel) {
      resetCurrent()
      return
    }
    const next = rewindTo(starter, level, code)
    const fresh = starterUpTo(starter, level)
    const message = `Back to ${lower} ${level}. Later ${lower}s are closed again and their code is gone.`
    setUndo({ code, cleared: levelsCleared, message })
    setCode(next)
    if (fingerprint(next) === fingerprint(fresh)) {
      setDraftSeed(problem.slug, language, fingerprint(fresh))
      setStaleSeed(false)
    }
    setLevelsCleared(problem.slug, level - 1)
    setResult(null)
    setJustCleared(null)
    setHighlight(null)
    setNotice(message)
  }

  const undoGoBack = () => {
    if (!undo) return
    setCode(undo.code)
    setLevelsCleared(problem.slug, undo.cleared)
    setUndo(null)
    setNotice('')
  }

  const editorPane = (
    <div className={`flex flex-col ${CARD}`}>
      <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-x-2 gap-y-1.5 border-b border-line bg-surface-alt/40 px-2 py-1.5">
        <span className="flex items-center gap-1.5 px-1.5 text-[13px] font-semibold text-ink">
          <CodeGlyph />
          {format === 'coderpad' ? 'solution.py' : 'Code'}
        </span>
        <span className="h-4 w-px bg-line" aria-hidden />

        <Picker
          id="editor-language"
          label="Language"
          size="sm"
          value={language}
          onChange={(next) => {
            setLanguage(next)
            setPreferredLanguage(next)
          }}
          groups={[
            {
              options: LANGUAGES.map((id) => {
                const entry = getRuntime(id)
                const usable = entry.status !== 'unavailable' && Boolean(problem.runner[id])
                return { value: id, label: entry.label, hint: usable ? undefined : 'Coming soon' }
              }),
            },
          ]}
        />

        {format !== 'leetcode' && (
          <span
            title={FORMAT_NOTE[format]}
            className="chip cursor-help bg-brand-soft py-0.5 text-[11px] font-semibold text-ink ring-1 ring-inset ring-brand-ring/70"
          >
            {FORMAT_LABEL[format]} format
          </span>
        )}

        {format === 'coderpad' && (
          <button
            type="button"
            onClick={() => void runFile()}
            disabled={fileRunning || locked}
            title="Run solution.py as a script, the way the pad's Run button does"
            className="btn-outline press h-8 gap-1.5 px-2.5 py-0 text-xs"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
              <path d="M5 3.5v9l7-4.5-7-4.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            </svg>
            {fileRunning ? 'Running' : 'Run file'}
          </button>
        )}

        {activeLevel > 1 ? (
          // A menu, not a select: it acts and then reads "Reset" again.
          <Picker<string>
            id="editor-reset"
            label="Reset"
            size="sm"
            value=""
            placeholder="Reset"
            searchable={false}
            title={`Reset the file, or go back to an earlier ${lower}`}
            onChange={(choice) => {
              if (choice === 'all') resetEditor()
              else goBackTo(Number(choice))
            }}
            groups={[
              {
                options: [
                  {
                    value: 'all',
                    label: 'Whole file',
                    hint: `Starter for ${lower}s 1 to ${activeLevel}, progress kept`,
                  },
                ],
              },
              { label: 'Go back to', options: levelChoices },
            ]}
          />
        ) : (
          <button
            type="button"
            onClick={resetEditor}
            title="Reset to the starter code"
            className="btn-ghost press h-8 gap-1.5 px-2.5 py-0 text-xs"
          >
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" aria-hidden>
              <path d="M3 8a5 5 0 1 0 1.5-3.6M3 2.8v2.6h2.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Reset
          </button>
        )}

        {pending.length > 0 && (
          <button
            type="button"
            onClick={() =>
              setCode((current) => {
                const stubs = pendingStubs(starter, activeLevel, current)
                return stubs ? insertStubs(current, stubs) : current
              })
            }
            className="btn-outline press animate-fade-up h-8 gap-1.5 px-2.5 py-0 text-xs"
          >
            <span className="font-bold text-brand-dark" aria-hidden>
              +
            </span>
            {pending.length === 1
              ? `Add level ${pending[0].level} stubs`
              : `Add level ${pending.map((band) => band.level).join(' and ')} stubs`}
          </button>
        )}
      </div>

      {/*
        Raised once when the budget runs out, and dismissible. It blocks
        nothing and pauses nothing: the budget is a guide, and a modal that
        interrupts somebody mid-thought costs more than running over does.
      */}
      {timeUp && (
        <div className="animate-slide-in flex shrink-0 items-center gap-2.5 border-b border-hard/20 bg-hard/[0.07] px-3 py-2 text-[12px] font-semibold text-hard">
          <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="none" aria-hidden>
            <circle cx="8" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 5.8v2.9l1.8 1.1M6.5 1.8h3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="flex-1">Time's up. Stuck? See the Solution tab.</span>
          <button
            type="button"
            onClick={() => setTimeUp(false)}
            className="press shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold text-hard/80 hover:bg-hard/10 hover:text-hard"
          >
            Dismiss
          </button>
        </div>
      )}

      {notice && (
        <div className="animate-slide-in flex shrink-0 items-center gap-2 border-b border-brand-ring/50 bg-brand-soft/60 px-3 py-2 text-xs font-medium text-ink">
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
          <span className="flex-1">{notice}</span>
          {undo?.message === notice && (
            <button
              type="button"
              onClick={undoGoBack}
              className="press shrink-0 rounded-md px-2 py-1 text-[11px] font-semibold text-brand-dark hover:bg-brand-soft"
            >
              Undo
            </button>
          )}
        </div>
      )}

      {staleSeed && (
        <div className="animate-slide-in flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line bg-surface-alt/70 px-3 py-2 text-xs font-medium text-ink">
          <span>Starter code changed.</span>
          <button type="button" onClick={resetEditor} className="btn-outline press h-7 px-2.5 py-0 text-[11px]">
            Load new
          </button>
          <button
            type="button"
            onClick={() => {
              setDraftSeed(problem.slug, language, fingerprint(scaffold))
              setStaleSeed(false)
            }}
            className="btn-ghost press h-7 px-2.5 py-0 text-[11px]"
          >
            Keep mine
          </button>
        </div>
      )}

      {/* The tracks are minmax(0, 1fr), not auto. An auto row is as tall as
          Monaco already is, so when the console grew the editor kept its old
          height and its last lines sat under the console, out of scroll reach. */}
      <div className="relative grid min-h-0 min-w-0 flex-1 grid-cols-[minmax(0,1fr)] grid-rows-[minmax(0,1fr)] place-items-stretch overflow-hidden">
        <Suspense
          fallback={
            <div className="space-y-2.5 px-5 py-4" aria-label="Loading editor">
              {[46, 70, 58, 0, 64, 40, 76, 52].map((width, index) =>
                width === 0 ? (
                  <div key={index} className="h-2" />
                ) : (
                  <div
                    key={index}
                    className="skeleton h-3"
                    style={{ width: `${width}%`, marginLeft: index % 3 === 1 ? '1.5rem' : undefined }}
                  />
                ),
              )}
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

  const consolePane = (
    <div className={CARD}>
      <ConsolePanel
        samples={consoleSamples}
        tiered={totalLevels > 1}
        levelNoun={problem ? levelNoun(problem.category) : undefined}
        result={result}
        running={running}
        liveCases={liveCases}
        caseTotal={caseTotal}
        progressLabel={progressLabel}
        analysis={analysis}
        analysisRunning={analysisRunning}
        fix={fix}
        bugsDeclared={countDeclaredBugs(code)}
        onAnalyze={analyze}
        history={progress?.history ?? []}
        onRestore={setCode}
        leetcode={format === 'hackerrank' ? undefined : problem.leetcode}
        format={format}
        padTests={padTests}
        fileRun={fileRun}
        fileRunning={fileRunning}
        custom={customCases}
        onCustom={updateCustomCases}
        activeLevel={activeLevel}
        // The tutorial stacks its step results inside the console pane, so
        // folding it there would clip them. Only the plain layout folds.
        collapsed={!isTutorial && consoleCollapsed}
        onCollapsedChange={isTutorial ? undefined : setConsoleCollapsed}
      />
    </div>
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
    <div className="flex h-full min-h-0 flex-col gap-2">
      {narrow ? (
        <div className={`h-1/2 shrink-0 ${CARD}`}>{stepResults}</div>
      ) : null}
      <div className="min-h-0 flex-1">{consolePane}</div>
    </div>
  )

  const runTitle = locked ? 'Sign in to run' : 'Run the samples (Ctrl+Enter)'
  const submitTitle = locked ? 'Sign in to submit' : 'Submit (Ctrl+Shift+Enter)'

  /*
    Run and Submit sit in the middle of the bar above the cards, where the eye
    lands between the statement and the code. The clock holds the right end,
    so a countdown never scrolls out of view with the prose.
  */
  const actionBar = (
    <div className="flex shrink-0 items-center justify-between gap-2 sm:grid sm:grid-cols-[1fr_auto_1fr]">
      <nav aria-label="Problem navigation" className="flex min-w-0 items-center gap-1.5">
        <Link
          to="/problems"
          className="wordmark-link press mr-1 hidden shrink-0 items-center gap-1 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-brand md:flex"
          aria-label="Arena.vie, all problems"
        >
          <Wordmark size="sm" />
        </Link>
        <Link to="/problems" className="btn-icon press px-2.5 lg:px-3" title="All problems" aria-label="Problem list">
          <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" aria-hidden>
            <path d="M5.5 4h8M5.5 8h8M5.5 12h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="2.6" cy="4" r="0.9" fill="currentColor" />
            <circle cx="2.6" cy="8" r="0.9" fill="currentColor" />
            <circle cx="2.6" cy="12" r="0.9" fill="currentColor" />
          </svg>
          <span className="hidden lg:inline">Problem List</span>
        </Link>
        <div className="hidden items-center sm:flex">
          {previousProblem ? (
            <Link
              to={`/problem/${previousProblem.slug}`}
              className="btn-icon press rounded-r-none"
              title={previousProblem.title}
              aria-label={`Previous: ${previousProblem.title}`}
            >
              <Chevron />
            </Link>
          ) : (
            <span className="btn-icon rounded-r-none opacity-40" aria-hidden>
              <Chevron />
            </span>
          )}
          {nextProblem ? (
            <Link
              to={`/problem/${nextProblem.slug}`}
              className="btn-icon press -ml-px rounded-l-none"
              title={nextProblem.title}
              aria-label={`Next: ${nextProblem.title}`}
            >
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
            title={locked ? 'Sign in to run' : 'Run this step (Ctrl+Enter)'}
            className={`btn-amber press h-9 px-4 ${running ? 'animate-ring-pulse' : ''}`}
          >
            {running ? (
              <>
                <Spinner />
                Running
              </>
            ) : (
              <>
                <PlayGlyph />
                {`Run step ${activeLevel}`}
              </>
            )}
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={() => execute(true)}
              disabled={running || locked}
              title={runTitle}
              className="btn-outline press h-9 px-3 sm:px-3.5"
            >
              <PlayGlyph />
              Run
            </button>
            <button
              type="button"
              onClick={() => execute(false)}
              disabled={running || locked}
              title={submitTitle}
              className={`btn-amber press h-9 px-3.5 sm:min-w-[6.5rem] sm:px-4 ${running ? 'animate-ring-pulse' : ''}`}
            >
              {running ? (
                <>
                  <Spinner />
                  Judging
                </>
              ) : (
                <>
                  <SendGlyph />
                  Submit
                </>
              )}
            </button>
          </>
        )}
      </div>

      <div className="flex min-w-0 items-center justify-end gap-2">
        <ProblemClock
          slug={problem.slug}
          budgetMinutes={problem.budgetMinutes}
          solved={progress?.status === 'solved'}
          onTimeUp={() => setTimeUp(true)}
        />
        <span className="hidden sm:inline-flex">
          <ThemeToggle />
        </span>
        <AccountMenu />
      </div>
    </div>
  )

  return (
    <div className={`flex h-full min-h-0 flex-col gap-2 p-2 ${GUTTERS}`}>
      {actionBar}
      <div className="min-h-0 flex-1">
        {isTutorial ? (
          // Three columns: the step, the editor, and just this step's cases. Its
          // own storage keys throughout, so dragging a tutorial's dividers does
          // not move them on every ordinary problem.
          <SplitPane
            direction={phone ? 'vertical' : 'horizontal'}
            initial={30}
            min={20}
            max={45}
            storageKey="tutorial.columns"
            label="Resize the step and the editor"
            gutter
            first={
              <div className={CARD}>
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
                gutter
                first={
                  <SplitPane
                    direction="vertical"
                    initial={58}
                    min={25}
                    max={80}
                    storageKey="tutorial.editorConsole"
                    label="Resize the editor and the console"
                    gutter
                    first={editorPane}
                    second={tutorialConsolePane}
                  />
                }
                second={<div className={CARD}>{stepResults}</div>}
              />
            }
          />
        ) : (
          <SplitPane
            direction={phone ? 'vertical' : 'horizontal'}
            initial={42}
            min={25}
            max={65}
            storageKey="problem.columns"
            label="Resize the statement and the editor"
            gutter
            first={
              <div className={CARD}>
                <DescriptionPanel
                  problem={problem}
                  tests={tests}
                  levelsCleared={levelsCleared}
                  activeLevel={activeLevel}
                  language={language}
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
                gutter
                collapse={consoleCollapsed ? 'second' : 'none'}
                collapsedSize={CONSOLE_FOLDED_PX}
                first={editorPane}
                // Folded, the divider is hidden, so the gap it drew comes from here.
                second={<div className={`h-full ${consoleCollapsed ? 'pt-2' : ''}`}>{consolePane}</div>}
              />
            }
          />
        )}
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
