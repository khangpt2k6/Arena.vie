import type { ReactNode } from 'react'
import { AlertIcon, ArrowIcon, KeyIcon } from './icons'

/** The small pill over a panel title that says who the panel is for. */
export function Eyebrow({ children, tone = 'plain' }: { children: ReactNode; tone?: 'brand' | 'plain' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${
        tone === 'brand'
          ? 'bg-brand-soft text-ink shadow-[inset_0_0_0_1px_var(--color-brand-ring)]'
          : 'bg-surface-alt text-ink-soft shadow-[inset_0_0_0_1px_var(--color-line)]'
      }`}
    >
      {tone === 'brand' ? <ArrowIcon size={12} className="text-brand-dark" /> : <KeyIcon size={12} />}
      {children}
    </span>
  )
}

export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="block text-[13px] font-semibold text-ink">
        {label}
      </label>
      <div className="mt-2">{children}</div>
    </div>
  )
}

/** A failed call, said next to the button that made it. */
export function InlineError({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <p
      role="alert"
      className={`animate-fade-up flex items-start gap-2 rounded-xl border border-hard/30 bg-hard/[0.06] px-3 py-2.5 text-[13px] leading-5 text-hard ${className}`}
    >
      <AlertIcon className="mt-0.5" />
      {children}
    </p>
  )
}
