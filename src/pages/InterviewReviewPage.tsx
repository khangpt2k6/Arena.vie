import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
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
import { FLAG_KINDS, SETUP_EVENT, describeFlag } from '../lib/room/proctor'
import { avatarFrom, profileOf } from '../lib/profile'
import type { Profile } from '../lib/profile'
import { ProfileAvatar } from '../components/ProfileAvatar'
import { highlightSource } from '../lib/highlight'
import { splitHighlighted } from '../lib/review'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { Segmented } from '../components/ui/Segmented'
import { ScoreRing } from '../components/ui/ScoreRing'
import { useIndicator } from '../components/ui/useIndicator'

const NoteView = lazy(() => import('../components/room/NoteView'))

/**
 * One past session, read back.
 *
 * Views of the same hour. The replay is the document rebuilt from the ordered
 * Yjs updates, so scrubbing shows the code as it actually grew rather than a
 * diff between two saves. The timeline is what happened around it, proctoring
 * flags included. The submissions are the graded runs with the exact source
 * that earned each score. The chat is the conversation, and the notes are the
 * host's own, shown only to the host.
 *
 * What arrives depends on who is asking, and that is decided by the policies
 * rather than here: an interviewer receives the whole timeline, a candidate
 * receives only their own rows in it. A section with nothing in it says so
 * instead of erroring, because for a candidate an empty timeline is the
 * correct answer and not a failure.
 */

type Tab = 'replay' | 'timeline' | 'grades' | 'chat' | 'notes'

const TABS: [Tab, string][] = [
  ['replay', 'Replay'],
  ['timeline', 'Timeline'],
  ['grades', 'Submissions'],
  ['chat', 'Chat'],
  ['notes', 'Notes'],
]

/** Milliseconds between frames while playing, so an hour scrubs in about a minute. */
const FRAME_MS = 420

type Speed = '1' | '2' | '4'

const SPEEDS: { value: Speed; label: string }[] = [
  { value: '1', label: '1x' },
  { value: '2', label: '2x' },
  { value: '4', label: '4x' },
]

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
    case 'mode_changed':
      return str('mode') === 'design' ? 'Moved to the system design round' : 'Moved to the coding round'
    case 'template_loaded':
      return `Loaded ${str('label') || 'a template'} into the editor`
    case SETUP_EVENT: {
      const skipped = [
        str('fullscreen') === 'unsupported' ? 'full screen' : '',
        str('screen') === 'unsupported' ? 'screen share' : '',
      ].filter(Boolean)
      return `Passed the setup check with ${str('camera') || 'a camera'} and ${str('mic') || 'a microphone'}${
        skipped.length ? `. No ${skipped.join(' or ')} on this browser, so that check was skipped` : ''
      }`
    }
    default: {
      if (!FLAG_KINDS.has(entry.kind)) return entry.kind.replace(/_/g, ' ')
      const line = describeFlag(entry.kind, detail)
      return line.charAt(0).toUpperCase() + line.slice(1)
    }
  }
}

/**
 * A paste and a proctoring flag are the entries an interviewer scans for, so
 * they get a tinted row as well as a coloured dot on the rail.
 */
const DOT: Record<string, string> = {
  pasted: 'bg-medium',
  submitted: 'bg-easy',
  ran: 'bg-accent-1',
  problem_changed: 'bg-accent-2',
  mode_changed: 'bg-accent-2',
  template_loaded: 'bg-accent-2',
  joined: 'bg-line-strong',
  [SETUP_EVENT]: 'bg-easy',
  ...Object.fromEntries([...FLAG_KINDS].map((kind) => [kind, 'bg-hard'])),
}

const ROW: Record<string, string> = {
  pasted: 'bg-medium/10 text-ink-soft',
  ...Object.fromEntries([...FLAG_KINDS].map((kind) => [kind, 'bg-hard/8 text-hard'])),
}

/** One tint per seat, in join order. Alphas of the accents, so both themes hold. */
const SEAT_TONES = [
  'bg-accent-1/15 text-accent-1',
  'bg-brand/15 text-brand-dark',
  'bg-accent-2/15 text-accent-2',
  'bg-accent-4/15 text-accent-4',
]

/** m:ss, or h:mm:ss past the hour. */
function clock(ms: number): string {
  const total = Math.max(0, Math.round(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const pad = (value: number) => String(value).padStart(2, '0')
  return hours ? `${hours}:${pad(minutes)}:${pad(total % 60)}` : `${minutes}:${pad(total % 60)}`
}

/** Where on the scrubber a percentage sits, inset by half the native thumb so the two line up. */
const along = (percent: number) => `calc(8px + (100% - 16px) * ${percent / 100})`

/**
 * A participant's avatar. Their real one when the record carries it (a
 * signed in user's 'joined' entry, or your own profile), else the seat tint
 * with their initial, which is all a guest ever has.
 */
function Avatar({
  name,
  tone,
  profile,
  size = 28,
  className = 'h-7 w-7 text-[11px]',
}: {
  name: string
  tone: string
  profile?: Profile | null
  size?: number
  className?: string
}) {
  if (profile) return <ProfileAvatar profile={{ ...profile, name }} size={size} />
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full font-bold uppercase ${tone} ${className}`}>
      {name.trim().charAt(0) || '?'}
    </span>
  )
}

function MetaChip({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-surface px-2.5 text-[12px] font-semibold tabular-nums text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)]">
      {icon}
      {children}
    </span>
  )
}

const GLYPH = 'h-[14px] w-[14px] shrink-0'

function CalendarIcon() {
  return (
    <svg viewBox="0 0 16 16" className={`${GLYPH} text-muted`} fill="none" aria-hidden>
      <rect x="2.5" y="3.5" width="11" height="10" rx="2" stroke="currentColor" strokeWidth="1.3" />
      <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 16 16" className={`${GLYPH} text-muted`} fill="none" aria-hidden>
      <circle cx="8" cy="8" r="5.8" stroke="currentColor" strokeWidth="1.3" />
      <path d="M8 5v3.2l2 1.3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function BackIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" fill="none" aria-hidden>
      <path d="M12.5 8H3.5M7.5 4l-4 4 4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 16 16" className={GLYPH} fill="none" aria-hidden>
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

function LockIcon() {
  return (
    <svg viewBox="0 0 16 16" className={GLYPH} fill="none" aria-hidden>
      <rect x="3.5" y="7" width="9" height="6.5" rx="1.6" stroke="currentColor" strokeWidth="1.3" />
      <path d="M5.5 7V5.4a2.5 2.5 0 0 1 5 0V7" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 16 16" className="ml-0.5 h-4 w-4" fill="currentColor" aria-hidden>
      <path d="M4.5 2.9v10.2c0 .6.7 1 1.2.6l7.6-5.1c.4-.3.4-1 0-1.3L5.7 2.3c-.5-.4-1.2 0-1.2.6Z" />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="currentColor" aria-hidden>
      <rect x="3.5" y="2.5" width="3.2" height="11" rx="1" />
      <rect x="9.3" y="2.5" width="3.2" height="11" rx="1" />
    </svg>
  )
}

function StepIcon({ back = false }: { back?: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-[14px] w-[14px] ${back ? 'rotate-180' : ''}`} fill="currentColor" aria-hidden>
      <path d="M3 3.4v9.2c0 .5.6.8 1 .5l6.4-4.6c.3-.3.3-.8 0-1L4 2.9c-.4-.3-1 0-1 .5Z" />
      <rect x="11" y="3" width="2" height="10" rx="0.8" />
    </svg>
  )
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 16 16" className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" aria-hidden>
      <path d="m4.5 6.5 3.5 3.5 3.5-3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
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
  const [speed, setSpeed] = useState<Speed>('1')
  const [openSource, setOpenSource] = useState<number | null>(null)
  const [asking, setAsking] = useState(false)
  const [removing, setRemoving] = useState(false)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  const { ref: tabsRef, style: indicator, ready: indicatorReady } = useIndicator<HTMLDivElement>(
    '[aria-selected="true"]',
    tab,
  )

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
    }, FRAME_MS / Number(speed))
    return () => {
      if (timer.current) clearInterval(timer.current)
    }
  }, [playing, frames.length, speed])

  const current = frames[Math.min(frame, Math.max(frames.length - 1, 0))]
  const language = summary?.language ?? 'python'
  // Highlighted whole and then split, so a docstring that spans lines keeps
  // its colour on every one of them.
  const lines = useMemo(
    () => splitHighlighted(highlightSource(current?.text ?? '', language)),
    [current, language],
  )

  const nameOf = useMemo(() => {
    const byId = new Map((record?.participants ?? []).map((one) => [one.userId, one.displayName]))
    return (id: string | null) => (id ? byId.get(id) ?? 'Someone' : 'System')
  }, [record])

  /**
   * The avatars the record can vouch for. Nobody can read another user's
   * profile, so they come from each person's own 'joined' entry, which the
   * room writes with the avatar in it. The host reads every entry; a
   * candidate reads only their own, so for them the host falls back to the
   * tinted initial. Your own avatar is always your current profile.
   */
  const avatarOf = useMemo(() => {
    const byId = new Map<string, Profile>()
    for (const entry of record?.timeline ?? []) {
      if (entry.kind !== 'joined' || !entry.actor) continue
      if (typeof entry.detail.avatar_bg !== 'string') continue
      byId.set(entry.actor, { ...avatarFrom(entry.detail), name: String(entry.detail.name ?? '') })
    }
    if (session) byId.set(session.user.id, profileOf(session.user))
    return (id: string | null) => (id ? byId.get(id) ?? null : null)
  }, [record, session])

  const toneOf = useMemo(() => {
    const seat = new Map((record?.participants ?? []).map((one, index) => [one.userId, index]))
    return (id: string | null) => {
      const index = id ? seat.get(id) : undefined
      return index === undefined ? 'bg-surface-alt text-muted' : SEAT_TONES[index % SEAT_TONES.length]
    }
  }, [record])

  // Each graded run, pinned to the last frame written before it.
  const marks = useMemo(() => {
    const all = record?.frames ?? []
    if (!record || all.length < 2) return []
    return record.submissions.map((one) => {
      let index = 0
      for (let at = 0; at < all.length; at += 1) if (all[at].at <= one.at) index = at
      return {
        id: one.id,
        index,
        percent: (index / (all.length - 1)) * 100,
        full: one.total > 0 && one.passed === one.total,
        label: `${one.passed}/${one.total}`,
      }
    })
  }, [record])

  if (!isSupabaseConfigured || !session) {
    return (
      <div className="mx-auto max-w-[1080px] px-4 pb-16">
        <PageHeader owl="search" title="Session review" />
        <EmptyState
          owl={authState === 'syncing' ? 'coffee' : 'cool'}
          title={authState === 'syncing' ? 'Checking your session...' : 'Sign in first'}
        />
      </div>
    )
  }

  const shownAt = Math.min(frame, Math.max(frames.length - 1, 0))
  const played = frames.length > 1 ? (shownAt / (frames.length - 1)) * 100 : 100
  const elapsed = current && frames[0] ? current.at - frames[0].at : 0
  const length = frames.length > 0 ? frames[frames.length - 1].at - frames[0].at : 0

  return (
    <div className="mx-auto max-w-[1080px] px-4 pb-20">
      <div className="animate-fade-up pt-6 sm:pt-8">
        <Link
          to="/interview/history"
          className="group inline-flex items-center gap-1.5 rounded-md text-[13px] font-semibold text-muted transition-colors hover:text-ink"
        >
          <BackIcon />
          Past interviews
        </Link>
      </div>

      <PageHeader
        className="pt-2! sm:pt-3!"
        title={summary?.title ?? 'Session review'}
        actions={
          summary &&
          (asking ? (
            <>
              <span className="text-[13px] font-semibold text-hard">
                {summary.isOwner ? 'Delete for all?' : 'Remove?'}
              </span>
              <button type="button" onClick={() => setAsking(false)} className="btn-outline press h-9 px-3 text-[13px]">
                Keep
              </button>
              <button
                type="button"
                onClick={() => void remove(summary)}
                disabled={removing}
                className="btn press h-9 bg-hard px-3 text-[13px] text-surface hover:brightness-110"
              >
                {removing ? 'Working...' : summary.isOwner ? 'Delete' : 'Remove'}
              </button>
            </>
          ) : (
            // Reading a session back is where you decide it was noise, so the
            // way to throw it away is here as well as on the list.
            <button
              type="button"
              onClick={() => setAsking(true)}
              className="btn-outline press h-9 px-3 text-[13px] hover:border-hard/40 hover:bg-hard/5 hover:text-hard"
            >
              <TrashIcon />
              {summary.isOwner ? 'Delete session' : 'Remove from history'}
            </button>
          ))
        }
      />

      {(summary || (record && record.participants.length > 0)) && (
        <div className="animate-fade-up -mt-1 flex flex-wrap items-center gap-2">
          {summary && (
            <>
              <MetaChip icon={<CalendarIcon />}>{formatWhen(summary.createdAt)}</MetaChip>
              <MetaChip icon={<ClockIcon />}>
                {formatSpan(Math.max((summary.closedAt ?? summary.lastActivity) - summary.createdAt, 0))}
              </MetaChip>
              <span
                className={`inline-flex h-7 items-center rounded-full px-2.5 text-[12px] font-semibold ${
                  summary.isOwner
                    ? 'bg-brand-soft text-brand-dark'
                    : 'bg-surface text-muted shadow-[inset_0_0_0_1px_var(--color-line)]'
                }`}
              >
                {summary.isOwner ? 'Hosted' : 'Joined'}
              </span>
            </>
          )}
          {record && record.participants.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 md:ml-auto">
              {record.participants.map((one) => (
                <span
                  key={one.userId}
                  className="inline-flex h-8 items-center gap-2 rounded-full bg-surface pl-1 pr-3 shadow-[inset_0_0_0_1px_var(--color-line)]"
                >
                  <Avatar
                    name={one.displayName}
                    tone={toneOf(one.userId)}
                    profile={avatarOf(one.userId)}
                    size={24}
                    className="h-6 w-6 text-[10.5px]"
                  />
                  <span className="text-[12.5px] font-semibold text-ink">{one.displayName}</span>
                  <span className="text-[11.5px] text-muted">{one.role}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <p
          role="alert"
          className="animate-slide-in mt-4 flex items-start gap-2 rounded-xl border border-hard/30 bg-hard/5 px-3.5 py-2.5 text-[13px] leading-5 text-hard"
        >
          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-hard" aria-hidden />
          {error}
        </p>
      )}

      <div
        ref={tabsRef}
        role="tablist"
        aria-label="Session views"
        className="tabs-sliding scroll-strip relative mt-6 flex gap-1 overflow-x-auto border-b border-line"
      >
        <span aria-hidden="true" data-ready={indicatorReady} className="slide-indicator" style={indicator}>
          <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-brand" />
        </span>
        {TABS.filter(([key]) => key !== 'notes' || summary?.isOwner).map(([key, label]) => {
          const count =
            key === 'replay'
              ? frames.length
              : key === 'timeline'
                ? record?.timeline.length ?? 0
                : key === 'grades'
                  ? record?.submissions.length ?? 0
                  : key === 'chat'
                    ? record?.messages.length ?? 0
                    : null
          const on = tab === key
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => setTab(key)}
              className={`tab press inline-flex shrink-0 items-center whitespace-nowrap pb-3 ${on ? 'tab-active' : ''}`}
            >
              {label}
              {record && count !== null && (
                <span
                  className={`ml-1.5 rounded-full px-1.5 text-[11px] leading-[18px] tabular-nums ${
                    on
                      ? 'bg-ink text-surface'
                      : 'bg-surface text-muted shadow-[inset_0_0_0_1px_var(--color-line)]'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-5">
        {!record && !error && (
          <div className="card overflow-hidden" aria-busy="true" aria-label="Loading session">
            <div className="flex items-center gap-3 border-b border-line px-4 py-3">
              <div className="skeleton h-7 w-7 rounded-full" />
              <div className="skeleton h-3 w-28" />
            </div>
            <div className="space-y-3 p-5">
              {[62, 48, 71, 36, 55, 44, 68].map((width, index) => (
                <div key={index} className="skeleton h-3" style={{ width: `${width}%` }} />
              ))}
            </div>
            <div className="border-t border-line px-4 py-4">
              <div className="skeleton h-1.5 w-full rounded-full" />
            </div>
          </div>
        )}

        {record && tab === 'replay' && (
          <>
            {frames.length === 0 ? (
              <EmptyState title="No replay" />
            ) : (
              <div className="card animate-fade-up overflow-hidden">
                <div className="flex items-center gap-2.5 border-b border-line px-4 py-2.5">
                  {current && (
                    <Avatar
                      name={nameOf(current.author)}
                      tone={toneOf(current.author)}
                      profile={avatarOf(current.author)}
                    />
                  )}
                  <span className="min-w-0 truncate text-[13px] font-semibold text-ink">
                    {current ? nameOf(current.author) : ''}
                  </span>
                  <span className="ml-auto shrink-0 text-[12px] tabular-nums text-muted">
                    {current && formatWhen(current.at)}
                  </span>
                </div>

                <div className="max-h-[520px] overflow-auto bg-surface">
                  <pre className="min-w-full py-3 text-[12.5px] leading-[1.6]">
                    <code className="block font-mono">
                      {lines.map((line, index) => (
                        <span key={index} className="flex">
                          <span className="w-12 shrink-0 select-none pr-3 text-right text-muted/60">
                            {index + 1}
                          </span>
                          <span
                            className="whitespace-pre pl-3 pr-4 text-ink"
                            dangerouslySetInnerHTML={{ __html: line || ' ' }}
                          />
                        </span>
                      ))}
                    </code>
                  </pre>
                </div>

                <div className="border-t border-line bg-surface-alt/60 px-3 pb-3 pt-2 sm:px-4">
                  <div className="relative h-7">
                    <input
                      type="range"
                      min={0}
                      max={Math.max(frames.length - 1, 0)}
                      value={Math.min(frame, frames.length - 1)}
                      onChange={(event) => {
                        setPlaying(false)
                        setFrame(Number(event.target.value))
                      }}
                      className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                      aria-label="Replay position"
                    />
                    <span className="pointer-events-none absolute inset-x-2 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-line" />
                    <span
                      className="pointer-events-none absolute left-2 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-linear-to-r from-aurora-1 via-aurora-2 to-aurora-3"
                      style={{ width: `calc((100% - 16px) * ${played / 100})` }}
                    />
                    {marks.map((mark) => (
                      <button
                        key={mark.id}
                        type="button"
                        title={`Submission ${mark.label}`}
                        aria-label={`Jump to submission ${mark.label}`}
                        onClick={() => {
                          setPlaying(false)
                          setFrame(mark.index)
                        }}
                        className={`absolute top-1/2 z-20 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface transition-transform hover:scale-125 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
                          mark.full ? 'bg-easy' : 'bg-ink-soft'
                        }`}
                        style={{ left: along(mark.percent) }}
                      />
                    ))}
                    <span
                      className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface bg-ink shadow-[0_1px_4px_rgb(0_0_0/0.25)] transition-[scale,box-shadow] duration-150 peer-hover:scale-110 peer-focus-visible:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand-ring)_70%,transparent)] peer-active:scale-125"
                      style={{ left: along(played) }}
                    />
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false)
                        setFrame((at) => Math.max(0, at - 1))
                      }}
                      disabled={frames.length < 2 || shownAt <= 0}
                      aria-label="Previous frame"
                      className="btn-icon press"
                    >
                      <StepIcon back />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (frame >= frames.length - 1) setFrame(0)
                        setPlaying((on) => !on)
                      }}
                      disabled={frames.length < 2}
                      aria-label={playing ? 'Pause' : 'Play'}
                      className="btn-brand press h-11 w-11 rounded-full p-0"
                    >
                      {playing ? <PauseIcon /> : <PlayIcon />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false)
                        setFrame((at) => Math.min(frames.length - 1, at + 1))
                      }}
                      disabled={frames.length < 2 || shownAt >= frames.length - 1}
                      aria-label="Next frame"
                      className="btn-icon press"
                    >
                      <StepIcon />
                    </button>

                    <span className="ml-1.5 font-mono text-[12.5px] tabular-nums text-ink">
                      {clock(elapsed)}
                      <span className="text-muted"> / {clock(length)}</span>
                    </span>
                    <span className="ml-2 hidden text-[12px] tabular-nums text-muted sm:inline">
                      {shownAt + 1}/{frames.length}
                    </span>

                    <Segmented<Speed>
                      className="ml-auto"
                      label="Playback speed"
                      value={speed}
                      onChange={setSpeed}
                      options={SPEEDS}
                    />
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {record && tab === 'timeline' && (
          <>
            {record.timeline.length === 0 ? (
              <EmptyState title="No timeline entries" owl="checklist" />
            ) : (
              <div className="card animate-fade-up px-3 py-4 sm:px-6 sm:py-5">
                <ol className="relative">
                  <span aria-hidden="true" className="absolute bottom-4 left-[105px] top-4 w-px bg-line" />
                  {record.timeline.map((entry) => (
                    <li key={entry.id} className="relative grid grid-cols-[96px_1fr] items-start gap-x-5 py-1">
                      <span className="whitespace-nowrap pt-[7px] text-right font-mono text-[11.5px] tabular-nums text-muted">
                        {new Date(entry.at).toLocaleTimeString(undefined, {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                      <div className="relative min-w-0">
                        <span
                          aria-hidden="true"
                          className={`absolute -left-[15px] top-[12px] h-2.5 w-2.5 rounded-full ring-4 ring-surface ${
                            DOT[entry.kind] ?? 'bg-line-strong'
                          }`}
                        />
                        <p className={`rounded-xl px-3 py-1.5 text-[13px] leading-6 ${ROW[entry.kind] ?? 'text-ink-soft'}`}>
                          <span className="font-semibold text-ink">{nameOf(entry.actor)}</span> {describe(entry)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </>
        )}

        {record && tab === 'grades' && (
          <>
            {record.submissions.length === 0 ? (
              <EmptyState title="No submissions" owl="laptop" />
            ) : (
              <ol className="stagger space-y-3">
                {record.submissions.map((one, index) => {
                  const open = openSource === one.id
                  return (
                    <li key={one.id} className="card overflow-hidden">
                      <div className="flex items-center gap-4 px-4 py-3.5 sm:px-5">
                        <ScoreRing passed={one.passed} total={one.total} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="font-mono text-[11px] font-semibold text-muted">#{index + 1}</span>
                            <span className="text-[14px] font-bold text-ink">{one.byName}</span>
                            <span className="truncate text-[13px] text-ink-soft">
                              {one.problemTitle || 'Authored problem'}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[12px] tabular-nums text-muted">
                            <span>{formatWhen(one.at)}</span>
                            <span aria-hidden>·</span>
                            <span>{Math.round(one.timeMs)} ms</span>
                            {one.unrunnable > 0 && (
                              <>
                                <span aria-hidden>·</span>
                                <span className="font-semibold text-medium">{one.unrunnable} not run</span>
                              </>
                            )}
                          </div>
                        </div>
                        {one.source && (
                          <button
                            type="button"
                            onClick={() => setOpenSource(open ? null : one.id)}
                            aria-expanded={open}
                            className="btn-ghost press h-8 shrink-0 gap-1 px-2.5 text-[12px]"
                          >
                            {open ? 'Hide code' : 'Show code'}
                            <ChevronIcon open={open} />
                          </button>
                        )}
                      </div>
                      {open && (
                        <pre
                          className="animate-fade-up max-h-[400px] overflow-auto border-t border-line bg-surface-alt/60 px-5 py-4 font-mono text-[12.5px] leading-[1.6] text-ink"
                          dangerouslySetInnerHTML={{ __html: highlightSource(one.source, language) }}
                        />
                      )}
                    </li>
                  )
                })}
              </ol>
            )}
          </>
        )}

        {record && tab === 'chat' && (
          <>
            {record.messages.length === 0 ? (
              <EmptyState title="No messages" owl="music" />
            ) : (
              <div className="card animate-fade-up px-4 py-4 sm:px-6 sm:py-5">
                <ol className="space-y-1">
                  {record.messages.map((message, index) => {
                    // A run of messages from one person reads as one turn.
                    const first = index === 0 || record.messages[index - 1].userId !== message.userId
                    const sent = new Date(message.sentAt).toLocaleTimeString(undefined, {
                      hour: '2-digit',
                      minute: '2-digit',
                    })
                    return (
                      <li
                        key={message.id}
                        className={`grid grid-cols-[28px_1fr] gap-x-3 ${first && index > 0 ? 'pt-3' : ''}`}
                      >
                        {first ? (
                          <Avatar
                            name={nameOf(message.userId)}
                            tone={toneOf(message.userId)}
                            profile={avatarOf(message.userId)}
                          />
                        ) : (
                          <span />
                        )}
                        <div className="min-w-0">
                          {first && (
                            <div className="flex items-baseline gap-2">
                              <span className="text-[13px] font-semibold text-ink">{nameOf(message.userId)}</span>
                              <span className="text-[11px] tabular-nums text-muted">{sent}</span>
                            </div>
                          )}
                          <p
                            title={sent}
                            className="mt-0.5 w-fit max-w-full whitespace-pre-wrap break-words rounded-2xl rounded-tl-md bg-surface-alt px-3 py-1.5 text-[13.5px] leading-6 text-ink-soft sm:max-w-[68ch]"
                          >
                            {message.body}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ol>
              </div>
            )}
          </>
        )}

        {record && tab === 'notes' && (
          <>
            {record.notes.trim() === '' ? (
              <EmptyState title="No notes" owl="reading" />
            ) : (
              <div className="card animate-fade-up overflow-hidden">
                <p className="flex items-center gap-2 border-b border-line px-5 py-3 text-[12px] font-semibold text-muted">
                  <LockIcon />
                  Private notes
                </p>
                <Suspense fallback={<div className="skeleton m-5 h-24 rounded-lg" />}>
                  <NoteView body={record.notes} origin={summary?.createdAt} />
                </Suspense>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
