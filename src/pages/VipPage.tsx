import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FREE_OOP, isFreeProblem } from '../lib/access'
import { useAuth } from '../lib/auth'
import { VIP_PRICE, confirmCheckout, startCheckout, usePlan } from '../lib/plan'
import { useVisibleProblems } from '../lib/scope'
import { isSupabaseConfigured } from '../lib/supabase'
import { VIP_OPEN_TO_ALL } from '../lib/vipInfo'
import { SignInPanel } from '../components/SignInPanel'
import { ContactAdmin, LockGlyph } from '../components/vip/Vip'
import { usePageTitle } from '../hooks/usePageTitle'

/** What VIP adds, after the count of problems. */
const VIP_ITEMS = [
  'Every OOP, pattern and multi-level simulation',
  'Integration and debugging rounds',
  'Codebase and AI coding rounds',
  'System design rounds',
  'JavaScript track and PR reviews',
  'Company tags, filters and intern rankings',
  'Companies list with trending tech stacks',
]

function Tick({ on }: { on: boolean }) {
  return (
    <span
      className={`mt-0.5 grid h-[18px] w-[18px] shrink-0 place-items-center rounded-full ${
        on ? 'bg-brand text-on-brand' : 'bg-surface-alt text-ink-soft ring-1 ring-inset ring-line'
      }`}
    >
      <svg viewBox="0 0 16 16" className="h-2.5 w-2.5" fill="none" aria-hidden>
        <path d="m3.2 8.4 3.1 3.1 6.5-7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

type Return = 'none' | 'confirming' | 'paid' | 'pending' | 'cancelled' | 'error'

/** Back from Stripe: confirm the session once there is a session to confirm it with. */
function useCheckoutReturn(): { state: Return; detail: string } {
  const [params, setParams] = useSearchParams()
  const { session } = useAuth()
  const outcome = params.get('checkout')
  const sessionId = params.get('session_id')
  const [state, setState] = useState<Return>(
    outcome === 'cancelled' ? 'cancelled' : outcome === 'success' && sessionId ? 'confirming' : 'none',
  )
  const [detail, setDetail] = useState('')
  const asked = useRef(false)

  useEffect(() => {
    if (outcome !== 'success' || !sessionId || !session || asked.current) return
    asked.current = true
    void confirmCheckout(sessionId).then((result) => {
      setState(result.vip ? 'paid' : result.message.startsWith('Payment is') ? 'pending' : 'error')
      setDetail(result.message)
      // Drop the session id so a reload does not ask again.
      setParams({}, { replace: true })
    })
  }, [outcome, session, sessionId, setParams])

  return { state, detail }
}

function ReturnBanner({ state, detail }: { state: Return; detail: string }) {
  if (state === 'none') return null
  const text: Record<Exclude<Return, 'none'>, string> = {
    confirming: 'Confirming your payment with Stripe...',
    paid: 'Payment received. VIP is on for this account.',
    pending: 'Stripe has not settled the payment yet. VIP turns on by itself once it does.',
    cancelled: 'Checkout cancelled. Nothing was charged.',
    error: `Could not confirm the payment: ${detail}`,
  }
  const tone =
    state === 'paid'
      ? 'bg-easy/10 text-easy ring-easy/35'
      : state === 'error'
        ? 'bg-hard/10 text-hard ring-hard/35'
        : 'bg-surface-alt text-ink-soft ring-line'
  return (
    <p role="status" className={`animate-fade-up mt-6 rounded-xl px-4 py-3 text-[13.5px] font-semibold ring-1 ring-inset ${tone}`}>
      {text[state]}
    </p>
  )
}

function BuyBox() {
  const { session } = useAuth()
  const plan = usePlan()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!isSupabaseConfigured) {
    return <p className="text-[13px] text-muted">This build has no backend, so it cannot take payments.</p>
  }

  if (plan.trial) {
    return (
      <div>
        <Link to="/problems" className="btn-brand press h-11 w-full text-[14.5px]">
          Start practicing
        </Link>
        <p className="mt-2 text-center text-[12px] text-muted">
          Hosting a room and the live AI model need an account.
        </p>
      </div>
    )
  }

  if (!session) {
    return (
      <div>
        <p className="mb-3 text-[13px] leading-5 text-muted">Sign in first, so VIP lands on your account.</p>
        <SignInPanel compact />
      </div>
    )
  }

  if (plan.status === 'loading') {
    return <p className="text-[13px] text-muted">Checking your plan...</p>
  }

  if (plan.vip) {
    const how =
      plan.admin && plan.source === 'admin'
        ? 'You are an admin, so VIP comes with the account.'
        : plan.source === 'stripe'
          ? `Paid${plan.since ? ` on ${new Date(plan.since).toLocaleDateString()}` : ''}. Thank you.`
          : 'Granted by an admin.'
    return (
      <div>
        <p className="text-[15px] font-bold text-ink">You have VIP</p>
        <p className="mt-0.5 text-[13px] leading-5 text-muted">{how}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link to="/problems" className="btn-brand press h-9 px-3.5 text-[13px]">
            Back to problems
          </Link>
          {plan.admin && (
            <Link to="/admin" className="btn-outline press h-9 px-3.5 text-[13px]">
              Grant access
            </Link>
          )}
        </div>
      </div>
    )
  }

  const buy = async () => {
    setBusy(true)
    setError('')
    const reason = await startCheckout()
    // On success the browser is already on its way to Stripe.
    if (reason) {
      setError(reason)
      setBusy(false)
    }
  }

  return (
    <div>
      <button type="button" onClick={buy} disabled={busy} className="btn-amber press h-11 w-full text-[14.5px]">
        {busy ? 'Opening Stripe...' : `Pay ${VIP_PRICE} with Stripe`}
      </button>
      <p className="mt-2 text-center text-[12px] text-muted">One payment, no subscription. Card details stay with Stripe.</p>
      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-hard/10 px-3 py-2 text-[12.5px] font-semibold text-hard">
          {error}
        </p>
      )}
    </div>
  )
}

/** The plans. While VIP_OPEN_TO_ALL is on the page leads with that, and the price is what comes later. */
export default function VipPage() {
  usePageTitle('VIP')
  const { state, detail } = useCheckoutReturn()
  const visible = useVisibleProblems()
  const algorithms = visible.filter((problem) => problem.category === 'algorithm').length
  const more = visible.filter((problem) => !isFreeProblem(problem)).length
  const freeItems = [
    'Interview rooms, hosting and joining',
    `All ${algorithms} algorithms problems`,
    `${FREE_OOP.size} classic OOP problems`,
    'Roadmap, progress and the scoring guide',
  ]
  const vipItems = [`Everything in Free, plus ${more} more problems`, ...VIP_ITEMS]

  return (
    <div className="mx-auto max-w-[980px] px-4 pb-24 pt-8 sm:pt-12">
      <div className="animate-fade-up text-center">
        {!VIP_OPEN_TO_ALL && (
          <span className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-[12px] font-bold tracking-[0.06em] text-brand-dark uppercase ring-1 ring-inset ring-brand-ring">
            <LockGlyph className="h-3 w-3" />
            VIP
          </span>
        )}
        <h1 className="font-display text-[24px] font-semibold leading-tight tracking-[-0.045em] text-ink sm:text-[36px]">
          {VIP_OPEN_TO_ALL ? 'Everything is free right now' : 'Every round, unlocked'}
        </h1>
        <p className="mx-auto mt-3 max-w-[560px] text-[15px] leading-6 text-balance text-muted">
          {VIP_OPEN_TO_ALL
            ? `VIP is open to everybody, with nothing to pay. Later it is ${VIP_PRICE}, paid once, and Free stays free.`
            : `Free covers the rooms, the algorithms and a starter set of OOP. VIP opens the rest for ${VIP_PRICE}, paid once.`}
        </p>
      </div>

      <ReturnBanner state={state} detail={detail} />

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section className="card animate-fade-up p-6 [animation-delay:60ms]" aria-labelledby="plan-free">
          <h2 id="plan-free" className="text-[13px] font-bold tracking-[0.1em] text-ink-soft uppercase">
            Free
          </h2>
          <p className="mt-2 text-[34px] font-extrabold tracking-[-0.03em] text-ink">$0</p>
          <ul className="mt-5 grid gap-3 md:mt-9">
            {freeItems.map((item) => (
              <li key={item} className="flex gap-3 text-[14px] leading-5 text-ink-soft">
                <Tick on={false} />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section
          className="card animate-fade-up overflow-hidden p-6 shadow-float [animation-delay:120ms]"
          aria-labelledby="plan-vip"
        >
          <div
            className="-mx-6 -mt-6 px-6 pb-4 pt-6 text-white"
            style={{ background: 'var(--slab-open)', boxShadow: 'var(--slab-lip)' }}
          >
            <h2 id="plan-vip" className="text-[13px] font-bold tracking-[0.1em] uppercase">
              VIP
            </h2>
            <p className="mt-2 flex items-baseline gap-2">
              <span className="text-[34px] font-extrabold tracking-[-0.03em]">{VIP_OPEN_TO_ALL ? '$0' : VIP_PRICE}</span>
              <span className="text-[13px] font-semibold">
                {VIP_OPEN_TO_ALL ? `right now, later ${VIP_PRICE} once` : 'once, for life'}
              </span>
            </p>
          </div>
          <ul className="mt-5 grid gap-3">
            {vipItems.map((item) => (
              <li key={item} className="flex gap-3 text-[14px] leading-5 text-ink">
                <Tick on />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-6 border-t border-line pt-5">
            <BuyBox />
          </div>
        </section>
      </div>

      {!VIP_OPEN_TO_ALL && <ContactAdmin className="animate-fade-up mt-6 text-center [animation-delay:180ms]" />}
    </div>
  )
}
