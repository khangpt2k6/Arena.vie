import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { profileOf } from '../../lib/profile'
import { ensureSession, joinRoom } from '../../lib/room/api'
import { rememberSeat } from '../../lib/room/handle'
import { CODE_LENGTH } from '../../lib/room/invite'
import { CodeInput } from './CodeInput'
import { ArrowIcon } from './icons'
import { InlineError } from './parts'

/**
 * Code, name, Join. The same form sits in the lobby and on the page an invite
 * link opens, so the join itself is written once, here.
 */
export function JoinForm({
  initialCode = '',
  focus,
  warmOnMount = false,
  codeHint,
  footnote,
  className = '',
}: {
  initialCode?: string
  /**
   * Where the caret starts. Left unset in the lobby, where a phone keyboard
   * opening over the page before anybody chose a panel would be in the way.
   */
  focus?: 'code' | 'name'
  /** Somebody who opened an invite link is certainly joining, so start the session now. */
  warmOnMount?: boolean
  codeHint?: ReactNode
  footnote?: ReactNode
  className?: string
}) {
  const navigate = useNavigate()
  const { session, guest } = useAuth()

  const [code, setCode] = useState(initialCode)
  const [name, setName] = useState('')
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState('')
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

  // ensureSession is single flight and reuses a session that already exists,
  // so running this before auth has finished loading costs nothing extra.
  useEffect(() => {
    if (warmOnMount) warm()
    // Once, on arrival. Later keystrokes warm through the handlers below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const enter = async () => {
    setError('')
    setJoining(true)
    try {
      // A candidate arrives with a code and nothing else, so give them a
      // session first. It is anonymous: no email, no password, no wait.
      await ensureSession()
      // A signed in candidate goes in under their profile name, the one their
      // avatar is shown with. A guest has neither.
      const displayName = name.trim() || (session ? profileOf(session.user).name : 'Guest')
      const handle = await joinRoom(code.trim(), displayName)
      rememberSeat({
        roomId: handle.roomId,
        role: handle.role,
        displayName,
        code: code.trim().toUpperCase(),
      })
      navigate(`/interview/${handle.roomId}`)
    } catch (problem) {
      setError((problem as Error).message)
    } finally {
      setJoining(false)
    }
  }

  const complete = code.trim().length === CODE_LENGTH

  return (
    <form
      className={className}
      onSubmit={(event) => {
        event.preventDefault()
        if (complete && !joining) void enter()
      }}
    >
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor="join-code" className="text-[13px] font-semibold text-ink">
          Room code
        </label>
        {codeHint && (
          <span id="join-code-hint" className="text-[12px] text-muted">
            {codeHint}
          </span>
        )}
      </div>
      <div className="mt-2">
        <CodeInput
          id="join-code"
          value={code}
          onChange={(next) => {
            setCode(next)
            if (error) setError('')
            warm()
          }}
          invalid={Boolean(error) && !joining}
          autoFocus={focus === 'code'}
          describedBy={codeHint ? 'join-code-hint' : undefined}
        />
      </div>

      <label htmlFor="join-name" className="mt-5 block text-[13px] font-semibold text-ink">
        Your name
      </label>
      <input
        id="join-name"
        value={name}
        onChange={(event) => {
          setName(event.target.value)
          warm()
        }}
        placeholder="How the interviewer sees you"
        autoComplete="name"
        autoFocus={focus === 'name'}
        className="input mt-2 h-11 text-[15px]"
      />

      {/* Disabled reads as an empty slot rather than a faded button, so it is
          plain that the code is what is missing, not that something broke. */}
      <button
        type="submit"
        disabled={joining || !complete}
        className="btn-amber press mt-6 h-12 w-full text-[15px] disabled:border-line disabled:bg-surface-alt disabled:text-muted disabled:opacity-100"
      >
        {joining ? 'Joining...' : 'Join room'}
        {!joining && <ArrowIcon />}
      </button>

      {error && <InlineError className="mt-3">{error}</InlineError>}

      {footnote && <div className="mt-4 flex items-center justify-center gap-1.5 text-[12.5px] text-muted">{footnote}</div>}
    </form>
  )
}
