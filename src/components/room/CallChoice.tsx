import { useVeil } from '../ui/useVeil'
/**
 * The question asked once on the way into a room: talk here, or somewhere
 * else.
 *
 * Plenty of interviews already run on Google Meet or Zoom, and a second call
 * in the sidebar is then four tiles of nobody plus a mic prompt nobody wants.
 * Saying "elsewhere" folds the call panel down to its header, which is also
 * the way back.
 *
 * Remembered per room, in localStorage, so a refresh does not ask again and
 * the next interview does.
 */

export type CallMode = 'arena' | 'elsewhere'

const KEY = 'oop-arena.room-call.v1'

export function recallCallMode(roomId: string): CallMode | null {
  try {
    const raw = localStorage.getItem(KEY + ':' + roomId)
    return raw === 'arena' || raw === 'elsewhere' ? raw : null
  } catch {
    return null
  }
}

export function rememberCallMode(roomId: string, mode: CallMode): void {
  try {
    localStorage.setItem(KEY + ':' + roomId, mode)
  } catch {
    // Blocked storage just means the question comes back on a refresh.
  }
}

export function CallChoice({ onChoose }: { onChoose: (mode: CallMode) => void }) {
  const veil = useVeil()
  return (
    <div ref={veil} className="proctor-veil" role="dialog" aria-modal="true" aria-labelledby="call-choice-title">
      <div className="animate-pop-in w-full max-w-md rounded-xl bg-surface p-5">
        <span className="room-eyebrow text-muted">Voice and video</span>
        <h2 id="call-choice-title" className="mt-2 text-[17px] font-semibold text-ink">
          Use the Arena.vie call?
        </h2>
        <p className="mt-2 text-[13px] leading-5 text-ink-soft">
          Talk here and you join straight away with your mic and camera. Your browser asks for them
          once. Already on Google Meet, Zoom or another app? Hide the call. You can switch later
          from the Call header.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => onChoose('arena')}
            autoFocus
            className="press room-focus flex w-full items-center justify-center gap-1.5 rounded-lg bg-royal px-3 py-2 text-[13px] font-semibold text-white hover:bg-[color-mix(in_srgb,var(--color-royal)_86%,#000)]"
          >
            <MicIcon />
            Use Arena.vie mic and camera
          </button>
          <button
            type="button"
            onClick={() => onChoose('elsewhere')}
            className="press room-focus w-full rounded-lg border border-line bg-surface px-3 py-2 text-[13px] font-semibold text-ink hover:bg-(--room-hover)"
          >
            I'm on another app, hide the call
          </button>
        </div>
      </div>
    </div>
  )
}

function MicIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="6" y="1.5" width="4" height="7" rx="2" />
      <path d="M3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2.5" />
    </svg>
  )
}
