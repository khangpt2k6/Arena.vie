import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { SignInPanel } from './SignInPanel'
import { Sparkle } from './brand/Sparkle'

/**
 * The interview history, behind a sign in and nothing else.
 *
 * The lobby and the rooms are not behind this any more: a candidate joins with
 * the room code alone, on an anonymous session. What stays here is the past
 * interviews, which belong to an account somebody can sign back into.
 *
 * Nothing here is a security boundary. What a signed in person can actually
 * reach is decided in Postgres, against a request rather than a component
 * tree: a room is readable by whoever holds a seat in it and administered by
 * whoever owns it. This exists so somebody signed out reads one sentence
 * instead of watching a room load and then fail at every write.
 */
function Wall({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-full place-items-center px-4 py-10">
      <div className="animate-pop-in relative w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-float">
        {/* The badge: a lock inside a small orbit, the brand's ring in miniature. */}
        <div className="relative mb-4 grid h-14 w-14 place-items-center" aria-hidden="true">
          <svg viewBox="0 0 56 56" className="absolute inset-0 h-full w-full -rotate-12 overflow-visible">
            <ellipse
              cx="28"
              cy="28"
              rx="27"
              ry="12"
              fill="none"
              stroke="var(--color-line-strong)"
              strokeWidth="1.2"
              pathLength={100}
              strokeDasharray="1.5 3.5"
              className="animate-dash-flow"
              style={{ '--dash-dur': '24s' } as CSSProperties}
            />
          </svg>
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand-dark shadow-[inset_0_0_0_1px_var(--color-brand-ring)]">
            <svg viewBox="0 0 16 16" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="7" width="10" height="7" rx="2" />
              <path d="M5.5 7V5.2a2.5 2.5 0 0 1 5 0V7" />
            </svg>
          </span>
          <Sparkle size={11} className="absolute -right-1 top-0 text-brand" />
        </div>
        <h1 className="text-[17px] font-bold tracking-[-0.01em] text-ink">{title}</h1>
        <div className="mt-3 text-[13px] leading-5 text-muted">{children}</div>
      </div>
    </div>
  )
}

export function SignedInGate({ children }: { children: ReactNode }) {
  const { session } = useAuth()

  if (!isSupabaseConfigured) {
    return (
      <Wall title="Rooms unavailable">
        <p>No backend configured.</p>
        <Link to="/" className="btn-outline press mt-4 h-9 px-3 text-[13px]">
          Back to problems
        </Link>
      </Wall>
    )
  }

  if (!session) {
    return (
      <Wall title="Sign in to continue">
        <SignInPanel compact />
      </Wall>
    )
  }

  return <>{children}</>
}
