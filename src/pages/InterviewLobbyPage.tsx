import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { problems } from '../problems'
import { isSupabaseConfigured } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { createRoom, ensureSession, joinRoom } from '../lib/room/api'
import { rememberSeat } from '../lib/room/handle'

export function InterviewLobbyPage() {
  const navigate = useNavigate()
  const { session, guest } = useAuth()

  const [title, setTitle] = useState('Interview')
  const [slug, setSlug] = useState('')
  const [hostName, setHostName] = useState('')
  const [creating, setCreating] = useState(false)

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
      <div className="mx-auto max-w-[720px] px-4 py-10">
        <h1 className="text-lg font-semibold tracking-tight text-ink">Interview rooms</h1>
        <p className="mt-2 text-[13px] leading-6 text-muted">
          This build has no Supabase credentials, and a shared room needs a server to carry the
          document between people. Everything else in the app works without one.
        </p>
      </div>
    )
  }

  const open = async () => {
    setError('')
    setCreating(true)
    try {
      const name = hostName.trim() || session?.user.email?.split('@')[0] || 'Interviewer'
      const room = await createRoom(title, slug || null, name)
      rememberSeat({ roomId: room.roomId, role: 'owner', displayName: name, code: room.code })
      navigate(`/interview/${room.roomId}`)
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

  return (
    <div className="mx-auto max-w-[880px] px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-ink">Interview rooms</h1>
          <p className="mt-1 max-w-[62ch] text-[13px] leading-6 text-muted">
            Up to four people share one editor. Everyone types at once and nothing is lost: the
            document is a CRDT, so edits merge whatever order they arrive in. Every session is
            recorded, so you can replay it afterwards.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/guide"
            className="press rounded-lg border border-line px-3 py-2 text-[13px] font-medium text-ink-soft hover:bg-surface-alt"
          >
            How the hour is scored
          </Link>
          <Link
            to="/interview/history"
            className="press rounded-lg border border-line px-3 py-2 text-[13px] font-medium text-ink-soft hover:bg-surface-alt"
          >
            Past interviews
          </Link>
        </div>
      </div>

      {error && (
        <p className="animate-slide-in mt-4 rounded-lg border border-hard/40 bg-hard/5 px-3 py-2 text-[13px] text-hard">
          {error}
        </p>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="text-sm font-semibold text-ink">Join with a code</h2>
          <p className="mt-1 text-xs leading-5 text-muted">
            No account needed. Enter the six characters the interviewer read out.
          </p>
          <div className="mt-4 space-y-2">
            <input
              value={code}
              onChange={(event) => {
                setCode(event.target.value.toUpperCase())
                warm()
              }}
              placeholder="ABC234"
              maxLength={6}
              autoCapitalize="characters"
              className="w-full rounded-lg border border-line bg-surface-alt px-3 py-2 text-center font-mono text-lg tracking-[0.3em] text-ink outline-none focus:border-brand"
            />
            <input
              value={guestName}
              onChange={(event) => setGuestName(event.target.value)}
              placeholder="Your name"
              className="w-full rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm text-ink outline-none focus:border-brand"
            />
            <button
              type="button"
              onClick={() => void enter()}
              disabled={joining || code.trim().length < 6}
              className="press w-full rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {joining ? 'Joining...' : 'Join room'}
            </button>
          </div>
        </section>

        <section className="card p-5">
          <h2 className="text-sm font-semibold text-ink">Open a room</h2>
          {session ? (
            <>
              <p className="mt-1 text-xs leading-5 text-muted">
                You get a code to pass on. Four seats, including yours.
              </p>
              <div className="mt-4 space-y-2">
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Interview"
                  className="w-full rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm text-ink outline-none focus:border-brand"
                />
                <input
                  value={hostName}
                  onChange={(event) => setHostName(event.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm text-ink outline-none focus:border-brand"
                />
                <select
                  value={slug}
                  onChange={(event) => setSlug(event.target.value)}
                  className="w-full cursor-pointer rounded-lg border border-line bg-surface-alt px-3 py-2 text-sm text-ink-soft outline-none focus:border-brand"
                >
                  <option value="">Blank editor</option>
                  {problems.map((problem) => (
                    <option key={problem.slug} value={problem.slug}>
                      {problem.title} · {problem.difficulty}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void open()}
                  disabled={creating}
                  className="press w-full rounded-lg border border-line px-3 py-2 text-sm font-medium text-ink-soft hover:bg-surface-alt disabled:opacity-50"
                >
                  {creating ? 'Opening...' : 'Open room'}
                </button>
              </div>
              <p className="mt-2 text-[11px] leading-4 text-muted">
                You can swap the problem, or clear it back to a blank editor, once everyone is in.
              </p>
            </>
          ) : (
            <p className="mt-1 text-xs leading-5 text-muted">
              Opening a room needs an account, so the room has an owner who can close it. Sign in
              from the menu at the top right. Joining a room needs nothing.
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
