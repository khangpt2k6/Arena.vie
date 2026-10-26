import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { grantVip, listVipMembers, revokeVip, usePlan } from '../lib/plan'
import type { VipMember } from '../lib/plan'
import { looksLikeEmail, normalizeEmail } from '../lib/waitlist'
import { PageHeader } from '../components/ui/PageHeader'
import { EmptyState } from '../components/ui/EmptyState'
import { PlanLoading } from '../components/vip/Vip'

/**
 * VIP by hand: grant it to an address, see who has it, take it back.
 *
 * The page only hides itself from non admins. The RPCs behind it check
 * private.admin_emails on every call, so that is the actual lock.
 */

function paid(member: VipMember): string {
  if (member.source !== 'stripe') return member.granted_by ? `Granted by ${member.granted_by}` : 'Granted'
  if (member.amount_cents === null) return 'Paid'
  return `Paid ${(member.amount_cents / 100).toFixed(2)} ${(member.currency ?? 'usd').toUpperCase()}`
}

export default function AdminPage() {
  const plan = usePlan()
  const [members, setMembers] = useState<VipMember[]>([])
  const [loaded, setLoaded] = useState(false)
  const [email, setEmail] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null)

  const load = useCallback(async () => {
    const { members: rows, error } = await listVipMembers()
    setMembers(rows)
    setLoaded(true)
    if (error) setMessage({ ok: false, text: error })
  }, [])

  useEffect(() => {
    if (plan.admin) void load()
  }, [load, plan.admin])

  if (plan.status === 'loading') return <PlanLoading />
  if (!plan.admin) return <Navigate to="/problems" replace />

  const grant = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const address = normalizeEmail(email)
    if (!looksLikeEmail(address)) {
      setMessage({ ok: false, text: "That doesn't look like an email address." })
      return
    }
    setBusy(true)
    const error = await grantVip(address, note.trim())
    setBusy(false)
    if (error) {
      setMessage({ ok: false, text: error })
      return
    }
    setMessage({ ok: true, text: `${address} has VIP. It shows up the next time they load the app.` })
    setEmail('')
    setNote('')
    void load()
  }

  const revoke = async (address: string) => {
    if (!window.confirm(`Take VIP away from ${address}?`)) return
    const error = await revokeVip(address)
    setMessage(error ? { ok: false, text: error } : { ok: true, text: `${address} no longer has VIP.` })
    void load()
  }

  return (
    <div className="mx-auto max-w-[860px] px-4 pb-16">
      <PageHeader owl="checklist" title="VIP access" count={loaded ? members.length : undefined} />

      <form onSubmit={grant} className="card animate-fade-up p-5" noValidate>
        <h2 className="text-[15px] font-bold text-ink">Grant VIP</h2>
        <p className="mt-1 text-[12.5px] leading-5 text-muted">
          By email address. It works before they sign up: VIP is waiting when they sign in with that address.
        </p>
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="email"
            inputMode="email"
            autoComplete="off"
            placeholder="candidate@school.edu"
            aria-label="Email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="input sm:flex-[3]"
          />
          <input
            type="text"
            placeholder="Note (optional)"
            aria-label="Note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="input sm:flex-[2]"
          />
          <button type="submit" disabled={busy} className="btn-amber press h-10 shrink-0 px-4 text-[13.5px]">
            {busy ? 'Granting...' : 'Grant'}
          </button>
        </div>
        {message && (
          <p
            role="status"
            className={`mt-3 rounded-lg px-3 py-2 text-[12.5px] font-semibold ${
              message.ok ? 'bg-easy/10 text-easy' : 'bg-hard/10 text-hard'
            }`}
          >
            {message.text}
          </p>
        )}
      </form>

      <section className="card animate-fade-up mt-4 p-1.5 [animation-delay:60ms]" aria-label="VIP members">
        {loaded && members.length === 0 && <EmptyState title="Nobody has VIP yet" owl="search" className="py-8" />}
        <ul>
          {members.map((member, index) => (
            <li
              key={member.email}
              className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl px-3.5 py-2.5 ${
                index % 2 === 0 ? 'bg-surface-alt/80' : ''
              }`}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="truncate text-[13.5px] font-semibold text-ink">{member.email}</span>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-px text-[10px] font-bold tracking-[0.04em] uppercase ring-1 ring-inset ${
                      member.source === 'stripe' ? 'bg-easy/10 text-easy ring-easy/35' : 'bg-brand-soft text-brand-dark ring-brand-ring/70'
                    }`}
                  >
                    {member.source === 'stripe' ? 'Stripe' : 'Admin'}
                  </span>
                  {!member.has_account && (
                    <span className="shrink-0 text-[11px] font-medium text-muted">no account yet</span>
                  )}
                </div>
                <div className="mt-0.5 truncate text-[12px] text-muted">
                  {paid(member)} · {new Date(member.granted_at).toLocaleDateString()}
                  {member.note ? ` · ${member.note}` : ''}
                </div>
              </div>
              <button
                type="button"
                onClick={() => void revoke(member.email)}
                className="btn-outline press h-8 shrink-0 px-3 text-[12.5px]"
              >
                Revoke
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
