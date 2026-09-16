import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { isSupabaseConfigured } from '../lib/supabase'
import { SignInPanel } from './SignInPanel'

/**
 * The interview rooms, behind a sign in and nothing else.
 *
 * This used to be the allowlist gate, checking the address against a list
 * shipped in the bundle. The rooms are open to anyone with an account now, so
 * all that is left to ask is whether there is a session at all.
 *
 * Nothing here is a security boundary. What a signed in person can actually
 * reach is decided in Postgres, against a request rather than a component
 * tree: a room is readable by whoever holds a seat in it and administered by
 * whoever owns it. This exists so somebody signed out reads one sentence
 * instead of watching a room load and then fail at every write.
 */
function Wall({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid h-full place-items-center px-4">
      <div className="animate-fade-up w-full max-w-sm rounded-xl border border-line bg-surface p-5 shadow-lg">
        <h1 className="text-sm font-semibold text-ink">{title}</h1>
        <div className="mt-1 text-xs leading-5 text-muted">{children}</div>
      </div>
    </div>
  )
}

export function SignedInGate({ children }: { children: ReactNode }) {
  const { session } = useAuth()

  if (!isSupabaseConfigured) {
    return (
      <Wall title="Interview rooms are unavailable">
        <p>This build carries no Supabase credentials, so there is nothing to connect to.</p>
        <Link to="/" className="btn-outline press mt-4 px-3 py-1.5 text-xs">
          Back to problems
        </Link>
      </Wall>
    )
  }

  if (!session) {
    return (
      <Wall title="Sign in to continue">
        <p className="mb-3">
          A room needs an account so the seats, the chat and the history have somebody to belong
          to. Any address works.
        </p>
        <SignInPanel compact />
      </Wall>
    )
  }

  return <>{children}</>
}
