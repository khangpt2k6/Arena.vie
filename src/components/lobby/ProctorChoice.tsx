import type { ReactNode } from 'react'
import { Modal } from '../ui/Modal'

/**
 * Asked on the way out of the lobby: is the candidate proctored?
 *
 * Proctoring is the heavy option: full screen, the whole screen shared, every
 * tab switch and paste flagged. A friendly mock or an interview run on trust
 * wants none of that, so the host says which, once per room. Either way the
 * candidate checks their camera and mic before coming in.
 */
export function ProctorChoice({
  pending,
  onChoose,
  onClose,
}: {
  /** The choice being opened, while the room is created. */
  pending: boolean | null
  onChoose: (proctored: boolean) => void
  onClose: () => void
}) {
  const busy = pending !== null

  return (
    <Modal labelledBy="proctor-choice-title" onClose={onClose} busy={busy} className="max-w-[480px]">
      <div className="px-5 pb-6 pt-5 sm:px-7">
        <h2 id="proctor-choice-title" className="text-[16px] font-bold text-ink">
          Proctor this interview?
        </h2>
        <p className="mt-0.5 text-[13px] leading-5 text-ink-soft">
          Arena proctoring keeps the candidate in the room and on the record.
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <Option
            icon={<ShieldIcon />}
            title="Proctored"
            badge="Recommended"
            lines={[
              'Full screen and the entire screen shared, the whole interview',
              'Tab switches, pastes and camera drops are flagged live',
            ]}
            busy={pending === true}
            disabled={busy}
            onClick={() => onChoose(true)}
            autoFocus
          />
          <Option
            icon={<CameraIcon />}
            title="Not proctored"
            lines={['Camera and mic check only, no full screen or screen share', 'Nothing is flagged']}
            busy={pending === false}
            disabled={busy}
            onClick={() => onChoose(false)}
          />
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="press mx-auto mt-4 block rounded-lg px-3 py-1.5 text-[13px] font-semibold text-ink-soft hover:bg-surface-alt disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
    </Modal>
  )
}

function Option({
  icon,
  title,
  badge,
  lines,
  busy,
  disabled,
  onClick,
  autoFocus,
}: {
  icon: ReactNode
  title: string
  badge?: string
  lines: string[]
  busy: boolean
  disabled: boolean
  onClick: () => void
  autoFocus?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      autoFocus={autoFocus}
      className="press group flex w-full items-start gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:border-brand hover:bg-surface-alt focus-visible:border-brand focus-visible:outline-none disabled:cursor-wait disabled:opacity-60"
    >
      <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-surface-alt text-brand group-hover:bg-surface">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="text-[14px] font-bold text-ink">{busy ? 'Opening...' : title}</span>
          {badge && (
            <span className="rounded-full bg-brand-soft px-2 text-[11px] leading-[18px] font-semibold text-brand-dark">
              {badge}
            </span>
          )}
        </span>
        {lines.map((line) => (
          <span key={line} className="mt-1 block text-[12.5px] leading-[18px] text-ink-soft">
            {line}
          </span>
        ))}
      </span>
    </button>
  )
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 1.5 13 3.4v4.1c0 3.1-2.1 5.6-5 7-2.9-1.4-5-3.9-5-7V3.4z" />
      <path d="m5.7 8 1.6 1.6L10.5 6.4" />
    </svg>
  )
}

function CameraIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="1.5" y="4" width="9" height="8" rx="1.5" />
      <path d="M10.5 7.5 14.5 5v6l-4-2.5z" />
    </svg>
  )
}
