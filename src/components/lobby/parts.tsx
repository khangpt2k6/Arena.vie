import type { ReactNode } from 'react'
import { AlertIcon } from './icons'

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
