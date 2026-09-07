import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getProblem, problems } from '../problems'
import type { Difficulty } from '../problems/types'
import { getRuntime } from '../lib/runtime'
import { useAuth } from '../lib/auth'
import { useRoomSession } from '../lib/room/useRoomSession'
import type { Peer } from '../lib/room/useRoomSession'
import { closeRoom, leaveRoom, sendMessage, setRoomProblem } from '../lib/room/api'
import { forgetSeat, recallSeat } from '../lib/room/handle'
import { RoomVideo } from '../components/room/RoomVideo'

const CollabEditor = lazy(() => import('../components/room/CollabEditor'))

interface RunOutcome {
  by: string
  ok: boolean
  stdout: string
  stderr: string
  timeMs: number
}

/** A join or a leave, shown for a few seconds and then dropped. */
interface Notice {
  id: number
  colour: string
  text: string
}

const RUN_EVENT = 'run-result'

const SEATS = 4

/**
 * Seat colours are chosen for the caret, where they sit on white behind the
 * code, so at 11px on white a couple of them fall under the contrast floor.
 * Mixing each one toward the ink keeps the peer recognisable as the same
 * person while making their name readable.
 */
function shade(colour: string): string {
  return `color-mix(in srgb, ${colour} 70%, #1f2328)`
}

const DIFFICULTY: Record<Difficulty, string> = {
  Easy: 'border-easy/40 bg-easy/10 text-[#0f766e]',
  Medium: 'border-medium/45 bg-medium/12 text-[#8a5a00]',
  Hard: 'border-hard/40 bg-hard/10 text-[#c4302c]',
}

export function InterviewRoomPage() {
  const { roomId = '' } = useParams()
  const navigate = useNavigate()
  const seat = useMemo(() => recallSeat(roomId), [roomId])
  // The seat belongs to whichever auth user this tab holds, anonymous or not.
  // Presence keys on it, so two tabs from one person share one seat.
  const { session: auth } = useAuth()
  const userId = auth?.user.id ?? ''

  const session = useRoomSession({
    roomId,
    userId,
    displayName: seat?.displayName ?? 'Guest',
    role: seat?.role ?? 'guest',
  })

  const [draft, setDraft] = useState('')
  const [running, setRunning] = useState(false)
  const [outcome, setOutcome] = useState<RunOutcome | null>(null)
  const [progress, setProgress] = useState('')
  const [copied, setCopied] = useState(false)
  const [statementOpen, setStatementOpen] = useState(true)
  const [notices, setNotices] = useState<Notice[]>([])
  const chatEnd = useRef<HTMLDivElement>(null)

  const problem = session.problemSlug ? getProblem(session.problemSlug) : undefined
  const isOwner = seat?.role === 'owner'
  const live = session.status === 'live'

  // A run happens on one machine and everyone needs to see the result, so it
  // goes out over the same broadcast channel the document uses.
  useEffect(() => {
    const channel = session.channel
    if (!channel) return
    channel.on('broadcast', { event: RUN_EVENT }, ({ payload }) => {
      setOutcome(payload as RunOutcome)
    })
  }, [session.channel])

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ block: 'end' })
  }, [session.messages.length])

  // A blank sheet is a state the room can sit in for a while, so it gets a
  // line of its own rather than looking like the editor failed to load. Read
  // only: the document is still driven entirely by the binding.
  const [emptySheet, setEmptySheet] = useState(true)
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
  const everSeen = useRef(new Map<string, Peer>())
  const noticeSeq = useRef(0)
  useEffect(() => {
    const now = new Map(session.peers.map((peer) => [peer.userId, peer]))
    const before = known.current
    known.current = now
    // Held past a leave so a message from someone who has since gone still
    // carries their name and their colour instead of turning anonymous.
    for (const peer of session.peers) everSeen.current.set(peer.userId, peer)
    // The first sync is the room as we found it, not four people arriving.
    if (!before) return

    const fresh: Notice[] = []
    for (const [id, peer] of now) {
      if (!before.has(id) && !peer.isSelf) {
        fresh.push({ id: (noticeSeq.current += 1), colour: peer.colour, text: `${peer.displayName} joined` })
      }
    }
    for (const [id, peer] of before) {
      if (!now.has(id)) {
        fresh.push({ id: (noticeSeq.current += 1), colour: peer.colour, text: `${peer.displayName} left` })
      }
    }
    if (!fresh.length) return

    setNotices((prior) => [...prior, ...fresh].slice(-3))
    const timer = window.setTimeout(() => {
      const stale = new Set(fresh.map((notice) => notice.id))
      setNotices((prior) => prior.filter((notice) => !stale.has(notice.id)))
    }, 3800)
    return () => window.clearTimeout(timer)
  }, [session.peers])

  if (seat && !userId) {
    return (
      <Shell title="Restoring your session" tone="wait">
        <p>If this does not clear, join again from the lobby with the room code.</p>
      </Shell>
    )
  }

  if (!seat) {
    return (
      <Shell title="This tab has no seat in that room">
        <p>
          Seats are held per tab. Join again with the room code and you will be put back in the
          same seat rather than taking a new one.
        </p>
        <LobbyLink />
      </Shell>
    )
  }

  if (session.status === 'error') {
    return (
      <Shell title="Could not join the room" tone="bad">
        <p>{session.detail}</p>
        <LobbyLink />
      </Shell>
    )
  }

  if (session.status === 'closed') {
    return (
      <Shell title="The interviewer closed this room" tone="bad">
        <p>The document is no longer shared. Nothing was deleted.</p>
        <LobbyLink />
      </Shell>
    )
  }

  const run = async () => {
    if (!session.text || running) return
    const runtime = getRuntime('python')
    setRunning(true)
    setProgress('Starting Python')
    try {
      await runtime.ensureReady((message) => setProgress(message))
      const source = session.text.toString()
      const result = await runtime.run({
        userCode: source,
        // A room runs the file as written. There is no judge here: this is a
        // scratch pad, and the problem's own runner needs a TEST_INPUT the
        // room has no way to choose.
        runnerCode: '',
        input: '',
        timeoutMs: 10000,
      })
      const payload: RunOutcome = {
        by: seat.displayName,
        ok: result.ok,
        stdout: result.debug || result.stdout || '',
        stderr: result.stderr ?? '',
        timeMs: result.timeMs,
      }
      setOutcome(payload)
      void session.channel?.send({ type: 'broadcast', event: RUN_EVENT, payload })
    } catch (error) {
      setOutcome({
        by: seat.displayName,
        ok: false,
        stdout: '',
        stderr: (error as Error).message,
        timeMs: 0,
      })
    } finally {
      setRunning(false)
      setProgress('')
    }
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

  const runner = outcome
    ? session.peers.find((peer) => peer.displayName === outcome.by)
    : undefined

  return (
    <div className="flex h-full min-w-0 flex-col overflow-hidden bg-surface-alt">
      {/* A live session is its own mode, so the room takes a dark band of
          chrome rather than the near white the practice pages use. */}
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
        </div>

        {/* Read aloud on a call, so it is set large and letter spaced and
            copies in one tap with something to confirm the tap landed. */}
        <button
          type="button"
          onClick={copy}
          data-copied={copied}
          title="Copy the room code"
          aria-label={`Room code ${code.split('').join(' ')}. Copy it.`}
          className="room-code shrink-0"
        >
          {copied ? 'COPIED' : code}
          <span className="ml-1 opacity-60">{copied ? <CheckIcon /> : <CopyIcon />}</span>
        </button>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            {session.peers.map((peer) => (
              <span
                key={peer.userId}
                title={`${peer.displayName}${peer.role === 'owner' ? ' · host' : ''}${peer.isSelf ? ' · you' : ''}`}
                className="animate-pop-in relative grid h-6 w-6 place-items-center rounded-full text-[11px] font-semibold text-white"
                style={{
                  backgroundColor: peer.colour,
                  boxShadow: peer.isSelf ? '0 0 0 2px rgb(255 255 255 / 0.55)' : 'none',
                }}
              >
                {(peer.displayName || '?').slice(0, 1).toUpperCase()}
                {peer.role === 'owner' && (
                  <span
                    className="absolute -right-0.5 -bottom-0.5 h-2 w-2 rounded-full bg-white"
                    style={{ boxShadow: '0 0 0 1.5px var(--room-bar)' }}
                    aria-hidden
                  />
                )}
              </span>
            ))}
            {Array.from({ length: Math.max(0, SEATS - session.peers.length) }, (_, index) => (
              <span
                key={`open-${index}`}
                title="Open seat"
                className="h-6 w-6 rounded-full border border-dashed border-white/20"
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
            <select
              value={session.problemSlug ?? ''}
              onChange={(event) => void setRoomProblem(roomId, event.target.value || null)}
              aria-label="Problem loaded in this room"
              className="room-select"
            >
              <option value="">Blank editor</option>
              {problems.map((entry) => (
                <option key={entry.slug} value={entry.slug}>
                  {entry.title}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => void run()}
            disabled={running || !live}
            className="room-btn room-btn-run"
          >
            {running ? <SpinIcon /> : <PlayIcon />}
            {running ? 'Running' : 'Run'}
          </button>
          {isOwner ? (
            <button type="button" onClick={() => void close()} className="room-btn room-btn-danger">
              Close room
            </button>
          ) : (
            <button type="button" onClick={() => void leave()} className="room-btn">
              Leave
            </button>
          )}
        </div>

        {/* We know a run is going but not how long it has left, so the bar is
            indeterminate and sits on the seam under the band. */}
        {running && (
          <div className="judging-bar absolute inset-x-0 bottom-0 h-[2px] overflow-hidden bg-white/10" />
        )}
      </header>

      <div
        className={`grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:overflow-hidden ${
          !problem
            ? 'lg:grid-cols-[minmax(0,1fr)_336px]'
            : statementOpen
              ? 'lg:grid-cols-[minmax(300px,26%)_minmax(0,1fr)_336px]'
              : 'lg:grid-cols-[46px_minmax(0,1fr)_336px]'
        }`}
      >
        {/* The statement is a column of its own, so reading it and reading the
            code sit side by side rather than one above the other. Collapsed it
            keeps a rail, and the width it gives up goes to the editor. */}
        {problem && (
          <section
            className={`flex min-h-0 min-w-0 flex-col border-b border-line bg-surface lg:border-b-0 lg:border-r ${
              statementOpen ? 'max-h-[40vh] lg:max-h-none' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => setStatementOpen((prior) => !prior)}
              aria-expanded={statementOpen}
              className={`room-head room-focus shrink-0 ${
                statementOpen
                  ? ''
                  : 'lg:h-full lg:items-start lg:justify-start lg:px-2 lg:py-3 lg:[writing-mode:vertical-rl]'
              }`}
            >
              <span className="room-chevron text-muted" data-open={statementOpen} aria-hidden>
                <ChevronIcon />
              </span>
              <span className="room-eyebrow shrink-0 text-muted">Problem</span>
              <span className="truncate text-[13px] font-semibold text-ink">{problem.title}</span>
              <span
                className={`shrink-0 rounded border px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase ${DIFFICULTY[problem.difficulty]}`}
              >
                {problem.difficulty}
              </span>
              {statementOpen && (
                <span className="ml-auto hidden shrink-0 text-[11px] text-muted sm:inline">
                  Collapse
                </span>
              )}
            </button>

            {statementOpen && (
              <div className="min-h-0 flex-1 overflow-y-auto border-t border-line px-4 pt-3 pb-6">
                <p className="mb-1 text-[13px] leading-5 text-muted">{problem.summary}</p>
                <div
                  className="prose-problem"
                  dangerouslySetInnerHTML={{ __html: problem.description }}
                />
              </div>
            )}
          </section>
        )}

        <div className="relative flex min-h-[62vh] min-w-0 flex-col bg-surface lg:min-h-0">
          {!problem && (
            <section className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2.5">
              <span className="room-eyebrow shrink-0 text-muted">Problem</span>
              <span className="text-[13px] font-semibold text-ink">Blank editor</span>
              <span className="truncate text-[11px] text-muted">
                {isOwner
                  ? 'Load one from the selector above, or keep the sheet blank and design from a prompt.'
                  : 'The host has not loaded a problem. The editor is a blank sheet.'}
              </span>
            </section>
          )}

          {/* The legend is what makes a coloured caret in the code readable as
              a person, without asking anyone to hover it. */}
          <div className="flex shrink-0 items-center gap-3 border-b border-line bg-surface-alt/70 px-3 py-1">
            <span className="font-mono text-[11px] text-muted">solution.py</span>
            <span className="room-eyebrow text-muted/80">shared document</span>
            <div className="ml-auto flex min-w-0 items-center gap-2.5 overflow-hidden">
              {session.peers.map((peer) => (
                <span
                  key={peer.userId}
                  className="flex shrink-0 items-center gap-1 text-[10px] font-semibold"
                  style={{ color: shade(peer.colour) }}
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
          </div>

          <div className="relative grid min-h-0 min-w-0 flex-1 place-items-stretch overflow-hidden">
            {session.text && session.awareness ? (
              <Suspense fallback={<CodeSkeleton />}>
                <CollabEditor text={session.text} awareness={session.awareness} language="python" />
              </Suspense>
            ) : (
              <CodeSkeleton label="Joining the room" />
            )}

            {emptySheet && session.text && (
              <div className="pointer-events-none absolute inset-x-0 top-[38%] flex flex-col items-center gap-1 px-6 text-center">
                <p className="text-[13px] font-medium text-muted">
                  {problem ? 'The sheet is empty' : 'Blank sheet'}
                </p>
                <p className="max-w-[42ch] text-[12px] leading-5 text-muted/80">
                  Type here and every seat sees the keystroke. Run executes the file as written,
                  and the output goes to everyone.
                </p>
              </div>
            )}

            {/* Seats filling and emptying used to change nothing but a count.
                The notice sits over the editor, clear of the output panel. */}
            {notices.length > 0 && (
              <div className="pointer-events-none absolute right-4 bottom-3 z-10 flex flex-col items-end gap-1.5">
                {notices.map((notice) => (
                  <div
                    key={notice.id}
                    className="room-notice flex items-center gap-2 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-medium text-ink-soft shadow-[0_2px_10px_rgb(31_35_40/0.12)]"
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

          {(running || outcome) && (
            <section className="animate-fade-up shrink-0 border-t border-line bg-surface">
              <div className="flex items-center gap-2 px-3 py-1.5">
                <span className="room-eyebrow shrink-0 text-muted">Output</span>
                {running ? (
                  <>
                    <span className="room-dot" data-state="wait" aria-hidden />
                    <span className="text-[11px] text-muted">{progress || 'Running'}</span>
                  </>
                ) : (
                  outcome && (
                    <>
                      <span
                        className={`shrink-0 rounded border px-1.5 py-px text-[10px] font-semibold tracking-wide uppercase ${
                          outcome.ok
                            ? 'border-easy/40 bg-easy/10 text-[#0f766e]'
                            : 'border-hard/40 bg-hard/10 text-[#c4302c]'
                        }`}
                      >
                        {outcome.ok ? 'Ran' : 'Failed'}
                      </span>
                      <span className="truncate text-[11px] text-muted">
                        by{' '}
                        <span
                          className="font-semibold"
                          style={{ color: runner ? shade(runner.colour) : undefined }}
                        >
                          {outcome.by}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted">
                        {outcome.timeMs} ms
                      </span>
                      <button
                        type="button"
                        onClick={() => setOutcome(null)}
                        aria-label="Dismiss the output"
                        className="press room-focus ml-auto grid h-5 w-5 shrink-0 place-items-center rounded text-muted hover:bg-surface-alt hover:text-ink"
                      >
                        <CloseIcon />
                      </button>
                    </>
                  )
                )}
              </div>

              {running ? (
                <div className="judging-bar mx-3 mb-2.5 h-[3px] overflow-hidden rounded-full bg-line" />
              ) : (
                outcome && (
                  <div className="max-h-[26vh] overflow-y-auto px-3 pb-2.5">
                    {outcome.stdout && (
                      <pre className="animate-fade-up font-mono text-[12px] leading-5 whitespace-pre-wrap text-ink">
                        {outcome.stdout}
                      </pre>
                    )}
                    {outcome.stderr && (
                      <pre className="animate-fade-up mt-1 border-l-2 border-hard/50 pl-2 font-mono text-[12px] leading-5 whitespace-pre-wrap text-hard">
                        {outcome.stderr}
                      </pre>
                    )}
                    {!outcome.stdout && !outcome.stderr && (
                      <p className="font-mono text-[12px] text-muted">
                        The file ran and printed nothing.
                      </p>
                    )}
                  </div>
                )
              )}
            </section>
          )}

        </div>

        <aside className="flex min-h-0 min-w-0 flex-col border-t border-line bg-surface lg:border-t-0 lg:border-l">
          <RoomVideo channel={session.channel} selfId={userId} peers={session.peers} />

          <div className="flex shrink-0 items-center gap-2 border-b border-line px-3 py-2">
            <h2 className="room-eyebrow text-muted">Room chat</h2>
            {session.messages.length > 0 && (
              <span className="text-[11px] tabular-nums text-muted">
                {session.messages.length}
              </span>
            )}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2 lg:min-h-[160px]">
            {session.messages.length === 0 ? (
              <div className="grid place-items-center px-4 py-8 text-center">
                <span className="text-muted/70">
                  <ChatIcon />
                </span>
                <p className="mt-2 text-[12px] font-medium text-ink-soft">No messages yet</p>
                <p className="mt-0.5 text-[11px] leading-4 text-muted">
                  {session.peers.length < 2
                    ? 'You are the only one here. Share the room code to fill a seat.'
                    : 'Chat stays with the room and is not part of the document.'}
                </p>
              </div>
            ) : (
              session.messages.map((message, index) => {
                const here = session.peers.find((peer) => peer.userId === message.userId)
                const who = here ?? everSeen.current.get(message.userId)
                const prior = session.messages[index - 1]
                // Consecutive lines from one person read as one turn, so the
                // name is only repeated when the speaker changes.
                const grouped =
                  prior?.userId === message.userId && message.sentAt - prior.sentAt < 240000
                const colour = who?.colour ?? '#7c848c'
                return (
                  <div
                    key={message.id}
                    className={`animate-slide-in border-l-2 pl-2 ${grouped ? 'mt-0.5' : 'mt-2 first:mt-0'}`}
                    style={{ borderColor: `color-mix(in srgb, ${colour} 45%, #ffffff)` }}
                  >
                    {!grouped && (
                      <div className="flex items-baseline gap-1.5">
                        <span
                          className={`text-[11px] font-semibold ${here ? '' : 'opacity-65'}`}
                          style={{ color: shade(colour) }}
                          title={here ? undefined : 'No longer in the room'}
                        >
                          {who?.isSelf ? 'You' : (who?.displayName ?? 'Someone')}
                        </span>
                        <span className="font-mono text-[10px] tabular-nums text-muted">
                          {new Date(message.sentAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {!here && (
                          <span className="text-[10px] text-muted/80" aria-hidden>
                            left
                          </span>
                        )}
                      </div>
                    )}
                    <p className="text-[13px] leading-5 break-words text-ink-soft">
                      {message.body}
                    </p>
                  </div>
                )
              })
            )}
            <div ref={chatEnd} />
          </div>

          <form onSubmit={say} className="flex shrink-0 items-center gap-1.5 border-t border-line p-2">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Message the room"
              aria-label="Message the room"
              className="room-focus min-w-0 flex-1 rounded-lg border border-line bg-surface-alt px-3 py-2 text-[13px] text-ink outline-none transition-colors focus:border-brand focus:bg-surface"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              aria-label="Send"
              className={`press room-focus grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-colors ${
                draft.trim()
                  ? 'border-brand bg-brand text-white hover:bg-brand-dark'
                  : 'border-line bg-surface-alt text-muted'
              }`}
            >
              <SendIcon />
            </button>
          </form>
        </aside>
      </div>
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
      className="press room-focus mt-5 inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white hover:bg-brand-dark"
    >
      Back to the lobby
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

/* Icons on a 16px box, stroked in currentColor. */

function CopyIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 3.5A1.5 1.5 0 0 0 9 2H4a1.5 1.5 0 0 0-1.5 1.5v5A1.5 1.5 0 0 0 4 10" />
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

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 5.5h16v10H9l-5 4z" />
      <path d="M8 9h8M8 12h5" />
    </svg>
  )
}
