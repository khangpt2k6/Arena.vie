import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { isSupabaseConfigured } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { profileOf } from '../lib/profile'
import { createRoom, ensureSession, joinRoom } from '../lib/room/api'
import { rememberSeat } from '../lib/room/handle'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { SignInPanel } from '../components/SignInPanel'
import { Lamps } from '../components/dashboard/Lamps'
import { voices } from '../components/dashboard/bannerScenes'
import { useInView } from '../components/landing/motion'
import { ProblemPicker } from '../components/lobby/ProblemPicker'
import { Segmented } from '../components/ui/Segmented'
import { MODE_PARAM } from '../lib/board/mode'
import type { RoomMode } from '../lib/board/mode'
import { ProblemWheel } from '../components/leetcode/ProblemWheel'
import { ProctorChoice } from '../components/lobby/ProctorChoice'
import { PROCTOR_PARAM } from '../lib/room/proctorSetting'
import { ShuffleIcon } from '../components/leetcode/icons'

const CODE_LENGTH = 6
const CODE_HINT = 'ABC234'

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
            className={`relative grid h-14 place-items-center rounded-xl border border-input bg-surface font-mono text-[22px] font-semibold text-ink transition-[border-color,box-shadow,transform] duration-200 sm:h-16 sm:text-[26px] ${
              current
                ? 'group-focus-within:-translate-y-0.5 group-focus-within:border-brand group-focus-within:shadow-[0_0_0_3px_color-mix(in_srgb,var(--color-brand-ring)_60%,transparent)]'
                : ''
            }`}
          >
            {char ??
              (code.length === 0 ? (
                <span className={`opacity-50 ${current ? 'group-focus-within:opacity-0' : ''}`}>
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

  const lamps = useRef<HTMLDivElement>(null)
  const seen = useInView(lamps, 0.3)

  const [title, setTitle] = useState('Interview')
  // A coding round opens on a problem and the editor, a design round on the
  // board. The room can still switch later, but the host says up front what
  // the interview is.
  const [mode, setMode] = useState<RoomMode>('coding')
  const [slug, setSlug] = useState('')
  const [hostName, setHostName] = useState('')
  const [creating, setCreating] = useState(false)
  const [wheelOpen, setWheelOpen] = useState(false)
  // Open room asks about proctoring first; the room opens from the answer.
  const [askProctor, setAskProctor] = useState(false)
  const [proctorPick, setProctorPick] = useState<boolean | null>(null)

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

  const open = async (proctored: boolean) => {
    setError('')
    setCreating(true)
    setProctorPick(proctored)
    try {
      // The profile's display name, so the room shows the name that goes with
      // the avatar unless the host typed another one for this interview.
      const name = hostName.trim() || (session ? profileOf(session.user).name : 'Interviewer')
      const design = mode === 'design'
      const room = await createRoom(title, design ? null : slug || null, name)
      rememberSeat({ roomId: room.roomId, role: 'owner', displayName: name, code: room.code })
      const params = new URLSearchParams()
      if (design) params.set(MODE_PARAM, 'design')
      if (!proctored) params.set(PROCTOR_PARAM, 'off')
      const query = params.toString()
      navigate(`/interview/${room.roomId}${query ? `?${query}` : ''}`)
    } catch (problem) {
      setError((problem as Error).message)
      setAskProctor(false)
    } finally {
      setCreating(false)
      setProctorPick(null)
    }
  }

  const enter = async () => {
    setError('')
    setJoining(true)
    try {
      // A candidate arrives with a code and nothing else, so give them a
      // session first. It is anonymous: no email, no password, no wait.
      await ensureSession()
      const name = guestName.trim() || (session ? profileOf(session.user).name : 'Guest')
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

  const heading = 'font-display text-[18px] font-semibold tracking-[-0.04em] text-ink'
  const label = 'mb-1.5 block text-[12px] font-semibold text-ink-soft'

  return (
    <>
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

        <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr] lg:gap-6">
          <section aria-labelledby="join-heading" className="card card-slab animate-fade-up p-5 sm:p-7">
            {/* The banner that leads here plays this too. */}
            <div ref={lamps} aria-hidden="true" className="h-24 sm:h-32" style={{ background: 'var(--slab-lamps)' }}>
              <Lamps scene={voices} live={seen} />
            </div>
            <h2 id="join-heading" className={`mt-4 ${heading}`}>
              Join with a code
            </h2>

            <label className="group relative mt-5 block">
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
              className="btn-brand press group mt-5 h-11 w-full text-[15px] disabled:bg-white/20 disabled:text-white disabled:opacity-100"
            >
              {joining ? 'Joining...' : 'Join room'}
              {!joining && <ArrowIcon />}
            </button>
          </section>

          <section aria-labelledby="host-heading" className="card animate-fade-up flex flex-col p-5 [animation-delay:60ms] sm:p-7">
            <h2 id="host-heading" className={heading}>
              Open a room
            </h2>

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
                      placeholder={profileOf(session.user).name}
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
                        <ProblemPicker id="lobby-problem" value={slug} onChange={setSlug} />
                      </div>
                      <button
                        type="button"
                        onClick={() => setWheelOpen(true)}
                        className="btn-outline press h-11 w-11 shrink-0 p-0"
                        aria-label="Shuffle for a problem"
                        title="Lucky draw"
                      >
                        <ShuffleIcon />
                      </button>
                    </div>
                  </div>
                )}
                {/* Pushes the button to the card's foot, and still keeps a gap when
                    the form fills the card. An auto margin alone went to zero. */}
                <div className="min-h-5 flex-1" aria-hidden />
                <button
                  type="button"
                  onClick={() => setAskProctor(true)}
                  disabled={creating}
                  className="btn-brand press group h-11 w-full text-[15px]"
                >
                  {creating ? 'Opening...' : 'Open room'}
                  {!creating && <ArrowIcon />}
                </button>
              </div>
            ) : (
              <div className="mt-1">
                <p className="mb-5 text-[13px] text-muted">Hosting needs an account.</p>
                <SignInPanel compact />
              </div>
            )}
          </section>
        </div>
      </div>
      {wheelOpen && (
        <ProblemWheel
          onClose={() => setWheelOpen(false)}
          onPickBuiltin={(picked) => {
            setSlug(picked)
            setWheelOpen(false)
          }}
        />
      )}
      {askProctor && (
        <ProctorChoice
          pending={proctorPick}
          onChoose={(proctored) => void open(proctored)}
          onClose={() => setAskProctor(false)}
        />
      )}
    </>
  )
}
