import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../lib/auth'
import { profileOf } from '../../lib/profile'
import { createRoom } from '../../lib/room/api'
import { rememberSeat } from '../../lib/room/handle'
import { inviteLink } from '../../lib/room/invite'
import { Owl } from '../Owl'
import { SignInPanel } from '../SignInPanel'
import { ArrowIcon, CheckIcon, CopyIcon } from './icons'
import { Eyebrow, Field, InlineError } from './parts'
import { ProblemPicker } from './ProblemPicker'

export interface OpenedRoom {
  roomId: string
  code: string
}

/**
 * The interviewer's door, as a short sequence rather than a redirect: open the
 * room, get the link in hand, then walk in. Going straight into the room used
 * to leave the host hunting for the code while the candidate waited.
 *
 * Quieter than the join panel on purpose: plain surface, ink button, and the
 * three step strip on top. Opening a room still takes a real account, so a
 * signed out visitor or a guest from an earlier room gets the sign in instead.
 */
export function HostPanel({ className = '' }: { className?: string }) {
  const { session } = useAuth()
  const [opened, setOpened] = useState<OpenedRoom | null>(null)

  return (
    <section
      aria-labelledby="host-title"
      className={`rounded-[20px] border border-line bg-surface shadow-card ${className}`}
    >
      {/* No overflow clip on the section: the problem picker's panel has to
          be free to hang past the card's edge. The strip rounds itself. */}
      <div className="rounded-t-[19px] border-b border-line bg-surface-alt/60 px-5 py-3 sm:px-6">
        <FlowSteps current={opened ? 1 : 0} />
      </div>
      <div className="p-5 sm:p-6">
        {opened ? (
          <RoomReady room={opened} />
        ) : session ? (
          <HostForm onOpened={setOpened} />
        ) : (
          <>
            <HostHeading subtitle="Sign in to open a room." />
            <div className="mt-5">
              <SignInPanel compact />
            </div>
          </>
        )}
      </div>
    </section>
  )
}

function HostHeading({ subtitle }: { subtitle: string }) {
  return (
    <div>
      <Eyebrow>Interviewers</Eyebrow>
      <h2 id="host-title" className="mt-3 text-[18px] font-bold leading-7 tracking-[-0.015em] text-ink">
        Host an interview
      </h2>
      <p className="mt-0.5 text-[13.5px] leading-5 text-muted">{subtitle}</p>
    </div>
  )
}

function HostForm({ onOpened }: { onOpened: (room: OpenedRoom) => void }) {
  const { session } = useAuth()
  const [title, setTitle] = useState('Interview')
  const [slug, setSlug] = useState('')
  const [hostName, setHostName] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')

  const fallbackName = session ? profileOf(session.user).name : 'Interviewer'

  const open = async () => {
    setError('')
    setCreating(true)
    try {
      const name = hostName.trim() || fallbackName
      const room = await createRoom(title, slug || null, name)
      rememberSeat({ roomId: room.roomId, role: 'owner', displayName: name, code: room.code })
      // Not into the room yet. The link is the thing the host needs next.
      onOpened({ roomId: room.roomId, code: room.code })
    } catch (problem) {
      setError((problem as Error).message)
    } finally {
      setCreating(false)
    }
  }

  return (
    <>
      <HostHeading subtitle="Pick a problem, then send the link." />
      <form
        className="mt-5 space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          if (!creating) void open()
        }}
      >
        <Field id="host-room-title" label="Room title">
          <input
            id="host-room-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Interview"
            className="input h-11"
          />
        </Field>
        <Field id="host-name" label="Your name">
          <input
            id="host-name"
            value={hostName}
            onChange={(event) => setHostName(event.target.value)}
            placeholder={fallbackName}
            autoComplete="name"
            className="input h-11"
          />
        </Field>
        <Field id="host-problem" label="Problem">
          <ProblemPicker id="host-problem" value={slug} onChange={setSlug} />
        </Field>

        <button type="submit" disabled={creating} className="btn-brand press h-11 w-full">
          {creating ? 'Opening...' : 'Open room'}
        </button>
        {error && <InlineError>{error}</InlineError>}
      </form>
    </>
  )
}

/**
 * The step between opening a room and walking into it.
 *
 * The link is the loud part, because it is the one thing the candidate needs
 * and the one thing the host cannot easily find once the call has started.
 */
export function RoomReady({ room }: { room: OpenedRoom }) {
  const navigate = useNavigate()
  const link = inviteLink(room.code)
  const field = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState(false)

  // A link is wider than the field on every screen, and the end is the part
  // worth seeing: it is where the code is. Show that end rather than https.
  useEffect(() => {
    const element = field.current
    if (element) element.scrollLeft = element.scrollWidth
  }, [link])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // No clipboard over plain http on a LAN address. Selecting the link
      // leaves the copy one keystroke away instead of failing silently.
      field.current?.select()
    }
  }

  return (
    <div className="animate-fade-up">
      <div className="relative min-h-[132px] pr-[96px]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-2.5 py-1 text-[11.5px] font-semibold text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
          Room open
        </span>
        <h2 id="host-title" className="mt-3 text-[20px] font-bold leading-7 tracking-[-0.015em] text-ink">
          Room ready
        </h2>
        <p className="mt-0.5 text-[13.5px] leading-5 text-muted">Send the link to your candidate.</p>
        {/* Stands on the code card's top edge, guarding the room it just opened. */}
        <Owl mood="warrior" size={92} className="absolute -bottom-1 right-1" />
      </div>

      <div className="relative z-10 rounded-2xl border border-line-strong bg-surface-alt px-4 pb-4 pt-3 text-center">
        <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">Room code</span>
        <p className="mt-1 select-all pl-[0.2em] font-mono text-[32px] font-bold leading-10 tracking-[0.2em] text-ink sm:text-[36px]">
          {room.code}
        </p>
      </div>

      <label htmlFor="invite-link" className="mt-5 block text-[13px] font-semibold text-ink">
        Invite link
      </label>
      <div className="mt-2 flex gap-2">
        <input
          ref={field}
          id="invite-link"
          readOnly
          value={link}
          onFocus={(event) => event.target.select()}
          className="input h-11 min-w-0 flex-1 font-mono text-[12.5px] text-ink-soft"
        />
        <button
          type="button"
          onClick={() => void copy()}
          className={`btn-outline press h-11 w-[96px] shrink-0 ${copied ? 'border-brand! text-ink!' : ''}`}
        >
          {copied ? <CheckIcon className="animate-pop-in text-brand-dark" /> : <CopyIcon />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Invite link copied' : ''}
      </span>

      <button
        type="button"
        onClick={() => navigate(`/interview/${room.roomId}`)}
        className="btn-amber press mt-5 h-12 w-full text-[15px]"
      >
        Enter room
        <ArrowIcon />
      </button>
    </div>
  )
}

const STEPS: { long: string; short: string }[] = [
  { long: 'Open a room', short: 'Open' },
  { long: 'Share the link', short: 'Share' },
  { long: 'Interview', short: 'Interview' },
]

/** Open, share, interview. A map of where the host is, not instructions. */
export function FlowSteps({ current }: { current: number }) {
  return (
    <ol aria-label="Hosting steps" className="flex items-center gap-2 text-[12px] font-semibold">
      {STEPS.map((step, index) => {
        const done = index < current
        const now = index === current
        return (
          <li key={step.long} aria-current={now ? 'step' : undefined} className="flex min-w-0 items-center gap-2">
            <span
              className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10.5px] font-bold transition-colors duration-200 ${
                done
                  ? 'bg-brand text-on-brand'
                  : now
                    ? 'bg-brand-soft text-ink shadow-[inset_0_0_0_1.5px_var(--color-brand)]'
                    : 'bg-surface text-muted shadow-[inset_0_0_0_1px_var(--color-line-strong)]'
              }`}
            >
              {done ? <CheckIcon size={11} className="animate-pop-in" /> : index + 1}
            </span>
            <span className={`truncate ${now ? 'text-ink' : done ? 'text-ink-soft' : 'text-muted'}`}>
              <span className="sm:hidden">{step.short}</span>
              <span className="hidden sm:inline">{step.long}</span>
            </span>
            {index < STEPS.length - 1 && (
              <span aria-hidden="true" className={`h-px w-4 shrink-0 sm:w-7 ${done ? 'bg-brand' : 'bg-line-strong'}`} />
            )}
          </li>
        )
      })}
    </ol>
  )
}
