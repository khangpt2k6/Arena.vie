import { useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isSupabaseConfigured } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { createRoom, ensureSession, joinRoom } from '../lib/room/api'
import { rememberSeat } from '../lib/room/handle'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { Sparkle } from '../components/brand/Sparkle'
import { ProblemPicker } from '../components/lobby/ProblemPicker'
import { Segmented } from '../components/ui/Segmented'
import { MODE_PARAM } from '../lib/board/mode'
import type { RoomMode } from '../lib/board/mode'
import type { ImportRequest } from '../../supabase/functions/_shared/leetcode'
import { openImportedRoom } from '../lib/room/leetcode'
import { ProblemWheel, type LeetDifficulty } from '../components/leetcode/ProblemWheel'
import { LeetCodeImport, type ReadyImport } from '../components/leetcode/LeetCodeImport'
import { ScrapeIcon, WheelIcon } from '../components/leetcode/icons'

const CODE_LENGTH = 6
const CODE_HINT = 'ABC234'

// The orbit behind the two cards, in the 1120 x 420 stage it is drawn in.
const STAGE_ORBIT = "path('M20 210 A540 190 0 1 0 1100 210 A540 190 0 1 0 20 210')"

function KeyIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" aria-hidden>
      <circle cx="7" cy="10" r="3.6" stroke="currentColor" strokeWidth="1.7" />
      <path d="M10.6 10h6.4m-2 0v2.6m-2.3-2.6v1.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

function DoorIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-[18px] w-[18px]" fill="none" aria-hidden>
      <path d="M5 17V4.5c0-.6.4-1 1-1h8c.6 0 1 .4 1 1V17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M3 17h14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="12" cy="10.5" r="1" fill="currentColor" />
    </svg>
  )
}

function LockIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="none" aria-hidden>
      <rect x="4.5" y="8.5" width="11" height="8" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7 8.5V6.5a3 3 0 0 1 6 0v2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" fill="none" aria-hidden>
      <path d="M3 8h9.5M8.5 4l4 4-4 4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function GuideIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-[15px] w-[15px]" fill="none" aria-hidden>
      <path d="M8 2.5a5.5 5.5 0 1 0 5.5 5.5H8V2.5Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M10.2 1.8a4.2 4.2 0 0 1 4 4h-4v-4Z" fill="currentColor" />
    </svg>
  )
}

function HistoryIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-[15px] w-[15px]" fill="none" aria-hidden>
      <path d="M2.8 8a5.2 5.2 0 1 0 1.5-3.7M2.5 2.5v2.4h2.4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M8 5.2V8l2 1.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** The six boxes the code is typed into. One real input lies over them, so paste and autofill behave. */
function CodeSlots({ code }: { code: string }) {
  const at = Math.min(code.length, CODE_LENGTH - 1)
  return (
    <span className="grid grid-cols-6 gap-1.5 sm:gap-2" aria-hidden="true">
      {Array.from({ length: CODE_LENGTH }, (_, index) => {
        const char = code[index]
        const current = index === at
        return (
          <span
            key={index}
            className={`relative grid h-14 place-items-center rounded-xl border bg-surface font-mono text-[22px] font-semibold text-ink shadow-[inset_0_-2px_0_var(--color-surface-alt)] transition-[border-color,box-shadow,transform] duration-200 sm:h-16 sm:text-[26px] ${
              char ? 'border-line-strong' : 'border-line'
            } ${
              current
                ? 'group-focus-within:-translate-y-0.5 group-focus-within:border-brand group-focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brand-ring)_60%,transparent)]'
                : ''
            }`}
          >
            {char ??
              (code.length === 0 ? (
                <span className={`text-line-strong ${current ? 'group-focus-within:opacity-0' : ''}`}>
                  {CODE_HINT[index]}
                </span>
              ) : (
                ''
              ))}
            {current && !char && (
              <span className="absolute opacity-0 group-focus-within:opacity-100">
                <span className="block h-7 w-[2px] animate-pulse rounded-full bg-brand" />
              </span>
            )}
          </span>
        )
      })}
    </span>
  )
}

export function InterviewLobbyPage() {
  const navigate = useNavigate()
  const { session, guest } = useAuth()

  const [title, setTitle] = useState('Interview')
  // A coding round opens on a problem and the editor, a design round on the
  // board. The room can still switch later, but the host says up front what
  // the interview is.
  const [mode, setMode] = useState<RoomMode>('coding')
  const [slug, setSlug] = useState('')
  const [hostName, setHostName] = useState('')
  const [creating, setCreating] = useState(false)
  const [imported, setImported] = useState<ReadyImport | null>(null)
  const [wheelOpen, setWheelOpen] = useState(false)
  // Non-null while the import modal is open. The counter remounts it fresh each time.
  const [importRequest, setImportRequest] = useState<ImportRequest | null>(null)
  const [importKey, setImportKey] = useState(0)
  const openImport = (request: ImportRequest) => {
    setImportKey((value) => value + 1)
    setImportRequest(request)
  }

  const [code, setCode] = useState('')
  const [guestName, setGuestName] = useState('')
  const [joining, setJoining] = useState(false)
  const warming = useRef(false)

  /**
   * Get a session before the join, not during it.
   *
   * Signing in mid submit turns one click into a sign in round trip plus an
   * rpc, and the auth state change lands in the middle of it. Warming up on
   * the first keystroke makes the button a single fast call, and it costs an
   * anonymous user only for somebody who actually starts typing a code.
   */
  const warm = () => {
    if (warming.current || session || guest) return
    warming.current = true
    void ensureSession().catch(() => {
      warming.current = false
    })
  }

  const [error, setError] = useState('')

  if (!isSupabaseConfigured) {
    return (
      <div className="mx-auto max-w-[1040px] px-4 pb-16">
        <PageHeader title="Interview rooms" />
        <EmptyState title="No backend configured" />
      </div>
    )
  }

  const open = async () => {
    setError('')
    setCreating(true)
    try {
      const name = hostName.trim() || session?.user.email?.split('@')[0] || 'Interviewer'
      const design = mode === 'design'
      const room =
        imported && !design
          ? await openImportedRoom({ title, displayName: name, problem: imported.problem, cases: imported.cases })
          : await createRoom(title, design ? null : slug || null, name)
      rememberSeat({ roomId: room.roomId, role: 'owner', displayName: name, code: room.code })
      navigate(`/interview/${room.roomId}${design ? `?${MODE_PARAM}=design` : ''}`)
    } catch (problem) {
      setError((problem as Error).message)
    } finally {
      setCreating(false)
    }
  }

  const enter = async () => {
    setError('')
    setJoining(true)
    try {
      // A candidate arrives with a code and nothing else, so give them a
      // session first. It is anonymous: no email, no password, no wait.
      await ensureSession()
      const name = guestName.trim() || 'Guest'
      const handle = await joinRoom(code.trim(), name)
      rememberSeat({
        roomId: handle.roomId,
        role: handle.role,
        displayName: name,
        code: code.trim().toUpperCase(),
      })
      navigate(`/interview/${handle.roomId}`)
    } catch (problem) {
      setError((problem as Error).message)
    } finally {
      setJoining(false)
    }
  }

  const label = 'mb-1.5 block text-[12px] font-semibold text-ink-soft'

  return (
    <div className="overflow-x-clip">
      <div className="mx-auto max-w-[1040px] px-4 pb-20">
        <PageHeader
          title="Interview rooms"
          actions={
            <>
              <Link to="/guide" className="btn-outline press h-9 px-3 text-[13px]">
                <GuideIcon />
                Scoring guide
              </Link>
              <Link to="/interview/history" className="btn-outline press h-9 px-3 text-[13px]">
                <HistoryIcon />
                Past interviews
              </Link>
            </>
          }
        />

        {error && (
          <p
            role="alert"
            className="animate-slide-in mb-4 flex items-start gap-2 rounded-xl border border-hard/30 bg-hard/5 px-3.5 py-2.5 text-[13px] leading-5 text-hard"
          >
            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-hard" aria-hidden />
            {error}
          </p>
        )}

        <div className="relative lg:pb-12 lg:pt-14">
          {/* The two doors sit inside one orbit, the wordmark's ring at room scale. */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 hidden h-[420px] w-[1120px] -translate-x-1/2 -translate-y-1/2 -rotate-[5deg] lg:block"
            aria-hidden="true"
          >
            <svg viewBox="0 0 1120 420" className="absolute inset-0 h-full w-full overflow-visible">
              <defs>
                <linearGradient id="lobby-orbit" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="var(--color-aurora-1)" />
                  <stop offset="0.55" stopColor="var(--color-aurora-3)" />
                  <stop offset="1" stopColor="var(--color-aurora-4)" />
                </linearGradient>
              </defs>
              <ellipse
                cx="560"
                cy="210"
                rx="540"
                ry="190"
                fill="none"
                stroke="url(#lobby-orbit)"
                strokeOpacity="0.55"
                strokeWidth="1.5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="0.5 1.5"
                className="animate-dash-flow"
                style={{ '--dash-dur': '90s' } as CSSProperties}
              />
            </svg>
            <span
              className="animate-orbit absolute left-0 top-0 h-2.5 w-2.5 rounded-full bg-linear-to-br from-aurora-1 to-aurora-3 shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-aurora-2)_22%,transparent),0_0_14px_color-mix(in_srgb,var(--color-aurora-2)_60%,transparent)]"
              style={{ offsetPath: STAGE_ORBIT, '--orbit-dur': '26s' } as CSSProperties}
            />
            <Sparkle size={22} className="absolute left-[97%] top-[44%] text-brand" />
            <Sparkle size={10} delay={2.1} duration={2.6} className="absolute left-[66%] top-[96%] text-brand" />
          </div>

          <div className="stagger relative grid gap-4 lg:grid-cols-2 lg:gap-7">
            <section
              aria-labelledby="join-heading"
              className="card relative overflow-hidden p-5 sm:p-7"
            >
              <div
                className="pointer-events-none absolute -left-24 -top-28 h-72 w-72 rounded-full bg-[radial-gradient(closest-side,var(--color-brand-soft),transparent)]"
                aria-hidden="true"
              />
              <div className="relative">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]">
                    <KeyIcon />
                  </span>
                  <h2 id="join-heading" className="text-[17px] font-bold text-ink">
                    Join with a code
                  </h2>
                  <Sparkle size={13} delay={0.6} className="ml-auto text-brand lg:hidden" />
                </div>

                <label className="group relative mt-6 block">
                  <input
                    value={code}
                    onChange={(event) => {
                      setCode(event.target.value.toUpperCase())
                      warm()
                    }}
                    placeholder={CODE_HINT}
                    maxLength={CODE_LENGTH}
                    autoCapitalize="characters"
                    autoComplete="off"
                    spellCheck={false}
                    aria-label="Room code"
                    className="absolute inset-0 z-10 h-full w-full cursor-text bg-transparent text-[16px] text-transparent caret-transparent outline-none placeholder:text-transparent selection:bg-transparent"
                  />
                  <CodeSlots code={code} />
                </label>

                <label className="mt-5 block">
                  <span className={label}>Your name</span>
                  <input
                    value={guestName}
                    onChange={(event) => setGuestName(event.target.value)}
                    placeholder="Guest"
                    className="input"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => void enter()}
                  disabled={joining || code.trim().length < CODE_LENGTH}
                  className="btn-amber press group mt-5 h-11 w-full text-[15px] disabled:border-line disabled:bg-surface-alt disabled:text-muted disabled:opacity-100"
                >
                  {joining ? 'Joining...' : 'Join room'}
                  {!joining && <ArrowIcon />}
                </button>
              </div>
            </section>

            <section aria-labelledby="host-heading" className="card relative flex flex-col p-5 sm:p-7">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-surface-alt text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)]">
                  <DoorIcon />
                </span>
                <h2 id="host-heading" className="text-[17px] font-bold text-ink">
                  Open a room
                </h2>
              </div>

              {session ? (
                <div className="mt-6 flex flex-1 flex-col">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className={label}>Title</span>
                      <input
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        placeholder="Interview"
                        className="input"
                      />
                    </label>
                    <label className="block">
                      <span className={label}>Your name</span>
                      <input
                        value={hostName}
                        onChange={(event) => setHostName(event.target.value)}
                        placeholder={session.user.email?.split('@')[0] || 'Interviewer'}
                        className="input"
                      />
                    </label>
                  </div>
                  <div className="mt-4">
                    <span className={`block ${label}`}>Interview type</span>
                    <Segmented<RoomMode>
                      label="Interview type"
                      value={mode}
                      onChange={setMode}
                      options={[
                        { value: 'coding', label: 'Coding' },
                        { value: 'design', label: 'System design' },
                      ]}
                    />
                  </div>
                  {mode === 'coding' && (
                    <div className="mt-4">
                      <label htmlFor="lobby-problem" className={`block ${label}`}>
                        Problem
                      </label>
                      <div className="flex gap-2">
                        <div className="min-w-0 flex-1">
                          {imported ? (
                            <div className="input flex h-11 items-center gap-2">
                              <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand-dark">
                                LeetCode
                              </span>
                              <span className="min-w-0 flex-1 truncate text-[14px] text-ink">
                                {imported.problem.frontendId}. {imported.problem.title}
                              </span>
                              <button
                                type="button"
                                onClick={() => setImported(null)}
                                className="btn-ghost press -mr-1 h-7 w-7 shrink-0 text-[16px]"
                                aria-label="Clear imported problem"
                              >
                                {'×'}
                              </button>
                            </div>
                          ) : (
                            <ProblemPicker id="lobby-problem" value={slug} onChange={setSlug} />
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setWheelOpen(true)}
                          className="btn-outline press h-11 w-11 shrink-0 p-0"
                          aria-label="Spin for a problem"
                          title="Spin"
                        >
                          <WheelIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() => openImport({ query: '' })}
                          className="btn-outline press h-11 w-11 shrink-0 p-0"
                          aria-label="Import from LeetCode"
                          title="LeetCode"
                        >
                          <ScrapeIcon />
                        </button>
                      </div>
                    </div>
                  )}
                  {/* Pushes the button to the card's foot, and still keeps a gap when
                      the form fills the card. An auto margin alone went to zero. */}
                  <div className="min-h-5 flex-1" aria-hidden />
                  <button
                    type="button"
                    onClick={() => void open()}
                    disabled={creating}
                    className="btn-brand press group h-11 w-full text-[15px]"
                  >
                    {creating ? 'Opening...' : 'Open room'}
                    {!creating && <ArrowIcon />}
                  </button>
                </div>
              ) : (
                <div className="mt-6 flex flex-1 flex-col items-center justify-center gap-3 rounded-xl border border-line bg-surface-alt/60 px-4 py-10 text-center">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-surface text-muted shadow-[inset_0_0_0_1px_var(--color-line)]">
                    <LockIcon />
                  </span>
                  <p className="text-[14px] font-semibold text-ink-soft">Sign in to open a room.</p>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
      {wheelOpen && (
        <ProblemWheel
          onClose={() => setWheelOpen(false)}
          onPickBuiltin={(picked) => {
            setImported(null)
            setSlug(picked)
            setWheelOpen(false)
          }}
          onPickLeetCode={(difficulty: LeetDifficulty) => {
            setWheelOpen(false)
            openImport({ random: true, difficulty })
          }}
        />
      )}
      {importRequest && (
        <LeetCodeImport
          key={importKey}
          request={importRequest}
          onClose={() => setImportRequest(null)}
          onUse={(ready) => {
            setImported(ready)
            setSlug('')
            setImportRequest(null)
          }}
        />
      )}
    </div>
  )
}
