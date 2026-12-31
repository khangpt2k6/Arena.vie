import { useState } from 'react'
import type { Proctor } from '../../lib/room/proctor'
import type { Peer } from '../../lib/room/useRoomSession'
import { SetupCheck } from './SetupCheck'
import { useVeil } from '../ui/useVeil'

/**
 * What the candidate sees of the proctoring: the setup check before the room
 * opens, and a cover over the room whenever they have stepped off the rules.
 *
 * Only one card at a time, in order of what has to happen first. Fullscreen
 * comes before an acknowledgement, because the acknowledgement button is what
 * puts fullscreen back.
 */

export function ProctorGate({
  proctor,
  name,
  title,
  peers,
}: {
  proctor: Proctor
  name: string
  title: string
  peers: Peer[]
}) {
  const [pending, setPending] = useState(false)

  const act = (work: () => Promise<void>) => {
    setPending(true)
    void work().finally(() => setPending(false))
  }

  if (proctor.phase === 'intro') {
    return (
      <SetupCheck
        name={name}
        title={title}
        peers={peers}
        sharing={proctor.sharing}
        onShareScreen={() => proctor.shareScreen(true)}
        onEnter={proctor.enter}
      />
    )
  }

  if (proctor.needsScreen) {
    return (
      <Card
        eyebrow="Screen share"
        title="Share your entire screen"
        tone="bad"
        action="Share screen"
        pending={pending}
        onAction={() => act(async () => void (await proctor.shareScreen()))}
      >
        <p className="mt-2 text-[13px] leading-5 text-ink-soft">
          Pick <strong>Entire screen</strong>, not a window or tab.
        </p>
      </Card>
    )
  }

  if (proctor.needsFullscreen) {
    return (
      <Card
        eyebrow="Full screen is off"
        title="Return to full screen"
        tone="bad"
        action="Return to full screen"
        pending={pending}
        onAction={() => act(proctor.resume)}
      >
        <p className="mt-2 text-[13px] leading-5 text-ink-soft">
          The room stays covered until you are back. Leaving was logged, and your interviewer saw it.
        </p>
      </Card>
    )
  }

  if (proctor.needsCamera) {
    return (
      <Card
        eyebrow="Camera stopped"
        title="Turn your camera back on"
        tone="bad"
        action="Turn camera on"
        pending={pending}
        onAction={() => act(proctor.restoreCamera)}
      >
        <p className="mt-2 text-[13px] leading-5 text-ink-soft">
          Your camera stays on for the whole interview. It stopping was logged, and your interviewer saw it.
        </p>
        {proctor.cameraError && (
          <p className="mt-2 text-[13px] leading-5 text-hard" role="alert">
            {proctor.cameraError}
          </p>
        )}
      </Card>
    )
  }

  if (proctor.warning) {
    return (
      <Card
        eyebrow="You left the room"
        title="This was flagged"
        tone="bad"
        action="Back to interview"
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
  children?: React.ReactNode
}) {
  const veil = useVeil()
  return (
    <div ref={veil} className="proctor-veil" role="dialog" aria-modal="true" aria-labelledby="proctor-title">
      {/* The veil already drops the room to near black, so the card parts
          from it by value alone. The one cobalt on it is the button. */}
      <div className="animate-pop-in w-full max-w-md rounded-xl bg-surface p-5">
        <div className="flex items-center gap-2">
          <span className={tone === 'bad' ? 'text-hard' : 'text-ink'} aria-hidden>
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
          // Fill only, no border of its own: it takes the focus on open, and
          // a border under the room's 2px ring read as two rings.
          className="press room-focus mt-4 w-full rounded-lg bg-royal px-3 py-2 text-[13px] font-semibold text-white hover:bg-[color-mix(in_srgb,var(--color-royal)_86%,#000)] disabled:opacity-60"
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
