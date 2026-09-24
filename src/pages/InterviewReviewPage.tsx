import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { isSupabaseConfigured } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import {
  deleteRoom,
  forgetRoom,
  formatSpan,
  formatWhen,
  readHistoryRow,
  readRoomRecord,
} from '../lib/room/history'
import type { HistoryRow, RoomRecord } from '../lib/room/history'
import type { TimelineEntry } from '../lib/room/recorder'
import { FLAG_KINDS, describeFlag } from '../lib/room/proctor'

/**
 * One past session, read back.
 *
 * Four views of the same hour. The replay is the document rebuilt from the
 * ordered Yjs updates, so scrubbing shows the code as it actually grew rather
 * than a diff between two saves. The timeline is what happened around it. The
 * submissions are the graded runs with the exact source that earned each
 * score. The chat is the conversation.
 *
 * What arrives depends on who is asking, and that is decided by the policies
 * rather than here: an interviewer receives the whole timeline, a candidate
 * receives only their own rows in it. A section with nothing in it says so
 * instead of erroring, because for a candidate an empty timeline is the
 * correct answer and not a failure.
 */

type Tab = 'replay' | 'timeline' | 'grades' | 'chat'

const TABS: [Tab, string][] = [
  ['replay', 'Replay'],
  ['timeline', 'Timeline'],
  ['grades', 'Submissions'],
  ['chat', 'Chat'],
]

/** Milliseconds between frames while playing, so an hour scrubs in about a minute. */
const FRAME_MS = 420

function describe(entry: TimelineEntry): string {
  const detail = entry.detail as Record<string, unknown>
  const num = (key: string) => Number(detail[key] ?? 0)
  const str = (key: string) => String(detail[key] ?? '')
  switch (entry.kind) {
    case 'joined':
      return `${str('name') || 'Someone'} joined as ${str('role') || 'guest'}`
    case 'pasted':
      return `Pasted ${num('chars')} characters across ${num('lines')} lines`
    case 'ran':
      return `Ran the code${str('case') ? ` against ${str('case')}` : ''}${
        detail.ok === false ? ', which raised' : ''
      } in ${num('timeMs')} ms`
    case 'submitted':
      return `Submitted ${str('problem')}: ${num('passed')} of ${num('total')} cases passed`
    case 'problem_changed':
      return str('slug') ? `Loaded the problem ${str('slug')}` : 'Cleared the problem'
    default: {
      if (!FLAG_KINDS.has(entry.kind)) return entry.kind.replace(/_/g, ' ')
      const line = describeFlag(entry.kind, detail)
      return line.charAt(0).toUpperCase() + line.slice(1)
    }
  }
}

const FLAGGED = 'border-hard/50 bg-hard/5 text-hard'

/**
 * A paste and a proctoring flag are the entries an interviewer scans for, so
 * they get a colour.
 */
const TONE: Record<string, string> = {
  pasted: 'border-medium/50 bg-medium/5 text-medium',
  submitted: 'border-easy/50 bg-easy/5 text-easy',
  joined: 'border-line bg-surface-alt text-muted',
  ...Object.fromEntries([...FLAG_KINDS].map((kind) => [kind, FLAGGED])),
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line px-4 py-10 text-center text-[13px] leading-6 text-muted">
      {children}
    </p>
  )
}

export function InterviewReviewPage() {
  const { roomId = '' } = useParams()
  const navigate = useNavigate()
  const { session, state: authState } = useAuth()

  const [record, setRecord] = useState<RoomRecord | null>(null)
  const [summary, setSummary] = useState<HistoryRow | null>(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Tab>('replay')

  const [frame, setFrame] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [openSource, setOpenSource] = useState<number | null>(null)
  const [asking, setAsking] = useState(false)
  const [removing, setRemoving] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  /**
   * Throw the session away and go back to the list.
   *
   * An owner deletes it for everyone; anybody else drops their own copy. Both
   * end the same way, on a page that no longer has anything to show.
   */
  const remove = async (row: HistoryRow) => {
    setRemoving(true)
    setError('')
    try {
      if (row.isOwner) await deleteRoom(row.roomId)
      else await forgetRoom(row.roomId)
      navigate('/interview/history')
    } catch (problem) {
      setError((problem as Error).message)
      setRemoving(false)
      setAsking(false)
    }
  }

  useEffect(() => {
    if (!isSupabaseConfigured || !session || !roomId) return
    let live = true
    setError('')
    // The summary comes from the same rpc the list uses, filtered to this room,
    // so a room this person was never in has no title here either.
    void Promise.all([readRoomRecord(roomId), readHistoryRow(roomId)]).then(
      ([loaded, row]) => {
        if (!live) return
        setRecord(loaded)
        setSummary(row)
        setFrame(Math.max(loaded.frames.length - 1, 0))
      },
      (problem: Error) => {
        if (live) setError(problem.message)
      },
    )
    return () => {
      live = false
    }
  }, [roomId, session])

  const frames = record?.frames ?? []

  // Playback walks the frames and stops itself at the end, so the button never
  // sits on "pause" over a replay that has finished.
  useEffect(() => {
    if (!playing || frames.length < 2) return
    timer.current = setInterval(() => {
      setFrame((current) => {
        if (current >= frames.length - 1) {
          setPlaying(false)
          return current
        }
        return current + 1
      })
    }, FRAME_MS)
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [playing, frames.length])

  const current = frames[Math.min(frame, Math.max(frames.length - 1, 0))]
  const lines = useMemo(() => (current?.text ?? '').split('\n'), [current])

  const nameOf = useMemo(() => {
    const byId = new Map((record?.participants ?? []).map((one) => [one.userId, one.displayName]))
    return (id: string | null) => (id ? byId.get(id) ?? 'Someone' : 'System')
  }, [record])

  if (!isSupabaseConfigured || !session) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-10">
        <h1 className="text-lg font-semibold tracking-tight text-ink">Session review</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">
          {authState === 'syncing' ? 'Checking your session...' : 'Sign in to read a session back.'}
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8">
      <Link to="/interview/history" className="text-[12px] font-medium text-muted hover:text-brand">
        &larr; All interviews
      </Link>

      <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1 className="text-lg font-semibold tracking-tight text-ink">
          {summary?.title ?? 'Session review'}
        </h1>
        {summary && (
          <span className="text-[12px] tabular-nums text-muted">
            {formatWhen(summary.createdAt)} ·{' '}
            {formatSpan(
              Math.max((summary.closedAt ?? summary.lastActivity) - summary.createdAt, 0),
            )}{' '}
            · {summary.isOwner ? 'you hosted' : 'you joined'}
          </span>
        )}
        {/* Reading a session back is where you decide it was noise, so the way
            to throw it away is here as well as on the list. */}
        {summary && (
          <span className="ml-auto flex items-center gap-1.5 self-center">
            {asking ? (
              <>
                <span className="text-[11px] text-muted">
                  {summary.isOwner
                    ? 'Delete this session and everything in it?'
                    : 'Remove from your history?'}
                </span>
                <button
                  type="button"
                  onClick={() => void remove(summary)}
                  disabled={removing}
                  className="press rounded-md bg-hard px-2.5 py-1 text-[11px] font-medium text-white disabled:opacity-50"
                >
                  {removing ? 'Working...' : summary.isOwner ? 'Delete' : 'Remove'}
                </button>
                <button
                  type="button"
                  onClick={() => setAsking(false)}
                  className="press rounded-md border border-line px-2.5 py-1 text-[11px] font-medium text-muted hover:bg-surface-alt"
                >
                  Keep
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAsking(true)}
                className="press rounded-md border border-line px-2.5 py-1 text-[11px] font-medium text-muted hover:border-hard/40 hover:bg-hard/5 hover:text-hard"
              >
                {summary.isOwner ? 'Delete session' : 'Remove from history'}
              </button>
            )}
          </span>
        )}
      </div>

      {error && (
        <p className="animate-slide-in mt-4 rounded-lg border border-hard/40 bg-hard/5 px-3 py-2 text-[13px] text-hard">
          {error}
        </p>
      )}

      {record && record.participants.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {record.participants.map((one) => (
            <span
              key={one.userId}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] text-ink-soft"
            >
              <span className="font-medium">{one.displayName}</span>
              <span className="text-muted">{one.role}</span>
            </span>
          ))}
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-1 border-b border-line">
        {TABS.map(([key, label]) => {
          const count =
            key === 'replay'
              ? frames.length
              : key === 'timeline'
                ? record?.timeline.length ?? 0
                : key === 'grades'
                  ? record?.submissions.length ?? 0
                  : record?.messages.length ?? 0
          return (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`-mb-px border-b-2 px-3 py-2 text-[13px] font-medium transition-colors ${
                tab === key
                  ? 'border-brand text-ink'
                  : 'border-transparent text-muted hover:text-ink-soft'
              }`}
            >
              {label}
              {record && (
                <span className="ml-1.5 tabular-nums text-[11px] text-muted">{count}</span>
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-4">
        {!record && !error && (
          <div className="h-[340px] animate-pulse rounded-xl border border-line bg-surface-alt/60" />
        )}

        {record && tab === 'replay' && (
          <>
            {frames.length === 0 ? (
              <Empty>
                Nothing was recorded for this room. Sessions started before recording was added
                have no replay, and a room nobody typed in has nothing to show.
              </Empty>
            ) : (
              <div className="card overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 border-b border-line px-3 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (frame >= frames.length - 1) setFrame(0)
                      setPlaying((on) => !on)
                    }}
                    disabled={frames.length < 2}
                    className="press rounded-lg bg-brand px-3 py-1.5 text-[12px] font-medium text-white disabled:opacity-50"
                  >
                    {playing ? 'Pause' : 'Play'}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(frames.length - 1, 0)}
                    value={Math.min(frame, frames.length - 1)}
                    onChange={(event) => {
                      setPlaying(false)
                      setFrame(Number(event.target.value))
                    }}
                    className="h-1.5 min-w-[160px] flex-1 cursor-pointer accent-brand"
                    aria-label="Replay position"
                  />
                  <span className="text-[11px] tabular-nums text-muted">
                    {frame + 1}/{frames.length}
                    {current && ` · ${formatWhen(current.at)}`}
                    {current && ` · ${nameOf(current.author)}`}
                  </span>
                </div>
                <div className="max-h-[520px] overflow-auto bg-surface-alt/40">
                  <pre className="min-w-full p-0 text-[12.5px] leading-[1.55]">
                    <code className="block font-mono">
                      {lines.map((line, index) => (
                        <span key={index} className="flex">
                          <span className="w-11 shrink-0 select-none border-r border-line pr-2 text-right text-muted/70">
                            {index + 1}
                          </span>
                          <span className="whitespace-pre pl-3 text-ink">{line || ' '}</span>
                        </span>
                      ))}
                    </code>
                  </pre>
                </div>
              </div>
            )}
            <p className="mt-2 text-[11px] leading-5 text-muted">
              Each step is a few seconds of editing, merged into one update before it was stored.
              The replay is rebuilt by applying them in order, which is why it shows the code
              growing rather than jumping between saves.
            </p>
          </>
        )}

        {record && tab === 'timeline' && (
          <>
            {record.timeline.length === 0 ? (
              <Empty>
                No timeline entries reached this seat.
                {summary && !summary.isOwner
                  ? ' A candidate sees only their own entries here, because a note about how somebody typed is for the interviewer.'
                  : ''}
              </Empty>
            ) : (
              <ol className="space-y-1.5">
                {record.timeline.map((entry) => (
                  <li
                    key={entry.id}
                    className={`flex flex-wrap items-baseline gap-x-2 rounded-lg border px-3 py-2 text-[13px] ${
                      TONE[entry.kind] ?? 'border-line bg-surface text-ink-soft'
                    }`}
                  >
                    <span className="w-[68px] shrink-0 text-[11px] tabular-nums text-muted">
                      {new Date(entry.at).toLocaleTimeString(undefined, {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                    <span className="font-medium text-ink">{nameOf(entry.actor)}</span>
                    <span>{describe(entry)}</span>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}

        {record && tab === 'grades' && (
          <>
            {record.submissions.length === 0 ? (
              <Empty>Nothing was submitted in this room.</Empty>
            ) : (
              <ul className="space-y-2">
                {record.submissions.map((one) => {
                  const ratio = one.total > 0 ? one.passed / one.total : 0
                  const open = openSource === one.id
                  return (
                    <li key={one.id} className="card overflow-hidden">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3">
                        <span className="text-[13px] font-semibold text-ink">{one.byName}</span>
                        <span className="text-[12px] text-muted">
                          {one.problemTitle || 'Authored problem'}
                        </span>
                        <span className="ml-auto flex items-center gap-2">
                          <span className="h-1.5 w-20 overflow-hidden rounded-full bg-line">
                            <span
                              className={`block h-full rounded-full ${
                                ratio === 1 ? 'bg-easy' : ratio > 0.5 ? 'bg-medium' : 'bg-hard'
                              }`}
                              style={{ width: `${Math.round(ratio * 100)}%` }}
                            />
                          </span>
                          <span className="text-[12px] font-medium tabular-nums text-ink-soft">
                            {one.passed}/{one.total}
                          </span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-4 py-2 text-[11px] text-muted">
                        <span className="tabular-nums">{formatWhen(one.at)}</span>
                        <span className="tabular-nums">{Math.round(one.timeMs)} ms of judging</span>
                        {one.unrunnable > 0 && (
                          <span className="text-medium">
                            {one.unrunnable} case{one.unrunnable === 1 ? '' : 's'} could not be read
                            from that seat, so they were not run
                          </span>
                        )}
                        {one.source && (
                          <button
                            type="button"
                            onClick={() => setOpenSource(open ? null : one.id)}
                            className="ml-auto font-medium text-brand hover:underline"
                          >
                            {open ? 'Hide the code' : 'Show the code as graded'}
                          </button>
                        )}
                      </div>
                      {open && (
                        <pre className="max-h-[400px] overflow-auto border-t border-line bg-surface-alt/40 p-3 font-mono text-[12.5px] leading-[1.55] text-ink">
                          {one.source}
                        </pre>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </>
        )}

        {record && tab === 'chat' && (
          <>
            {record.messages.length === 0 ? (
              <Empty>Nobody said anything in this room.</Empty>
            ) : (
              <ul className="space-y-1.5">
                {record.messages.map((message) => (
                  <li key={message.id} className="rounded-lg border border-line bg-surface px-3 py-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-[12px] font-semibold text-ink">
                        {nameOf(message.userId)}
                      </span>
                      <span className="text-[11px] tabular-nums text-muted">
                        {new Date(message.sentAt).toLocaleTimeString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap text-[13px] leading-6 text-ink-soft">
                      {message.body}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  )
}
