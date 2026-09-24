import { CritterGif } from '../CritterGif'
import { JoinForm } from './JoinForm'
import { Eyebrow } from './parts'

/**
 * The lobby's loud panel: a warm tint, a glow under it, and the amber button.
 *
 * Candidates are most of the traffic and the most nervous people on the page,
 * so theirs is the door that reads first.
 */
export function JoinPanel({ className = '' }: { className?: string }) {
  return (
    <section aria-labelledby="join-title" className={`relative isolate ${className}`}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-3 -z-10 rounded-[32px] bg-[radial-gradient(70%_60%_at_35%_25%,color-mix(in_srgb,var(--color-brand)_22%,transparent),transparent_72%)] blur-2xl"
      />
      <div className="relative overflow-hidden rounded-[20px] border border-line bg-surface shadow-pop">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(85%_65%_at_100%_0%,var(--color-brand-soft),transparent_68%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-8 top-0 h-px bg-[linear-gradient(90deg,transparent,var(--color-aurora-1),var(--color-aurora-3),transparent)] opacity-80"
        />

        <div className="relative p-5 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 pt-1">
              <Eyebrow tone="brand">Candidates</Eyebrow>
              <h2 id="join-title" className="mt-3 text-[20px] font-bold leading-7 tracking-[-0.015em] text-ink sm:text-[22px]">
                Join an interview
              </h2>
              <p className="mt-1 text-[13.5px] leading-5 text-muted">No account needed.</p>
            </div>
            <CritterGif name="penguin-wave" alt="" width={96} className="-mr-1 -mt-2 shrink-0" />
          </div>

          <JoinForm className="mt-5" codeHint="A pasted link works too" />
        </div>
      </div>
    </section>
  )
}
