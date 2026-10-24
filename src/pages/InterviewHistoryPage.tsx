import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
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
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { Segmented } from '../components/ui/Segmented'
import { ScoreRing } from '../components/ui/ScoreRing'

/**
 * Every room this person was ever in.
 *
 * The list is deliberately not a select on the rooms table: it comes from an
 * rpc that returns the columns a summary needs and never the join code or the
 * document blob, so leaving a room really does take the code away with it.
 */

type Filter = 'all' | 'hosted' | 'sat'

const ICON = 'h-[13px] w-[13px] shrink-0'

function ReplayIcon() {
  return (
    <svg viewBox="0 0 16 16" className={ICON} fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeWidth="1.3" />
      <path d="M6.6 5.6 10.6 8l-4 2.4V5.6Z" fill="currentColor" />
    </svg>
  )
}

function SeatsIcon() {
  return (
    <svg viewBox="0 0 16 16" className={ICON} fill="none" aria-hidden>
      <circle cx="6" cy="5.5" r="2.4" stroke="currentColor" strokeWidth="1.3" />
      <path d="M1.8 13c.5-2.2 2.2-3.4 4.2-3.4S9.7 10.8 10.2 13" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M11 3.6a2.2 2.2 0 0 1 0 4.2M12.2 9.8c1.1.5 1.8 1.6 2 3.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

function GradeIcon() {
  return (
    <svg viewBox="0 0 16 16" className={ICON} fill="none" aria-hidden>
      <rect x="2.5" y="2" width="11" height="12" rx="2" stroke="currentColor" strokeWidth="1.3" />
      <path d="m5.5 8 1.8 1.8L10.8 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 16 16" className={ICON} fill="none" aria-hidden>
      <path d="M2.5 3.5h11v7h-6l-3 2.5v-2.5h-2v-7Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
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

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-[14px] w-[14px] shrink-0" fill="none" aria-hidden>
      <path d="M8 3.5v9M3.5 8h9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-easy" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="6.2" stroke="currentColor" strokeWidth="1.4" />
      <path d="m5.4 8.2 1.8 1.8 3.4-3.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** A count with its icon, dimmed to nothing when there is nothing to say. */
function Stat({ icon, value, label }: { icon: ReactNode; value: number; label: string }) {
  return (
    <span
      title={`${value} ${label}`}
      className={`inline-flex h-6 items-center gap-1.5 rounded-full px-2 text-[12px] font-semibold tabular-nums ${
        value ? 'bg-surface-alt text-ink-soft' : 'text-muted/60'
      }`}
    >
      {icon}
      {value}
      <span className="sr-only"> {label}</span>
    </span>
  )
}

/** The day a room opened, as a calendar leaf. Amber when you hosted it. */
function DateTile({ ms, hosted }: { ms: number; hosted: boolean }) {
  const date = new Date(ms)
  return (
    <span
      aria-hidden="true"
      className={`hidden h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl sm:flex ${
        hosted
          ? 'bg-brand-soft text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]'
          : 'bg-surface-alt text-muted shadow-[inset_0_0_0_1px_var(--color-line)]'
      }`}
    >
      <span className="text-[10px] font-bold uppercase leading-none tracking-[0.08em]">
        {date.toLocaleDateString(undefined, { month: 'short' })}
      </span>
      <span className="mt-1 text-[18px] font-extrabold leading-none tabular-nums text-ink">{date.getDate()}</span>
    </span>
  )
}

function Badge({ tone, children }: { tone: 'host' | 'plain'; children: ReactNode }) {
  return (
    <span
      className={`inline-flex h-5 shrink-0 items-center rounded-full px-2 text-[11px] font-semibold ${
        tone === 'host'
          ? 'bg-brand-soft text-brand-dark'
          : 'bg-surface-alt text-muted shadow-[inset_0_0_0_1px_var(--color-line)]'
      }`}
    >
      {children}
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
      setNote(row.isOwner ? `Deleted ${row.title}.` : `Removed ${row.title}.`)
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
          ? 'Nothing to clear.'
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
      <div className="mx-auto max-w-[980px] px-4 pb-16">
        <PageHeader owl="checklist" title="Past interviews" />
        <EmptyState title="No backend configured" owl="sweat" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className="mx-auto max-w-[980px] px-4 pb-16">
        <PageHeader owl="checklist" title="Past interviews" />
        <EmptyState
          owl={authState === 'syncing' ? 'coffee' : 'cool'}
          title={authState === 'syncing' ? 'Checking your session...' : 'Sign in first'}
          action={
            <Link to="/interview" className="btn-outline press">
              Back to rooms
            </Link>
          }
        />
      </div>
    )
  }

  const hosted = rows ? rows.filter((row) => row.isOwner).length : 0

  return (
    <div className="mx-auto max-w-[980px] px-4 pb-20">
      <PageHeader
        owl="checklist"
        title="Past interviews"
        count={rows && rows.length > 0 ? rows.length : undefined}
        actions={
          <>
            {empties.length > 0 && (
              <button
                type="button"
                onClick={() => void clearEmpties()}
                disabled={clearing}
                title="Delete empty rooms"
                className="btn-outline press h-9 px-3 text-[13px] hover:border-hard/40 hover:bg-hard/5 hover:text-hard"
              >
                <TrashIcon />
                {clearing ? 'Clearing...' : `Clear ${empties.length} empty`}
              </button>
            )}
            <Link to="/interview" className="btn-brand press h-9 px-3.5 text-[13px]">
              <PlusIcon />
              New room
            </Link>
          </>
        }
      />

      {note && (
        <p
          role="status"
          className="animate-slide-in mb-4 flex items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[13px] text-ink-soft shadow-card"
        >
          <CheckIcon />
          {note}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="animate-slide-in mb-4 flex items-start gap-2 rounded-xl border border-hard/30 bg-hard/5 px-3.5 py-2.5 text-[13px] leading-5 text-hard"
        >
          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-hard" aria-hidden />
          {error}
        </p>
      )}

      {rows && rows.length > 0 && (
        <div className="animate-fade-up mb-4">
          <Segmented<Filter>
            label="Filter rooms"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: <>All <span className="tabular-nums opacity-60">{rows.length}</span></> },
              { value: 'hosted', label: <>Hosted <span className="tabular-nums opacity-60">{hosted}</span></> },
              { value: 'sat', label: <>Joined <span className="tabular-nums opacity-60">{rows.length - hosted}</span></> },
            ]}
          />
        </div>
      )}

      {rows === null && (
        <ul className="space-y-3" aria-busy="true" aria-label="Loading rooms">
          {/* Shaped like the row it is standing in for, rather than a plain
              block. The stagger is small on purpose: enough to read as a list
              filling in, not as a queue. */}
          {[0, 1, 2].map((index) => (
            <li
              key={index}
              className="card animate-fade-up flex items-center gap-4 p-4 sm:px-5"
              style={{ animationDelay: `${index * 70}ms` }}
            >
              <div className="skeleton hidden h-12 w-12 shrink-0 rounded-xl sm:block" />
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="skeleton h-3.5 w-[38%]" />
                <div className="skeleton h-3 w-[56%]" />
                <div className="flex gap-1.5">
                  <div className="skeleton h-5 w-10 rounded-full" />
                  <div className="skeleton h-5 w-10 rounded-full" />
                  <div className="skeleton h-5 w-10 rounded-full" />
                </div>
              </div>
              <div className="skeleton h-12 w-12 shrink-0 rounded-full" />
            </li>
          ))}
        </ul>
      )}

      {rows && rows.length === 0 && !error && (
        <EmptyState
          script
          owl="laptop"
          title="No rooms yet"
          className="pt-6"
          action={
            <Link to="/interview" className="btn-amber press">
              Open a room
            </Link>
          }
        />
      )}

      {rows && shown.length > 0 && (
        <ul className="stagger space-y-3">
          {shown.map((row) => {
            const problem = row.problemSlug ? getProblem(row.problemSlug) : undefined
            const ended = row.closedAt ?? row.leftAt ?? row.lastActivity
            const asking = confirming === row.roomId
            const busy = removing === row.roomId
            return (
              <li
                key={row.roomId}
                className={`card card-hover group relative ${busy ? 'pointer-events-none opacity-50' : ''}`}
              >
                <div className="flex items-center gap-3.5 p-4 sm:gap-4 sm:px-5">
                  <DateTile ms={row.createdAt} hosted={row.isOwner} />

                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      {/* The pseudo element makes the whole card clickable while
                          leaving the buttons, which sit above it, able to take a
                          click of their own. */}
                      <Link
                        to={`/interview/history/${row.roomId}`}
                        className="min-w-0 truncate rounded-sm text-[15px] font-bold tracking-[-0.01em] text-ink outline-none after:absolute after:inset-0 after:rounded-2xl after:content-[''] focus-visible:after:ring-2 focus-visible:after:ring-brand"
                      >
                        {row.title}
                      </Link>
                      <Badge tone={row.isOwner ? 'host' : 'plain'}>{row.isOwner ? 'Hosted' : 'Joined'}</Badge>
                      {row.closedAt && <Badge tone="plain">Closed</Badge>}
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[12.5px] tabular-nums text-muted">
                      <span className="text-ink-soft">
                        {problem ? problem.title : row.problemSlug ? row.problemSlug : 'Blank editor'}
                      </span>
                      <span aria-hidden>·</span>
                      <span>{formatWhen(row.createdAt)}</span>
                      <span aria-hidden>·</span>
                      <span>{formatSpan(Math.max(ended - row.createdAt, 0))}</span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1">
                      <Stat icon={<SeatsIcon />} value={row.seats} label="people" />
                      <Stat icon={<GradeIcon />} value={row.submissions} label="submissions" />
                      <Stat icon={<ChatIcon />} value={row.messages} label="messages" />
                      <Stat icon={<ReplayIcon />} value={row.docSlices} label="replay slices" />
                    </div>
                  </div>

                  {row.bestTotal > 0 && <ScoreRing passed={row.bestPassed} total={row.bestTotal} />}

                  <button
                    type="button"
                    onClick={() => setConfirming(asking ? null : row.roomId)}
                    title={row.isOwner ? 'Delete session' : 'Remove from history'}
                    aria-label={row.isOwner ? 'Delete session' : 'Remove from history'}
                    aria-expanded={asking}
                    className={`btn-icon press relative z-10 h-8 min-w-8 shrink-0 self-start hover:border-hard/40 hover:bg-hard/5 hover:text-hard focus-visible:opacity-100 sm:self-center ${
                      asking ? 'border-hard/40 text-hard' : 'sm:opacity-0 sm:group-hover:opacity-100'
                    }`}
                  >
                    <TrashIcon />
                  </button>
                </div>

                {/* Two steps, because the first click is the one people make by
                    accident and there is nothing behind this to undo it. */}
                {asking && (
                  <div className="animate-fade-up relative z-10 flex flex-wrap items-center justify-end gap-2 rounded-b-2xl border-t border-line bg-hard/5 px-4 py-2.5 sm:px-5">
                    <span className="mr-auto text-[13px] font-semibold text-hard">
                      {row.isOwner ? 'Delete for all?' : 'Remove?'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirming(null)}
                      className="btn-outline press h-8 px-3 text-[12px]"
                    >
                      Keep
                    </button>
                    <button
                      type="button"
                      onClick={() => void remove(row)}
                      className="btn press h-8 bg-hard px-3 text-[12px] text-surface hover:brightness-110"
                    >
                      {row.isOwner ? 'Delete' : 'Remove'}
                    </button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {rows && rows.length > 0 && shown.length === 0 && <EmptyState title="No matches" owl="search" />}
    </div>
  )
}
