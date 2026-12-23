import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ADMIN_CONTACT, VIP_PRICE, usePlan } from '../../lib/plan'
import { Owl } from '../Owl'
import { Sparkle } from '../brand/Sparkle'

export function LockGlyph({ className = 'h-3 w-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="none" aria-hidden>
      <rect x="3" y="7" width="10" height="7" rx="1.8" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" />
      <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/** Filled, because at 11px a stroked crown turns to mush. */
export function CrownGlyph({ className = 'h-3 w-3' }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} fill="currentColor" aria-hidden>
      <path d="M2 5.4l2.4 2 2.1-3.4a.6.6 0 0 1 1 0l2.1 3.4 2.4-2a.6.6 0 0 1 1 .6l-1.2 5.1a.6.6 0 0 1-.6.5H3.8a.6.6 0 0 1-.6-.5L2 6a.6.6 0 0 1 1-.6z" />
    </svg>
  )
}

/** A spinning gold ring and halo around `children` (an avatar) when `on`. */
export function VipAura({ on, ring = 2, children }: { on: boolean; ring?: number; children: ReactNode }) {
  if (!on) return <>{children}</>
  return (
    <span className="vip-aura" style={{ '--vip-ring': `${ring}px` } as CSSProperties}>
      {children}
      <Sparkle size={ring * 4} delay={0.4} className="absolute -top-1 -left-1 text-(--vip-spark)" />
    </span>
  )
}

/** The navbar's loot badge for someone who already has VIP. */
export function VipPill({ to = '/vip' }: { to?: string }) {
  const { trial } = usePlan()
  return (
    <Link to={to} className="vip-pill press" title={trial ? 'VIP is free for everyone right now' : 'You have VIP'}>
      <span className="vip-sheen" aria-hidden="true" />
      <CrownGlyph className="relative h-3.5 w-3.5" />
      <span className="relative">VIP</span>
      <Sparkle size={9} delay={0.2} className="absolute -top-1 -right-0.5 text-(--vip-spark)" />
      <Sparkle size={7} delay={1.3} duration={2.2} className="absolute -bottom-0.5 left-1 text-(--vip-spark)" />
    </Link>
  )
}

/** The small lock on anything the free plan does not open. */
export function VipChip({ className = '' }: { className?: string }) {
  return (
    <span
      title={`VIP only. ${VIP_PRICE} once, or ask the admin.`}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full bg-medium/10 px-1.5 py-px text-[10px] font-bold tracking-[0.04em] text-medium uppercase ring-1 ring-inset ring-medium/35 ${className}`}
    >
      <LockGlyph className="h-2.5 w-2.5" />
      VIP
    </span>
  )
}

export function contactHref(subject = 'Arena.vie VIP access'): string {
  return `mailto:${ADMIN_CONTACT.email}?subject=${encodeURIComponent(subject)}`
}

/** One line on the other way in, for anyone who would rather not pay by card. */
export function ContactAdmin({ className = '' }: { className?: string }) {
  return (
    <p className={`text-[12.5px] leading-5 text-muted ${className}`}>
      Or contact the admin,{' '}
      <a href={contactHref()} className="font-semibold text-ink-soft underline decoration-line-strong underline-offset-2 hover:text-ink">
        {ADMIN_CONTACT.name}
      </a>
      , to grant access.
    </p>
  )
}

/** What stands in for a page or a problem the free plan does not open. */
export function VipWall({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="grid min-h-full place-items-center px-4 py-10">
      <div className="animate-pop-in relative w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-float">
        <div className="relative mb-4 grid h-16 w-16 place-items-center" aria-hidden="true">
          <Owl mood="cool" size={64} motion="pop" eager className="relative" />
          <span className="absolute -bottom-1 -right-1 grid h-7 w-7 place-items-center rounded-full bg-surface text-medium shadow-card ring-1 ring-line">
            <LockGlyph className="h-4 w-4" />
          </span>
          <Sparkle size={11} className="absolute -right-1 top-0 text-brand" />
        </div>
        <h1 className="text-[17px] font-bold tracking-[-0.01em] text-ink">{title}</h1>
        <div className="mt-2 text-[13px] leading-5 text-muted">
          {children ?? (
            <p>
              Free covers the interview rooms, every algorithms problem and 10 classic OOP problems. VIP opens
              everything else for {VIP_PRICE}, paid once.
            </p>
          )}
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link to="/vip" className="btn-amber press h-10 px-4 text-[13.5px]">
            Unlock VIP for {VIP_PRICE}
          </Link>
          <Link to="/problems" className="btn-outline press h-10 px-3.5 text-[13px]">
            Free problems
          </Link>
        </div>
        <ContactAdmin className="mt-4" />
      </div>
    </div>
  )
}

export function PlanLoading() {
  return (
    <div className="grid h-[60vh] place-items-center">
      <Owl mood="coffee" size={96} motion="bob" eager alt="Loading" />
    </div>
  )
}

/** A whole page behind VIP. */
export function VipGate({ title, children }: { title: string; children: ReactNode }) {
  const plan = usePlan()
  if (plan.status === 'loading') return <PlanLoading />
  if (!plan.vip) return <VipWall title={title} />
  return <>{children}</>
}
