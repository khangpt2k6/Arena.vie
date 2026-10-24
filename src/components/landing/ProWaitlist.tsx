import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { useLandingStats } from './stats'
import { joinWaitlist, looksLikeEmail, normalizeEmail } from '../../lib/waitlist'
import { Owl } from '../Owl'
import { Check } from './icons'
import { magnet, reveal, tilt } from './motion'
import { ROUNDS } from './rounds'
import { SplitWords } from './SplitWords'

type Status = 'idle' | 'sending' | 'joined' | 'already' | 'invalid' | 'error'

const MESSAGE: Record<Exclude<Status, 'idle' | 'sending'>, string> = {
  joined: "You're on the list. We'll email you when Pro opens.",
  already: "You're already on the list. We'll email you when Pro opens.",
  invalid: "That doesn't look like an email address.",
  error: "Couldn't save that right now, try again later.",
}

const free = (total: number | null) => [
  `All ${total ?? 'the'} problems across ${ROUNDS.length} tracks`,
  'Python and JavaScript, run in your browser',
  'Mock interview rooms with a friend',
  'Roadmap, progress and the scoring guide',
]

const PLANNED = ['AI feedback on every round', 'Full timed mock loops', 'Company prep packs']

/**
 * Free today, Pro later, and the waitlist form.
 *
 * Pro has no price and no date, so the page names neither. The planned list
 * is labelled as planned. The form only ever reports what actually happened:
 * a saved address, an address that was already saved (the table's unique
 * violation), or a failure, including a build with no Supabase at all. It
 * never thanks anyone for an address that went nowhere.
 */
function WaitlistForm() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const fieldId = useId()
  const noteId = useId()

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (status === 'sending') return
    const address = normalizeEmail(email)
    if (!looksLikeEmail(address)) {
      setStatus('invalid')
      return
    }
    setStatus('sending')
    const outcome = await joinWaitlist(address)
    setStatus(outcome === 'joined' ? 'joined' : outcome === 'already' ? 'already' : 'error')
  }

  const done = status === 'joined' || status === 'already'
  const message = status === 'idle' || status === 'sending' ? '' : MESSAGE[status]

  return (
    <form onSubmit={submit} noValidate className="mt-6">
      <label htmlFor={fieldId} className="mb-2 block text-[13px] font-semibold text-night-muted">
        Email address
      </label>
      {/* Side by side only where the field keeps a usable width. */}
      <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
        <input
          id={fieldId}
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@school.edu"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (status === 'invalid' || status === 'error') setStatus('idle')
          }}
          disabled={done}
          aria-invalid={status === 'invalid'}
          aria-describedby={noteId}
          className="l-field min-w-0 flex-1"
        />
        <button ref={magnet} type="submit" className="l-cta l-shine h-12 shrink-0" disabled={status === 'sending' || done}>
          {status === 'sending' ? 'Joining...' : done ? 'On the list' : 'Join the Pro waitlist'}
        </button>
      </div>
      <p
        id={noteId}
        role="status"
        aria-live="polite"
        className={`mt-3 flex min-h-5 items-start gap-2 text-[13.5px] leading-5 ${
          done ? 'font-semibold text-night-ink' : 'text-night-muted'
        }`}
      >
        {done && (
          <span className="l-check bg-amber text-on-amber">
            <Check className="h-3 w-3" />
          </span>
        )}
        {message || "We'll only email you about Pro."}
      </p>
    </form>
  )
}

export function ProWaitlist() {
  const stats = useLandingStats()
  return (
    <section id="pro" aria-labelledby="pro-title" className="l-night scroll-mt-16 overflow-hidden py-20 [--spot-x:22%] sm:py-28">
      <div className="l-spot" aria-hidden="true" />
      <div className="mx-auto grid max-w-[1200px] gap-14 px-4 sm:px-6 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] lg:items-center lg:gap-16">
        <div ref={reveal} data-reveal>
          <p className="l-eyebrow flex items-center gap-2.5 text-night-muted">
            <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
            Pro is coming
          </p>
          <h2 id="pro-title" className="l-display mt-4 text-[38px] text-night-ink sm:text-[52px]">
            <SplitWords text="Free today. Pro when it's ready." />
          </h2>
          <p className="mt-5 max-w-[560px] text-[17px] leading-[1.65] text-night-muted">
            Everything on Arena.vie is free right now. Pro is planned for people who want more feedback and
            more pressure before the real thing. It has no price yet.
          </p>

          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            <div ref={tilt} className="l-plan">
              <h3 className="text-[13px] font-bold uppercase tracking-[0.12em] text-night-ink">Free today</h3>
              <ul className="mt-4 grid gap-3">
                {free(stats?.total ?? null).map((item) => (
                  <li key={item} className="flex gap-3 text-[15px] leading-6 text-night-muted">
                    <span className="l-check bg-white/10 text-night-ink">
                      <Check className="h-3 w-3" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div ref={tilt} className="l-plan">
              <h3 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.12em] text-night-ink">
                Pro
                <span className="rounded-full border border-amber/50 px-2 py-0.5 font-mono text-[10.5px] tracking-[0.08em] text-amber">
                  planned
                </span>
              </h3>
              <ul className="mt-4 grid gap-3">
                {PLANNED.map((item) => (
                  <li key={item} className="flex gap-3 text-[15px] leading-6 text-night-muted">
                    <span aria-hidden="true" className="l-check border border-dashed border-amber/60" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <div ref={reveal} data-reveal className="relative pt-20 [--i:2]">
          <div className="l-perch right-2 top-20 -translate-y-[66%] sm:right-6">
            <Owl mood="graduate" size={124} motion="idle" alt="The owl in a graduation cap" />
          </div>
          <div ref={tilt} className="rounded-[20px] border border-white/10 bg-night-raised p-6 shadow-[0_40px_80px_-40px_rgb(0_0_0/0.8)] sm:p-8">
            <h3 className="font-display text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-night-ink max-sm:pr-24">
              Join the Pro waitlist
            </h3>
            <p className="mt-2 text-[15px] leading-6 text-night-muted">
              Leave your email and we'll tell you when Pro opens.
            </p>
            <WaitlistForm />
          </div>
        </div>
      </div>
    </section>
  )
}
