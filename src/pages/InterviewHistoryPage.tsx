import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CritterGif } from '../components/CritterGif'
import { isSupabaseConfigured } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import {
  deleteRoom,
  forgetRoom,
  formatSpan,
  formatWhen,
  looksEmpty,
  purgeEmptyRooms,
  readHistory,
} from '../lib/room/history'
import type { HistoryRow } from '../lib/room/history'
import { getProblem } from '../problems'

/**
 * Every room this person was ever in.
 *
 * The list is deliberately not a select on the rooms table: it comes from an
 * rpc that returns the columns a summary needs and never the join code or the
 * document blob, so leaving a room really does take the code away with it.
 */

type Filter = 'all' | 'hosted' | 'sat'

function ReplayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-[13px] w-[13px] shrink-0" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6" fill="#ede9fe" stroke="#8b5cf6" />
      <path d="M6.5 5.5 11 8l-4.5 2.5V5.5Z" fill="#8b5cf6" />
    </svg>
  )
}

function SeatsIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-[13px] w-[13px] shrink-0" fill="none" aria-hidden>
      <circle cx="6" cy="5.5" r="2.5" fill="#dbeafe" stroke="#3b82f6" />
      <path d="M1.8 13c.5-2.2 2.2-3.4 4.2-3.4S9.7 10.8 10.2 13" stroke="#3b82f6" strokeLinecap="round" />
      <circle cx="11.6" cy="6" r="2" fill="#dbeafe" stroke="#3b82f6" />
    </svg>
  )
}

function GradeIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-[13px] w-[13px] shrink-0" fill="none" aria-hidden>
      <rect x="2.5" y="2" width="11" height="12" rx="1.5" fill="#dcfce7" stroke="#16a34a" />
      <path d="m5.5 8 1.8 1.8L10.8 6" stroke="#16a34a" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-[14px] w-[14px] shrink-0" fill="none" aria-hidden>
      <path
        d="M3.5 4.5h9m-7 0V3.2c0-.4.3-.7.7-.7h3.6c.4 0 .7.3.7.7v1.3m-6.6 0 .5 8c0 .4.4.7.8.7h4.6c.4 0 .8-.3.8-.7l.5-8"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M6.7 7v4M9.3 7v4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  )
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-[13px] w-[13px] shrink-0" fill="none" aria-hidden>
      <path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2v-7Z" fill="#fef3c7" stroke="#d97706" strokeLinejoin="round" />
    </svg>
  )
}

/** A count with its icon, dimmed to nothing when there is nothing to say. */
function Stat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <span
      title={`${value} ${label}`}
      className={`inline-flex items-center gap-1 tabular-nums ${value ? 'text-ink-soft' : 'text-muted/50'}`}
    >
      {icon}
      {value}
    </span>
  )
}

export function InterviewHistoryPage() {
  const { session, state: authState } = useAuth()
  const [rows, setRows] = useState<HistoryRow[] | null>(null)
  const [error, setError] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  /** The room whose delete button has been pressed once. */
  const [confirming, setConfirming] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [clearing, setClearing] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!isSupabaseConfigured || !session) return
    let live = true
    setError('')
    readHistory().then(
      (loaded) => {
        if (live) setRows(loaded)
      },
      (problem: Error) => {
        if (live) {
          setRows([])
          setError(problem.message)
        }
      },
    )
    return () => {
      live = false
    }
  }, [session])

  const shown = useMemo(() => {
    if (!rows) return []
    if (filter === 'hosted') return rows.filter((row) => row.isOwner)
    if (filter === 'sat') return rows.filter((row) => !row.isOwner)
    return rows
  }, [rows, filter])

  const empties = useMemo(() => (rows ?? []).filter(looksEmpty), [rows])

  /**
   * Delete one, or drop one from your own list.
   *
   * Which of the two it is depends on whether you opened the room, and the
   * difference is not cosmetic: an owner's delete takes the interviewer's
   * notes and the candidate's replay with it, so a guest is given the
   * narrower operation rather than a refusal.
   */
  const remove = async (row: HistoryRow) => {
    setRemoving(row.roomId)
    setError('')
    setNote('')
    try {
      if (row.isOwner) await deleteRoom(row.roomId)
      else await forgetRoom(row.roomId)
      // Drop it locally rather than refetching. The list is the only thing
      // that changed and a round trip here reads as a stutter.
      setRows((prior) => (prior ?? []).filter((one) => one.roomId !== row.roomId))
      setNote(row.isOwner ? `Deleted ${row.title}.` : `Removed ${row.title} from your history.`)
    } catch (problem) {
      setError((problem as Error).message)
    } finally {
      setRemoving(null)
      setConfirming(null)
    }
  }

  const clearEmpties = async () => {
    setClearing(true)
    setError('')
    setNote('')
    try {
      const gone = await purgeEmptyRooms()
      // The server counts it, not the button: a room somebody else is still
      // sitting in looks empty from here and is deliberately spared, so the
      // number that comes back is the one worth reporting.
      setRows(await readHistory())
      setNote(
        gone === 0
          ? 'Nothing was cleared. An empty room is spared while somebody is still in it, or for ten minutes after it opens.'
          : `Cleared ${gone} empty room${gone === 1 ? '' : 's'}.`,
      )
    } catch (problem) {
      setError((problem as Error).message)
    } finally {
      setClearing(false)
    }
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-10">
        <h1 className="text-lg font-semibold tracking-tight text-ink">Past interviews</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">
          This build has no Supabase credentials, so there is nowhere for a session to have been
          recorded.
        </p>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-[720px] px-4 py-10">
        <h1 className="text-lg font-semibold tracking-tight text-ink">Past interviews</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">
          {authState === 'syncing'
            ? 'Checking your session...'
            : 'History is tied to an account, because that is what identifies the seat you were in. Sign in from the menu at the top right.'}
        </p>
        <Link
          to="/interview"
          className="press mt-4 inline-flex rounded-lg border border-line px-3 py-2 text-[13px] font-medium text-ink-soft hover:bg-surface-alt"
        >
          Back to rooms
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[980px] px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-ink">Past interviews</h1>
          <p className="mt-1 max-w-[62ch] text-[13px] leading-6 text-muted">
            Every room you were seated in, whether you hosted it or joined with a code. Open one to
            replay how the code was written, read the chat back, and see what each submission
            scored.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {empties.length > 0 && (
            <button
              type="button"
              onClick={() => void clearEmpties()}
              disabled={clearing}
              title="Delete the rooms that hold no chat, no submissions and no replay"
              className="press inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-[13px] font-medium text-ink-soft hover:border-hard/40 hover:bg-hard/5 hover:text-hard disabled:opacity-50"
            >
              <TrashIcon />
              {clearing ? 'Clearing...' : `Clear ${empties.length} empty`}
            </button>
          )}
          <Link
            to="/interview"
            className="press rounded-lg border border-line px-3 py-2 text-[13px] font-medium text-ink-soft hover:bg-surface-alt"
          >
            New room
          </Link>
        </div>
      </div>

      {note && (
        <p className="animate-slide-in mt-4 rounded-lg border border-line bg-surface-alt px-3 py-2 text-[13px] text-ink-soft">
          {note}
        </p>
      )}

      {error && (
        <p className="animate-slide-in mt-4 rounded-lg border border-hard/40 bg-hard/5 px-3 py-2 text-[13px] text-hard">
          {error}
        </p>
      )}

      {rows && rows.length > 0 && (
        <div className="mt-5 inline-flex rounded-lg border border-line p-0.5 text-xs">
          {(
            [
              ['all', `All ${rows.length}`],
              ['hosted', `Hosted ${rows.filter((row) => row.isOwner).length}`],
              ['sat', `Joined ${rows.filter((row) => !row.isOwner).length}`],
            ] as [Filter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-[6px] px-2.5 py-1 font-medium transition-colors ${
                filter === key ? 'bg-brand text-white' : 'text-muted hover:text-ink-soft'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {rows === null && (
        <div className="mt-6 space-y-2">
          {/* Shaped like the row it is standing in for, rather than a plain
              block. The shimmer is the one the room already uses, so the two
              waits look like the same product waiting. The stagger is small on
              purpose: enough to read as a list filling in, not as a queue. */}
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="animate-fade-up flex h-[86px] items-center gap-4 rounded-xl border border-line px-4"
              style={{ animationDelay: `${index * 70}ms` }}
            >
              <div className="room-skel h-9 w-9 shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1 space-y-2">
                <div className="room-skel h-3.5 w-[42%] rounded" />
                <div className="room-skel h-3 w-[64%] rounded" />
              </div>
              <div className="room-skel h-3 w-16 shrink-0 rounded" />
            </div>
          ))}
        </div>
      )}

      {rows && rows.length === 0 && !error && (
        <div className="animate-fade-up mt-6 rounded-xl border border-dashed border-line px-5 py-8 text-center">
          <CritterGif name="puppy-sleep" alt="" width={190} className="mx-auto" />
          <p className="text-sm font-medium text-ink">Nothing here yet</p>
          <p className="mx-auto mt-1 max-w-[48ch] text-[13px] leading-6 text-muted">
            Rooms start being recorded the moment somebody joins one. Open a room, write some code
            in it, and it will be here afterwards.
          </p>
          <Link
            to="/interview"
            className="press mt-4 inline-flex rounded-lg bg-brand px-3 py-2 text-[13px] font-medium text-white"
          >
            Open a room
          </Link>
        </div>
      )}

      {rows && shown.length > 0 && (
        <ul className="mt-4 space-y-2">
          {shown.map((row) => {
            const problem = row.problemSlug ? getProblem(row.problemSlug) : undefined
            const ratio = row.bestTotal > 0 ? row.bestPassed / row.bestTotal : null
            const ended = row.closedAt ?? row.leftAt ?? row.lastActivity
            const asking = confirming === row.roomId
            const busy = removing === row.roomId
            return (
              <li
                key={row.roomId}
                className={`group relative rounded-xl border border-line bg-surface p-4 transition-[color,background-color,border-color,opacity] hover:border-brand/50 hover:bg-surface-alt/50 ${
                  busy ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {/* The pseudo element makes the whole card clickable while
                      leaving the buttons below it, which sit above it, able to
                      take a click of their own. */}
                  <Link
                    to={`/interview/history/${row.roomId}`}
                    className="text-sm font-semibold text-ink after:absolute after:inset-0 after:content-[''] group-hover:text-brand"
                  >
                    {row.title}
                  </Link>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                      row.isOwner
                        ? 'bg-brand/10 text-brand'
                        : 'bg-surface-alt text-muted ring-1 ring-line'
                    }`}
                  >
                    {row.isOwner ? 'Hosted' : 'Joined'}
                  </span>
                  {row.closedAt && (
                    <span className="rounded-full bg-surface-alt px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted ring-1 ring-line">
                      Closed
                    </span>
                  )}
                  <span className="ml-auto text-[11px] tabular-nums text-muted">
                    {formatWhen(row.createdAt)} · {formatSpan(Math.max(ended - row.createdAt, 0))}
                  </span>

                  {/* Two steps, because the first click is the one people make
                      by accident and there is nothing behind this to undo it. */}
                  <span className="relative z-10 flex items-center gap-1">
                    {asking ? (
                      <>
                        <span className="text-[11px] text-muted">
                          {row.isOwner ? 'Delete for everyone?' : 'Remove from your list?'}
                        </span>
                        <button
                          type="button"
                          onClick={() => void remove(row)}
                          className="press rounded-md bg-hard px-2 py-1 text-[11px] font-medium text-white"
                        >
                          {row.isOwner ? 'Delete' : 'Remove'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirming(null)}
                          className="press rounded-md border border-line px-2 py-1 text-[11px] font-medium text-muted hover:bg-surface"
                        >
                          Keep
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirming(row.roomId)}
                        title={
                          row.isOwner
                            ? 'Delete this session and everything recorded in it'
                            : 'Remove this session from your history'
                        }
                        aria-label={row.isOwner ? 'Delete this session' : 'Remove from your history'}
                        className="press rounded-md p-1 text-muted opacity-0 transition-opacity hover:bg-hard/10 hover:text-hard focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <TrashIcon />
                      </button>
                    )}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
                  <span className="text-ink-soft">
                    {problem ? problem.title : row.problemSlug ? row.problemSlug : 'Blank editor'}
                  </span>
                  <Stat icon={<SeatsIcon />} value={row.seats} label="people" />
                  <Stat icon={<GradeIcon />} value={row.submissions} label="submissions" />
                  <Stat icon={<ChatIcon />} value={row.messages} label="messages" />
                  <Stat icon={<ReplayIcon />} value={row.docSlices} label="replay slices" />
                  {ratio !== null && (
                    <span className="ml-auto flex items-center gap-2">
                      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-line">
                        <span
                          className="block h-full rounded-full bg-easy transition-[width]"
                          style={{ width: `${Math.round(ratio * 100)}%` }}
                        />
                      </span>
                      <span className="tabular-nums font-medium text-ink-soft">
                        {row.bestPassed}/{row.bestTotal}
                      </span>
                    </span>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {rows && rows.length > 0 && shown.length === 0 && (
        <p className="mt-6 rounded-xl border border-dashed border-line px-4 py-8 text-center text-[13px] text-muted">
          No rooms match that filter.
        </p>
      )}
    </div>
  )
}
