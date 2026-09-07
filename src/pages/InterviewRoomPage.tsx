import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getProblem, problems } from '../problems'
import { getRuntime } from '../lib/runtime'
import { useAuth } from '../lib/auth'
import { useRoomSession } from '../lib/room/useRoomSession'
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

const RUN_EVENT = 'run-result'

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
  const chatEnd = useRef<HTMLDivElement>(null)

  const problem = session.problemSlug ? getProblem(session.problemSlug) : undefined
  const isOwner = seat?.role === 'owner'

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

  if (seat && !userId) {
    return (
      <Shell>
        <h1 className="text-lg font-semibold text-ink">Restoring your session</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">
          If this does not clear, join again from the lobby with the room code.
        </p>
      </Shell>
    )
  }

  if (!seat) {
    return (
      <Shell>
        <h1 className="text-lg font-semibold text-ink">This tab has no seat in that room</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">
          Seats are held per tab. Join again with the room code and you will be put back in the
          same seat rather than taking a new one.
        </p>
        <Link to="/interview" className="press mt-4 inline-block rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white">
          Back to the lobby
        </Link>
      </Shell>
    )
  }

  if (session.status === 'error') {
    return (
      <Shell>
        <h1 className="text-lg font-semibold text-ink">Could not join the room</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">{session.detail}</p>
        <Link to="/interview" className="press mt-4 inline-block rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white">
          Back to the lobby
        </Link>
      </Shell>
    )
  }

  if (session.status === 'closed') {
    return (
      <Shell>
        <h1 className="text-lg font-semibold text-ink">The interviewer closed this room</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">
          The document is no longer shared. Nothing was deleted.
        </p>
        <Link to="/interview" className="press mt-4 inline-block rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white">
          Back to the lobby
        </Link>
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

  return (
    <div className="flex h-full min-w-0 flex-col">
      <header className="flex shrink-0 flex-wrap items-center gap-3 border-b border-line px-4 py-2">
        <span className="text-sm font-semibold text-ink">{session.title || seat.displayName}</span>
        <button
          type="button"
          onClick={() => void navigator.clipboard.writeText(session.code || seat.code)}
          title="Copy the room code"
          className="press rounded-lg border border-line bg-surface-alt px-2.5 py-1 font-mono text-[13px] tracking-[0.2em] text-ink"
        >
          {session.code || seat.code}
        </button>

        <div className="flex items-center gap-1.5">
          {session.peers.map((peer) => (
            <span
              key={peer.userId}
              title={`${peer.displayName}${peer.role === 'owner' ? ' (owner)' : ''}`}
              className="grid h-6 w-6 place-items-center rounded-full text-[11px] font-semibold text-white"
              style={{ backgroundColor: peer.colour }}
            >
              {peer.displayName.slice(0, 1).toUpperCase()}
            </span>
          ))}
          <span className="ml-1 text-[11px] tabular-nums text-muted">
            {session.peers.length}/4
          </span>
        </div>

        {isOwner && (
          <select
            value={session.problemSlug ?? ''}
            onChange={(event) => void setRoomProblem(roomId, event.target.value || null)}
            className="press cursor-pointer rounded-lg border border-line bg-surface px-2 py-1 text-[13px] text-ink-soft outline-none hover:bg-surface-alt"
          >
            <option value="">Blank editor</option>
            {problems.map((entry) => (
              <option key={entry.slug} value={entry.slug}>
                {entry.title}
              </option>
            ))}
          </select>
        )}

        <div className="ml-auto flex items-center gap-2">
          <span className="text-[11px] text-muted">
            {session.status === 'live' ? 'Synced' : 'Connecting'}
          </span>
          <button
            type="button"
            onClick={() => void run()}
            disabled={running || session.status !== 'live'}
            className="press rounded-lg border border-line px-3 py-1.5 text-[13px] text-ink-soft hover:bg-surface-alt disabled:opacity-50"
          >
            {running ? progress || 'Running' : 'Run'}
          </button>
          {isOwner ? (
            <button
              type="button"
              onClick={() => void close()}
              className="press rounded-lg bg-hard px-3 py-1.5 text-[13px] font-medium text-white"
            >
              Close room
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void leave()}
              className="press rounded-lg border border-line px-3 py-1.5 text-[13px] text-ink-soft hover:bg-surface-alt"
            >
              Leave
            </button>
          )}
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-h-0 min-w-0 flex-col border-r border-line">
          {problem && (
            <details className="shrink-0 border-b border-line bg-surface-alt/60 px-4 py-2">
              <summary className="cursor-pointer text-[13px] font-medium text-ink">
                {problem.title} · {problem.difficulty}
              </summary>
              <div
                className="prose-problem mt-2 max-h-[40vh] overflow-y-auto pr-2"
                dangerouslySetInnerHTML={{ __html: problem.description }}
              />
            </details>
          )}

          <div className="grid min-h-0 min-w-0 flex-1 place-items-stretch overflow-hidden">
            {session.text && session.awareness ? (
              <Suspense
                fallback={<div className="grid h-full place-items-center text-xs text-muted">Loading the editor</div>}
              >
                <CollabEditor
                  text={session.text}
                  awareness={session.awareness}
                  language="python"
                />
              </Suspense>
            ) : (
              <div className="grid h-full place-items-center text-xs text-muted">
                Joining the room
              </div>
            )}
          </div>

          {outcome && (
            <div className="max-h-[28vh] shrink-0 overflow-y-auto border-t border-line px-4 py-2">
              <div className="flex items-center gap-2 text-[11px] text-muted">
                <span className={outcome.ok ? 'text-easy' : 'text-hard'}>
                  {outcome.ok ? 'ran' : 'failed'}
                </span>
                <span>by {outcome.by}</span>
                <span className="tabular-nums">{outcome.timeMs} ms</span>
              </div>
              {outcome.stdout && (
                <pre className="mt-1 whitespace-pre-wrap font-mono text-[12px] leading-5 text-ink">
                  {outcome.stdout}
                </pre>
              )}
              {outcome.stderr && (
                <pre className="mt-1 whitespace-pre-wrap font-mono text-[12px] leading-5 text-hard">
                  {outcome.stderr}
                </pre>
              )}
            </div>
          )}
        </div>

        <aside className="flex min-h-0 min-w-0 flex-col">
          <RoomVideo channel={session.channel} selfId={userId} peers={session.peers} />

          <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2">
            {session.messages.length === 0 && (
              <p className="py-6 text-center text-[11px] text-muted">No messages yet</p>
            )}
            {session.messages.map((message) => {
              const who = session.peers.find((peer) => peer.userId === message.userId)
              return (
                <div key={message.id} className="mb-2">
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: who?.colour ?? '#6b7280' }}
                  >
                    {who?.displayName ?? 'someone'}
                  </span>
                  <p className="text-[13px] leading-5 text-ink-soft">{message.body}</p>
                </div>
              )
            })}
            <div ref={chatEnd} />
          </div>

          <form onSubmit={say} className="shrink-0 border-t border-line p-2">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Message the room"
              className="w-full rounded-lg border border-line bg-surface-alt px-3 py-2 text-[13px] text-ink outline-none focus:border-brand"
            />
          </form>
        </aside>
      </div>
    </div>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-[640px] px-4 py-10">{children}</div>
}
