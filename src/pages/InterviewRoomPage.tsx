import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ComponentType } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getProblem } from '../problems'
import { runnerFor } from '../problems/leetcode'
import type { Problem } from '../problems/types'
import { getRuntime, prewarm } from '../lib/runtime'
import { useAuth } from '../lib/auth'
import { useTests } from '../lib/useTests'
import { useRoomSession } from '../lib/room/useRoomSession'
import type { Peer } from '../lib/room/useRoomSession'
import { closeRoom, leaveRoom, sendMessage, setRoomProblem } from '../lib/room/api'
import { forgetSeat, recallSeat } from '../lib/room/handle'
import { inviteLink } from '../lib/room/invite'
import { authoredProgram, gradeAuthored, gradeBuiltin } from '../lib/room/problem'
import { recordSubmission } from '../lib/room/history'
import { recordEvent } from '../lib/room/recorder'
import { summariseKinds, useProctor, useProctorWatch } from '../lib/room/proctor'
import { avatarFields, profileOf } from '../lib/profile'
import type { Profile } from '../lib/profile'
import { ProfileAvatar } from '../components/ProfileAvatar'
import { Owl } from '../components/Owl'
import type { GradeReport } from '../lib/room/problem'
import { RoomVideo } from '../components/room/RoomVideo'
import { ProctorGate } from '../components/room/ProctorGate'
import { NotesPane } from '../components/room/NotesPane'
import { CallChoice, recallCallMode, rememberCallMode } from '../components/room/CallChoice'
import { SetupCheck } from '../components/room/SetupCheck'
import { PROCTOR_PARAM, hasProctored, useProctored } from '../lib/room/proctorSetting'
import type { CallMode } from '../components/room/CallChoice'
import { AuthoredStatement } from '../components/room/AuthoredStatement'
import { AuthoringPanel } from '../components/room/AuthoringPanel'
import { ResultsView } from '../components/room/ResultsView'
import { setUsesCustom, useAuthoredProblem } from '../components/room/useAuthoredProblem'
import { SplitPane } from '../components/SplitPane'
import { MODE_PARAM, hasMode, isRoomMode, useRoomMode } from '../lib/board/mode'
import type { RoomMode } from '../lib/board/mode'
import { Picker } from '../components/ui/Picker'
import { ProblemPicker } from '../components/lobby/ProblemPicker'
import { handleCodeCopy, highlightCodeBlocks } from '../lib/highlight'
import { TEMPLATES, TEMPLATE_ORIGIN, templateById } from '../lib/room/templates'
import { starterUpTo } from '../problems/starter'

const CollabEditor = lazy(() => import('../components/room/CollabEditor'))
// Excalidraw is the largest chunk in the app, so it loads the first time anyone opens the board.
const Board = lazy(() => import('../components/room/Board'))

const MODE_OPTIONS: { value: RoomMode; label: string }[] = [
  { value: 'coding', label: 'Coding' },
  { value: 'design', label: 'System design' },
]

interface RunOutcome {
  by: string
  ok: boolean
  /** What the problem runner emitted. Empty when the file ran on its own. */
  emitted: string
  /** Whatever the code printed. Kept apart from the runner's own output. */
  stdout: string
  stderr: string
  timeMs: number
  /** The case this run used, when it went through one. */
  caseName?: string
  expected?: string
}

type ConsoleTab = 'cases' | 'output' | 'results'

const CONSOLE_TABS: { id: ConsoleTab; label: string; icon: ComponentType }[] = [
  { id: 'cases', label: 'Testcase', icon: ListIcon },
  { id: 'output', label: 'Output', icon: TerminalIcon },
  { id: 'results', label: 'Results', icon: GradeIcon },
]

/** How long someone has to be gone from presence before the room says they left. */
const LEAVE_GRACE_MS = 8000

/** A join, a leave or a proctoring flag, shown for a few seconds and then dropped. */
interface Notice {
  id: number
  colour: string
  text: string
  tone?: 'flag'
}

/** What we know about whoever wrote a message, however we came to know it. */
interface Author {
  displayName: string
  colour: string
  profile: Profile
}

const RUN_EVENT = 'run-result'

/**
 * A graded submission, sent the same way a run is.
 *
 * A verdict that only exists in the browser that produced it is a verdict the
 * interviewer has to be told about out loud. This puts the same report on
 * every seat.
 */
const GRADE_EVENT = 'grade-result'

/** Someone swapped the file for a starter. Without a line saying so, the code just changes. */
const TEMPLATE_EVENT = 'template-loaded'

/** The menu value for the loaded problem's own starter, next to the generic templates. */
const PROBLEM_STARTER = 'problem'

/**
 * Which levels a submission is graded against on a tiered built-in problem.
 *
 * Four is every level, so Submit means the whole problem. When the room grows
 * a per level unlock this becomes the unlocked level instead.
 */
const SUBMIT_LEVEL = 4

const SEATS = 4

/** Below this the sidebar stacks under the editor and the column split is off. */
const WIDE = '(min-width: 1024px)'

/**
 * The seat palette, mirroring the one `useRoomSession` hands out through
 * `peer.colour`. Kept here only to give a stable colour to an author who wrote
 * before this tab joined and so never appears in presence.
 */
const SEAT_COLOURS = ['#f97316', '#2563eb', '#16a34a', '#db2777', '#7c3aed']

/** HH:MM:SS, zero padded, so the digits do not shuffle as the hour ticks over. */
function clock(seconds: number): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`
}

/** Stable per user hash, so a historical author keeps one colour and one handle. */
function fingerprint(userId: string): number {
  let hash = 2166136261
  for (let index = 0; index < userId.length; index += 1) {
    hash ^= userId.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash)
}

/**
 * The badge on the problem strip: a built-in problem's difficulty, or Custom.
 *
 * A neutral outline whatever it says. The practice pages colour difficulty
 * teal, amber and red, and in the room colour already means something (green
 * is live and a pass, red is failure), so the word carries the level alone.
 */
const STRIP_BADGE = 'border-line bg-surface text-ink-soft'

export function InterviewRoomPage() {
  const { roomId = '' } = useParams()
  const navigate = useNavigate()
  const seat = useMemo(() => recallSeat(roomId), [roomId])
  // The seat belongs to whichever auth user this tab holds, anonymous or not.
  // Presence keys on it, so two tabs from one person share one seat.
  const { session: auth, guest } = useAuth()
  const userId = (auth ?? guest)?.user.id ?? ''
  // A signed in user's avatar, read from their own session each time the room
  // opens, so a profile changed since the last interview is the one others
  // see. A guest has no profile and stays an initial.
  // Keyed on the serialised fields, not the session object, so a token
  // refresh does not look like a new face, and every avatar key counts.
  const avatarJson = auth ? JSON.stringify(avatarFields(profileOf(auth.user))) : ''
  const avatar = useMemo(
    () => (avatarJson ? (JSON.parse(avatarJson) as ReturnType<typeof avatarFields>) : null),
    [avatarJson],
  )

  const session = useRoomSession({
    roomId,
    userId,
    displayName: seat?.displayName ?? 'Guest',
    role: seat?.role ?? 'guest',
    avatar,
  })

  const [draft, setDraft] = useState('')
  const [running, setRunning] = useState(false)
  const [outcome, setOutcome] = useState<RunOutcome | null>(null)
  const [progress, setProgress] = useState('')
  const [copied, setCopied] = useState(false)
  const [invited, setInvited] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [statementOpen, setStatementOpen] = useState(true)
  const [notices, setNotices] = useState<Notice[]>([])
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('cases')
  const [consoleOpen, setConsoleOpen] = useState(true)
  const [caseIndex, setCaseIndex] = useState(0)
  const [testInput, setTestInput] = useState('')
  const [report, setReport] = useState<GradeReport | null>(null)
  const [grading, setGrading] = useState(false)
  const [gradeStep, setGradeStep] = useState<{ done: number; total: number } | null>(null)
  const [gradeStage, setGradeStage] = useState('')
  const [gradeError, setGradeError] = useState<string | null>(null)
  const [authoringOpen, setAuthoringOpen] = useState(false)
  // A template picked over code that is already there, waiting on a yes.
  const [pendingTemplate, setPendingTemplate] = useState<{ id: string; label: string; body: string } | null>(null)
  const [sideTab, setSideTab] = useState<'chat' | 'notes'>('chat')
  const [callMode, setCallMode] = useState<CallMode | null>(() => recallCallMode(roomId))
  // Back in a room where the call was picked before: rejoin, if the browser
  // still allows it without asking.
  const [autoJoin, setAutoJoin] = useState<{ ask: boolean } | null>(() =>
    callMode === 'arena' ? { ask: false } : null,
  )
  const chatEnd = useRef<HTMLDivElement>(null)

  const builtin = session.problemSlug ? getProblem(session.problemSlug) : undefined
  const isOwner = seat?.role === 'owner'
  const live = session.status === 'live'

  // The interviewer's own problem, live in every seat.
  const authored = useAuthoredProblem(roomId)
  const usesAuthored = authored.enabled
  const authoredTitle = authored.problem?.title.trim() || 'Untitled problem'
  // The built-in problem is only the room's problem while the authored one is
  // switched off, so everything downstream reads this rather than the slug.
  const problem = usesAuthored ? undefined : builtin

  // Boot Python as soon as the room opens. Submitting is the whole point of a
  // room and the first one used to cost two and a half seconds of interpreter
  // start up, which in the middle of an interview reads as the app hanging.
  useEffect(() => {
    prewarm('python')
  }, [])

  // The sample cases are the visible ones, the same set the solo page runs.
  // A blank sheet has none, and neither does a problem with no Python runner,
  // so both of those fall back to running the file exactly as written.
  const tests = useTests(problem)
  const samples = useMemo(() => tests.filter((test) => test.sample), [tests])
  const activeCase = samples[Math.min(caseIndex, Math.max(samples.length - 1, 0))]
  // A LeetCode format problem generates its runner per level.
  const runnerCode =
    (problem && activeCase ? runnerFor(problem, 'python', activeCase.level) : problem?.runner.python) ?? ''
  const casesReady = Boolean(runnerCode) && Boolean(activeCase)

  // An authored problem has no runner, so its cases are what an online judge
  // uses: the payload is stdin and whatever the file prints is the answer.
  //
  // Every case this seat holds is runnable here, because the policy already
  // decided what reached the seat: the interviewer has the hidden ones and can
  // run them, the candidate never received them.
  const authoredRunnable = authored.cases
  const activeAuthored =
    authoredRunnable[Math.min(caseIndex, Math.max(authoredRunnable.length - 1, 0))]
  // Hidden cases this seat could not read, so cannot run. Zero for the owner.
  const unreadableHidden = Math.max(
    0,
    authored.counts.hidden - authored.cases.filter((entry) => entry.hidden).length,
  )
  // A one line payload in a twelve row box reads as broken, and a fifty line
  // one in three rows is unusable, so the box follows the payload between the
  // two.
  const inputRows = Math.min(Math.max(testInput.split('\n').length, 3), 12)

  // The host can swap the problem under everyone, so the selection resets with
  // it rather than pointing at a case that is no longer there.
  useEffect(() => {
    setCaseIndex(0)
  }, [problem?.slug, usesAuthored])

  // The payload stays editable once loaded: a room wants to poke at a case,
  // not only replay it. Keyed on the slug as well as the case, because case
  // ids are only unique within one problem.
  const caseKey = usesAuthored
    ? `authored:${activeAuthored?.id ?? ''}`
    : `${problem?.slug ?? ''}:${activeCase?.id ?? ''}`
  useEffect(() => {
    setTestInput(usesAuthored ? (activeAuthored?.input ?? '') : (activeCase?.input ?? ''))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseKey])

  // The column split is a drag along the horizontal, which only means anything
  // while the two columns sit side by side. Below that the layout stacks and
  // the split is not rendered at all.
  const [wide, setWide] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(WIDE).matches,
  )
  useEffect(() => {
    const query = window.matchMedia(WIDE)
    const read = () => setWide(query.matches)
    read()
    query.addEventListener('change', read)
    return () => query.removeEventListener('change', read)
  }, [])

  // An interview has a length, and nothing in the room said so. Counted from
  // when this tab opened the room and deliberately not persisted: it is a
  // stopwatch for the session in front of you, not a billing record.
  const joinedAt = useRef(Date.now())
  useEffect(() => {
    const tick = () => setElapsed(Math.floor((Date.now() - joinedAt.current) / 1000))
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [])

  // A run happens on one machine and everyone needs to see the result, so it
  // goes out over the same broadcast channel the document uses.
  useEffect(() => {
    const channel = session.channel
    if (!channel) return
    channel.on('broadcast', { event: RUN_EVENT }, ({ payload }) => {
      setOutcome(payload as RunOutcome)
      // Someone else pressed Run. Whoever has the console shut would otherwise
      // see nothing happen at all.
      setConsoleOpen(true)
      setConsoleTab('output')
    })
    // The verdict travels the same way, for the same reason: an interviewer
    // who has to ask "what did it say?" is not in the same interview.
    channel.on('broadcast', { event: GRADE_EVENT }, ({ payload }) => {
      setReport(payload as GradeReport)
      setGradeError(null)
      setConsoleOpen(true)
      setConsoleTab('results')
    })
  }, [session.channel])

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ block: 'end' })
  }, [session.messages.length])

  // A blank sheet is a state the room can sit in for a while, so it gets a
  // line of its own rather than looking like the editor failed to load. Read
  // only: the document is still driven entirely by the binding.
  const [emptySheet, setEmptySheet] = useState(true)
  // A coding round or a system design round, shared by the whole room. The
  // board mounts the first time the room goes to design and then stays, like
  // the editor does, so a room that switches rounds keeps the canvas, the
  // zoom and the undo stack on both sides.
  const [mode, setMode] = useRoomMode(session.text?.doc ?? null)
  const design = mode === 'design'
  const [boardMounted, setBoardMounted] = useState(false)
  // The board draws its component menu into this strip slot.
  const [boardSlot, setBoardSlot] = useState<HTMLElement | null>(null)
  useEffect(() => {
    if (design) setBoardMounted(true)
  }, [design])

  // The lobby opens a room with ?mode=design. The owner writes that into the
  // room once, the first time the document is live and nobody has set a mode
  // yet, then drops it from the address so a reload cannot undo a later
  // switch. A saved room that already has a mode keeps it.
  // Proctoring rides along the same way: ?proctor=off opens a room without it.
  const [proctored, setProctored] = useProctored(session.text?.doc ?? null)
  const [searchParams, setSearchParams] = useSearchParams()
  const wantedMode = searchParams.get(MODE_PARAM)
  const wantedProctor = searchParams.get(PROCTOR_PARAM)
  useEffect(() => {
    const doc = session.text?.doc
    if ((!wantedMode && !wantedProctor) || !live || !doc) return
    if (isOwner && isRoomMode(wantedMode) && !hasMode(doc)) setMode(wantedMode)
    if (isOwner && wantedProctor && !hasProctored(doc)) setProctored(wantedProctor !== 'off')
    setSearchParams(
      (prior) => {
        const next = new URLSearchParams(prior)
        next.delete(MODE_PARAM)
        next.delete(PROCTOR_PARAM)
        return next
      },
      { replace: true },
    )
  }, [wantedMode, wantedProctor, live, isOwner, session.text, setMode, setProctored, setSearchParams])
  useEffect(() => {
    const text = session.text
    if (!text) return
    const read = () => setEmptySheet(text.length === 0)
    read()
    text.observe(read)
    return () => text.unobserve(read)
  }, [session.text])

  // Joining and leaving used to change nothing but a count. The roster avatar
  // animates in on its own because it is keyed by user id; this is the line
  // that says which name it belongs to.
  const known = useRef<Map<string, Peer> | null>(null)
  const everSeen = useRef(new Map<string, Author>())
  const noticeSeq = useRef(0)
  // Leaves waiting out the grace period, by user id.
  const pendingLeaves = useRef(new Map<string, number>())

  /**
   * A notice with its own timer. The timer must not belong to the presence
   * effect: that effect's cleanup runs on every roster change, which cleared
   * the timer and left "X left" on screen for good.
   */
  const pushNotice = useCallback((text: string, colour: string, tone?: 'flag') => {
    const id = (noticeSeq.current += 1)
    setNotices((prior) => [...prior, { id, colour, text, tone }].slice(-3))
    window.setTimeout(
      () => setNotices((prior) => prior.filter((notice) => notice.id !== id)),
      tone === 'flag' ? 6500 : 3800,
    )
  }, [])

  useEffect(() => {
    const channel = session.channel
    if (!channel) return
    channel.on('broadcast', { event: TEMPLATE_EVENT }, ({ payload }) => {
      const { by, label, colour } = payload as { by: string; label: string; colour: string }
      pushNotice(`${by} loaded ${label}`, colour)
    })
  }, [session.channel, pushNotice])

  useEffect(() => {
    const pending = pendingLeaves.current
    return () => {
      for (const timer of pending.values()) window.clearTimeout(timer)
      pending.clear()
    }
  }, [])

  useEffect(() => {
    const now = new Map(session.peers.map((peer) => [peer.userId, peer]))
    const before = known.current
    known.current = now
    // Held past a leave so a message from someone who has since gone still
    // carries their name and their colour instead of turning anonymous.
    for (const peer of session.peers) {
      everSeen.current.set(peer.userId, {
        displayName: peer.displayName,
        colour: peer.colour,
        profile: peer.profile,
      })
    }
    // The first sync is the room as we found it, not four people arriving.
    if (!before) return

    const pending = pendingLeaves.current
    for (const [id, peer] of now) {
      if (before.has(id) || peer.isSelf) continue
      // Back inside the grace period: a dropped socket, not a new arrival.
      const held = pending.get(id)
      if (held !== undefined) {
        window.clearTimeout(held)
        pending.delete(id)
        continue
      }
      pushNotice(`${peer.displayName} joined`, peer.colour)
    }
    // A socket blip or a background tab missing heartbeats drops someone from
    // presence for a second or two while they are still typing. Only say they
    // left once they have stayed gone.
    for (const [id, peer] of before) {
      if (now.has(id) || pending.has(id)) continue
      pending.set(
        id,
        window.setTimeout(() => {
          pending.delete(id)
          pushNotice(`${peer.displayName} left`, peer.colour)
        }, LEAVE_GRACE_MS),
      )
    }
  }, [session.peers, pushNotice])

  /**
   * Who wrote a message. Presence first, then anyone this tab has watched
   * leave, then a handle derived from the id itself: room history predates the
   * join, and a transcript where two people both read as a grey "someone" is
   * the identity work undone on the content that needs it most.
   */
  const authorOf = useCallback(
    (messageUserId: string): Author => {
      const held = everSeen.current.get(messageUserId)
      if (held) return held
      const mark = fingerprint(messageUserId)
      const displayName = `Guest ${String.fromCharCode(65 + (mark % 26))}`
      return {
        displayName,
        colour: SEAT_COLOURS[mark % SEAT_COLOURS.length],
        profile: { name: displayName, face: null, background: 'brand' },
      }
    },
    [],
  )

  // In a proctored room the candidate's seat is proctored from the moment the
  // room is live. The interviewer's is not: they get the other half, every
  // flag as it lands.
  const proctor = useProctor({
    enabled: Boolean(seat) && !isOwner && live && proctored,
    roomId,
    userId,
    name: seat?.displayName ?? 'Guest',
    channel: session.channel,
    text: session.text,
    onNotice: (text) => pushNotice(text, 'var(--color-hard)', 'flag'),
  })
  // Unproctored, the candidate still checks their camera and mic on the way
  // in, and the stream it grants joins the call, as the proctor's does. It is
  // theirs to switch off, and stopped when they leave the room.
  const needsMediaCheck = Boolean(seat) && !isOwner && live && !proctored
  const [checkedMedia, setCheckedMedia] = useState<MediaStream | null>(null)
  useEffect(() => () => checkedMedia?.getTracks().forEach((track) => track.stop()), [checkedMedia])

  // A proctored seat's camera is on the call by rule, so its switches are
  // locked. Only a seat that came in without a setup check (the interviewer)
  // is asked where the call happens and can fold the panel away: a candidate
  // checked their camera and mic for this call.
  const callLocked = proctor.phase !== 'off'
  const callFree = !callLocked && !needsMediaCheck
  const callElsewhere = callFree && callMode === 'elsewhere'
  const chooseCall = (mode: CallMode) => {
    rememberCallMode(roomId, mode)
    setCallMode(mode)
    // Picking the call is the go-ahead, so join now and let the browser ask
    // once, rather than wait on a second click on Join.
    if (mode === 'arena') setAutoJoin({ ask: true })
  }

  const { seats: watch, frames: screens } = useProctorWatch({
    enabled: isOwner,
    roomId,
    channel: session.channel,
    onFlag: (from, name, line) => {
      const peer = session.peers.find((entry) => entry.userId === from)
      pushNotice(`${peer?.displayName ?? name} ${line}`, peer?.colour ?? 'var(--color-hard)', 'flag')
    },
    // The clean start is worth a line too, and so is a check the browser
    // could not run: an iPhone has no fullscreen, and the host should know
    // that rather than assume it.
    onReady: (from, name, report) => {
      const peer = session.peers.find((entry) => entry.userId === from)
      const skipped = [
        report.fullscreen === 'unsupported' ? 'full screen' : '',
        report.screen === 'unsupported' ? 'screen share' : '',
      ].filter(Boolean)
      pushNotice(
        `${peer?.displayName ?? name} passed the setup check${
          skipped.length ? ` (no ${skipped.join(' or ')} on their browser)` : ''
        }`,
        peer?.colour ?? 'var(--color-brand)',
      )
    },
  })

  if (seat && !userId) {
    return (
      <Shell title="Restoring session" tone="wait">
        <p>Stuck? Rejoin from the lobby.</p>
      </Shell>
    )
  }

  if (!seat) {
    return (
      <Shell title="No seat in this room">
        <p>Rejoin with the room code.</p>
        <LobbyLink />
      </Shell>
    )
  }

  if (session.status === 'error') {
    return (
      <Shell title="Couldn't join" tone="bad">
        <p>{session.detail}</p>
        <LobbyLink />
      </Shell>
    )
  }

  if (session.status === 'closed') {
    return (
      <Shell title="Room closed" tone="bad">
        <LobbyLink />
      </Shell>
    )
  }

  const authoredTotal = authored.counts.visible + authored.counts.hidden
  // Submit needs something to be right about. A blank sheet has no suite and
  // an authored problem with no cases has nothing to compare against, and in
  // both of those the button says why rather than failing when pressed.
  const canSubmit = usesAuthored ? authoredTotal > 0 : Boolean(session.problemSlug)
  const submitHint = !canSubmit
    ? usesAuthored
      ? 'No cases to grade yet.'
      : 'Load a problem to submit.'
    : usesAuthored
      ? 'Grades every case.'
      : 'Grades the full suite.'

  const run = async () => {
    if (!session.text || running) return
    const runtime = getRuntime('python')
    // A run is the one thing in here everyone watches, so the console opens
    // itself and lands on the tab that is about to fill.
    setConsoleOpen(true)
    setConsoleTab('output')
    setRunning(true)
    setProgress('Starting Python')
    try {
      await runtime.ensureReady((message) => setProgress(message))
      const source = session.text.toString()
      // Three shapes of run, one button. An authored problem has no runner, so
      // the payload is stdin and the file's own prints are the answer. A built
      // in problem with a case selected drives that problem's runner, which
      // reads the payload as TEST_INPUT. With neither, the file runs exactly
      // as written.
      const result = usesAuthored
        ? await runtime.runIo({
            userCode: authoredProgram(authored.problem, source),
            input: testInput,
            timeoutMs: 10000,
          })
        : await runtime.run({
            userCode: source,
            runnerCode: casesReady ? runnerCode : '',
            input: casesReady ? testInput : '',
            timeoutMs: 10000,
          })
      const named = usesAuthored
        ? activeAuthored
          ? {
              caseName: activeAuthored.name || `Case ${activeAuthored.ordinal}`,
              expected: activeAuthored.expected,
            }
          : {}
        : casesReady
          ? { caseName: activeCase.name, expected: activeCase.expected }
          : {}
      const payload: RunOutcome = {
        by: seat.displayName,
        ok: result.ok,
        emitted: result.stdout ?? '',
        stdout: result.debug ?? '',
        stderr: result.stderr ?? '',
        timeMs: result.timeMs,
        ...named,
      }
      setOutcome(payload)
      void session.channel?.send({ type: 'broadcast', event: RUN_EVENT, payload })
      recordEvent(roomId, userId, 'ran', {
        ok: result.ok,
        timeMs: Math.round(result.timeMs),
        case: named.caseName ?? null,
      })
    } catch (error) {
      setOutcome({
        by: seat.displayName,
        ok: false,
        emitted: '',
        stdout: '',
        stderr: (error as Error).message,
        timeMs: 0,
      })
    } finally {
      setRunning(false)
      setProgress('')
    }
  }

  /**
   * Grade the document and tell the room.
   *
   * Run only execs the file, which says whether it crashed and nothing about
   * whether it is right. This is the other half: the built in suite for a
   * built-in problem, the interviewer's cases for an authored one, and the
   * same report on every seat when it finishes.
   */
  const submit = async () => {
    if (!session.text || grading || running || !canSubmit) return
    setConsoleOpen(true)
    setConsoleTab('results')
    setGrading(true)
    setGradeStep(null)
    setGradeError(null)
    setGradeStage('Starting Python')
    const source = session.text.toString()
    const step = (done: number, total: number) => setGradeStep({ done, total })
    try {
      // Downloading a Python runtime is most of the wait on a cold room, and
      // the grader itself has nothing to say until the first case finishes.
      await getRuntime('python').ensureReady((message) => setGradeStage(message))
      setGradeStage('Judging')
      const fresh = usesAuthored
        ? await gradeAuthored(roomId, source, seat.displayName, authoredTitle, step)
        : await gradeBuiltin(
            session.problemSlug as string,
            source,
            seat.displayName,
            SUBMIT_LEVEL,
            step,
          )
      setReport(fresh)
      void session.channel?.send({ type: 'broadcast', event: GRADE_EVENT, payload: fresh })
      recordEvent(roomId, userId, 'submitted', {
        passed: fresh.passed,
        total: fresh.total,
        problem: fresh.title,
      })
      // Filed after the verdict is on screen, so a write that fails costs the
      // history entry and not the result the room is waiting on.
      void recordSubmission(roomId, userId, fresh, source).catch(() => {})
    } catch (error) {
      setGradeError((error as Error).message)
    } finally {
      setGrading(false)
      setGradeStep(null)
      setGradeStage('')
    }
  }

  /**
   * Drops the authored starter into the shared document.
   *
   * The starter column is worth nothing if it never reaches the editor, and
   * the editor is a Yjs document, so this is a replace inside the document
   * rather than a set on a React value: every seat sees it arrive.
   */
  const seedStarter = (starter: string) => {
    const text = session.text
    if (!text) return
    text.doc?.transact(() => {
      text.delete(0, text.length)
      text.insert(0, starter)
    }, TEMPLATE_ORIGIN)
  }

  // The problem's own scaffold, every level of it, since a room grades all of
  // them at once. A built-in problem reads it from the registry, an authored
  // one from what the interviewer wrote under Author.
  const problemStarter = usesAuthored
    ? (authored.problem?.starter ?? '')
    : problem
      ? starterUpTo(problem.starter.python ?? '', SUBMIT_LEVEL)
      : ''

  /** Writes a scaffold into the shared file and tells the other seats who did. */
  const applyTemplate = (id: string, label: string, body: string) => {
    seedStarter(body)
    setPendingTemplate(null)
    const colour = session.peers.find((peer) => peer.isSelf)?.colour ?? 'var(--color-brand)'
    void session.channel?.send({
      type: 'broadcast',
      event: TEMPLATE_EVENT,
      payload: { by: seat.displayName, label, colour },
    })
    recordEvent(roomId, userId, 'template_loaded', { template: id, label })
  }

  /**
   * Picks a scaffold from the menu or the start card. On an empty sheet it
   * lands at once. Over real code it asks first: a Yjs replace is not on
   * Monaco's undo stack, so a slip would take everyone's work with it.
   */
  const chooseTemplate = (id: string) => {
    const entry =
      id === PROBLEM_STARTER
        ? { id, label: 'the problem starter', body: problemStarter }
        : templateById(id)
    if (!entry || !session.text) return
    if (session.text.length === 0) applyTemplate(entry.id, entry.label, entry.body)
    else setPendingTemplate({ id: entry.id, label: entry.label, body: entry.body })
  }

  const leave = async () => {
    await leaveRoom(roomId)
    forgetSeat(roomId)
    navigate('/interview')
  }

  const close = async () => {
    await closeRoom(roomId)
    forgetSeat(roomId)
    navigate('/interview')
  }

  const say = async (event: React.FormEvent) => {
    event.preventDefault()
    const body = draft
    setDraft('')
    await sendMessage(roomId, userId, body).catch(() => setDraft(body))
  }

  const code = session.code || seat.code

  const copy = () => {
    void navigator.clipboard.writeText(code)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  // Six characters on their own are no use in a chat window: whoever gets them
  // still has to be told where to type them. Invite copies the join link, which
  // carries the code and opens straight onto the name field.
  const invite = () => {
    void navigator.clipboard.writeText(inviteLink(code))
    setInvited(true)
    window.setTimeout(() => setInvited(false), 1800)
  }

  const runner = outcome
    ? session.peers.find((peer) => peer.displayName === outcome.by)
    : undefined
  const grader = report
    ? session.peers.find((peer) => peer.displayName === report.by)
    : undefined
  const graded = report ? report.passed === report.total && report.total > 0 : false

  /* ---------- the left column ---------- */

  // One mark per seat, in that seat's colour, on whichever strip is showing.
  const legendPeers = (
    <div className="ml-auto flex min-w-0 items-center gap-2.5 overflow-hidden">
      {session.peers.map((peer) => (
        <span
          key={peer.userId}
          className={`flex shrink-0 items-center gap-1 text-[10px] font-semibold ${
            peer.isSelf ? 'text-ink' : 'text-ink-soft'
          }`}
        >
          <span
            className="h-2 w-1 rounded-sm"
            style={{ backgroundColor: peer.colour }}
            aria-hidden
          />
          {peer.isSelf ? 'you' : peer.displayName}
        </span>
      ))}
    </div>
  )

  const templateGroups = [
    ...(problemStarter.trim()
      ? [
          {
            label: 'This problem',
            options: [
              {
                value: PROBLEM_STARTER,
                label: 'Problem starter',
                hint: usesAuthored ? authoredTitle : (problem?.title ?? ''),
              },
            ],
          },
        ]
      : []),
    {
      label: 'Python templates',
      options: TEMPLATES.filter((entry) => entry.id !== 'blank').map((entry) => ({
        value: entry.id,
        label: entry.label,
        hint: entry.hint,
      })),
    },
    { options: [{ value: 'blank', label: 'Empty file', hint: 'Clear the editor' }] },
  ]

  const legendBar = (
    // Sticky so it stays with the code it explains: below 1024px the column
    // scrolls, and a caret's key is exactly what you want on screen then.
    //
    // The top of the editor tile, in the control tone, so the step down to the
    // white sheet is what separates them rather than a rule. The names are
    // in ink; only the small mark beside each one carries a colour, and it
    // is that person's seat colour, the same one on their avatar ring, their
    // tile and their chat rule. Yours is too, so you are one colour
    // everywhere; the word "you" in full ink is what marks the row as yours.
    // z-20 so the template menu opening out of it clears the split's grip.
    <div className="sticky top-0 z-20 flex shrink-0 items-center gap-3 rounded-t-lg bg-surface-alt px-3 py-1">
      <span className="flex shrink-0 items-center gap-1.5">
        <PyFileIcon />
        <span className="font-mono text-[11px] font-medium text-ink-soft">solution.py</span>
      </span>
      <span className="hidden shrink-0 rounded border border-line px-1.5 py-px text-[10px] font-semibold text-muted sm:inline">
        Python 3
      </span>
      {legendPeers}
      <span className="h-3.5 w-px shrink-0 bg-line" aria-hidden />
      {/* A menu, not a select: it acts and then reads "Template" again. */}
      <Picker<string>
        id="room-template"
        label="Python templates"
        size="xs"
        align="end"
        value=""
        placeholder="Template"
        searchable={false}
        disabled={!session.text}
        title="Start from a Python template"
        className="shrink-0"
        onChange={chooseTemplate}
        groups={templateGroups}
      />
    </div>
  )

  const editorRegion = (
    // The work surface: the brightest, highest contrast tile in the room. The
    // bottom corners are its own, the top ones belong to the legend above.
    // Isolated, so Monaco's own z-indexes stay under the strip's menu.
    <div className="room-editor relative isolate grid h-full min-h-0 min-w-0 place-items-stretch overflow-hidden rounded-b-lg bg-surface">
      {session.text && session.awareness ? (
        <Suspense fallback={<CodeSkeleton />}>
          <CollabEditor text={session.text} awareness={session.awareness} language="python" />
        </Suspense>
      ) : (
        <CodeSkeleton label="Joining" />
      )}

      {/* An empty file is a fork in the road, so it offers the roads. The
          wrapper lets clicks through to Monaco; only the card catches them. */}
      {emptySheet && session.text && (
        <div className="pointer-events-none absolute inset-x-0 top-[18%] flex justify-center px-4">
          <div className="room-start pointer-events-auto w-full max-w-[460px] animate-fade-up rounded-xl border border-line bg-surface p-4">
            <p className="text-[13px] font-semibold text-ink">Start with a Python template</p>
            <p className="mt-0.5 text-[11px] text-muted">Or click into the editor and start typing.</p>
            {problemStarter.trim() && (
              <button
                type="button"
                onClick={() => chooseTemplate(PROBLEM_STARTER)}
                className="room-primary press room-focus mt-3 w-full justify-center"
              >
                <DocIcon />
                Load the problem starter
              </button>
            )}
            <div className="mt-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
              {TEMPLATES.filter((entry) => entry.id !== 'blank').map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => chooseTemplate(entry.id)}
                  title={entry.hint}
                  className="press room-focus group flex min-w-0 items-center gap-2 rounded-lg border border-line bg-surface-alt px-2.5 py-2 text-left hover:border-line-strong hover:bg-(--room-hover)"
                >
                  <span className="grid h-6 w-7 shrink-0 place-items-center rounded bg-surface font-mono text-[10px] font-bold text-ink-soft group-hover:text-ink">
                    {entry.glyph}
                  </span>
                  <span className="min-w-0 truncate font-mono text-[11.5px] font-medium text-ink">
                    {entry.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Replacing code is the one template action that can lose work, and
          everyone's at that, so it waits for a yes. */}
      {pendingTemplate && (
        <div
          role="alertdialog"
          aria-label="Replace the code"
          className="room-confirm animate-fade-up absolute inset-x-3 top-2 z-20 flex flex-wrap items-center gap-2 rounded-lg px-3 py-2 text-[12px]"
        >
          <span className="min-w-0 flex-1">
            Replace the code with <span className="font-mono font-semibold">{pendingTemplate.label}</span>?
            <span className="opacity-70"> Everyone in the room sees the change.</span>
          </span>
          <button
            type="button"
            onClick={() => setPendingTemplate(null)}
            className="press room-focus rounded-md px-2.5 py-1 text-[11px] font-semibold hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="button"
            autoFocus
            onClick={() =>
              applyTemplate(pendingTemplate.id, pendingTemplate.label, pendingTemplate.body)
            }
            className="press room-focus rounded-md bg-white px-2.5 py-1 text-[11px] font-semibold text-(--room-bar) hover:opacity-90"
          >
            Replace
          </button>
        </div>
      )}

      {/* Seats filling and emptying used to change nothing but a count. The
          notices are cut from the band's charcoal, so they part from the code
          behind them by value and need no shadow. */}
      {notices.length > 0 && (
        <div className="pointer-events-none absolute right-4 bottom-3 z-10 flex flex-col items-end gap-1.5">
          {notices.map((notice) => (
            <div
              key={notice.id}
              data-tone={notice.tone}
              className="room-notice flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[11px] font-medium"
            >
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: notice.colour }}
                aria-hidden
              />
              {notice.text}
            </div>
          ))}
        </div>
      )}
    </div>
  )

  /* ---------- the console ---------- */

  const statusLine = grading
    ? gradeStep
      ? `Judging case ${gradeStep.done} of ${gradeStep.total}`
      : gradeStage || 'Grading'
    : running
      ? progress || 'Running'
      : outcome
        ? `${outcome.ok ? 'Ran' : 'Failed'} in ${outcome.timeMs} ms · by ${outcome.by}`
        : usesAuthored && activeAuthored
          ? `Case: ${activeAuthored.name || `case ${activeAuthored.ordinal}`}`
          : casesReady
            ? `Case: ${activeCase.name}`
            : 'Runs solution.py as is'

  /**
   * Run, and a line saying what it is about to do.
   *
   * It sits at the bottom of the console as well as up on the dark band,
   * because the bottom is where the input you are about to run and the output
   * you just got both live. Reaching to the far corner of the window to act on
   * what is under your cursor is the thing this fixes.
   */
  const actionBar = (
    // Console chrome, in the control tone. The body above it is a step
    // lighter, which is the whole of the separation.
    <div className="flex shrink-0 items-center gap-3 bg-surface-alt px-3 py-2">
      <span className="min-w-0 flex-1 truncate text-[11px] text-muted">{statusLine}</span>
      {/* Run execs the file. Submit says whether the answer is right. They are
          different questions, so they are different buttons, and the quieter
          one is the one that only proves the file parses: neutral, where
          Submit is the console's one aurora fill. */}
      <button
        type="button"
        onClick={() => void run()}
        disabled={running || grading || !live}
        className="press room-focus shrink-0 gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink hover:bg-(--room-hover) disabled:opacity-40"
      >
        <span className="inline-flex items-center gap-1.5">
          {running ? <SpinIcon /> : <PlayIcon />}
          {running ? 'Running' : 'Run'}
        </span>
      </button>
      {/* Dark ink on the aurora. White on the green is under the contrast floor,
          and this one sits on a light sheet where there is nothing to excuse
          it. A room class rather than the shared button, which lifts and
          glows: nothing in the room takes depth from a shadow. */}
      <button
        type="button"
        onClick={() => void submit()}
        disabled={grading || running || !live || !canSubmit}
        title={submitHint}
        className="room-primary press room-focus shrink-0"
      >
        {grading ? <SpinIcon /> : <GradeIcon />}
        {grading
          ? gradeStep
            ? `${gradeStep.done}/${gradeStep.total}`
            : 'Grading'
          : 'Submit'}
      </button>
    </div>
  )

  // The console's header, in the control tone like every other strip. The
  // aurora underline marks the open tab; the small dots say how the last run
  // and the last grade went, aurora for fine and red for failed. The line
  // and the pass badge take the text safe aurora, since the fill is too
  // faint for a 2px mark on the light strip.
  const tabBar = (
    <div className="flex shrink-0 items-center gap-1 bg-surface-alt px-2">
      {CONSOLE_TABS.map((entry) => {
        const Icon = entry.icon
        const on = consoleOpen && consoleTab === entry.id
        return (
          <button
            key={entry.id}
            type="button"
            onClick={() => {
              setConsoleTab(entry.id)
              setConsoleOpen(true)
            }}
            aria-pressed={on}
            className={`press room-focus flex items-center gap-1.5 border-b-2 px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
              on ? 'border-(--room-aurora-text) text-ink' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            <Icon />
            {entry.label}
            {entry.id === 'output' && (running || outcome) && (
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  running ? 'bg-brand' : outcome && outcome.ok ? 'bg-(--room-aurora-text)' : 'bg-hard'
                }`}
                aria-hidden
              />
            )}
            {entry.id === 'results' && (grading || report || gradeError) && (
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  grading ? 'bg-brand' : graded ? 'bg-(--room-aurora-text)' : 'bg-hard'
                }`}
                aria-hidden
              />
            )}
          </button>
        )
      })}

      {/* The strip belongs to whichever tab is open. Showing a run's badge
          while the reader is looking at a verdict is two answers to one
          question. */}
      <div className="ml-auto flex min-w-0 items-center gap-2 pr-1">
        {consoleTab === 'results' ? (
          <>
            {grading && <span className="room-dot" data-state="wait" aria-hidden />}
            {!grading && report && (
              <>
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-px text-[10px] font-semibold tabular-nums ${
                    graded
                      ? 'border-(--room-aurora-text)/40 bg-brand-soft text-(--room-aurora-text)'
                      : 'border-hard/40 bg-hard/10 text-grade-fail'
                  }`}
                >
                  {graded && <TickIcon />}
                  {report.passed}/{report.total}
                </span>
                <span className="flex min-w-0 items-center gap-1 truncate text-[11px] text-muted">
                  by
                  <SeatMark colour={grader?.colour} />
                  <span className="truncate font-semibold text-ink">{report.by}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setReport(null)
                    setGradeError(null)
                  }}
                  title="Clear result"
                  aria-label="Clear result"
                  className="press room-focus grid h-5 w-5 shrink-0 place-items-center rounded text-muted hover:bg-(--room-hover) hover:text-ink"
                >
                  <CloseIcon />
                </button>
              </>
            )}
          </>
        ) : (
          <>
            {running && <span className="room-dot" data-state="wait" aria-hidden />}
            {!running && outcome && (
              <>
                <span
                  className={`shrink-0 rounded border px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase ${
                    outcome.ok
                      ? 'border-(--room-aurora-text)/40 bg-brand-soft text-(--room-aurora-text)'
                      : 'border-hard/40 bg-hard/10 text-grade-fail'
                  }`}
                >
                  {outcome.ok ? 'Ran' : 'Failed'}
                </span>
                <span className="flex min-w-0 items-center gap-1 truncate text-[11px] text-muted">
                  by
                  <SeatMark colour={runner?.colour} />
                  <span className="truncate font-semibold text-ink">{outcome.by}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setOutcome(null)}
                  title="Clear output"
                  aria-label="Clear output"
                  className="press room-focus grid h-5 w-5 shrink-0 place-items-center rounded text-muted hover:bg-(--room-hover) hover:text-ink"
                >
                  <CloseIcon />
                </button>
              </>
            )}
          </>
        )}
        <button
          type="button"
          onClick={() => setConsoleOpen((prior) => !prior)}
          aria-expanded={consoleOpen}
          title={consoleOpen ? 'Hide console' : 'Show console'}
          aria-label={consoleOpen ? 'Hide console' : 'Show console'}
          className="press room-focus grid h-5 w-5 shrink-0 place-items-center rounded text-muted hover:bg-(--room-hover) hover:text-ink"
        >
          <span className={consoleOpen ? 'block' : 'block rotate-180'}>
            <ChevronIcon />
          </span>
        </button>
      </div>
    </div>
  )

  /**
   * The interviewer's cases, as the candidate can run them.
   *
   * Only the visible ones are here, because only the visible ones reached this
   * browser. The hidden count is still stated: a candidate is owed the shape
   * of what they are being graded on even when they cannot read it.
   */
  const authoredCasesTab = (
    <div className="space-y-2.5 px-3 py-2.5">
      {authoredRunnable.length > 0 ? (
        <>
          <div className="flex flex-wrap gap-1">
            {authoredRunnable.map((entry, index) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setCaseIndex(index)}
                className={`press room-focus flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[12px] font-medium ${
                  index === caseIndex
                    ? 'bg-surface-alt text-ink'
                    : 'text-muted hover:bg-surface-alt'
                }`}
              >
                {entry.name || `Case ${entry.ordinal}`}
                {entry.hidden && (
                  <span
                    className="rounded border border-line bg-surface px-1 py-px text-[9px] font-semibold tracking-wide uppercase"
                    title="Hidden from candidate"
                  >
                    hidden
                  </span>
                )}
              </button>
            ))}
          </div>

          {activeAuthored && (
            <div key={activeAuthored.id} className="animate-fade-up space-y-2">
              <div className="flex items-center gap-2">
                <span className="min-w-0 truncate text-[12px] text-muted">
                  stdin / stdout
                </span>
                {testInput !== activeAuthored.input && (
                  <button
                    type="button"
                    onClick={() => setTestInput(activeAuthored.input)}
                    className="press room-focus ml-auto shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-medium text-muted hover:bg-surface-alt hover:text-ink"
                  >
                    Reset
                  </button>
                )}
              </div>

              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-muted">
                  Input
                </span>
                <textarea
                  value={testInput}
                  onChange={(event) => setTestInput(event.target.value)}
                  spellCheck={false}
                  rows={inputRows}
                  className="room-focus w-full resize-y rounded-lg border border-line bg-surface-alt px-3 py-2 font-mono text-[12px] leading-5 text-ink outline-none focus:border-brand"
                />
              </label>

              <div>
                <div className="mb-1 text-[11px] font-medium text-muted">Expected output</div>
                <pre className="overflow-x-auto rounded-lg bg-surface-alt px-3 py-2 font-mono text-[12px] leading-5 whitespace-pre-wrap text-ink">
                  {activeAuthored.expected.length > 0 ? activeAuthored.expected : ' '}
                </pre>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="space-y-1 py-3">
          <p className="text-[12px] font-medium text-ink">
            {unreadableHidden > 0 ? 'All cases hidden' : 'No cases yet'}
          </p>
          {unreadableHidden === 0 && isOwner && (
            <p className="max-w-[52ch] text-[11px] leading-5 text-muted">Add one under Author.</p>
          )}
        </div>
      )}

      {unreadableHidden > 0 && authoredRunnable.length > 0 && (
        <p className="rounded-lg bg-surface-alt px-3 py-2 text-[11px] leading-5 text-muted">
          +{unreadableHidden} hidden {unreadableHidden === 1 ? 'case' : 'cases'}
        </p>
      )}
    </div>
  )

  const casesTab = (
    <div className="space-y-2.5 px-3 py-2.5">
      {samples.length > 0 ? (
        <>
          <div className="flex flex-wrap gap-1">
            {samples.map((entry, index) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setCaseIndex(index)}
                className={`press room-focus rounded-lg px-2.5 py-1 text-[12px] font-medium ${
                  index === caseIndex
                    ? 'bg-surface-alt text-ink'
                    : 'text-muted hover:bg-surface-alt'
                }`}
              >
                Case {index + 1}
              </button>
            ))}
          </div>

          {activeCase && (
            <div key={activeCase.id} className="animate-fade-up space-y-2">
              <div className="flex items-center gap-2">
                <span className="min-w-0 truncate text-[12px] text-muted">
                  {problem && problem.levels.length > 1
                    ? `Level ${activeCase.level} · ${activeCase.name}`
                    : activeCase.name}
                </span>
                {testInput !== activeCase.input && (
                  <button
                    type="button"
                    onClick={() => setTestInput(activeCase.input)}
                    className="press room-focus ml-auto shrink-0 rounded-lg px-2 py-0.5 text-[11px] font-medium text-muted hover:bg-surface-alt hover:text-ink"
                  >
                    Reset
                  </button>
                )}
              </div>

              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-muted">
                  Input
                </span>
                <textarea
                  value={testInput}
                  onChange={(event) => setTestInput(event.target.value)}
                  spellCheck={false}
                  rows={inputRows}
                  className="room-focus w-full resize-y rounded-lg border border-line bg-surface-alt px-3 py-2 font-mono text-[12px] leading-5 text-ink outline-none focus:border-brand"
                />
              </label>

              <div>
                <div className="mb-1 text-[11px] font-medium text-muted">Expected output</div>
                <pre className="overflow-x-auto rounded-lg bg-surface-alt px-3 py-2 font-mono text-[12px] leading-5 whitespace-pre-wrap text-ink">
                  {activeCase.expected.length > 0 ? activeCase.expected : ' '}
                </pre>
              </div>

              {!runnerCode && (
                <p className="text-[11px] leading-5 text-muted">No runner, input is ignored.</p>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-1 py-3">
          <p className="text-[12px] font-medium text-ink">No cases</p>
        </div>
      )}
    </div>
  )

  const outputTab = (
    <div className="px-3 py-2.5">
      {running ? (
        <div className="animate-fade-up space-y-2 py-1">
          <div className="flex items-center gap-2 text-[12px] text-ink">
            <span className="room-dot" data-state="wait" aria-hidden />
            {progress || 'Running'}
          </div>
          <div className="judging-bar h-[3px] overflow-hidden rounded-full bg-line" />
        </div>
      ) : !outcome ? (
        <p className="py-3 text-[11px] leading-5 text-muted">Nothing run yet.</p>
      ) : (
        <div className="animate-fade-up space-y-2">
          {outcome.caseName && (
            <div className="truncate text-[11px] text-muted">Ran {outcome.caseName}</div>
          )}

          {outcome.stderr && <OutBlock label="Error" body={outcome.stderr} tone="bad" />}

          {outcome.caseName ? (
            <>
              <OutBlock label="Output" body={outcome.emitted} />
              {outcome.expected !== undefined && (
                <OutBlock label="Expected output" body={outcome.expected} />
              )}
              {outcome.stdout && <OutBlock label="Printed" body={outcome.stdout} />}
            </>
          ) : (
            (outcome.stdout || outcome.emitted) && (
              <OutBlock label="Printed" body={outcome.stdout || outcome.emitted} />
            )
          )}

          {!outcome.stderr && !outcome.stdout && !outcome.emitted && !outcome.caseName && (
            <p className="font-mono text-[12px] text-muted">No output.</p>
          )}
        </div>
      )}
    </div>
  )

  const resultsTab = (
    <ResultsView
      report={report}
      grading={grading}
      step={gradeStep}
      stage={gradeStage}
      error={gradeError}
      hint={submitHint}
      byColour={grader?.colour}
    />
  )

  // Its own tile under the editor: control tone strips top and bottom, and a
  // reading tone body between them, a step under the editor's white.
  const consolePanel = (
    <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-lg bg-(--room-reading)">
      {tabBar}
      <div key={consoleTab} className="animate-fade-up min-h-0 flex-1 overflow-y-auto">
        {consoleTab === 'cases'
          ? usesAuthored
            ? authoredCasesTab
            : casesTab
          : consoleTab === 'output'
            ? outputTab
            : resultsTab}
      </div>
      {actionBar}
    </section>
  )

  // No fill of its own. The legend and the sheet form one tile, the console
  // another, and the ground shows through the gap between them.
  const editorStack = (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      {legendBar}
      {/* Folded, not swapped out, for the same reason as the column split:
          moving the editor between a split tree and a bare one remounts
          Monaco and takes the caret and the undo stack with it. */}
      <div className="min-h-0 flex-1">
        <SplitPane
          direction="vertical"
          initial={58}
          min={25}
          max={82}
          storageKey="room.output"
          label="Resize the editor and the console"
          collapse={consoleOpen ? 'none' : 'second'}
          gutter
          first={editorRegion}
          second={consolePanel}
        />
      </div>
      {/* Collapsed, the tabs and Submit stay pinned to the bottom edge.
          Putting the console away should not also put away the buttons that
          fill it. */}
      {!consoleOpen && (
        <div className="mt-1.5 shrink-0 overflow-hidden rounded-lg">
          {tabBar}
          {actionBar}
        </div>
      )}
    </div>
  )

  // The design round's surface: a strip for the component menu and the seat
  // marks, over the board, with nothing else in the column.
  const boardStack = boardMounted && session.text?.doc && session.awareness && (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      <div className="sticky top-0 z-10 flex shrink-0 items-center gap-3 rounded-t-lg bg-surface-alt px-3 py-1">
        <span className="text-[11px] font-semibold text-ink-soft">System design</span>
        <div ref={setBoardSlot} className="flex items-center" />
        {legendPeers}
      </div>
      <div className="room-board-tile min-h-0 flex-1 overflow-hidden rounded-b-lg bg-surface">
        <Suspense fallback={<CodeSkeleton label="Loading the board" />}>
          <Board
            doc={session.text.doc}
            awareness={session.awareness}
            active={design}
            canClear={isOwner}
            toolbar={boardSlot}
          />
        </Suspense>
      </div>
    </div>
  )

  // Both rounds stay mounted once opened, and only one shows. Swapping them
  // out would remount Monaco on the way back, and with it the caret and the
  // undo stack.
  const workArea = (
    <div className="h-full min-h-0 min-w-0">
      <div className={`h-full min-h-0 ${design ? 'hidden' : ''}`}>{editorStack}</div>
      {boardStack && <div className={`h-full min-h-0 ${design ? '' : 'hidden'}`}>{boardStack}</div>}
    </div>
  )

  const authoring = isOwner && authoringOpen
  const hasDraft = Boolean(authored.problem?.statement.trim() || authored.cases.length)
  const openAuthoring = () => {
    setAuthoringOpen(true)
    setStatementOpen(true)
  }
  const showDraft = () => {
    setStatementOpen(true)
    void setUsesCustom(roomId, true).catch((error: Error) =>
      pushNotice(`Could not show the problem: ${error.message}`, 'var(--room-danger)', 'flag'),
    )
  }

  /**
   * What the left pane holds.
   *
   * An authored statement goes in the same column, with the same scroll and
   * the same fade, as a built-in one. A problem written during the interview
   * is not a second class problem, and putting it in a lesser panel would say
   * that it is.
   */
  const statementPane = authoring ? (
    <AuthoringPanel
      roomId={roomId}
      state={authored}
      builtinTitle={builtin?.title ?? null}
      onSeedStarter={seedStarter}
      onClose={() => setAuthoringOpen(false)}
    />
  ) : usesAuthored ? (
    <AuthoredStatement
      problem={authored.problem}
      cases={authored.cases}
      counts={authored.counts}
      ready={authored.ready}
      owner={isOwner}
      error={authored.error}
    />
  ) : problem ? (
    <Statement problem={problem} />
  ) : null

  // A reading surface, so a tile a step under the editor's white: the eye can
  // tell which of the two columns is the work.
  const statementTile = statementPane && (
    <div className="h-full min-h-0 overflow-hidden rounded-lg bg-(--room-reading)">
      {statementPane}
    </div>
  )

  // The problem strip is its own tile in the control tone, across the top of
  // the column. The title is the label, so there is no eyebrow in front of it.
  const paneHead = authoring ? null : usesAuthored ? (
    <div className="mb-1.5 flex shrink-0 items-center overflow-hidden rounded-lg bg-surface-alt">
      <button
        type="button"
        onClick={() => setStatementOpen((prior) => !prior)}
        aria-expanded={statementOpen}
        className="room-head room-focus min-w-0 flex-1"
      >
        <span className="shrink-0 text-muted" aria-hidden>
          <DocIcon />
        </span>
        <span className="truncate text-[13px] font-semibold text-ink">{authoredTitle}</span>
        <span className={`shrink-0 rounded border px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase ${STRIP_BADGE}`}>
          Custom
        </span>
        <span className="room-chevron ml-auto shrink-0 text-muted" data-open={statementOpen} aria-hidden>
          <ChevronIcon />
        </span>
      </button>
      {isOwner && (
        <button
          type="button"
          onClick={() => {
            setAuthoringOpen(true)
            setStatementOpen(true)
          }}
          className="press room-focus mr-2 shrink-0 rounded-lg border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink hover:bg-(--room-hover)"
        >
          Edit
        </button>
      )}
    </div>
  ) : problem ? (
    <button
      type="button"
      onClick={() => setStatementOpen((prior) => !prior)}
      aria-expanded={statementOpen}
      className="room-head room-focus mb-1.5 shrink-0 rounded-lg bg-surface-alt"
    >
      <span className="shrink-0 text-muted" aria-hidden>
        <DocIcon />
      </span>
      <span className="truncate text-[13px] font-semibold text-ink">{problem.title}</span>
      <span
        className={`shrink-0 rounded border px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase ${STRIP_BADGE}`}
      >
        {problem.difficulty}
      </span>
      {/* On the trailing edge, pointing down when the panel is open, which
          is how a foldable section is read. */}
      <span className="room-chevron ml-auto shrink-0 text-muted" data-open={statementOpen} aria-hidden>
        <ChevronIcon />
      </span>
    </button>
  ) : (
    <section className="mb-1.5 flex shrink-0 items-center gap-2 rounded-lg bg-surface-alt px-3 py-2">
      <span className="shrink-0 text-muted" aria-hidden>
        <DocIcon />
      </span>
      <span className="text-[13px] font-semibold text-ink">Blank editor</span>
      {isOwner ? (
        // The way into writing a problem, and with a draft waiting, the way
        // to put it in front of the candidate. Both were a quiet grey chip,
        // and an interviewer wrote a whole problem nobody ever saw.
        <span className="ml-auto flex shrink-0 items-center gap-1.5">
          {hasDraft && (
            <button
              type="button"
              onClick={openAuthoring}
              className="press room-focus rounded-lg border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink hover:bg-(--room-hover)"
            >
              Edit draft
            </button>
          )}
          <button
            type="button"
            onClick={hasDraft ? showDraft : openAuthoring}
            className="room-primary press room-focus px-2.5! py-1! text-[11px]!"
          >
            {hasDraft ? 'Show to candidate' : 'Write a problem'}
          </button>
        </span>
      ) : (
        <span className="ml-auto min-w-0 truncate text-[11px] text-muted">
          Waiting for the interviewer to share a problem
        </span>
      )}
    </section>
  )

  // Transparent, like every container that only arranges tiles. The ground
  // behind is what frames them.
  const leftColumn = (
    <div className="flex h-full min-h-0 min-w-0 flex-col">
      {/* The problem strip belongs to the coding round. Nulled in place rather
          than removed, so the split below keeps its position in the tree. */}
      {design ? null : paneHead}

      <div className="min-h-0 min-w-0 flex-1">
        {/* Always the same pane, even with nothing to put in the left half.
            Swapping between a bare editor and a split one moves the editor to
            a different place in the tree, and React remounts what moves: the
            document survives, because the document is the source of truth, but
            Monaco's model is disposed and rebuilt under it, and the caret, the
            selection and the undo stack all go with it. The room switches
            between a built-in problem, an authored one and a blank sheet while
            somebody is typing, so this is a swap that would really happen. */}
        <SplitPane
          // Beside the editor, not above it. A statement reads in a column
          // and code reads in a column, and stacking them meant the reader
          // scrolled the statement away to see the code they were writing
          // against it.
          direction="horizontal"
          initial={40}
          min={20}
          max={62}
          storageKey="room.statement"
          label="Resize the statement and the editor"
          // Folded rather than unmounted, so collapsing the statement does
          // not take Monaco out of the tree either. The same reason the
          // header above stays put.
          collapse={!design && statementPane && (statementOpen || authoring) ? 'none' : 'first'}
          gutter
          first={statementTile}
          second={workArea}
        />
      </div>
    </div>
  )

  /* ---------- the sidebar ---------- */

  const chatBody = (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-(--room-reading)">
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
        {session.messages.length === 0 ? (
          <div className="grid place-items-center px-4 py-6 text-center">
            <Owl mood="coffee" size={52} motion="none" />
            <p className="mt-2 text-[12px] font-medium text-ink-soft">No messages yet</p>
          </div>
        ) : (
          session.messages.map((message, index) => {
            const here = session.peers.find((peer) => peer.userId === message.userId)
            const who = here ?? authorOf(message.userId)
            const prior = session.messages[index - 1]
            // Consecutive lines from one person read as one turn, so the
            // name is only repeated when the speaker changes.
            const grouped =
              prior?.userId === message.userId && message.sentAt - prior.sentAt < 240000
            return (
              <div
                key={message.id}
                className={`animate-slide-in border-l-2 pl-2 ${grouped ? 'mt-0.5' : 'mt-2 first:mt-0'}`}
                style={{
                  // The rule is the seat colour, the one place a message
                  // carries it, so the name can stay in ink. Faded once the
                  // writer has left, which is the "not here" signal.
                  borderColor: here
                    ? who.colour
                    : `color-mix(in srgb, ${who.colour} 30%, var(--room-reading))`,
                }}
              >
                {!grouped && (
                  <div className="flex items-center gap-1.5">
                    <ProfileAvatar profile={who.profile} size={16} />
                    <span
                      className="text-[11px] font-semibold text-ink"
                      title={here ? undefined : 'Left the room'}
                    >
                      {here?.isSelf ? 'You' : who.displayName}
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-muted">
                      {new Date(message.sentAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {!here && (
                      <span className="text-[10px] text-muted" aria-hidden>
                        left
                      </span>
                    )}
                  </div>
                )}
                <p className="text-[13px] leading-5 break-words text-ink-soft">{message.body}</p>
              </div>
            )
          })
        )}
        <div ref={chatEnd} />
      </div>

      {/* The composer is chrome, so it takes the control tone, and the field
          in it is the raised white you type on. */}
      <form onSubmit={say} className="flex shrink-0 items-center gap-1.5 bg-surface-alt p-2">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Message"
          aria-label="Message"
          className="room-focus min-w-0 flex-1 rounded-lg border border-line bg-surface px-3 py-2 text-[13px] text-ink outline-none transition-colors placeholder:text-(--room-ink-4) focus:border-brand"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="Send"
          className={`press room-focus grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-colors ${
            // Ink, not aurora: everything in the sidebar is secondary to
            // Submit, and a filled ink key is loud enough to say "ready".
            draft.trim()
              ? 'border-ink bg-ink text-(--room-work) hover:opacity-90'
              : 'border-line bg-surface text-(--room-ink-4)'
          }`}
        >
          <SendIcon />
        </button>
      </form>
    </div>
  )

  // A candidate sees the chat and nothing else. The interviewer gets a second
  // pane for private notes, kept apart from the chat so a note is never one
  // slip of the send button away from the person being interviewed.
  const chatPanel = (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-lg">
      <div className="flex shrink-0 items-center gap-2 bg-surface-alt px-3 py-2">
        <span className="text-muted" aria-hidden>
          <BubbleIcon />
        </span>
        <h2 className="text-[12px] font-semibold text-ink">Chat</h2>
        {session.messages.length > 0 && (
          <span className="text-[11px] tabular-nums text-muted">{session.messages.length}</span>
        )}
      </div>
      {chatBody}
    </div>
  )

  const sidePanel = isOwner ? (
    <div className="flex h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-lg">
      <div className="flex shrink-0 bg-surface-alt" role="tablist" aria-label="Notes and chat">
        <button
          type="button"
          role="tab"
          aria-selected={sideTab === 'notes'}
          onClick={() => setSideTab('notes')}
          className="room-side-tab room-focus"
          data-on={sideTab === 'notes'}
        >
          <PenIcon />
          Notes
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sideTab === 'chat'}
          onClick={() => setSideTab('chat')}
          className="room-side-tab room-focus"
          data-on={sideTab === 'chat'}
        >
          <BubbleIcon />
          Chat
          {session.messages.length > 0 && (
            <span className="text-[10px] tabular-nums text-muted">{session.messages.length}</span>
          )}
        </button>
      </div>
      {/* Both kept mounted so the note draft and the chat scroll survive a
          switch; the hidden one is folded away rather than unmounted. */}
      <div className={`min-h-0 flex-1 ${sideTab === 'notes' ? 'flex flex-col' : 'hidden'}`}>
        <NotesPane roomId={roomId} />
      </div>
      <div className={`min-h-0 flex-1 ${sideTab === 'chat' ? 'flex flex-col' : 'hidden'}`}>
        {chatBody}
      </div>
    </div>
  ) : (
    chatPanel
  )

  const sidebar = (
    // The camera panel against the chat. The clamps are what guarantee the
    // chat a readable window: at most 55% of the sidebar goes to camera, so
    // chat never drops below 45% of it at any width. The default is sized so
    // both rows of seats fit whole at 1440 and 1600 wide on a 900px screen;
    // at 30% the second row was cut through the middle of the names.
    <aside className="flex h-full min-h-0 min-w-0 flex-col">
      <SplitPane
        direction="vertical"
        initial={38}
        min={12}
        max={55}
        storageKey="room.sidebar"
        label="Resize the camera panel and the chat"
        gutter
        // Folded rather than dropped: the call keeps its place in the tree,
        // so its signalling listener is never registered twice.
        collapse={callElsewhere ? 'first' : 'none'}
        collapsedSize={46}
        first={
          <RoomVideo
            channel={session.channel}
            selfId={userId}
            peers={session.peers}
            watch={isOwner ? watch : undefined}
            screens={isOwner ? screens : undefined}
            handoff={
              proctor.media
                ? { stream: proctor.media, revision: proctor.mediaRevision }
                : checkedMedia
                  ? { stream: checkedMedia, revision: 0 }
                  : null
            }
            locked={callLocked}
            elsewhere={callElsewhere}
            onElsewhere={
              callFree ? (next) => chooseCall(next ? 'elsewhere' : 'arena') : undefined
            }
            autoJoin={autoJoin}
          />
        }
        second={sidePanel}
      />
    </aside>
  )

  return (
    // `room-shell` is the recessed ground every panel sits on, and the scope
    // that points the shared ink, line and surface names at the room's
    // neutral ramp. See the room sections of index.css.
    <div className="room-shell flex h-full min-w-0 flex-col overflow-hidden">
      <ProctorGate proctor={proctor} name={seat.displayName} title={session.title} peers={session.peers} />
      {needsMediaCheck && !checkedMedia && (
        <SetupCheck
          proctored={false}
          name={seat.displayName}
          title={session.title}
          peers={session.peers}
          onEnter={async (stream) => setCheckedMedia(stream)}
        />
      )}
      {live && callFree && callMode === null && <CallChoice onChoose={chooseCall} />}
      {/* A live session is its own mode, so the room takes a dark band of
          chrome rather than the near white the practice pages use. It is the
          deepest value on the page, which is what makes it the mode signal. */}
      <header className="room-bar relative flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="room-dot" data-state={live ? 'live' : 'wait'} aria-hidden />
          <span
            className="room-eyebrow"
            style={{ color: live ? 'var(--color-brand)' : 'var(--room-bar-dim)' }}
          >
            {live ? 'Live' : 'Syncing'}
          </span>
          <span className="h-3.5 w-px bg-white/15" aria-hidden />
          <h1 className="truncate text-[13px] font-semibold">
            {session.title || seat.displayName}
          </h1>
          <span
            className="room-clock"
            title="Time in room"
            aria-label={`Session length ${clock(elapsed)}`}
          >
            <ClockIcon />
            <span className="tabular-nums">{clock(elapsed)}</span>
          </span>
          {proctor.phase !== 'off' && (
            <span
              className="proctor-pill"
              data-flagged={proctor.flags > 0}
              title="Tab switches and pastes get flagged"
            >
              <ShieldIcon />
              Proctored
              {proctor.flags > 0 && (
                <span className="tabular-nums">
                  · {proctor.flags} flag{proctor.flags === 1 ? '' : 's'}
                </span>
              )}
            </span>
          )}
        </div>

        {/* Read aloud on a call, so it is set large and letter spaced and
            copies in one tap with something to confirm the tap landed. */}
        <button
          type="button"
          onClick={copy}
          data-copied={copied}
          title="Copy code"
          aria-label={`Copy room code ${code.split('').join(' ')}`}
          className="room-code shrink-0"
        >
          {copied ? 'COPIED' : code}
          <span className="ml-1 opacity-60">{copied ? <CheckIcon /> : <CopyIcon />}</span>
        </button>

        <button
          type="button"
          onClick={invite}
          title="Copy invite"
          className="room-btn shrink-0"
        >
          {invited ? <CheckIcon /> : <InviteIcon />}
          {invited ? 'Copied' : 'Invite'}
        </button>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2">
            {session.peers.map((peer) => {
              const watched = watch[peer.userId]
              const breakdown = watched ? summariseKinds(watched.kinds) : ''
              return (
              <span
                key={peer.userId}
                title={`${peer.displayName}${peer.role === 'owner' ? ' · host' : ''}${peer.isSelf ? ' · you' : ''}${
                  watched?.setup ? ' · setting up' : ''
                }${watched?.away ? ' · away' : ''}${
                  watched
                    ? ` · proctoring: ${watched.flags} flag${watched.flags === 1 ? '' : 's'}${breakdown ? ` (${breakdown})` : ''}`
                    : ''
                }`}
                // Their own avatar. The seat colour is only the ring around
                // it, the same mark the caret and the video tile carry, so
                // four people can still be told apart at a glance.
                className="animate-pop-in relative grid h-6 w-6 shrink-0 place-items-center rounded-full"
                style={{
                  boxShadow: peer.isSelf
                    ? `0 0 0 2px ${peer.colour}, 0 0 0 3.5px var(--room-bar), 0 0 0 4.5px rgb(255 255 255 / 0.45)`
                    : `0 0 0 2px ${peer.colour}`,
                }}
              >
                <ProfileAvatar profile={peer.profile} size={24} />
                {peer.role === 'owner' && (
                  <span
                    className="absolute -right-1 -bottom-1 grid h-3 w-3 place-items-center rounded-full bg-white text-(--room-bar)"
                    style={{ boxShadow: '0 0 0 1.5px var(--room-bar)' }}
                    aria-hidden
                  >
                    <CrownIcon />
                  </span>
                )}
                {watched && watched.flags > 0 && (
                  <span
                    className={`absolute -top-1.5 -right-1.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-(--room-danger-fill) px-0.5 text-[8px] leading-none font-bold text-white tabular-nums ${
                      watched.away ? 'room-away' : ''
                    }`}
                    style={{ boxShadow: '0 0 0 1.5px var(--room-bar)' }}
                    aria-hidden
                  >
                    {watched.flags}
                  </span>
                )}
              </span>
              )
            })}
            {Array.from({ length: Math.max(0, SEATS - session.peers.length) }, (_, index) => (
              <span
                key={`open-${index}`}
                title="Open seat"
                className="h-6 w-6 rounded-full bg-white/[0.06]"
                aria-hidden
              />
            ))}
          </div>
          <span className="room-dim text-[11px] tabular-nums">
            {session.peers.length}/{SEATS}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          {isOwner && (
            <Picker<RoomMode>
              id="room-mode"
              label="Interview type"
              tone="band"
              align="end"
              value={mode}
              onChange={(next) => {
                setMode(next)
                recordEvent(roomId, userId, 'mode_changed', { mode: next })
              }}
              groups={[{ options: MODE_OPTIONS }]}
            />
          )}
          {isOwner && !design && (
            <ProblemPicker
              id="room-problem"
              value={session.problemSlug ?? ''}
              onChange={(next) => {
                const slug = next || null
                void setRoomProblem(roomId, slug)
                recordEvent(roomId, userId, 'problem_changed', { slug })
              }}
              disabled={usesAuthored}
              title={usesAuthored ? 'Custom problem on. Switch under Author.' : 'Problem'}
              tone="band"
              align="end"
            />
          )}
          {isOwner && !design && (
            <button
              type="button"
              onClick={() => {
                setAuthoringOpen((prior) => !prior)
                setStatementOpen(true)
              }}
              aria-pressed={authoringOpen}
              data-on={authoringOpen}
              title="Write your own problem"
              className="room-btn room-btn-toggle"
            >
              <PenIcon />
              {authoringOpen ? 'Authoring' : 'Author'}
            </button>
          )}
          {!design && (
            <>
              <button
                type="button"
                onClick={() => void run()}
                disabled={running || grading || !live}
                title="Run without grading"
                className="room-btn"
              >
                {running ? <SpinIcon /> : <PlayIcon />}
                {running ? 'Running' : 'Run'}
              </button>
              <button
                type="button"
                onClick={() => void submit()}
                disabled={grading || running || !live || !canSubmit}
                title={submitHint}
                className="room-btn room-btn-primary"
              >
                {grading ? <SpinIcon /> : <GradeIcon />}
                {grading
                  ? gradeStep
                    ? `Judging ${gradeStep.done}/${gradeStep.total}`
                    : 'Grading'
                  : 'Submit'}
              </button>
            </>
          )}
          {isOwner ? (
            <button
              type="button"
              onClick={() => void close()}
              title="End for everyone"
              className="room-btn room-btn-danger"
            >
              <PowerIcon />
              Close room
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void leave()}
              title="Leave the room"
              className="room-btn"
            >
              <ExitIcon />
              Leave
            </button>
          )}
        </div>

        {/* A run has no length we can know, so its bar sweeps. Grading does:
            some problems carry sixty cases and a sweeping bar through forty
            seconds of that reads as a hang. */}
        {gradeStep && gradeStep.total > 0 ? (
          <div className="absolute inset-x-0 bottom-0 h-[2px] bg-white/10">
            <div
              className="h-full bg-brand transition-[width] duration-200 ease-out"
              style={{ width: `${Math.round((gradeStep.done / gradeStep.total) * 100)}%` }}
            />
          </div>
        ) : (
          (running || grading) && (
            <div className="judging-bar absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-white/10" />
          )
        )}
      </header>

      {/* The same 6px of ground frames every tile and fills every gap, so the
          panels read as separate pieces on one desk. The gaps are also the
          drag handles. */}
      {wide ? (
        <div className="min-h-0 min-w-0 flex-1 p-1.5">
          <SplitPane
            direction="horizontal"
            initial={72}
            min={45}
            max={82}
            storageKey="room.columns"
            label="Resize the editor and the sidebar"
            gutter
            first={leftColumn}
            second={sidebar}
          />
        </div>
      ) : (
        // Stacked. Each region gets a definite height so the drags inside it
        // still have something to divide, and the page scrolls between them.
        <div className="min-h-0 min-w-0 flex-1 overflow-y-auto p-1.5">
          {/* Generous, because in this layout the page scrolls: the column has
              four things stacked in it and starving the nested panes to keep
              everything above the fold is the trade that made them unusable. */}
          <div className="h-[92vh] min-h-[660px] min-w-0">{leftColumn}</div>
          <div className="mt-1.5 h-[680px] min-w-0">{sidebar}</div>
        </div>
      )}
    </div>
  )
}

/**
 * The statement, in its own scroll region.
 *
 * The seam at the bottom used to slice a line of type in half, which reads as
 * a rendering fault rather than as "there is more below". A short fade over
 * the last few pixels, dropped once you reach the end, turns the cut into an
 * affordance.
 */
function Statement({ problem }: { problem: Problem }) {
  const ref = useRef<HTMLDivElement>(null)
  const [atEnd, setAtEnd] = useState(true)

  /**
   * Every level, not just the description.
   *
   * On the practice page a level's requirements stay hidden until the one
   * before it is cleared. A room has no unlock: `SUBMIT_LEVEL` grades all four
   * at once, so hiding three of them would ask a candidate for methods nobody
   * ever told them about.
   */
  const levels = useMemo(
    () =>
      problem.levels
        .map(
          (level) =>
            `<h3>Level ${level.level}. ${level.title}</h3>${highlightCodeBlocks(level.statement)}`,
        )
        .join(''),
    [problem],
  )

  // The same pass the practice page runs. A signature block that is coloured
  // in one surface and grey in the other reads as two different products, and
  // the room is the surface somebody is being judged in.
  const description = useMemo(() => highlightCodeBlocks(problem.description), [problem])

  const read = useCallback(() => {
    const node = ref.current
    if (!node) return
    setAtEnd(node.scrollTop + node.clientHeight >= node.scrollHeight - 4)
  }, [])

  // Dragging the divider changes how much is hidden, so the fade has to react
  // to the pane resizing and not only to scrolling.
  useEffect(() => {
    const node = ref.current
    if (!node) return
    read()
    const observer = new ResizeObserver(read)
    observer.observe(node)
    return () => observer.disconnect()
  }, [read, problem.slug])

  return (
    <div className="relative h-full min-h-0 bg-(--room-reading)">
      <div
        ref={ref}
        onScroll={read}
        // Highlighted blocks carry their own copy button, and it reaches the
        // page through dangerouslySetInnerHTML, so there is no React node to
        // hang a handler on. One delegated click picks every press up.
        onClick={(event) => handleCodeCopy(event.target)}
        className="h-full overflow-y-auto px-4 pt-3 pb-6"
      >
        <div className="prose-problem" dangerouslySetInnerHTML={{ __html: description }} />
        {levels && <div className="prose-problem" dangerouslySetInnerHTML={{ __html: levels }} />}
      </div>
      {!atEnd && <div className="room-fade-b pointer-events-none absolute inset-x-0 bottom-0 h-8" />}
    </div>
  )
}

/** The shape of the editor before its chunk lands, rather than a blank hole. */
const SKELETON_WIDTHS = ['48%', '72%', '36%', '64%', '44%', '78%', '28%', '56%', '68%', '40%']

function CodeSkeleton({ label }: { label?: string }) {
  return (
    <div className="relative h-full w-full min-w-0 overflow-hidden bg-surface px-4 pt-3">
      <div aria-hidden>
        {SKELETON_WIDTHS.map((width, index) => (
          <div key={index} className="flex items-center gap-4" style={{ height: 21 }}>
            <span className="room-skel h-2 w-3 shrink-0 opacity-60" />
            <span
              className="room-skel h-2.5"
              style={{ width, animationDelay: `${index * 70}ms` }}
            />
          </div>
        ))}
      </div>
      {label && (
        <p className="absolute inset-x-0 bottom-6 text-center text-[11px] font-medium text-muted">
          {label}
        </p>
      )}
    </div>
  )
}

function LobbyLink() {
  return (
    <Link
      to="/interview"
      className="press room-focus mt-5 inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-on-brand hover:bg-brand-dark"
    >
      Back to lobby
    </Link>
  )
}

function Shell({
  title,
  tone = 'wait',
  children,
}: {
  title: string
  tone?: 'wait' | 'bad'
  children: React.ReactNode
}) {
  return (
    <div className="grid h-full place-items-center px-4 py-10">
      <div className="card w-full max-w-[460px] p-5">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: tone === 'bad' ? 'var(--color-hard)' : 'var(--color-brand)' }}
            aria-hidden
          />
          <span className="room-eyebrow text-muted">Interview room</span>
        </div>
        <h1 className="mt-2 text-lg font-semibold text-ink">{title}</h1>
        <div className="mt-2 text-[13px] leading-6 text-muted">{children}</div>
      </div>
    </div>
  )
}

/**
 * A seat's colour as a small dot beside its name.
 *
 * Names in the room are in ink. The colour is identity data, so it rides
 * next to the name at the size of a caret's tab, never as the text itself.
 * An author who has left has no seat, and gets no dot.
 */
function SeatMark({ colour }: { colour?: string }) {
  if (!colour) return null
  return (
    <span
      className="h-1.5 w-1.5 shrink-0 rounded-full"
      style={{ backgroundColor: colour }}
      aria-hidden
    />
  )
}

/* Icons on a 16px box, stroked in currentColor. */

/**
 * One labelled slab of program output.
 *
 * An empty body still renders its box. A run that emitted nothing is a result,
 * and a missing box reads as the panel having failed to draw.
 */
function OutBlock({ label, body, tone }: { label: string; body: string; tone?: 'bad' }) {
  return (
    <div>
      <div className="mb-1 text-[11px] font-medium text-muted">{label}</div>
      <pre
        className={`overflow-x-auto rounded-lg px-3 py-2 font-mono text-[12px] leading-5 whitespace-pre-wrap ${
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

function ListIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M6 4.4h7.4M6 8h7.4M6 11.6h7.4" />
      <path d="M2.6 4.4h.01M2.6 8h.01M2.6 11.6h.01" />
    </svg>
  )
}

/** A ticked list: the console tab that says whether the answer is right. */
function GradeIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2.4 4.4l1.5 1.5 2.4-2.6M2.4 11.4l1.5 1.5 2.4-2.6" />
      <path d="M8.6 5h5M8.6 12h5" />
    </svg>
  )
}

function PenIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M10.6 2.6l2.8 2.8L6 12.8H3.2v-2.8z" />
      <path d="M9.2 4l2.8 2.8" />
    </svg>
  )
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 3.5A1.5 1.5 0 0 0 9 2H4a1.5 1.5 0 0 0-1.5 1.5v5A1.5 1.5 0 0 0 4 10" />
    </svg>
  )
}

/** A pass, drawn once and left alone. CheckIcon animates for a copy. */
function TickIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 8.5 6.4 11.4 12.5 4.8" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path className="draw-check" d="M3 8.5 6.2 12 13 4.5" />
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

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="currentColor" aria-hidden>
      <path d="M4.5 3.2a.6.6 0 0 1 .92-.5l6.4 4.3a.6.6 0 0 1 0 1l-6.4 4.3a.6.6 0 0 1-.92-.5z" />
    </svg>
  )
}

function SpinIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 animate-spin" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
      <path d="M8 1.8a6.2 6.2 0 1 0 6.2 6.2" opacity="0.85" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  )
}

function SendIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2.5 8h10M8.5 3.5 13 8l-4.5 4.5" />
    </svg>
  )
}

/** The same bubble at label size, for the section header. */
function BubbleIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M2 3.5h12v8H6.5L2.5 14V3.5z" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 1.5 13 3.4v4.1c0 3.1-2.1 5.6-5 7-2.9-1.4-5-3.9-5-7V3.4z" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4.6V8l2.4 1.6" />
    </svg>
  )
}

function InviteIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="6" cy="5" r="2.4" />
      <path d="M1.8 13.2c0-2.3 1.9-3.8 4.2-3.8 1 0 1.9.3 2.6.8" />
      <path d="M11.5 8.5v4.4M9.3 10.7h4.4" />
    </svg>
  )
}

function DocIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 2h6L12.5 5v9h-9z" />
      <path d="M9.2 2.2V5h3M5.6 8h4.8M5.6 10.6h3.2" />
    </svg>
  )
}

/** A source file: the page with a pair of brackets on it, in Python's blue. */
function PyFileIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0 text-[#4b8bbe]" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 2h6L12.5 5v9h-9z" />
      <path d="M9.2 2.2V5h3M6.6 8.2 5.4 9.6l1.2 1.4M9.4 8.2l1.2 1.4-1.2 1.4" />
    </svg>
  )
}

function TerminalIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="1.8" y="3" width="12.4" height="10" rx="1.5" />
      <path d="M4.4 6.6 6.2 8.4 4.4 10.2M8 10.4h3.4" />
    </svg>
  )
}

/** Filled, because at 12px a stroked crown turns to mush. */
function CrownIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-2 w-2" fill="currentColor" aria-hidden>
      <path d="M2 5.4l2.4 2 2.1-3.4a.6.6 0 0 1 1 0l2.1 3.4 2.4-2a.6.6 0 0 1 1 .6l-1.2 5.1a.6.6 0 0 1-.6.5H3.8a.6.6 0 0 1-.6-.5L2 6a.6.6 0 0 1 1-.6z" />
    </svg>
  )
}

function ExitIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M9.5 2.5H4a1.5 1.5 0 0 0-1.5 1.5v8A1.5 1.5 0 0 0 4 13.5h5.5" />
      <path d="M11 5.5 13.5 8 11 10.5M7 8h6.5" />
    </svg>
  )
}

function PowerIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M11.3 4.4a4.7 4.7 0 1 1-6.6 0" />
      <path d="M8 2v5" />
    </svg>
  )
}
