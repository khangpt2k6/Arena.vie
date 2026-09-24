import { useState } from 'react'
import type { Proctor } from '../../lib/room/proctor'

/**
 * What the candidate sees of the proctoring: the rules before the room opens,
 * and a cover over the room whenever they have stepped off them.
 *
 * Only one card at a time, in order of what has to happen first. Fullscreen
 * comes before an acknowledgement, because the acknowledgement button is what
 * puts fullscreen back.
 */

const RULES = [
  'The room runs in fullscreen. Leaving it covers the room until you come back.',
  'You share your whole screen for the interview. The interviewer sees it the whole time.',
  'Switching tabs or windows is recorded with how long you were gone.',
  'Pasting text from outside the room is blocked. Code copied inside it still pastes.',
  'Closing, reloading and following links out of the room are blocked.',
  'Every one of these is shown to the interviewer as it happens.',
]

export function ProctorGate({ proctor }: { proctor: Proctor }) {
  const [pending, setPending] = useState(false)

  const act = (work: () => Promise<void>) => {
    setPending(true)
    void work().finally(() => setPending(false))
  }

  if (proctor.phase === 'intro') {
    return (
      <Card
        eyebrow="Proctored interview"
        title="Before you start"
        action={document.fullscreenEnabled ? 'Enter fullscreen and start' : 'Start the interview'}
        pending={pending}
        onAction={() => act(proctor.begin)}
      >
        <ul className="mt-3 space-y-1.5">
          {RULES.map((rule) => (
            <li key={rule} className="flex gap-2 text-[13px] leading-5 text-ink-soft">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
              {rule}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[12px] leading-5 text-muted">
          The call is separate: join it with the microphone from the panel on the right once you
          are in.
        </p>
      </Card>
    )
  }

  if (proctor.needsScreen) {
    return (
      <Card
        eyebrow="Share your screen"
        title="Share your entire screen to carry on"
        tone="bad"
        action="Share the whole screen"
        pending={pending}
        onAction={() => act(proctor.shareScreen)}
      >
        <p className="mt-2 text-[13px] leading-5 text-ink-soft">
          Pick <strong>Entire screen</strong> in the browser prompt, not a window or a tab. A window
          or a single tab is not enough and the room stays covered. Stopping the share covers it
          again, and both are recorded.
        </p>
      </Card>
    )
  }

  if (proctor.needsFullscreen) {
    return (
      <Card
        eyebrow="Fullscreen is off"
        title="Go back to fullscreen to carry on"
        tone="bad"
        action="Return to fullscreen"
        pending={pending}
        onAction={() => act(proctor.resume)}
      >
        <p className="mt-2 text-[13px] leading-5 text-ink-soft">
          The room stays covered until you do. Leaving fullscreen was recorded, and the interviewer
          can see it.
        </p>
      </Card>
    )
  }

  if (proctor.warning) {
    return (
      <Card
        eyebrow="You left the room"
        title="This was flagged"
        tone="bad"
        action="Back to the interview"
        pending={pending}
        onAction={() => act(proctor.resume)}
      >
        <p className="mt-2 text-[13px] leading-5 text-ink-soft">{proctor.warning}</p>
      </Card>
    )
  }

  return null
}

function Card({
  eyebrow,
  title,
  tone,
  action,
  pending,
  onAction,
  children,
}: {
  eyebrow: string
  title: string
  tone?: 'bad'
  action: string
  pending: boolean
  onAction: () => void
  children: React.ReactNode
}) {
  return (
    <div className="proctor-veil" role="dialog" aria-modal="true" aria-labelledby="proctor-title">
      <div className="animate-pop-in w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-[0_18px_48px_rgb(0_0_0/0.35)]">
        <div className="flex items-center gap-2">
          <span className={tone === 'bad' ? 'text-hard' : 'text-brand'} aria-hidden>
            <ShieldIcon />
          </span>
          <span className={`room-eyebrow ${tone === 'bad' ? 'text-hard' : 'text-muted'}`}>
            {eyebrow}
          </span>
        </div>
        <h2 id="proctor-title" className="mt-2 text-[17px] font-semibold text-ink">
          {title}
        </h2>
        {children}
        <button
          type="button"
          onClick={onAction}
          disabled={pending}
          autoFocus
          className="press room-focus mt-4 w-full rounded-lg border border-brand bg-brand px-3 py-2 text-[13px] font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          {action}
        </button>
      </div>
    </div>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 1.5 13 3.4v4.1c0 3.1-2.1 5.6-5 7-2.9-1.4-5-3.9-5-7V3.4z" />
      <path d="m5.7 8 1.6 1.6L10.5 6.4" />
    </svg>
  )
}
